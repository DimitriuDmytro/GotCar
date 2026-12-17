'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { api } from '@/lib/api';
import { type CarCard, carHref, catalogHref, formatMileage, formatUsd } from '@/lib/catalog';
import { CarImage } from './CarImage';

/** Панель пошуку під шапкою: підказки з'являються під час введення. */
export function HeaderSearch({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<{ query: string; cars: CarCard[]; failed?: boolean } | null>(null);
  const term = query.trim();

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (term.length < 2) {
      setResult(null);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      api
        .searchCards(term)
        .then((res) => active && setResult({ query: term, cars: res.cars || [] }))
        .catch(() => active && setResult({ query: term, cars: [], failed: true }));
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [term]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(catalogHref({ search: term || undefined }));
    onClose();
  };

  return (
    <div className="absolute inset-x-0 top-full border-b border-slate-200 bg-white shadow-premium-hover">
      <div className="page py-4">
        <form onSubmit={submit} role="search" className="relative mx-auto flex max-w-2xl gap-2">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Марка, модель або рік"
            aria-label="Пошук авто"
            className="field pl-11"
          />
          <button type="button" onClick={onClose} aria-label="Закрити пошук" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-slate-600 hover:bg-slate-100">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </form>

        {result && (
          <div className="mx-auto mt-3 max-h-[60dvh] max-w-2xl overflow-y-auto" aria-live="polite">
            {result.failed ? (
              <p className="py-3 text-slate-700">Пошук зараз не відповідає. Спробуйте ще раз за хвилину.</p>
            ) : result.cars.length === 0 ? (
              <p className="py-3 text-slate-700">
                За запитом «{result.query}» авто немає.{' '}
                <Link href="/cars" onClick={onClose} className="link">Переглянути всі авто</Link>
              </p>
            ) : (
              <ul>
                {result.cars.map((car) => (
                  <li key={car.id}>
                    <Link href={carHref(car)} onClick={onClose} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-godcar-ice">
                      <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                        <CarImage src={car.photos[0]} alt="" fill sizes="80px" className="object-cover" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{car.title}, {car.year}</span>
                        <span className="text-[0.9375rem] text-slate-600">
                          {formatUsd(car.priceUsd)} · {formatMileage(car.mileage)} · {car.city}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}