'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Системна помилка застосунку:', error);
  }, [error]);

  return (
    <div className="min-h-[75vh] max-w-2xl mx-auto px-4 py-20 flex flex-col items-center justify-center text-center">
      <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-6 shadow-sm border border-rose-100">
        <AlertTriangle className="w-8 h-8" />
      </div>

      <h1 className="text-2xl sm:text-3xl font-black text-[#080D18] mb-3">
        Щось пішло не так
      </h1>

      <p className="text-sm text-slate-500 max-w-md mb-8 leading-relaxed">
        Виникла помилка під час виконання запиту. Наша команда вже працює над вирішенням.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-sm font-bold shadow-md transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Оновити сторінку</span>
        </button>

        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-all shadow-sm"
        >
          <Home className="w-4 h-4" />
          <span>На головну</span>
        </Link>
      </div>
    </div>
  );
}
