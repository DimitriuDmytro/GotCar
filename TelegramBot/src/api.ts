import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config, sanitizeLog } from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const PUBLISHED_FILE = path.join(DATA_DIR, 'published_listings.json');

export interface CarPhoto {
  id?: string;
  url: string;
  isMain?: boolean;
  order?: number;
}

export interface ListingItem {
  id: string;
  slug?: string;
  title: string;
  brand?: { id: string; name: string };
  model?: { id: string; name: string };
  generation?: { id: string; name: string };
  year: number;
  priceUsd: number;
  priceUah?: number;
  mileage: number;
  bodyType?: string;
  fuelType?: string;
  engineVolume?: string;
  enginePower?: number;
  gearbox?: string;
  driveType?: string;
  color?: string;
  city?: string;
  region?: string;
  vin?: string;
  description?: string;
  status?: string;
  isTelegramPublished?: boolean;
  telegramPublishedAt?: string | null;
  telegramMessageId?: number | null;
  photos: (CarPhoto | string)[];
  createdAt?: string;
}

export interface BackendStats {
  totalPublished: number;
  telegramPublished: number;
  pendingCount: number;
}

export interface PublishedRecord {
  publishedAt: string;
  messageId?: number;
  title?: string;
}

/**
 * Local tracker for published listings to prevent duplicates
 */
export class LocalStorageTracker {
  private static ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  static getPublishedMap(): Record<string, PublishedRecord> {
    try {
      this.ensureDataDir();
      if (fs.existsSync(PUBLISHED_FILE)) {
        const raw = fs.readFileSync(PUBLISHED_FILE, 'utf8');
        return JSON.parse(raw);
      }
    } catch (err: any) {
      console.warn('⚠️ [LocalStorageTracker] Could not read published_listings.json:', sanitizeLog(err.message));
    }
    return {};
  }

  static isPublished(listingId: string): boolean {
    const map = this.getPublishedMap();
    return Boolean(map[listingId]);
  }

  static markPublished(listingId: string, messageId?: number, title?: string): void {
    try {
      this.ensureDataDir();
      const map = this.getPublishedMap();
      map[listingId] = {
        publishedAt: new Date().toISOString(),
        messageId,
        title,
      };
      fs.writeFileSync(PUBLISHED_FILE, JSON.stringify(map, null, 2), 'utf8');
    } catch (err: any) {
      console.error('❌ [LocalStorageTracker] Failed to write to published_listings.json:', sanitizeLog(err.message));
    }
  }

  static countPublished(): number {
    const map = this.getPublishedMap();
    return Object.keys(map).length;
  }
}

export class GodCarApi {
  /**
   * Check if GotCar website API is reachable and responsive
   */
  static async checkHealth(): Promise<{ ok: boolean; message: string }> {
    try {
      const url = `${config.godcarApiUrl}/api/listings?limit=1`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        return { ok: true, message: 'GotCar Live API Connected' };
      }
      return { ok: false, message: `HTTP status ${res.status}` };
    } catch (err: any) {
      return { ok: false, message: sanitizeLog(err.message || 'Connection failed') };
    }
  }

  /**
   * Fetch cars that are published on GotCar website and have not yet been posted to Telegram
   */
  static async getPendingListings(limit = 10): Promise<ListingItem[]> {
    try {
      const url = `${config.godcarApiUrl}/api/listings?sort=newest&limit=30`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) {
        throw new Error(`Failed to fetch listings: HTTP ${res.status}`);
      }
      const data = (await res.json()) as { success: boolean; listings: ListingItem[] };
      const allListings = data.listings || [];

      // Filter out cars that have already been published to Telegram
      const pending = allListings.filter((car) => {
        if (!car || !car.id) return false;
        if (car.status && car.status !== 'PUBLISHED') return false;
        if (car.isTelegramPublished) return false;
        if (LocalStorageTracker.isPublished(car.id)) return false;
        return true;
      });

      // Sort newest pending first so the latest additions are published immediately
      pending.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA;
      });

      return pending.slice(0, limit);
    } catch (err: any) {
      console.error('❌ [GodCarApi] getPendingListings error:', sanitizeLog(err.message));
      return [];
    }
  }

  /**
   * Mark a vehicle as published to Telegram with the corresponding message ID
   */
  static async markPublished(listingId: string, messageId?: number, title?: string): Promise<boolean> {
    try {
      // 1. Save to local storage tracker
      LocalStorageTracker.markPublished(listingId, messageId, title);

      // 2. Optionally ping backend if endpoint exists
      try {
        const url = `${config.godcarApiUrl}/api/listings/${listingId}/telegram-published`;
        await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messageId }),
          signal: AbortSignal.timeout(4000),
        }).catch(() => {});
      } catch {}

      return true;
    } catch (err: any) {
      console.error('❌ [GodCarApi] markPublished error:', sanitizeLog(err.message));
      return false;
    }
  }

  /**
   * Get stats on Telegram publications
   */
  static async getStats(): Promise<BackendStats | null> {
    try {
      const url = `${config.godcarApiUrl}/api/listings?limit=1`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      let totalPublished = 0;
      if (res.ok) {
        const data = (await res.json()) as any;
        totalPublished = data.total || data.pagination?.total || 0;
      }
      const telegramPublished = LocalStorageTracker.countPublished();
      const pendingCount = Math.max(0, totalPublished - telegramPublished);

      return {
        totalPublished,
        telegramPublished,
        pendingCount,
      };
    } catch (err: any) {
      console.error('❌ [GodCarApi] getStats error:', sanitizeLog(err.message));
      return null;
    }
  }

  /**
   * Get listing details by ID or slug
   */
  static async getListing(idOrSlug: string): Promise<ListingItem | null> {
    try {
      const url = `${config.godcarApiUrl}/api/listings/${idOrSlug}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return null;
      const data = (await res.json()) as { success: boolean; listing: ListingItem };
      return data.listing || null;
    } catch (err: any) {
      console.error('❌ [GodCarApi] getListing error:', sanitizeLog(err.message));
      return null;
    }
  }

  /**
   * Search published listings by search keyword or filters
   */
  static async searchListings(
    query?: string,
    filters?: { priceFrom?: number; priceTo?: number; brand?: string; limit?: number }
  ): Promise<ListingItem[]> {
    try {
      const p = new URLSearchParams();
      if (query && query.trim()) p.set('search', query.trim());
      if (filters?.priceFrom) p.set('priceFrom', String(filters.priceFrom));
      if (filters?.priceTo) p.set('priceTo', String(filters.priceTo));
      if (filters?.brand) p.set('brand', filters.brand);
      p.set('status', 'PUBLISHED');
      p.set('limit', String(filters?.limit || 5));

      const url = `${config.godcarApiUrl}/api/listings?${p.toString()}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return [];
      const data = (await res.json()) as { success: boolean; listings: ListingItem[] };
      return data.listings || [];
    } catch (err: any) {
      console.error('❌ [GodCarApi] searchListings error:', sanitizeLog(err.message));
      return [];
    }
  }
}
