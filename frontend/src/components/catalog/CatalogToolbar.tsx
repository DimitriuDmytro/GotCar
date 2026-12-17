'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, SlidersHorizontal } from 'lucide-react';
import { Dialog } from '@/components/common/Dialog';
import { api } from '@/lib/api';
import {
  type CarFilters,
  type Facets,
  SORTS,
  type SortKey,
  catalogHref,
  countFilters,
  filtersToQuery,
} from '@/lib/catalog';
import { FilterFields } from './FilterFields';

interface Props {
  filters: CarFilters;
  facets: Facets;
  count: number;
}

export function CatalogToolbar({ filters, facets, count }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState(filters.search || '');
  const [open, setOpen] = useState(false);
  const active = countFilters(filters);

  useEffect(() => setSearch(filters.search || ''), [filters.search]);

  return (
    <div className="sticky top-16 z-20 -mx-4 bg-white/95 px-4 py-3 sm:mx-0 sm:px-0">
      <div className="flex gap-2">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(catalogHref({ ...filters, search: search.trim() || undefined, page: undefined }));
          }}
          className="relative hidden flex-1 sm:block"
        >
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" aria-hidden />
          <input
            type="search"
            enterKeyHint="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Марка, модель або рік"
            aria-label="Пошук у каталозі"
            className="field pl-11"
          />
        </form>

        <button type="button" onClick={() => setOpen(true)} className="btn-secondary flex-1 whitespace-nowrap px-3 sm:flex-none sm:px-4 lg:hidden">
          <SlidersHorizontal className="h-5 w-5" aria-hidden />
          Фільтри{active > 0 && ` (${active})`}
        </button>

        <select
          aria-label="Сортування"
          value={filters.sort || 'newest'}
          onChange={(e) => router.push(catalogHref({ ...filters, sort: e.target.value as SortKey, page: undefined }), { scroll: false })}
          className="field w-0 flex-1 text-ellipsis font-medium sm:w-56 sm:flex-none"
        >
          {Object.entries(SORTS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {open && <FilterSheet filters={filters} facets={facets} count={count} onClose={() => setOpen(false)} />}
    </div>
  );
}

/** Фільтри на телефоні: спершу обираємо все потрібне, кнопка одразу показує, скільки авто знайдено. */
function FilterSheet({ filters, facets, count, onClose }: Props & { onClose: () => void }) {
  const router = useRouter();
  const [draft, setDraft] = useState(filters);
  const [live, setLive] = useState<{ count: number | null; facets: Facets }>({ count, facets });
  const query = filtersToQuery(draft);
  const initialQuery = filtersToQuery(filters);

  useEffect(() => {
    if (query === initialQuery) {
      setLive({ count, facets });
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      api
        .getFacets(query)
        .then((res) => active && setLive({ count: res.count, facets: res.facets }))
        .catch(() => active && setLive((current) => ({ ...current, count: null })));
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, initialQuery, count, facets]);

  const apply = () => {
    router.push(catalogHref(draft));
    onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Фільтри"
      size="sheet"
      footer={
        <div className="flex gap-2">
          {countFilters(draft) > 0 && (
            <button type="button" onClick={() => setDraft({ sort: filters.sort, sold: filters.sold })} className="btn-secondary px-4">
              Скинути
            </button>
          )}
          <button type="button" onClick={apply} className="btn-primary flex-1" aria-live="polite">
            {live.count === null
              ? 'Показати авто'
              : live.count === 0
                ? 'Немає таких авто'
                : `Показати ${live.count} авто`}
          </button>
        </div>
      }
    >
      <FilterFields value={draft} facets={live.facets} onChange={setDraft} />
    </Dialog>
  );
}