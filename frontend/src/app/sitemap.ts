import type { MetadataRoute } from 'next';
import { getCarsInStock } from '@/lib/cars';
import { carHref } from '@/lib/catalog';
import { getIndexableLandings } from '@/lib/landing';
import { SITE_URL } from '@/lib/site';

// Не кешуємо на етапі збірки: без бази карта вийшла б порожньою. Самі авто й так беруться з кешу.
export const dynamic = 'force-dynamic';

const PAGES = ['', '/cars', '/sell', '/vin-check', '/usa-cars', '/contact', '/faq', '/privacy', '/terms', '/cookies'];

/** Сторінки, посадкові з реальною наявністю та авто у продажу. Продані авто сюди не потрапляють. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cars, landings] = await Promise.all([getCarsInStock(), getIndexableLandings()]);
  return [
    ...[...PAGES, ...landings].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...cars.map((car) => ({ url: `${SITE_URL}${carHref(car)}` })),
  ];
}
