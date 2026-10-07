'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BarChart3,
  Car,
  PlusCircle,
  Inbox,
  Users,
  MessageSquare,
  Flag,
  Settings,
  ShieldCheck,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isAdmin, isLoading, openAuthModal } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#080D18] flex items-center justify-center text-white text-sm font-semibold">
        Перевірка прав доступу адміністратора...
      </div>
    );
  }

  // Non-admin block guard (Section 11, 97)
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#080D18] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#151E2E] border border-red-500/30 rounded-3xl p-8 text-center space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-white">403 — Доступ заборонено</h1>
          <p className="text-xs text-[#8491A5] leading-relaxed">
            Цей розділ призначений виключно для сертифікованих адміністраторів платформи GotCar. Усі запити перевіряються на сервері.
          </p>
          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={openAuthModal}
              className="w-full py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-[#246BFD]/25"
            >
              Увійти як адміністратор
            </button>
            <Link
              href="/"
              className="w-full py-3 bg-white/5 hover:bg-white/10 text-white font-semibold text-xs rounded-xl transition-all"
            >
              Повернутися на головну
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { label: 'Панель керування', href: '/admin', icon: LayoutDashboard },
    { label: 'Метрики & Аналітика', href: '/admin/analytics', icon: BarChart3 },
    { label: 'Усі оголошення', href: '/admin/listings', icon: Car },
    { label: 'Створити авто', href: '/admin/listings/create', icon: PlusCircle },
    { label: 'Заявки на продаж', href: '/admin/submissions', icon: Inbox },
    { label: 'Користувачі', href: '/admin/users', icon: Users },
    { label: 'Чат з клієнтами', href: '/admin/messages', icon: MessageSquare },
    { label: 'Скарги на авто', href: '/admin/reports', icon: Flag },
    { label: 'Контактний хаб', href: '/admin/settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#080D18] text-white flex flex-col md:flex-row">
      {/* Admin Sidebar */}
      <aside className="w-full md:w-64 bg-[#080D18] border-r border-white/10 p-5 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          {/* Logo & Badge */}
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/20 shrink-0 bg-white p-0.5">
                <Image
                  src="/logo.jpg"
                  alt="GotCar Logo"
                  width={32}
                  height={32}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <span className="font-extrabold text-xl tracking-wider text-white">
                GOT<span className="text-[#246BFD]">CAR</span>
              </span>
            </Link>
            <span className="text-[10px] bg-red-500/20 text-red-400 font-bold px-2 py-0.5 rounded-full border border-red-500/30">
              ADMIN
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#246BFD] text-white shadow-md shadow-[#246BFD]/30'
                      : 'text-[#8491A5] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#8491A5]'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Back Button */}
        <div className="pt-6 border-t border-white/10">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-semibold text-[#8491A5] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Перейти на сайт</span>
          </Link>
        </div>
      </aside>

      {/* Main Admin Content Container */}
      <main className="flex-1 p-6 sm:p-10 overflow-x-hidden bg-[#0A101D]">
        {children}
      </main>
    </div>
  );
}
