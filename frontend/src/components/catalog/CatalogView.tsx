import Link from 'next/link';
import { X } from 'lucide-react';
import { VehicleCard } from '@/components/cards/VehicleCard';
import { Breadcrumbs, type Crumb } from '@/components/common/Breadcrumbs';
import { ContactButton } from '@/components/common/ContactButton';
import { getAllCars } from '@/lib/cars';
import {
  type CarFilters,
  bodyLabel,
  catalogHref,
  countFilters,
  facetsFor,
  filterCars,
  filtersToQuery,
  sortCars,
} from '@/lib/catalog';
import { CatalogToolbar } from './CatalogToolbar';
import { FilterSidebar } from './FilterSidebar';
import { SaveSearchButton } from './SaveSearchButton';

export const PAGE_SIZE = 24;

interface Props {
  title: string;
  intro?: string;
  filters: CarFilters;
  crumbs: Crumb[];
  /** Посилання на суміжні сторінки: моделі марки, інші міста тощо. */
  related?: { title: string; links: { label: string; href: string; count: number }[] };
}

const usd = (n: number) => `$${n.toLocaleString('uk-UA')}`;

export async function CatalogView({ title, intro, filters, crumbs, related }: Props) {
  const all = await getAllCars();
  const found = sortCars(filterCars(all, filters), filters.sort);
  const facets = facetsFor(all, filters);
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(filters.page || 1, pages);
  const shown = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const otherTab = filterCars(all, { ...filters, sold: !filters.sold || undefined }).length;

  const brandLabel = facets.brands.find((b) => b.value === filters.brand)?.label || filters.brand;
  const modelLabel =
    (filters.brand && facets.models[filters.brand]?.find((m) => m.value === filters.model)?.label) || filters.model;
  const cityLabel = facets.cities.find((c) => c.value === filters.city)?.label || filters.city;

  const chips = (
    [
      [filters.search, `«${filters.search}»`, { search: undefined }],
      [filters.brand, brandLabel, { brand: undefined, model: undefined }],
      [filters.model, modelLabel, { model: undefined }],
      [filters.priceFrom, `від ${usd(filters.priceFrom || 0)}`, { priceFrom: undefined }],
      [filters.priceTo, `до ${usd(filters.priceTo || 0)}`, { priceTo: undefined }],
      [filters.yearFrom, `від ${filters.yearFrom} року`, { yearFrom: undefined }],
      [filters.yearTo, `до ${filters.yearTo} року`, { yearTo: undefined }],
      [filters.mileageTo, `до ${(filters.mileageTo || 0) / 1000} тис. км`, { mileageTo: undefined }],
      [filters.bodyType, bodyLabel(filters.bodyType || ''), { bodyType: undefined }],
      [filters.fuelType, filters.fuelType, { fuelType: undefined }],
      [filters.gearbox, filters.gearbox, { gearbox: undefined }],
      [filters.driveType, `${filters.driveType} привід`, { driveType: undefined }],
      [filters.city, cityLabel, { city: undefined }],
      [filters.origin, 'Зі США', { origin: undefined }],
      [filters.noAccident, 'Без заявлених ДТП', { noAccident: undefined }],
    ] as [unknown, string, Partial<CarFilters>][]
  ).filter(([active]) => active);

  const wish = chips.map(([, label]) => label).join(', ');
  const request = `Вітаю! Шукаю авто${wish ? `: ${wish}` : ''}. Допоможіть підібрати.`;
  const reset = catalogHref({ sort: filters.sort, sold: filters.sold });

  return (
    <div className="page pb-16 pt-4">
      <Breadcrumbs items={crumbs} />
      <h1 className="h-page mt-3">{title}</h1>
      {intro && <p className="mt-3 max-w-3xl text-lg leading-relaxed text-slate-700">{intro}</p>}

      {related && related.links.length > 1 && (
        <nav aria-label={related.title} className="mt-5 flex flex-wrap gap-2">
          {related.links.map((l) => (
            <Link key={l.href} href={l.href} className="chip">
              {l.label} <span className="text-slate-500">{l.count}</span>
            </Link>
          ))}
        </nav>
      )}

      <div className="mt-5 grid gap-8 lg:grid-cols-[17rem_1fr]">
        <aside aria-label="Фільтри" className="hidden lg:block">
          <FilterSidebar filters={filters} facets={facets} />
        </aside>

        <div className="min-w-0">
          <CatalogToolbar filters={filters} facets={facets} count={found.length} />

          <div className="mb-5 mt-1 flex flex-wrap items-center gap-2">
            <p className="mr-auto text-slate-700" aria-live="polite">
              {filters.sold ? 'Продано' : 'У продажу'}: <strong className="text-godcar-midnight">{found.length}</strong> авто
            </p>
            {(filters.sold || otherTab > 0) && (
              <Link href={catalogHref({ ...filters, page: undefined, sold: !filters.sold || undefined })} className="link py-2">
                {filters.sold ? 'Дивитися авто у продажу' : `Вже продані (${otherTab})`}
              </Link>
            )}
          </div>

          {chips.length > 0 && (
            <div className="mb-6 flex flex-wrap gap-2">
              {chips.map(([, label, patch]) => (
                <Link
                  key={label}
                  href={catalogHref({ ...filters, page: undefined, ...patch })}
                  scroll={false}
                  aria-label={`Прибрати умову: ${label}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-godcar-blue-light px-3.5 text-[0.9375rem] font-medium text-godcar-midnight hover:bg-[#D9E7FF]"
                >
                  {label}
                  <X className="h-4 w-4 text-slate-600" aria-hidden />
                </Link>
              ))}
              {countFilters(filters) > 1 && (
                <Link href={reset} scroll={false} className="inline-flex min-h-10 items-center px-2 font-medium text-godcar-blue hover:underline">
                  Скинути все
                </Link>
              )}
              <SaveSearchButton name={wish || title} query={filtersToQuery({ ...filters, page: undefined })} />
            </div>
          )}

          {shown.length > 0 ? (
            <div className="grid gap-x-5 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((car, i) => (
                <VehicleCard key={car.id} car={car} priority={i < 2} headingLevel="h2" />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl bg-godcar-ice p-6 sm:p-10">
              <h2 className="h-section">Таких авто зараз немає</h2>
              <p className="mt-2 max-w-xl text-lg text-slate-700">
                Приберіть одну з умов або напишіть нам, що саме шукаєте. Ми скажемо, чи можемо знайти таке авто.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <ContactButton message={request}>Написати, що шукаю</ContactButton>
                {countFilters(filters) > 0 && <Link href={reset} className="btn-secondary">Скинути фільтри</Link>}
              </div>
            </div>
          )}

          {pages > 1 && (
            <nav aria-label="Сторінки каталогу" className="mt-12 flex flex-wrap items-center justify-center gap-2">
              {Array.from({ length: pages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2)
                .map((n, i, list) => (
                  <span key={n} className="flex items-center gap-2">
                    {i > 0 && n - list[i - 1] > 1 && <span className="px-1 text-slate-500">…</span>}
                    <Link
                      href={catalogHref({ ...filters, page: n })}
                      aria-current={n === page ? 'page' : undefined}
                      aria-label={`Сторінка ${n}`}
                      className={`flex h-12 min-w-12 items-center justify-center rounded-2xl border px-3 font-semibold ${
                        n === page
                          ? 'border-godcar-blue bg-godcar-blue text-white'
                          : 'border-slate-300 hover:border-godcar-blue hover:text-godcar-blue'
                      }`}
                    >
                      {n}
                    </Link>
                  </span>
                ))}
            </nav>
          )}

          {shown.length > 0 && !filters.sold && (
            <div className="mt-14 flex flex-col gap-5 rounded-3xl bg-godcar-ice p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div>
                <h2 className="text-xl font-bold">Не знайшли своє авто?</h2>
                <p className="mt-1 max-w-lg text-slate-700">
                  Напишіть бюджет і побажання, а менеджер підкаже, що вам підійде.
                </p>
              </div>
              <ContactButton message={request} className="btn-primary shrink-0">Написати менеджеру</ContactButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
