import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { getSupabaseAdmin } from './supabaseServer';
import { CarCard, toCarCard } from './catalog';

export const PUBLIC_STATUSES = ['PUBLISHED', 'AVAILABLE', 'RESERVED', 'SOLD', 'ARCHIVED'];
const PAGE_SIZE = 500;

const CARD_COLUMNS =
  'id, slug, title, year, priceUsd, priceUah, oldPriceUsd, mileage, bodyType, fuelType, engineVolume, enginePower, ' +
  'gearbox, driveType, color, city, originCountry, hasAccident, isCustomsCleared, badge, isHot, isBoostEnabled, ' +
  'status, createdAt, brand:Brand(name), model:Model(name), photos:ListingPhoto(url, isMain, order)';

/**
 * Один знімок усіх публічних оголошень. Каталог, головна, посадкові сторінки та sitemap фільтрують його
 * в пам'яті, тому сторінки не ходять у базу на кожен запит. Адмінські зміни скидають його через
 * revalidateTag('listings').
 */
const loadCars = unstable_cache(
  async (): Promise<CarCard[]> => {
    const rows: any[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await getSupabaseAdmin({ forCache: true })
        .from('Listing')
        .select(CARD_COLUMNS)
        .in('status', PUBLIC_STATUSES)
        .order('createdAt', { ascending: false })
        .order('id')
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw new Error(error.message);
      rows.push(...(data || []));
      if (!data || data.length < PAGE_SIZE) break;
    }
    return rows.map(toCarCard);
  },
  ['public-cars'],
  { tags: ['listings'], revalidate: 60 }
);

/** Під час збірки бази може не бути (локально, у CI). Сторінки тоді наповняться після першого запиту. */
async function duringBuild<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (process.env.NEXT_PHASE === 'phase-production-build') return fallback;
    throw error;
  }
}

/** Усі публічні авто, разом із проданими. */
export const getAllCars = cache(() => duringBuild(loadCars, []));

/** Авто, які можна купити зараз. */
export const getCarsInStock = cache(async () => (await getAllCars()).filter((c) => c.status !== 'SOLD'));

export interface CarDetails {
  card: CarCard;
  photos: string[];
  videos: string[];
  features: string[];
  /** Решта полів оголошення без службових лічильників. */
  raw: Record<string, any>;
}

const loadDetails = (id: string) =>
  unstable_cache(
    async (): Promise<CarDetails | null> => {
      const { data, error } = await getSupabaseAdmin({ forCache: true })
        .from('Listing')
        .select('*, brand:Brand(name), model:Model(name), photos:ListingPhoto(url, isMain, order), videos:ListingVideo(url, order)')
        .eq('id', id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;

      const photos = [...(data.photos || [])].sort(
        (a: any, b: any) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0) || (a.order || 0) - (b.order || 0)
      );
      let features: string[] = [];
      try {
        const parsed = typeof data.features === 'string' ? JSON.parse(data.features) : data.features;
        if (Array.isArray(parsed)) features = parsed.filter((f) => typeof f === 'string');
      } catch {}

      const {
        photos: _p, videos, features: _f, vinData, boostLikes, viewersNow, contactClicksCount, sharesCount,
        isTelegramPublished, telegramPublishedAt, telegramMessageId, ...raw
      } = data;
      // Без VIN у базі стоїть «UNKNOWN».
      if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(raw.vin || '')) raw.vin = '';

      return {
        card: toCarCard(data),
        photos: photos.map((p: any) => p.url).filter(Boolean),
        videos: (videos || [])
          .sort((a: any, b: any) => (a.order || 0) - (b.order || 0))
          .map((v: any) => v.url)
          .filter(Boolean),
        features,
        raw,
      };
    },
    ['car-details', id],
    { tags: ['listings'], revalidate: 300 }
  )();

/** Авто за slug або id. null, якщо такого публічного оголошення немає. */
export const getCar = cache(async (idOrSlug: string): Promise<CarDetails | null> => {
  const card = (await getAllCars()).find((c) => c.slug === idOrSlug || c.id === idOrSlug);
  return card ? loadDetails(card.id) : null;
});

/** Найближчі за моделлю, кузовом і ціною авто в наявності. */
export async function getSimilarCars(car: CarCard, limit = 4): Promise<CarCard[]> {
  const score = (c: CarCard) => {
    const priceGap = Math.abs(c.priceUsd - car.priceUsd) / Math.max(car.priceUsd, 1);
    return (
      (c.brandSlug === car.brandSlug ? 2 : 0) +
      (c.brandSlug === car.brandSlug && c.modelSlug === car.modelSlug ? 3 : 0) +
      (c.bodyType === car.bodyType ? 2 : 0) -
      Math.min(priceGap, 2) * 3
    );
  };
  return (await getCarsInStock())
    .filter((c) => c.id !== car.id)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit);
}
