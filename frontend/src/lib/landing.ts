import 'server-only';
import type { Metadata } from 'next';
import { getAllCars, getCarsInStock } from './cars';
import {
  BODY_TYPES,
  type CarCard,
  type CarFilters,
  PRICE_STEPS,
  bodyTypeBySlug,
  buildFacets,
  cityWhere,
  filterCars,
  formatUsd,
  priceSlug,
  sortCars,
} from './catalog';
import type { Crumb } from '@/components/common/Breadcrumbs';

/** Посадкові сторінки каталогу під пошукові запити: «Audi з пробігом», «авто до 5000 доларів» тощо. */
export type LandingKey =
  | { kind: 'brand'; brand: string; model?: string }
  | { kind: 'city'; city: string }
  | { kind: 'body'; body: string }
  | { kind: 'price'; range: string };

export interface Landing {
  href: string;
  h1: string;
  title: string;
  intro: string;
  filters: CarFilters;
  crumbs: Crumb[];
  related: { title: string; links: { label: string; href: string; count: number }[] };
  cars: CarCard[];
  /** Сторінку з одним-двома авто не віддаємо в індекс, щоб не плодити порожні дублі. */
  indexable: boolean;
}

const CATALOG: Crumb = { label: 'Каталог', href: '/cars' };
const spaced = (n: number) => n.toLocaleString('uk-UA');

/** Речення з реальних цифр каталогу: діапазон цін і років. */
function summary(cars: CarCard[]): string {
  if (!cars.length) return '';
  const prices = cars.map((c) => c.priceUsd).filter(Boolean);
  const years = cars.map((c) => c.year).filter(Boolean);
  const range = (min: string, max: string, join: string) => (min === max ? min : `${min}${join}${max}`);
  const price = range(formatUsd(Math.min(...prices)), formatUsd(Math.max(...prices)), ' до ');
  const year = range(String(Math.min(...years)), String(Math.max(...years)), '–');
  return `Зараз у продажу ${cars.length} авто ${year} року, ціни ${price.includes(' до ') ? `від ${price}` : price}.`;
}

export async function getLanding(key: LandingKey): Promise<Landing | null> {
  const [all, stock] = await Promise.all([getAllCars(), getCarsInStock()]);
  const facets = buildFacets(stock);
  const everSold = buildFacets(all);

  if (key.kind === 'brand') {
    const brand = everSold.brands.find((b) => b.value === key.brand);
    if (!brand) return null;
    const brandHref = `/cars/brand/${brand.value}`;
    const modelLinks = (facets.models[brand.value] || []).map((m) => ({
      label: m.label,
      href: `${brandHref}/${m.value}`,
      count: m.count,
    }));

    if (!key.model) {
      const cars = filterCars(stock, { brand: brand.value });
      return {
        href: brandHref,
        h1: `${brand.label} з пробігом`,
        title: `Купити ${brand.label} з пробігом в Україні: ціни та фото`,
        intro: summary(cars),
        filters: { brand: brand.value },
        crumbs: [CATALOG, { label: brand.label, href: brandHref }],
        related: { title: `Моделі ${brand.label}`, links: modelLinks },
        cars,
        indexable: cars.length > 0,
      };
    }

    const model = everSold.models[brand.value]?.find((m) => m.value === key.model);
    if (!model) return null;
    const cars = filterCars(stock, { brand: brand.value, model: model.value });
    const href = `${brandHref}/${model.value}`;
    const name = `${brand.label} ${model.label}`;
    return {
      href,
      h1: `${name} з пробігом`,
      title: `Купити ${name} з пробігом в Україні: ціни та фото`,
      intro: summary(cars),
      filters: { brand: brand.value, model: model.value },
      crumbs: [CATALOG, { label: brand.label, href: brandHref }, { label: model.label, href }],
      related: { title: `Інші моделі ${brand.label}`, links: modelLinks.filter((l) => l.href !== href) },
      cars,
      indexable: cars.length > 1,
    };
  }

  if (key.kind === 'city') {
    const city = everSold.cities.find((c) => c.value === key.city);
    if (!city) return null;
    const cars = filterCars(stock, { city: city.value });
    const href = `/cars/city/${city.value}`;
    const where = cityWhere(city.label);
    return {
      href,
      h1: `Вживані авто ${where}`,
      title: `Купити авто ${where}: вживані авто, ціни та фото`,
      intro: summary(cars),
      filters: { city: city.value },
      crumbs: [CATALOG, { label: city.label, href }],
      related: {
        title: 'Авто в інших містах',
        links: facets.cities
          .filter((c) => c.value !== city.value && c.count > 1)
          .map((c) => ({ label: c.label, href: `/cars/city/${c.value}`, count: c.count })),
      },
      cars,
      indexable: cars.length > 1,
    };
  }

  if (key.kind === 'body') {
    const bodyType = bodyTypeBySlug(key.body);
    if (!bodyType) return null;
    const { many, slug } = BODY_TYPES[bodyType];
    const cars = filterCars(stock, { bodyType });
    const href = `/cars/body/${slug}`;
    return {
      href,
      h1: `${many} з пробігом`,
      title: `${many} з пробігом: купити в Україні, ціни та фото`,
      intro: summary(cars),
      filters: { bodyType },
      crumbs: [CATALOG, { label: many, href }],
      related: {
        title: 'Інші кузови',
        links: facets.bodyTypes
          .filter((b) => b.value !== bodyType && BODY_TYPES[b.value])
          .map((b) => ({ label: BODY_TYPES[b.value].many, href: `/cars/body/${BODY_TYPES[b.value].slug}`, count: b.count })),
      },
      cars,
      indexable: cars.length > 1,
    };
  }

  const max = PRICE_STEPS.find((step) => priceSlug(step) === key.range);
  if (!max) return null;
  const cars = filterCars(stock, { priceTo: max });
  const href = `/cars/price/${priceSlug(max)}`;
  return {
    href,
    h1: `Авто до ${spaced(max)} доларів`,
    title: `Купити авто до ${max} доларів в Україні: вживані авто з фото`,
    intro: summary(cars),
    filters: { priceTo: max, sort: 'price_desc' },
    crumbs: [CATALOG, { label: `До ${formatUsd(max)}`, href }],
    related: {
      title: 'Інший бюджет',
      links: PRICE_STEPS.filter((step) => step !== max).map((step) => ({
        label: `До ${formatUsd(step)}`,
        href: `/cars/price/${priceSlug(step)}`,
        count: filterCars(stock, { priceTo: step }).length,
      })),
    },
    cars,
    indexable: cars.length > 1,
  };
}

/** Посадкова сторінка, яка повністю збігається з умовами фільтра, якщо така є. */
export function landingHrefFor(filters: CarFilters): string | null {
  const { sort, page, ...rest } = filters;
  const used = Object.entries(rest).filter(([, value]) => value);
  const only = (...keys: string[]) => used.length === keys.length && used.every(([key]) => keys.includes(key));
  if (only('brand')) return `/cars/brand/${filters.brand}`;
  if (only('brand', 'model')) return `/cars/brand/${filters.brand}/${filters.model}`;
  if (only('city')) return `/cars/city/${filters.city}`;
  if (only('bodyType') && BODY_TYPES[filters.bodyType!]) return `/cars/body/${BODY_TYPES[filters.bodyType!].slug}`;
  if (only('priceTo') && PRICE_STEPS.includes(filters.priceTo!)) return `/cars/price/${priceSlug(filters.priceTo!)}`;
  return null;
}

export async function landingMetadata(key: LandingKey): Promise<Metadata> {
  const landing = await getLanding(key);
  if (!landing) return { title: 'Сторінку не знайдено', robots: { index: false } };
  const description = `${landing.intro} Пробіг, ДТП і розмитнення вказані в кожному оголошенні.`.trim();
  const photo = sortCars(landing.cars)[0]?.photos[0];
  return {
    title: landing.title,
    description,
    alternates: { canonical: landing.href },
    robots: landing.indexable ? undefined : { index: false, follow: true },
    openGraph: {
      title: landing.title,
      description,
      url: landing.href,
      images: [photo || '/og.png'],
    },
  };
}

/** Усі сторінки, які варто показати Google, — для sitemap. */
export async function getIndexableLandings(): Promise<string[]> {
  const stock = await getCarsInStock();
  const facets = buildFacets(stock);
  const keys: LandingKey[] = [
    ...facets.brands.map((b) => ({ kind: 'brand' as const, brand: b.value })),
    ...facets.brands.flatMap((b) =>
      facets.models[b.value].map((m) => ({ kind: 'brand' as const, brand: b.value, model: m.value }))
    ),
    ...facets.cities.map((c) => ({ kind: 'city' as const, city: c.value })),
    ...facets.bodyTypes
      .filter((b) => BODY_TYPES[b.value])
      .map((b) => ({ kind: 'body' as const, body: BODY_TYPES[b.value].slug })),
    ...PRICE_STEPS.map((step) => ({ kind: 'price' as const, range: priceSlug(step) })),
  ];
  const landings = await Promise.all(keys.map(getLanding));
  return landings.filter((l): l is Landing => Boolean(l?.indexable)).map((l) => l.href);
}