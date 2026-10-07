'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useFavorites } from '@/context/FavoritesContext';
import { VehicleCard } from '@/components/cards/VehicleCard';

export default function FavoritesPage() {
  const { user, openAuthModal } = useAuth();
  const { favorites, isLoading } = useFavorites();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#080D18]">Обрані автомобілі</h1>
          <p className="text-xs text-slate-500 mt-1">
            {favorites.length} {favorites.length === 1 ? 'автомобіль' : 'автомобілів'} у вашому списку обраного
          </p>
        </div>

        {!user && favorites.length > 0 && (
          <button
            onClick={openAuthModal}
            className="text-xs font-bold text-[#246BFD] hover:underline flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <span>Увійти для збереження на всіх пристроях</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl h-84 animate-pulse border border-slate-200" />
          ))}
        </div>
      ) : favorites.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-3xl p-12 sm:p-16 text-center border border-slate-200/80 shadow-premium space-y-4 max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-400 flex items-center justify-center mx-auto">
            <Heart className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-[#080D18]">Обране порожнє</h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            Ви ще не додали жодного автомобіля в обране. Натискайте на сердечко біля будь-якого авто в каталозі, щоб зберегти його тут.
          </p>
          <div className="pt-2">
            <Link
              href="/cars"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold shadow-md shadow-[#246BFD]/25 transition-all"
            >
              <span>Перейти до каталогу</span>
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
