/**
 * Спільна логіка каталогу: вигляд авто в списку, фільтри, сортування, підписи.
 * Працює і на сервері (сторінки), і в браузері (лічильник «Показати N авто»), тому без доступу до бази.
 */
import {
  normalizeBodyType,
  normalizeDriveType,
  normalizeFuelType,
  normalizeGearbox,
} from './carNormalizers';
import { getStandardSeriesName } from './brandModelNormalizer';

export interface CarCard {
  id: string;
  slug: string;
  /** Марка й модель без року: «BMW 335i» */
  title: string;
  brand: string;
  brandSlug: string;
  /** Модель або серія, за якою групуємо: «3 Series» */
  model: string;
  modelSlug: string;
  year: number;
  priceUsd: number;
  priceUah: number;
  oldPriceUsd: number | null;
  mileage: number;
  bodyType: string;
  fuelType: string;
  engineVolume: string;
  enginePower: number | null;
  gearbox: string;
  driveType: string;
  color: string;
  city: string;
  citySlug: string;
  fromUsa: boolean;
  hasAccident: boolean;
  isCustomsCleared: boolean;
  badge: string | null;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  photos: string[];
  photosCount: number;
  createdAt: string;
}

// ------------------------------------------------------------------ підписи

export const BODY_TYPES: Record<string, { one: string; many: string; slug: string }> = {
  SUV: { one: 'Позашляховик', many: 'Кросовери та позашляховики', slug: 'suv' },
  Sedan: { one: 'Седан', many: 'Седани', slug: 'sedan' },
  Wagon: { one: 'Універсал', many: 'Універсали', slug: 'universal' },
  Hatchback: { one: 'Хетчбек', many: 'Хетчбеки', slug: 'hatchback' },
  Coupe: { one: 'Купе', many: 'Купе', slug: 'coupe' },
  Liftback: { one: 'Ліфтбек', many: 'Ліфтбеки', slug: 'liftback' },
  Minivan: { one: 'Мінівен', many: 'Мінівени', slug: 'minivan' },
  Convertible: { one: 'Кабріолет', many: 'Кабріолети', slug: 'cabriolet' },
  Pickup: { one: 'Пікап', many: 'Пікапи', slug: 'pickup' },
};

export const bodyLabel = (value: string) => BODY_TYPES[value]?.one || value;

/** Місто: slug, місцевий відмінок і код регіону на номерах. */
const CITIES: Record<string, { slug: string; where: string; plate: string }> = {
  Чернівці: { slug: 'chernivtsi', where: 'у Чернівцях', plate: 'CE' },
  Київ: { slug: 'kyiv', where: 'у Києві', plate: 'AA' },
  Львів: { slug: 'lviv', where: 'у Львові', plate: 'BC' },
  Дніпро: { slug: 'dnipro', where: 'у Дніпрі', plate: 'AE' },
  Одеса: { slug: 'odesa', where: 'в Одесі', plate: 'BH' },
  Харків: { slug: 'kharkiv', where: 'у Харкові', plate: 'AX' },
  'Івано-Франківськ': { slug: 'ivano-frankivsk', where: 'в Івано-Франківську', plate: 'AT' },
  Житомир: { slug: 'zhytomyr', where: 'у Житомирі', plate: 'AM' },
  Вінниця: { slug: 'vinnytsia', where: 'у Вінниці', plate: 'AB' },
  Тернопіль: { slug: 'ternopil', where: 'у Тернополі', plate: 'BO' },
  Луцьк: { slug: 'lutsk', where: 'у Луцьку', plate: 'AC' },
  Полтава: { slug: 'poltava', where: 'у Полтаві', plate: 'BI' },
  Чернігів: { slug: 'chernihiv', where: 'у Чернігові', plate: 'CB' },
  Дрогобич: { slug: 'drohobych', where: 'у Дрогобичі', plate: 'BC' },
  Мостиська: { slug: 'mostyska', where: 'у Мостиськах', plate: 'BC' },
  Хуст: { slug: 'khust', where: 'у Хусті', plate: 'AO' },
  Ужгород: { slug: 'uzhhorod', where: 'в Ужгороді', plate: 'AO' },
  Мукачево: { slug: 'mukachevo', where: 'у Мукачеві', plate: 'AO' },
  Рівне: { slug: 'rivne', where: 'у Рівному', plate: 'BK' },
  Хмельницький: { slug: 'khmelnytskyi', where: 'у Хмельницькому', plate: 'BX' },
  Черкаси: { slug: 'cherkasy', where: 'у Черкасах', plate: 'CA' },
  Суми: { slug: 'sumy', where: 'у Сумах', plate: 'BM' },
  Запоріжжя: { slug: 'zaporizhzhia', where: 'у Запоріжжі', plate: 'AP' },
  Миколаїв: { slug: 'mykolaiv', where: 'у Миколаєві', plate: 'BE' },
  Кропивницький: { slug: 'kropyvnytskyi', where: 'у Кропивницькому', plate: 'BA' },
  'Могилів-Подільський': { slug: 'mohyliv-podilskyi', where: 'у Могилеві-Подільському', plate: 'AB' },
};

export const cityWhere = (city: string) => CITIES[city]?.where || `— ${city}`;
export const cityPlate = (city: string) => CITIES[city]?.plate || 'UA';

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i',
  й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh',
  ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia', ы: 'y', э: 'e', ё: 'e', ъ: '',
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[а-яіїєґёыэъ]/g, (ch) => TRANSLIT[ch] ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function normalizeCity(raw?: string | null): string {
  return String(raw || '')
    .replace(/^(м\.|місто|г\.)\s*/i, '')
    .trim();
}

export const citySlugOf = (city: string) => CITIES[city]?.slug || slugify(city);

/** Прибирає прапор-емодзі та зводить варіанти назви країни до одного. */
export function cleanCountry(raw?: string | null): string {
  const value = String(raw || '')
    .replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '')
    .trim();
  return /^(сша|usa|америка)/i.test(value) ? 'США' : value;
}

const BADGES: Record<string, string> = {
  HOT_DEAL: 'Гаряча пропозиція',
  TOP_PRICE: 'Вигідна ціна',
  EXCLUSIVE: 'Ексклюзив',
  MINT_CONDITION: 'Доглянуте авто',
  FRESH_IMPORT: 'Щойно пригнали',
  URGENT: 'Терміновий продаж',
};

// ------------------------------------------------------------------ формат

const group = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export const formatUsd = (n: number) => `$${group(n)}`;
export const formatUah = (n: number) => `${group(n)} грн`;
export const formatKm = (n: number) => `${group(n)} км`;
export const formatMileage = (n: number) =>
  n >= 1000 ? `${group(n / 1000)} тис. км` : formatKm(n);

export function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export const isElectric = (fuelType: string) => fuelType === 'Електро';

export function engineLabel(car: Pick<CarCard, 'fuelType' | 'engineVolume'>): string {
  const volume = parseFloat(String(car.engineVolume).replace(',', '.'));
  if (isElectric(car.fuelType) || !volume) return car.fuelType;
  return `${volume.toFixed(1)} л, ${car.fuelType.toLowerCase()}`;
}

/** Короткий підпис приводу: «Повний» замість «Повний (AWD/4WD)». */
export const driveLabel = (value: string) => value.replace(/\s*\(.*\)$/, '');

// ------------------------------------------------------------------ картка

function nameOf(value: any): string {
  if (!value) return '';
  return String(typeof value === 'object' ? value.name || '' : value).trim();
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** «AUDI Q7 (4L) 2008» → «Audi Q7 (4L)», «MAZDA Mazda3 2015» → «Mazda 3». */
function displayTitle(rawTitle: string, brand: string, model: string): string {
  if (!brand) return rawTitle || model || 'Автомобіль';
  const prefix = new RegExp(`^${escapeRe(brand)}\\s*`, 'i');
  let rest = String(rawTitle || '').trim();
  if (!prefix.test(rest)) rest = model;
  rest = rest
    .replace(prefix, '')
    .replace(prefix, '')
    .replace(/\s+(19|20)\d{2}$/, '')
    .trim();
  return `${brand} ${rest || model}`.trim();
}

/** Приймає рядок з бази, відповідь API або вже готову картку (обране в localStorage). */
export function toCarCard(raw: any): CarCard {
  const brand = nameOf(raw.brand) || String(raw.brandName || '');
  const rawModel = nameOf(raw.model) || String(raw.modelName || '');
  const model = getStandardSeriesName(brand, rawModel.replace(/\s*\(.*\)\s*/g, '')) || rawModel;
  const city = normalizeCity(raw.city);

  const photoItems = (Array.isArray(raw.photos) ? raw.photos : [])
    .map((p: any) => (typeof p === 'string' ? { url: p } : p))
    .filter((p: any) => p?.url);
  photoItems.sort(
    (a: any, b: any) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0) || (a.order || 0) - (b.order || 0)
  );
  const photos: string[] = photoItems.map((p: any) => p.url);

  const boosted = raw.isBoostEnabled !== false;
  const oldPrice = boosted && raw.oldPriceUsd > raw.priceUsd ? Number(raw.oldPriceUsd) : null;
  const badgeKey = boosted && raw.badge ? raw.badge : raw.isHot ? 'HOT_DEAL' : null;

  let status: CarCard['status'] = 'AVAILABLE';
  if (raw.status === 'SOLD' || raw.status === 'ARCHIVED') status = 'SOLD';
  else if (raw.status === 'RESERVED') status = 'RESERVED';

  return {
    id: raw.id,
    slug: raw.slug || raw.id,
    title: displayTitle(raw.title, brand, rawModel),
    brand,
    brandSlug: slugify(brand),
    model,
    modelSlug: slugify(model),
    year: Number(raw.year) || 0,
    priceUsd: Number(raw.priceUsd) || 0,
    priceUah: Number(raw.priceUah) || 0,
    oldPriceUsd: oldPrice,
    mileage: Number(raw.mileage) || 0,
    bodyType: normalizeBodyType(raw.bodyType),
    fuelType: normalizeFuelType(raw.fuelType),
    engineVolume: String(raw.engineVolume ?? ''),
    enginePower: Number(raw.enginePower) || null,
    gearbox: normalizeGearbox(raw.gearbox),
    driveType: driveLabel(normalizeDriveType(raw.driveType)),
    color: String(raw.color || ''),
    city,
    citySlug: citySlugOf(city),
    fromUsa: raw.fromUsa ?? cleanCountry(raw.originCountry) === 'США',
    hasAccident: Boolean(raw.hasAccident),
    isCustomsCleared: raw.isCustomsCleared !== false,
    badge: badgeKey ? BADGES[badgeKey] || badgeKey : null,
    status,
    photos: photos.slice(0, 5),
    photosCount: raw.photosCount ?? photos.length,
    createdAt: String(raw.createdAt || ''),
  };
}

export const carHref = (car: { slug?: string; id: string }) => `/cars/${car.slug || car.id}`;

// ------------------------------------------------------------------ фільтри

export interface CarFilters {
  search?: string;
  brand?: string;
  model?: string;
  priceFrom?: number;
  priceTo?: number;
  yearFrom?: number;
  yearTo?: number;
  mileageTo?: number;
  bodyType?: string;
  fuelType?: string;
  gearbox?: string;
  driveType?: string;
  city?: string;
  origin?: 'usa';
  noAccident?: boolean;
  sold?: boolean;
  sort?: SortKey;
  page?: number;
}

export const SORTS = {
  newest: 'Спочатку нові',
  price_asc: 'Спочатку дешевші',
  price_desc: 'Спочатку дорожчі',
  year_desc: 'Новіші за роком',
  mileage_asc: 'З меншим пробігом',
} as const;
export type SortKey = keyof typeof SORTS;

type Params = Record<string, string | string[] | undefined>;

export function parseFilters(params: Params): CarFilters {
  const get = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 100) || undefined;
  };
  const num = (key: string) => {
    const n = Number(get(key));
    return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
  };

  const legacySort: Record<string, SortKey> = { cheapest: 'price_asc', most_expensive: 'price_desc' };
  const rawSort = get('sort') || '';
  const sort = legacySort[rawSort] || (rawSort in SORTS ? (rawSort as SortKey) : undefined);
  const city = get('city');

  return {
    search: get('search'),
    brand: get('brand') && slugify(get('brand')!.replace(/^brand_/, '')),
    model: get('model') && slugify(get('model')!),
    priceFrom: num('priceFrom'),
    priceTo: num('priceTo'),
    yearFrom: num('yearFrom'),
    yearTo: num('yearTo'),
    mileageTo: num('mileageTo'),
    bodyType: normalizeBodyType(get('bodyType')) || undefined,
    fuelType: normalizeFuelType(get('fuelType')) || undefined,
    gearbox: normalizeGearbox(get('gearbox')) || undefined,
    driveType: driveLabel(normalizeDriveType(get('driveType'))) || undefined,
    city: city && citySlugOf(normalizeCity(city)),
    origin: get('origin') === 'usa' ? 'usa' : undefined,
    noAccident: get('noAccident') === '1' || undefined,
    sold: get('status') === 'SOLD' || undefined,
    sort: sort === 'newest' ? undefined : sort,
    page: num('page'),
  };
}

export function filtersToQuery(filters: CarFilters): string {
  const q = new URLSearchParams();
  const { sold, noAccident, page, sort, ...rest } = filters;
  for (const [key, value] of Object.entries(rest)) {
    if (value) q.set(key, String(value));
  }
  if (noAccident) q.set('noAccident', '1');
  if (sold) q.set('status', 'SOLD');
  if (sort && sort !== 'newest') q.set('sort', sort);
  if (page && page > 1) q.set('page', String(page));
  return q.toString();
}

export const catalogHref = (filters: CarFilters) => {
  const q = filtersToQuery(filters);
  return q ? `/cars?${q}` : '/cars';
};

/** Скільки умов задав відвідувач (без сортування, сторінки та вкладки «Продані»). */
export function countFilters(filters: CarFilters): number {
  const { sort, page, sold, ...rest } = filters;
  return Object.values(rest).filter(Boolean).length;
}

/** Як марки й моделі пишуть кирилицею. */
const ALIASES: Record<string, string> = {
  бмв: 'bmw', мерседес: 'mercedes', мерс: 'mercedes', ауді: 'audi', ауди: 'audi', фольксваген: 'volkswagen',
  вольксваген: 'volkswagen', vw: 'volkswagen', тойота: 'toyota', лексус: 'lexus', шкода: 'skoda', мазда: 'mazda',
  тесла: 'tesla', хюндай: 'hyundai', хундай: 'hyundai', хендай: 'hyundai', порше: 'porsche', форд: 'ford',
  хонда: 'honda', ніссан: 'nissan', нісан: 'nissan', ниссан: 'nissan', рено: 'renault', пежо: 'peugeot',
  кіа: 'kia', киа: 'kia', вольво: 'volvo', ленд: 'land', рендж: 'range', ровер: 'rover', опель: 'opel',
  міні: 'mini', шевроле: 'chevrolet', мітсубісі: 'mitsubishi', субару: 'subaru', сузукі: 'suzuki', джип: 'jeep',
  серія: 'series', серії: 'series', серия: 'series', клас: 'class', пассат: 'passat', пасат: 'passat',
  гольф: 'golf', тігуан: 'tiguan', октавія: 'octavia', октавия: 'octavia', камрі: 'camry', авенсіс: 'avensis',
  астра: 'astra', кашкай: 'qashqai', патрол: 'patrol', туран: 'touran', трафік: 'trafic', спортейдж: 'sportage',
  туксон: 'tucson', цивік: 'civic', сівік: 'civic',
};

function searchText(car: CarCard): string {
  return [
    car.title, car.brand, car.model, car.year, car.city, bodyLabel(car.bodyType), car.bodyType, car.fuelType,
    car.gearbox, `${car.driveType} привід`, car.color, car.fromUsa ? 'сша usa' : '',
  ]
    .join(' ')
    .toLowerCase()
    .normalize('NFD')
    // Прибираємо лише діакритику латиниці («Škoda»), щоб не зіпсувати «й» та «ї».
    .replace(/([a-z])[̀-ͯ]+/g, '$1')
    .normalize('NFC');
}

function matchesSearch(car: CarCard, query: string): boolean {
  const text = searchText(car);
  return query
    .toLowerCase()
    .normalize('NFC')
    .replace(/(\d)[\s-]*(серія|серії|серия|series)/g, '$1 series')
    .split(/[\s,]+/)
    .filter(Boolean)
    .every((token) => {
      const term = ALIASES[token] || token;
      return term.length < 3 ? new RegExp(`(^|[\\s(-])${escapeRe(term)}`).test(text) : text.includes(term);
    });
}

export function filterCars<T extends CarCard>(cars: T[], f: CarFilters): T[] {
  return cars.filter(
    (c) =>
      (f.sold ? c.status === 'SOLD' : c.status !== 'SOLD') &&
      (!f.brand || c.brandSlug === f.brand) &&
      (!f.model || c.modelSlug === f.model) &&
      (!f.priceFrom || c.priceUsd >= f.priceFrom) &&
      (!f.priceTo || c.priceUsd <= f.priceTo) &&
      (!f.yearFrom || c.year >= f.yearFrom) &&
      (!f.yearTo || c.year <= f.yearTo) &&
      (!f.mileageTo || c.mileage <= f.mileageTo) &&
      (!f.bodyType || c.bodyType === f.bodyType) &&
      (!f.fuelType || c.fuelType === f.fuelType) &&
      (!f.gearbox || c.gearbox === f.gearbox) &&
      (!f.driveType || c.driveType === f.driveType) &&
      (!f.city || c.citySlug === f.city) &&
      (!f.origin || c.fromUsa) &&
      (!f.noAccident || !c.hasAccident) &&
      (!f.search || matchesSearch(c, f.search))
  );
}

export function sortCars<T extends CarCard>(cars: T[], sort: SortKey = 'newest'): T[] {
  const by: Record<SortKey, (a: T, b: T) => number> = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    price_asc: (a, b) => a.priceUsd - b.priceUsd,
    price_desc: (a, b) => b.priceUsd - a.priceUsd,
    year_desc: (a, b) => b.year - a.year,
    mileage_asc: (a, b) => a.mileage - b.mileage,
  };
  return [...cars].sort(by[sort]);
}

// ------------------------------------------------------------------ фасети

export interface Facet {
  value: string;
  label: string;
  count: number;
}

export interface Facets {
  brands: Facet[];
  models: Record<string, Facet[]>;
  cities: Facet[];
  bodyTypes: Facet[];
  fuelTypes: Facet[];
  gearboxes: Facet[];
  driveTypes: Facet[];
}

function tally(cars: CarCard[], value: (c: CarCard) => string, label: (c: CarCard) => string): Facet[] {
  const map = new Map<string, Facet>();
  for (const car of cars) {
    const key = value(car);
    if (!key) continue;
    const item = map.get(key);
    if (item) item.count += 1;
    else map.set(key, { value: key, label: label(car), count: 1 });
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'uk'));
}

export function buildFacets(cars: CarCard[]): Facets {
  const brands = tally(cars, (c) => c.brandSlug, (c) => c.brand);
  const models: Facets['models'] = {};
  for (const brand of brands) {
    models[brand.value] = tally(
      cars.filter((c) => c.brandSlug === brand.value),
      (c) => c.modelSlug,
      (c) => c.model
    );
  }
  return {
    brands,
    models,
    cities: tally(cars, (c) => c.citySlug, (c) => c.city),
    bodyTypes: tally(cars, (c) => c.bodyType, (c) => bodyLabel(c.bodyType)),
    fuelTypes: tally(cars, (c) => c.fuelType, (c) => c.fuelType),
    gearboxes: tally(cars, (c) => c.gearbox, (c) => c.gearbox),
    driveTypes: tally(cars, (c) => c.driveType, (c) => c.driveType),
  };
}

/**
 * Фасети для поточних умов. Кожна група рахується без власного фільтра: обравши «BMW», відвідувач
 * і далі бачить, скільки є Audi, а «Дизель» показує лише кількість дизельних BMW.
 */
export function facetsFor(cars: CarCard[], f: CarFilters): Facets {
  const without = (patch: Partial<CarFilters>) => buildFacets(filterCars(cars, { ...f, ...patch }));
  return {
    brands: without({ brand: undefined, model: undefined }).brands,
    models: without({ model: undefined }).models,
    cities: without({ city: undefined }).cities,
    bodyTypes: without({ bodyType: undefined }).bodyTypes,
    fuelTypes: without({ fuelType: undefined }).fuelTypes,
    gearboxes: without({ gearbox: undefined }).gearboxes,
    driveTypes: without({ driveType: undefined }).driveTypes,
  };
}

// ------------------------------------------------------------------ цінові сторінки

export const PRICE_STEPS = [5000, 7000, 10000, 15000, 20000];
export const priceSlug = (max: number) => `do-${max}`;

export const bodyTypeBySlug = (slug: string) =>
  Object.keys(BODY_TYPES).find((key) => BODY_TYPES[key].slug === slug);
