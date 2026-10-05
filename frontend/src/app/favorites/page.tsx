'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Heart, ArrowRight } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { VehicleCard } from '@/components/cards/VehicleCard';

export default function FavoritesPage() {
  const { user, openAuthModal } = useAuth();
  const [favorites, setFavorites] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadFavorites() {
      if (!user) {
        setIsLoading(false);
        return;
      }
      try {
        const res = await api.getFavorites();
        if (res.success) {
          setFavorites(res.items || []);
        }
      } catch (err) {
        console.error('Error loading favorites:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadFavorites();
  }, [user]);

  if (!user && !isLoading) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl text-center space-y-4 shadow-premium border border-slate-200">
        <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
          <Heart className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold text-[#080D18]">Авторизуйтесь, щоб бачити збережені авто</h1>
        <p className="text-xs text-slate-500">
          Ваші обрані автомобілі будуть надійно збережені та синхронізовані на всіх ваших пристроях.
        </p>
        <button
          onClick={openAuthModal}
          className="w-full py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold shadow-md"
        >
          Увійти або зареєструватися
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 sm:py-10 space-y-8">
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#080D18]">Обрані автомобілі</h1>
          <p className="text-xs text-slate-500 mt-1">
            {favorites.length} {favorites.length === 1 ? 'автомобіль' : 'автомобілів'} у списку збережених
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl h-84 animate-pulse border border-slate-200" />
          ))}
        </div>
      ) : favorites.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-3xl p-16 text-center border border-slate-200/80 shadow-premium space-y-4 max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-400 flex items-center justify-center mx-auto">
            <Heart className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-[#080D18]">Обране порожнє</h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            Ви ще не додали автомобілі в обране. Додавайте авто, які вам сподобались, щоб не загубити їх та отримувати сповіщення про зміну ціни.
          </p>
          <div className="pt-2">
            <Link
              href="/cars"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold shadow-md shadow-[#246BFD]/25 transition-all"
            >
              <span>Переглянути автомобілі</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favorites.map((car) => (
            <VehicleCard key={car.id} car={car} />
          ))}
        </div>
      )}
    </div>
  );
}
