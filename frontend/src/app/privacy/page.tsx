'use client';

import React from 'react';

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-premium space-y-6 text-slate-700 text-sm leading-relaxed">
        <h1 className="text-3xl font-black text-[#080D18]">Політика конфіденційності GodCar</h1>
        <p className="text-xs text-slate-400">Останнє оновлення: 2026 рік</p>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#080D18]">1. Загальні положення</h2>
          <p>
            Ця Політика конфіденційності встановлює порядок збору, обробки, використання та захисту персональних даних користувачів онлайн-платформи GodCar відповідно до законодавства України про захист персональних даних.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#080D18]">2. Які дані ми збираємо</h2>
          <p>
            Ми збираємо лише ті дані, які необхідні для якісного функціонування сервісу: контактні дані (ім'я, номер телефону, email), інформацію про транспортні засоби, які передаються на модерацію та продаж, а також технічні дані взаємодії із сайтом (збережені пошуки, обране, налаштування сповіщень).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#080D18]">3. Безпека даних</h2>
          <p>
            Платформа GodCar використовує сучасні методи шифрування (SSL, JWT, хешування паролів за стандартом bcrypt), розмежування ролей (RBAC) та захист від несанкціонованого доступу.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#080D18]">4. Права користувача</h2>
          <p>
            Користувач має право в будь-який момент переглянути, оновити або вимагати видалення своїх персональних даних, звернувшись до служби підтримки GodCar або через особистий кабінет.
          </p>
        </section>
      </div>
    </div>
  );
}
