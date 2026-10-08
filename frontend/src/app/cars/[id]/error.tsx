'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw, ChevronLeft } from 'lucide-react';

export default function CarDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Помилка завантаження сторінки автомобіля:', error);
  }, [error]);

  return (
    <div className="min-h-[70vh] max-w-2xl mx-auto px-4 py-16 flex flex-col items-center justify-center text-center">
      <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-6 shadow-sm border border-rose-100">
        <AlertTriangle className="w-8 h-8" />
      </div>

      <h1 className="text-2xl sm:text-3xl font-black text-[#080D18] mb-3">
        Не вдалося завантажити сторінку автомобіля
      </h1>

      <p className="text-sm text-slate-500 max-w-md mb-8 leading-relaxed">
        Сталася тимчасова помилка при відображенні інформації про автомобіль. Спробуйте оновити сторінку або перейдіть до каталогу.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-sm font-bold shadow-md transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Спробувати знову</span>
        </button>

        <Link
          href="/cars"
          className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-all shadow-sm"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>До каталогу авто</span>
        </Link>
      </div>

      {error?.message && (
        <div className="mt-8 p-3 rounded-xl bg-slate-100 text-slate-500 font-mono text-[11px] max-w-md break-all">
          Код помилки: {error.message}
        </div>
      )}
    </div>
  );
}
