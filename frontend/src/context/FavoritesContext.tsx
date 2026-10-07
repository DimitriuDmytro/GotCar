'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useAuth } from './AuthContext';

interface FavoritesContextType {
  favorites: any[];
  favoritesCount: number;
  isFavorite: (carId: string) => boolean;
  toggleFavorite: (car: any) => Promise<boolean>;
  removeFromFavorites: (carId: string) => Promise<void>;
  isLoading: boolean;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load favorites on mount or user change
  useEffect(() => {
    let isMounted = true;

    async function load() {
      setIsLoading(true);

      // 1. Read from localStorage first for instant display
      let localItems: any[] = [];
      try {
        const stored = localStorage.getItem('godcar_favorites');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && isMounted) {
            localItems = parsed.filter((item: any) => item && typeof item === 'object' && item.id);
            setFavorites(localItems);
          }
        }
      } catch (e) {
        // ignore JSON parse error
      }

      // 2. If authenticated, sync with Supabase backend
      if (user) {
        try {
          const res = await api.getFavorites();
          if (res.success && Array.isArray(res.items) && isMounted) {
            const serverItems = res.items.filter((item: any) => item && typeof item === 'object' && item.id);

            // Merge any local guest favorites into server if they don't exist yet
            if (localItems.length > 0) {
              const serverIds = new Set(serverItems.map((c: any) => c.id));
              const missingLocals = localItems.filter((c: any) => !serverIds.has(c.id));

              for (const missing of missingLocals) {
                try {
                  await api.toggleFavorite(missing.id);
                  serverItems.push(missing);
                } catch {}
              }
            }

            setFavorites(serverItems);
            try {
              localStorage.setItem('godcar_favorites', JSON.stringify(serverItems));
            } catch {}
          }
        } catch (e) {
          // ignore network error
        }
      }

      if (isMounted) setIsLoading(false);
    }

    load();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const isFavorite = useCallback(
    (carId: string): boolean => {
      if (!carId) return false;
      return favorites.some((item) => item && typeof item === 'object' && (item.id === carId || item.slug === carId));
    },
    [favorites]
  );

  const toggleFavorite = async (car: any): Promise<boolean> => {
    if (!car || !car.id) return false;

    const alreadyFav = favorites.some((item) => item && typeof item === 'object' && item.id === car.id);

    let updated: any[];
    let newStatus: boolean;

    if (alreadyFav) {
      // Remove from favorites
      updated = favorites.filter((item) => item.id !== car.id);
      newStatus = false;
    } else {
      // Add to favorites (sanitize car object for storage)
      const cleanCar = {
        id: car.id,
        slug: car.slug,
        title: car.title,
        brand: car.brand,
        model: car.model,
        year: car.year,
        priceUsd: car.priceUsd,
        priceUah: car.priceUah,
        mileage: car.mileage,
        bodyType: car.bodyType,
        fuelType: car.fuelType,
        engineVolume: car.engineVolume,
        gearbox: car.gearbox,
        driveType: car.driveType,
        city: car.city,
        vinVerified: car.vinVerified,
        photos: car.photos,
        viewsCount: car.viewsCount,
        viewersNow: car.viewersNow,
        status: car.status,
        badge: car.badge,
        isHot: car.isHot,
        isFeatured: car.isFeatured,
        oldPriceUsd: car.oldPriceUsd,
      };
      updated = [cleanCar, ...favorites];
      newStatus = true;
    }

    setFavorites(updated);
    try {
      localStorage.setItem('godcar_favorites', JSON.stringify(updated));
    } catch {}

    // If authenticated, sync with Supabase API
    if (user) {
      try {
        await api.toggleFavorite(car.id);
      } catch (err) {
        console.error('Failed to sync favorite with server:', err);
      }
    }

    return newStatus;
  };

  const removeFromFavorites = async (carId: string) => {
    if (!carId) return;
    const updated = favorites.filter((item) => item.id !== carId);
    setFavorites(updated);
    try {
      localStorage.setItem('godcar_favorites', JSON.stringify(updated));
    } catch {}

    if (user) {
      try {
        await api.toggleFavorite(carId);
      } catch (err) {
        console.error('Failed to remove favorite from server:', err);
      }
    }
  };

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        favoritesCount: favorites.length,
        isFavorite,
        toggleFavorite,
        removeFromFavorites,
        isLoading,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
}
