'use client';

import React from 'react';

export default function CookiesPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-premium space-y-6 text-slate-700 text-sm leading-relaxed">
        <h1 className="text-3xl font-black text-[#080D18]">Політика файлів Cookie</h1>
        <p className="text-xs text-slate-400">Останнє оновлення: 2026 рік</p>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#080D18]">1. Що таке файли Cookie</h2>
          <p>
            Cookie — це невеликі текстові файли, які зберігаються у вашому браузері під час відвідування сайту для запамʼятовування ваших уподобань, стану авторизації та обраних параметрів фільтрації.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#080D18]">2. Які типи Cookie використовуються</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-xs">
            <li><strong>Обовʼязкові:</strong> необхідні для підтримки сесії користувача та безпеки.</li>
            <li><strong>Функціональні:</strong> збереження списку порівняння, обраних автомобілів та мовних налаштувань.</li>
            <li><strong>Аналітичні:</strong> для аналізу популярності брендів та покращення зручності сайту.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
