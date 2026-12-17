'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import type { CarCard } from '@/lib/catalog';
import { useSavedCars } from './useSavedCars';

export const MAX_COMPARE = 3;

interface ComparisonContextType {
  compareCars: CarCard[];
  toggleCompare: (car: CarCard) => Promise<void>;
  isInCompare: (carId: string) => boolean;
  clearCompare: () => Promise<void>;
  isLoading: boolean;
}

const ComparisonContext = createContext<ComparisonContextType | undefined>(undefined);

export function ComparisonProvider({ children }: { children: React.ReactNode }) {
  const { cars, isLoading, has, toggleCar, commit, isGuest } = useSavedCars({
    storageKey: 'godcar_compare',
    list: api.getComparisons,
    toggle: api.toggleComparison,
    max: MAX_COMPARE,
  });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const toggleCompare = async (car: CarCard) => {
    const adding = !has(car.id);
    if (adding && cars.length >= MAX_COMPARE) {
      setNotice(`Порівняти можна до ${MAX_COMPARE} авто. Приберіть одне, щоб додати це.`);
      return;
    }
    setNotice(adding ? `Додано до порівняння: ${cars.length + 1} з ${MAX_COMPARE}` : null);
    await toggleCar(car);
  };

  const clearCompare = async () => {
    commit([]);
    if (!isGuest) await api.clearComparisons().catch(() => {});
  };

  return (
    <ComparisonContext.Provider value={{ compareCars: cars, toggleCompare, isInCompare: has, clearCompare, isLoading }}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 lg:bottom-6">
        {notice && (
          <div className="pointer-events-auto flex items-center gap-4 rounded-2xl bg-godcar-midnight py-2 pl-5 pr-2 text-white shadow-lg">
            <span>{notice}</span>
            <Link href="/compare" onClick={() => setNotice(null)} className="inline-flex min-h-11 shrink-0 items-center rounded-xl px-3 font-semibold text-blue-300 hover:bg-white/10">
              Порівняти
            </Link>
          </div>
        )}
      </div>
    </ComparisonContext.Provider>
  );
}

export function useComparison() {
  const context = useContext(ComparisonContext);
  if (!context) throw new Error('useComparison must be used within a ComparisonProvider');
  return context;
}
