'use client';

import React from 'react';

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-premium space-y-6 text-slate-700 text-sm leading-relaxed">
        <h1 className="text-3xl font-black text-[#080D18]">Умови використання платформи GodCar</h1>
        <p className="text-xs text-slate-400">Останнє оновлення: 2026 рік</p>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#080D18]">1. Особливості сервісу</h2>
          <p>
            GodCar є керованим автомобільним маркетплейсом України. Оголошення про продаж автомобілів формуються, перевіряються та розміщуються виключно адміністрацією платформи після перевірки інформації від власників автомобілів.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#080D18]">2. Права та обовʼязки користувачів</h2>
          <p>
            Користувачі мають право переглядати інформацію про автомобілі, зберігати оголошення в обране, здійснювати порівняння та надсилати заявки на звʼязок чи продаж власного автомобіля. Забороняється використання автоматизованих скриптів для парсингу даних або спаму.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#080D18]">3. Відповідальність та перевірка</h2>
          <p>
            GodCar здійснює ретельну первинну та технічну перевірку транспортних засобів, проте остаточні договори купівлі-продажу оформлюються згідно з чинним законодавством України у сервісних центрах МВС.
          </p>
        </section>
      </div>
    </div>
  );
}
