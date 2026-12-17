'use client';

import Link from 'next/link';
import { VehicleCard } from '@/components/cards/VehicleCard';
import { useAuth } from '@/context/AuthContext';
import { useFavorites } from '@/context/FavoritesContext';

export function FavoritesList() {
  const { user, openAuthModal } = useAuth();
  const { favorites, isLoading } = useFavorites();

  if (isLoading && !favorites.length) return <p className="mt-6 text-lg text-slate-600">Завантажуємо…</p>;

  if (!favorites.length) {
    return (
      <div className="mt-4 max-w-xl">
        <p className="text-lg leading-relaxed text-slate-700">
          Тут поки порожньо. Натисніть на сердечко біля авто, щоб не шукати його вдруге.
        </p>
        <Link href="/cars" className="btn-primary mt-6">Відкрити каталог</Link>
      </div>
    );
  }

  return (
    <>
      {!user && (
        <p className="mt-3 text-slate-700">
          Список зберігається лише в цьому браузері.{' '}
          <button type="button" onClick={openAuthModal} className="link py-1">Увійдіть</button>, щоб бачити його з будь-якого пристрою.
        </p>
      )}
      <div className="mt-7 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {favorites.map((car, i) => <VehicleCard key={car.id} car={car} priority={i < 3} headingLevel="h2" />)}
      </div>
    </>
  );
}
