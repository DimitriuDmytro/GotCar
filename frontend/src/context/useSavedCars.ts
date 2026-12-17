import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { type CarCard, toCarCard } from '@/lib/catalog';
import { useAuth } from './AuthContext';

interface Options {
  /** Ключ у localStorage: там список живе, поки людина не увійшла. */
  storageKey: string;
  list: () => Promise<any>;
  toggle: (id: string) => Promise<any>;
  max?: number;
}

function readLocal(key: string): CarCard[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed.filter((c) => c?.id).map(toCarCard) : [];
  } catch {
    return [];
  }
}

function writeLocal(key: string, cars: CarCard[]) {
  try {
    if (cars.length) localStorage.setItem(key, JSON.stringify(cars));
    else localStorage.removeItem(key);
  } catch {}
}

/**
 * Список збережених авто (обране або порівняння). Гість тримає його у браузері, після входу список
 * переїжджає в кабінет. Ціни та статуси щоразу беремо свіжі, а не ті, що були в день додавання.
 */
export function useSavedCars({ storageKey, list, toggle, max = Infinity }: Options) {
  const { user, isLoading: authLoading } = useAuth();
  const userId = user?.id;
  const [cars, setCars] = useState<CarCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let active = true;

    (async () => {
      const local = readLocal(storageKey);
      if (local.length) setCars(local);
      try {
        if (userId) {
          const saved: CarCard[] = ((await list()).items || []).map(toCarCard);
          const guest = local.filter((c) => !saved.some((s) => s.id === c.id)).slice(0, Math.max(0, max - saved.length));
          for (const car of guest) await toggle(car.id);
          writeLocal(storageKey, []);
          if (active) setCars([...guest, ...saved]);
        } else if (local.length) {
          const fresh: CarCard[] = (await api.getCards(local.map((c) => c.id))).cars || [];
          const next = local.flatMap((c) => fresh.find((f) => f.id === c.id) || []);
          writeLocal(storageKey, next);
          if (active) setCars(next);
        }
      } catch {
        // Немає звʼязку: показуємо те, що збережено в браузері.
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [authLoading, userId, storageKey, list, toggle, max]);

  const commit = useCallback(
    (next: CarCard[]) => {
      setCars(next);
      if (!userId) writeLocal(storageKey, next);
    },
    [userId, storageKey]
  );

  const has = useCallback((id: string) => cars.some((c) => c.id === id), [cars]);

  /** Повертає false, якщо список уже повний. */
  const toggleCar = useCallback(
    async (source: any): Promise<boolean> => {
      const car = toCarCard(source);
      const exists = cars.some((c) => c.id === car.id);
      if (!exists && cars.length >= max) return false;
      commit(exists ? cars.filter((c) => c.id !== car.id) : [car, ...cars]);
      if (userId) {
        try {
          await toggle(car.id);
        } catch {
          setCars(cars);
        }
      }
      return true;
    },
    [cars, commit, max, toggle, userId]
  );

  return { cars, isLoading, has, toggleCar, commit, isGuest: !userId };
}
