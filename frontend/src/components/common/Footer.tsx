'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Phone, Mail, MapPin, Send, MessageCircle, Clock } from 'lucide-react';
import { InstagramIcon, ThreadsIcon } from './Icons';
import { api } from '@/lib/api';

export function Footer() {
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
      if (res.success && res.settings) {
        setContacts(res.settings);
      }
    }).catch(() => {});
  }, []);

  return (
    <footer className="bg-[#080D18] text-[#8491A5] border-t border-white/10 pt-16 pb-28 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-white/10">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-3.5 group">
              <div className="relative w-12 h-12 shrink-0 group-hover:scale-105 transition-transform duration-200">
                <Image
                  src="/logo.png"
                  alt="GotCar Logo"
                  width={48}
                  height={48}
                  unoptimized
                  className="w-full h-full object-contain filter drop-shadow-[0_2px_10px_rgba(36,107,253,0.3)]"
                />
              </div>
              <span className="font-black text-2xl tracking-widest text-white">
                GOT<span className="text-[#246BFD]">CAR</span>
              </span>
            </Link>
            <p className="text-white font-medium text-base">
              «Автомобілі, яким можна довіряти.»
            </p>
            <p className="text-sm text-[#8491A5] leading-relaxed max-w-sm">
              Сучасна автомобільна онлайн-платформа України. Ми перевіряємо, фотографуємо та супроводжуємо кожен автомобіль від першого огляду до передачі ключів.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <a
                href={contacts.telegram}
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 rounded-xl bg-[#151E2E] hover:bg-[#246BFD] text-white flex items-center justify-center transition-colors border border-white/10"
                title="Telegram"
              >
                <Send className="w-4 h-4" />
              </a>
              <a
                href={contacts.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 rounded-xl bg-[#151E2E] hover:bg-[#25D366] text-white flex items-center justify-center transition-colors border border-white/10"
                title="WhatsApp"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <a
                href={contacts.instagram}
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 rounded-xl bg-[#151E2E] hover:bg-[#E1306C] text-white flex items-center justify-center transition-colors border border-white/10"
                title="Instagram"
              >
                <InstagramIcon className="w-4 h-4" />
              </a>
              <a
                href={contacts.threads || 'https://www.threads.net/@gotcar.official'}
                target="_blank"
                rel="noreferrer"
                className="w-10 h-10 rounded-xl bg-[#151E2E] hover:bg-black text-white flex items-center justify-center transition-colors border border-white/10"
                title="Threads"
              >
                <ThreadsIcon className="w-4 h-4" />
              </a>
              <a
                href={`tel:${contacts.phone.replace(/\s+/g, '')}`}
                className="w-10 h-10 rounded-xl bg-[#151E2E] hover:bg-[#246BFD] text-white flex items-center justify-center transition-colors border border-white/10"
                title="Подзвонити"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Navigation Column 1: Каталог */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold text-sm tracking-wider uppercase">Каталог</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/cars" className="hover:text-white transition-colors">
                  Усі автомобілі
                </Link>
              </li>
              <li>
                <Link href="/cars?bodyType=SUV" className="hover:text-white transition-colors">
                  Позашляховики / SUV
                </Link>
              </li>
              <li>
                <Link href="/cars?fuelType=Електро" className="hover:text-white transition-colors">
                  Електромобілі
                </Link>
              </li>
              <li>
                <Link href="/cars?brand=bmw" className="hover:text-white transition-colors">
                  BMW в наявності
                </Link>
              </li>
              <li>
                <Link href="/cars?brand=porsche" className="hover:text-white transition-colors">
                  Porsche в наявності
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-white transition-colors">
                  Порівняння авто
                </Link>
              </li>
            </ul>
          </div>

          {/* Navigation Column 2: Сервіси */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold text-sm tracking-wider uppercase">Клієнтам</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/sell" className="text-[#246BFD] font-semibold hover:underline">
                  Продати авто через GotCar
                </Link>
              </li>
              <li>
                <Link href="/vin-check" className="hover:text-white transition-colors flex items-center gap-1.5">
                  <span>Перевірка за VIN-кодом</span>
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-white transition-colors">
                  Часті запитання (FAQ)
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Контактний хаб
                </Link>
              </li>
              <li>
                <Link href="/favorites" className="hover:text-white transition-colors">
                  Збережені автомобілі
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-white transition-colors">
                  Особистий кабінет
                </Link>
              </li>
            </ul>
          </div>

          {/* Contacts */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold text-sm tracking-wider uppercase">Звʼязок</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#246BFD] mt-0.5 shrink-0" />
                <a href={`tel:${contacts.phone.replace(/\s+/g, '')}`} className="hover:text-white font-medium text-white transition-colors">
                  {contacts.phone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#246BFD] mt-0.5 shrink-0" />
                <a href={`mailto:${contacts.email}`} className="hover:text-white transition-colors">
                  {contacts.email}
                </a>
              </li>
              {contacts.address && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#246BFD] mt-0.5 shrink-0" />
                  <span className="text-xs leading-relaxed">{contacts.address}</span>
                </li>
              )}
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#246BFD] mt-0.5 shrink-0" />
                <span className="text-xs leading-relaxed">{contacts.workingHours}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar & Legal */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} GOTCAR. Всі права захищено. Україна 🇺🇦</p>
          <div className="flex flex-wrap items-center gap-6 text-[#8491A5]">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Політика конфіденційності
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Умови використання
            </Link>
            <Link href="/cookies" className="hover:text-white transition-colors">
              Політика файлів cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
