'use client';

import { createContext, useContext } from 'react';
import { api } from '@/lib/api';
import type { CarCard } from '@/lib/catalog';
import { useSavedCars } from './useSavedCars';

interface FavoritesContextType {
  favorites: CarCard[];
  favoritesCount: number;
  isFavorite: (carId: string) => boolean;
  toggleFavorite: (car: CarCard) => Promise<boolean>;
  isLoading: boolean;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const { cars, isLoading, has, toggleCar } = useSavedCars({
    storageKey: 'godcar_favorites',
    list: api.getFavorites,
    toggle: api.toggleFavorite,
  });

  return (
    <FavoritesContext.Provider
      value={{ favorites: cars, favoritesCount: cars.length, isFavorite: has, toggleFavorite: toggleCar, isLoading }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error('useFavorites must be used within a FavoritesProvider');
  return context;
}
