'use client';

import Link from 'next/link';
import { Plus, X } from 'lucide-react';
import { CarImage } from '@/components/common/CarImage';
import { MAX_COMPARE, useComparison } from '@/context/ComparisonContext';
import { type CarCard, bodyLabel, carHref, engineLabel, formatKm, formatUah, formatUsd } from '@/lib/catalog';

/** `best` позначає найвигідніше значення, якщо воно одне. */
const ROWS: { label: string; value: (c: CarCard) => string; best?: (cars: CarCard[]) => number }[] = [
  { label: 'Ціна', value: (c) => formatUsd(c.priceUsd), best: (cars) => Math.min(...cars.map((c) => c.priceUsd)) },
  { label: 'У гривнях', value: (c) => (c.priceUah ? formatUah(c.priceUah) : '') },
  { label: 'Рік', value: (c) => String(c.year || ''), best: (cars) => Math.max(...cars.map((c) => c.year)) },
  { label: 'Пробіг', value: (c) => (c.mileage ? formatKm(c.mileage) : ''), best: (cars) => Math.min(...cars.map((c) => c.mileage)) },
  { label: 'Двигун', value: (c) => [engineLabel(c), c.enginePower && `${c.enginePower} к.с.`].filter(Boolean).join(', ') },
  { label: 'Коробка', value: (c) => c.gearbox },
  { label: 'Привід', value: (c) => c.driveType },
  { label: 'Кузов', value: (c) => bodyLabel(c.bodyType) },
  { label: 'ДТП', value: (c) => (c.hasAccident ? 'Було, деталі в оголошенні' : 'Продавець не заявляв') },
  { label: 'Розмитнення', value: (c) => (c.isCustomsCleared ? 'Розмитнене' : 'Не розмитнене') },
  { label: 'Місто', value: (c) => c.city },
];

const numberOf: Record<string, (c: CarCard) => number> = {
  Ціна: (c) => c.priceUsd,
  Рік: (c) => c.year,
  Пробіг: (c) => c.mileage,
};

export function CompareTable() {
  const { compareCars: cars, toggleCompare, clearCompare, isLoading } = useComparison();

  if (isLoading && !cars.length) return <p className="mt-6 text-lg text-slate-600">Завантажуємо…</p>;

  if (!cars.length) {
    return (
      <div className="mt-4 max-w-xl">
        <p className="text-lg leading-relaxed text-slate-700">
          Натисніть на терези біля авто, і воно зʼявиться тут. Поруч можна поставити до {MAX_COMPARE} машин.
        </p>
        <Link href="/cars" className="btn-primary mt-6">Відкрити каталог</Link>
      </div>
    );
  }

  return (
    <>
      <button type="button" onClick={clearCompare} className="link mt-2 min-h-11">Очистити список</button>
      <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="w-full border-collapse text-left" style={{ minWidth: `${7 + cars.length * 11}rem` }}>
          <thead>
            <tr>
              <td className="w-28 sm:w-44" />
              {cars.map((car) => (
                <th key={car.id} scope="col" className="pb-5 pr-4 align-top font-normal">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-slate-100">
                    <CarImage src={car.photos[0]} alt="" fill sizes="(min-width: 1024px) 360px, 50vw" className="object-cover" />
                    <button type="button" onClick={() => toggleCompare(car)} aria-label={`Прибрати з порівняння: ${car.title}`} className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 hover:text-godcar-blue">
                      <X className="h-5 w-5" aria-hidden />
                    </button>
                  </div>
                  <Link href={carHref(car)} className="mt-3 block font-semibold leading-snug hover:text-godcar-blue sm:text-lg">{car.title}, {car.year}</Link>
                  {car.status !== 'AVAILABLE' && <span className="text-[0.9375rem] font-medium text-amber-800">{car.status === 'SOLD' ? 'Продано' : 'Заброньовано'}</span>}
                </th>
              ))}
              {cars.length < MAX_COMPARE && (
                <td className="hidden w-64 pb-5 align-top lg:table-cell">
                  <Link href="/cars" className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-slate-400 font-medium text-slate-700 hover:border-godcar-blue hover:text-godcar-blue">
                    <Plus className="h-6 w-6" aria-hidden />
                    Додати авто
                  </Link>
                </td>
              )}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => {
              const best = cars.length > 1 && row.best ? row.best(cars) : null;
              const winners = best === null ? [] : cars.filter((c) => numberOf[row.label](c) === best);
              return (
                <tr key={row.label} className="border-t border-slate-200">
                  <th scope="row" className="sticky left-0 bg-white py-3 pr-3 align-top text-[0.9375rem] font-normal text-slate-600">{row.label}</th>
                  {cars.map((car) => (
                    <td key={car.id} className={`py-3 pr-4 align-top ${winners.length === 1 && winners[0] === car ? 'font-bold text-emerald-800' : 'font-medium'}`}>
                      {row.value(car) || 'Не вказано'}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
