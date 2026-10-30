'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Globe, Clock, ArrowLeft, Phone, Send, ShieldCheck, CheckCircle2, Car } from 'lucide-react';
import { api } from '@/lib/api';

export default function UsaCarsPage() {
  const [contacts, setContacts] = useState<any>({
    phone: '+380 99 491 42 88',
    telegram: 'https://t.me/gotcarofficial',
  });

  useEffect(() => {
    api
      .getContactSettings()
      .then((res) => {
        if (res.success && res.settings) {
          setContacts(res.settings);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-[78vh] bg-[#080D18] text-white py-12 sm:py-20 px-4 sm:px-6 lg:px-8 flex items-center">
      <div className="max-w-4xl mx-auto w-full space-y-8">
        {/* Main Card */}
        <div className="bg-[#111927] border border-white/10 rounded-xl p-6 sm:p-12 shadow-2xl relative overflow-hidden">
          <div className="space-y-6 relative z-10">
            {/* Status Tag */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded bg-[#246BFD]/15 border-l-2 border-[#246BFD] text-[#60A5FA] text-xs font-bold uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5 text-[#246BFD]" />
              <span>Розділ у процесі запуску</span>
            </div>

            {/* Title */}
            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
                Авто з США — сторінка <span className="text-[#246BFD]">скоро буде в роботі</span>
              </h1>
              <p className="text-sm sm:text-base text-[#94A3B8] max-w-2xl leading-relaxed">
                Ми готуємо повноцінний розділ із підбором, перевіркою історії Carfax, прорахунком вартості розмитнення та доставкою перевірених автомобілів зі страхових аукціонів США (Copart, IAAI, Manheim) під ключ.
              </p>
            </div>

            {/* Key upcoming features */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
              <div className="p-4 rounded-lg bg-[#080D18]/80 border border-white/10 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Globe className="w-4 h-4 text-[#246BFD]" />
                  <span>Аукціони США</span>
                </div>
                <p className="text-xs text-[#8491A5]">
                  Доступ до лотів Copart, IAAI та закритих дилерських торгів Manheim.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-[#080D18]/80 border border-white/10 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Повна перевірка</span>
                </div>
                <p className="text-xs text-[#8491A5]">
                  Детальний звіт Carfax / AutoCheck та перевірка історії пошкоджень до ставки.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-[#080D18]/80 border border-white/10 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <CheckCircle2 className="w-4 h-4 text-[#246BFD]" />
                  <span>Калькулятор під ключ</span>
                </div>
                <p className="text-xs text-[#8491A5]">
                  Прозорий розрахунок доставки, митних платежів, сертифікації та ремонту.
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-3">
              <Link
                href="/cars"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs sm:text-sm font-bold transition-colors shadow-lg"
              >
                <Car className="w-4 h-4" />
                <span>Переглянути авто в наявності</span>
              </Link>

              {contacts?.telegram && (
                <a
                  href={contacts.telegram}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/15 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <Send className="w-4 h-4 text-[#246BFD]" />
                  <span>Замовити прорахунок у Telegram</span>
                </a>
              )}

              {contacts?.phone && (
                <a
                  href={`tel:${String(contacts.phone).replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs sm:text-sm font-semibold transition-colors"
                >
                  <Phone className="w-4 h-4 text-emerald-400" />
                  <span>{contacts.phone}</span>
                </a>
              )}

              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#8491A5] hover:text-white transition-colors ml-auto"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>На головну</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
