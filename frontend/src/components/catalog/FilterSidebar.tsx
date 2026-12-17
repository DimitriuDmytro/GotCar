'use client';

import { useOptimistic, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { type CarFilters, type Facets, catalogHref } from '@/lib/catalog';
import { FilterFields } from './FilterFields';

/** Фільтри для великого екрана: застосовуються одразу після вибору. */
export function FilterSidebar({ filters, facets }: { filters: CarFilters; facets: Facets }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useOptimistic(filters);

  return (
    <div aria-busy={pending} className={pending ? 'opacity-70 transition-opacity delay-150' : ''}>
      <FilterFields
        value={value}
        facets={facets}
        onChange={(next) =>
          startTransition(() => {
            setValue(next);
            router.push(catalogHref(next), { scroll: false });
          })
        }
      />
    </div>
  );
}