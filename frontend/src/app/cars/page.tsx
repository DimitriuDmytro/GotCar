import type { Metadata } from 'next';
import { CatalogView } from '@/components/catalog/CatalogView';
import { getCarsInStock } from '@/lib/cars';
import { buildFacets, catalogHref, countFilters, parseFilters } from '@/lib/catalog';
import { landingHrefFor } from '@/lib/landing';

type Props = { searchParams: Record<string, string | string[] | undefined> };

export function generateMetadata({ searchParams }: Props): Metadata {
  const filters = parseFilters(searchParams);
  const landing = landingHrefFor(filters);
  // Комбінації фільтрів — безкінечні дублі. Для найважливіших є власні сторінки, решта не йде в індекс.
  const plain = countFilters(filters) === 0 && !filters.sold && !filters.sort;
  const canonical = landing || (plain ? catalogHref({ page: filters.page }) : '/cars');
  const title = filters.sold
    ? 'Продані авто: архів оголошень'
    : `Купити вживане авто в Україні: ціни, фото, пробіг${filters.page && filters.page > 1 ? `, сторінка ${filters.page}` : ''}`;
  const description =
    'Вживані авто з фото, цінами в доларах і гривнях. Пробіг, ДТП і розмитнення вказані в кожному оголошенні. Фільтр за маркою, ціною, роком і містом.';
  return {
    title,
    description,
    alternates: { canonical },
    robots: plain || landing ? undefined : { index: false, follow: true },
    openGraph: { title, description, url: canonical, images: ['/og.png'] },
  };
}

export default async function CarsPage({ searchParams }: Props) {
  const filters = parseFilters(searchParams);
  const { brands } = buildFacets(await getCarsInStock());
  const untouched = countFilters(filters) === 0 && !filters.sold;

  return (
    <CatalogView
      title={filters.sold ? 'Продані авто' : 'Вживані авто в Україні'}
      filters={filters}
      crumbs={[{ label: 'Каталог', href: '/cars' }]}
      related={
        untouched
          ? {
              title: 'Марки авто',
              links: brands.slice(0, 12).map((b) => ({ label: b.label, href: `/cars/brand/${b.value}`, count: b.count })),
            }
          : undefined
      }
    />
  );
}