import type { Metadata } from 'next';
import Link from 'next/link';
import { VehicleCard } from '@/components/cards/VehicleCard';
import { getCarsInStock } from '@/lib/cars';
import { type CarCard, sortCars } from '@/lib/catalog';

export const metadata: Metadata = { title: 'Сторінку не знайдено', robots: { index: false } };

export default async function NotFound() {
  let cars: CarCard[] = [];
  try {
    cars = sortCars(await getCarsInStock()).slice(0, 4);
  } catch {}

  return (
    <div className="page py-12 sm:py-16">
      <h1 className="h-page">Такої сторінки немає</h1>
      <p className="mt-3 max-w-xl text-lg leading-relaxed text-slate-700">
        Можливо, авто вже зняли з продажу або в адресі помилка.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/cars" className="btn-primary">Відкрити каталог</Link>
        <Link href="/" className="btn-secondary">На головну</Link>
      </div>
      {cars.length > 0 && (
        <section className="mt-14">
          <h2 className="h-section">Нові авто</h2>
          <div className="mt-6 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {cars.map((car) => <VehicleCard key={car.id} car={car} />)}
          </div>
        </section>
      )}
    </div>
  );
}
