import { config, sanitizeLog } from './config.js';

export interface CarPhoto {
  id: string;
  url: string;
  isMain: boolean;
  order: number;
}

export interface ListingItem {
  id: string;
  slug: string;
  title: string;
  brand?: { id: string; name: string };
  model?: { id: string; name: string };
  generation?: { id: string; name: string };
  year: number;
  priceUsd: number;
  priceUah: number;
  mileage: number;
  bodyType: string;
  fuelType: string;
  engineVolume?: string;
  enginePower?: number;
  gearbox: string;
  driveType?: string;
  color?: string;
  city: string;
  region?: string;
  description: string;
  status: string;
  isTelegramPublished: boolean;
  telegramPublishedAt?: string | null;
  telegramMessageId?: number | null;
  photos: CarPhoto[];
}

export interface BackendStats {
  totalPublished: number;
  telegramPublished: number;
  pendingCount: number;
}

export class GodCarApi {
  /**
   * Check if GodCar backend is reachable and responsive
   */
  static async checkHealth(): Promise<{ ok: boolean; message: string }> {
    try {
      const url = `${config.godcarApiUrl}/api/health`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const data = (await res.json()) as any;
        return { ok: true, message: data.service || 'Connected' };
      }
      return { ok: false, message: `HTTP status ${res.status}` };
    } catch (err: any) {
      return { ok: false, message: sanitizeLog(err.message || 'Connection refused') };
    }
  }

  /**
   * Fetch cars that have status 'PUBLISHED' and have not yet been posted to Telegram
   */
  static async getPendingListings(limit = 10): Promise<ListingItem[]> {
    try {
      const url = `${config.godcarApiUrl}/api/listings/telegram/pending?limit=${limit}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) {
        throw new Error(`Failed to fetch pending listings: HTTP ${res.status}`);
      }
      const data = (await res.json()) as { success: boolean; listings: ListingItem[] };
      return data.listings || [];
    } catch (err: any) {
      console.error('❌ [GodCarApi] getPendingListings error:', sanitizeLog(err.message));
      return [];
    }
  }

  /**
   * Mark a vehicle as published to Telegram with the corresponding message ID
   */
  static async markPublished(listingId: string, messageId?: number): Promise<boolean> {
    try {
      const url = `${config.godcarApiUrl}/api/listings/${listingId}/telegram-published`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageId }),
        signal: AbortSignal.timeout(8000),
      });
      return res.ok;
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
      const url = `${config.godcarApiUrl}/api/listings/telegram/stats`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) return null;
      const data = (await res.json()) as { success: boolean } & BackendStats;
      return {
        totalPublished: data.totalPublished || 0,
        telegramPublished: data.telegramPublished || 0,
        pendingCount: data.pendingCount || 0,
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
      const url = `${config.godcarApiUrl}/api/listings/${idOrSlug}?recordView=false`;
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
  static async searchListings(query?: string, filters?: { priceFrom?: number; priceTo?: number; brand?: string; limit?: number }): Promise<ListingItem[]> {
    try {
      const p = new URLSearchParams();
      if (query && query.trim()) p.set('search', query.trim());
      if (filters?.priceFrom) p.set('priceFrom', String(filters.priceFrom));
      if (filters?.priceTo) p.set('priceTo', String(filters.priceTo));
      if (filters?.brand) p.set('brand', filters.brand);
      p.set('status', 'AVAILABLE');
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
