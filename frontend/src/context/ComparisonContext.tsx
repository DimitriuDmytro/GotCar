'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useAuth } from './AuthContext';

interface ComparisonContextType {
  compareCars: any[];
  toggleCompare: (car: any) => Promise<boolean>;
  removeFromCompare: (carId: string) => Promise<void>;
  isInCompare: (carId: string) => boolean;
  clearCompare: () => Promise<void>;
}

const ComparisonContext = createContext<ComparisonContextType | undefined>(undefined);

export function ComparisonProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [compareCars, setCompareCars] = useState<any[]>([]);

  useEffect(() => {
    const loadComparisons = async () => {
      if (user) {
        try {
          const res = await api.getComparisons();
          if (res.success) {
            setCompareCars(res.items || []);
          }
        } catch (e) {
          // ignore
        }
      } else {
        const local = localStorage.getItem('godcar_compare');
        if (local) {
          try {
            const parsed = JSON.parse(local);
            if (Array.isArray(parsed)) {
              setCompareCars(parsed.filter((c: any) => c && typeof c === 'object' && c.id));
            }
          } catch (e) {}
        }
      }
    };
    loadComparisons();
  }, [user]);

  const toggleCompare = async (car: any): Promise<boolean> => {
    if (!car || !car.id) return false;
    const exists = compareCars.some((c) => c && c.id === car.id);

    if (exists) {
      const filtered = compareCars.filter((c) => c.id !== car.id);
      setCompareCars(filtered);
      if (user) {
        await api.toggleComparison(car.id);
      } else {
        localStorage.setItem('godcar_compare', JSON.stringify(filtered));
      }
      return false;
    } else {
      if (compareCars.length >= 3) {
        alert('Можна порівнювати максимум 3 автомобілі одночасно.');
        return false;
      }
      const updated = [...compareCars, car];
      setCompareCars(updated);
      if (user) {
        await api.toggleComparison(car.id);
      } else {
        localStorage.setItem('godcar_compare', JSON.stringify(updated));
      }
      return true;
    }
  };

  const removeFromCompare = async (carId: string) => {
    const filtered = compareCars.filter((c) => c.id !== carId);
    setCompareCars(filtered);
    if (user) {
      await api.toggleComparison(carId);
    } else {
      localStorage.setItem('godcar_compare', JSON.stringify(filtered));
    }
  };

  const clearCompare = async () => {
    setCompareCars([]);
    if (user) {
      await api.clearComparisons();
    } else {
      localStorage.removeItem('godcar_compare');
    }
  };

  const isInCompare = (carId: string) => {
    if (!carId) return false;
    return compareCars.some((c) => c && c.id === carId);
  };

  return (
    <ComparisonContext.Provider
      value={{
        compareCars,
        toggleCompare,
        removeFromCompare,
        isInCompare,
        clearCompare,
      }}
    >
      {children}
    </ComparisonContext.Provider>
  );
}

export function useComparison() {
  const context = useContext(ComparisonContext);
  if (!context) {
    throw new Error('useComparison must be used within a ComparisonProvider');
  }
  return context;
}
