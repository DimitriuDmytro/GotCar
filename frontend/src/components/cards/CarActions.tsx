'use client';

import { Heart, Scale } from 'lucide-react';
import { useFavorites } from '@/context/FavoritesContext';
import { useComparison } from '@/context/ComparisonContext';
import type { CarCard } from '@/lib/catalog';

const round =
  'flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-godcar-midnight shadow-premium transition-colors hover:text-godcar-blue';

export function FavoriteButton({ car, withLabel = false }: { car: CarCard; withLabel?: boolean }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const active = isFavorite(car.id);
  return (
    <button
      type="button"
      onClick={() => toggleFavorite(car)}
      aria-pressed={active}
      aria-label={withLabel ? undefined : `${active ? 'Прибрати з обраного' : 'Додати в обране'}: ${car.title}`}
      className={withLabel ? 'btn-secondary flex-1 px-3' : round}
    >
      <Heart className={`h-5 w-5 ${active ? 'fill-rose-600 text-rose-600' : ''}`} aria-hidden />
      {withLabel && (active ? 'В обраному' : 'В обране')}
    </button>
  );
}

export function CompareButton({ car, withLabel = false }: { car: CarCard; withLabel?: boolean }) {
  const { isInCompare, toggleCompare } = useComparison();
  const active = isInCompare(car.id);
  return (
    <button
      type="button"
      onClick={() => toggleCompare(car)}
      aria-pressed={active}
      aria-label={withLabel ? undefined : `${active ? 'Прибрати з порівняння' : 'Додати до порівняння'}: ${car.title}`}
      className={withLabel ? 'btn-secondary flex-1 px-3' : round}
    >
      <Scale className={`h-5 w-5 ${active ? 'text-godcar-blue' : ''}`} aria-hidden />
      {withLabel && (active ? 'У порівнянні' : 'Порівняти')}
    </button>
  );
}