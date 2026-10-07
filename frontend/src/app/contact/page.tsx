'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  MessageCircle,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { InstagramIcon, ThreadsIcon } from '@/components/common/Icons';
import { api } from '@/lib/api';

export default function ContactPage() {
  const [contacts, setContacts] = useState<any>({
    phone: '+380 99 491 42 88',
    whatsapp: 'https://wa.me/380994914288',
    viber: 'viber://chat?number=%2B380994914288',
    telegram: 'https://t.me/gotcarofficial',
    instagram: 'https://www.instagram.com/gotcar.official',
    threads: 'https://www.threads.net/@gotcar.official',
    email: 'gotcarofficial@gmail.com',
    address: '',
    workingHours: 'Пн-Сб: 09:00 - 20:00, Нд: 10:00 - 18:00',
  });

  useEffect(() => {
    api.getContactSettings().then((res) => {
      if (res.success && res.settings) setContacts(res.settings);
    }).catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[#246BFD] text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Контактний центр GotCar</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[#080D18]">
          Ми завжди на зв'язку
        </h1>
        <p className="text-sm text-slate-500 leading-relaxed">
          Оберіть найзручніший для вас спосіб комунікації — наші автомобільні консультанти готові відповісти на будь-які запитання.
        </p>
      </div>

      {/* Channels Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Phone */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#246BFD] flex items-center justify-center">
            <Phone className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-[#080D18] text-lg">Телефонна лінія</h3>
            <p className="text-xs text-slate-500 mt-1">Прямий звʼязок з відділом продажів</p>
          </div>
          <a
            href={`tel:${contacts.phone.replace(/\s+/g, '')}`}
            className="inline-block text-base font-black text-[#246BFD] hover:underline"
          >
            {contacts.phone}
          </a>
        </div>

        {/* Telegram */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-500 flex items-center justify-center">
            <Send className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-[#080D18] text-lg">Telegram</h3>
            <p className="text-xs text-slate-500 mt-1">Миттєві консультації, додаткові фото та відео</p>
          </div>
          <a
            href={contacts.telegram}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs font-bold text-white bg-sky-500 hover:bg-sky-600 px-4 py-2.5 rounded-xl shadow-md transition-colors"
          >
            Написати в Telegram
          </a>
        </div>

        {/* WhatsApp */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <MessageCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-[#080D18] text-lg">WhatsApp</h3>
            <p className="text-xs text-slate-500 mt-1">Офіційний бізнес-аккаунт GotCar</p>
          </div>
          <a
            href={contacts.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 rounded-xl shadow-md transition-colors"
          >
            Написати в WhatsApp
          </a>
        </div>

        {/* Viber */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-[#080D18] text-lg">Viber</h3>
            <p className="text-xs text-slate-500 mt-1">Швидкі повідомлення у зручному месенджері</p>
          </div>
          <a
            href={contacts.viber}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 px-4 py-2.5 rounded-xl shadow-md transition-colors"
          >
            Написати в Viber
          </a>
        </div>

        {/* Instagram */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center">
            <InstagramIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-[#080D18] text-lg">Instagram</h3>
            <p className="text-xs text-slate-500 mt-1">Огляди новинок, stories та Direct: <strong className="text-pink-600">@gotcar.official</strong></p>
          </div>
          <a
            href={contacts.instagram}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs font-bold text-white bg-pink-600 hover:bg-pink-700 px-4 py-2.5 rounded-xl shadow-md transition-colors"
          >
            Відкрити @gotcar.official
          </a>
        </div>

        {/* Threads */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-zinc-100 text-black flex items-center justify-center">
            <ThreadsIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-[#080D18] text-lg">Threads</h3>
            <p className="text-xs text-slate-500 mt-1">Автомобільні обговорення та анонси</p>
          </div>
          <a
            href={contacts.threads || 'https://www.threads.net/@gotcar.official'}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs font-bold text-white bg-black hover:bg-zinc-800 px-4 py-2.5 rounded-xl shadow-md transition-colors"
          >
            Перейти в Threads
          </a>
        </div>

        {/* Internal Live Chat */}
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#246BFD] flex items-center justify-center">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-[#080D18] text-lg">Внутрішній чат GotCar</h3>
            <p className="text-xs text-slate-500 mt-1">Зв'язок безпосередньо у вашому кабінеті</p>
          </div>
          <Link
            href="/messages"
            className="inline-block text-xs font-bold text-white bg-[#246BFD] hover:bg-[#1D58D8] px-4 py-2.5 rounded-xl shadow-md transition-colors"
          >
            Відкрити чат
          </Link>
        </div>
      </div>

      {/* Location & Working Hours */}
      <div className={`bg-[#080D18] text-white p-8 sm:p-12 rounded-3xl border border-white/10 shadow-2xl grid ${contacts.address ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'} gap-8`}>
        {contacts.address && (
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#151E2E] flex items-center justify-center text-[#246BFD]">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-bold">Головний офіс та автохаб</h3>
            <p className="text-sm text-[#8491A5]">{contacts.address}</p>
          </div>
        )}

        <div className="space-y-4">
          <div className="w-10 h-10 rounded-xl bg-[#151E2E] flex items-center justify-center text-[#246BFD]">
            <Clock className="w-5 h-5" />
          </div>
          <h3 className="text-xl font-bold">Графік роботи клієнтської підтримки</h3>
          <p className="text-sm text-[#8491A5]">{contacts.workingHours}</p>
        </div>
      </div>
    </div>
  );
}
