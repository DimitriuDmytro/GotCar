'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import {
  Car,
  Heart,
  Scale,
  MessageSquare,
  Search,
  User as UserIcon,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Tag,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useComparison } from '@/context/ComparisonContext';

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAdmin, openAuthModal, logout } = useAuth();
  const { compareCars } = useComparison();
  const [searchQuery, setSearchQuery] = useState('');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/cars?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setIsMobileMenuOpen(false);
    }
  };

  const navLinks = [
    { label: 'Автомобілі', href: '/cars', icon: Car },
    { label: 'VIN перевірка', href: '/vin-check', icon: ShieldCheck },
    {
      label: 'Порівняння',
      href: '/compare',
      icon: Scale,
      badge: compareCars.length > 0 ? compareCars.length : null,
    },
    {
      label: 'Обране',
      href: '/favorites',
      icon: Heart,
      badge: user?.stats?.favoritesCount || null,
    },
    {
      label: 'Повідомлення',
      href: '/messages',
      icon: MessageSquare,
      badge: user?.stats?.unreadNotificationsCount || null,
    },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#080D18]/95 backdrop-blur-md border-b border-white/10 text-white transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* LOGO */}
        <Link href="/" className="flex items-center gap-3.5 group focus:outline-none">
          <div className="relative w-13 h-13 sm:w-14 sm:h-14 shrink-0 group-hover:scale-105 transition-transform duration-200">
            <Image
              src="/logo.png"
              alt="GotCar Logo"
              width={56}
              height={56}
              className="w-full h-full object-contain filter drop-shadow-[0_2px_12px_rgba(36,107,253,0.35)]"
              priority
            />
          </div>
          <div className="flex flex-col">
            <span className="font-black text-2xl tracking-widest text-white leading-tight font-sans">
              GOT<span className="text-[#246BFD]">CAR</span>
            </span>
            <span className="text-[10px] text-[#8491A5] uppercase tracking-wider font-medium">
              Automotive Hub
            </span>
          </div>
        </Link>

        {/* SEARCH BAR (Desktop) */}
        <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-xs lg:max-w-sm relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Швидкий пошук авто..."
            className="w-full bg-[#151E2E] text-white placeholder-[#8491A5] text-sm rounded-full pl-10 pr-4 py-2.5 border border-white/10 focus:outline-none focus:border-[#246BFD] focus:ring-1 focus:ring-[#246BFD] transition-all"
          />
          <Search className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3.5" />
        </form>

        {/* NAVIGATION LINKS (Desktop) */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'text-white bg-white/10'
                    : 'text-[#8491A5] hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#246BFD]' : 'text-[#8491A5]'}`} />
                <span>{link.label}</span>
                {link.badge ? (
                  <span className="bg-[#246BFD] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-4 text-center">
                    {link.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* RIGHT ACTIONS */}
        <div className="flex items-center gap-3">
          {/* SPECIAL BUTTON: "ПРОДАТИ АВТО" -> /sell */}
          <Link
            href="/sell"
            className="flex items-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-md shadow-[#246BFD]/25 transition-all transform hover:-translate-y-0.5"
          >
            <Tag className="w-4 h-4" />
            <span className="hidden sm:inline">Продати авто</span>
            <span className="sm:hidden">Продати</span>
          </Link>

          {/* USER PROFILE / LOGIN */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-2 bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white text-sm px-3 py-2 rounded-xl transition-all"
              >
                <div className="w-7 h-7 rounded-lg bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center font-bold text-xs">
                  {user.profile?.firstName?.[0] || user.email[0].toUpperCase()}
                </div>
                <span className="hidden sm:inline font-medium max-w-28 truncate">
                  {user.profile?.firstName || user.email.split('@')[0]}
                </span>
              </button>

              {/* Dropdown Menu */}
              {isUserMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 bg-[#151E2E] border border-white/10 rounded-2xl shadow-2xl py-2 z-50 text-sm animate-in fade-in zoom-in-95 duration-100"
                  onClick={() => setIsUserMenuOpen(false)}
                >
                  <div className="px-4 py-2 border-b border-white/10">
                    <p className="font-semibold text-white truncate">
                      {user.profile?.firstName ? `${user.profile.firstName} ${user.profile.lastName || ''}` : user.email}
                    </p>
                    <p className="text-xs text-[#8491A5] truncate">{user.email}</p>
                    {isAdmin && (
                      <span className="inline-block mt-1 text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full font-bold">
                        ADMINISTRATOR
                      </span>
                    )}
                  </div>

                  {isAdmin && (
                    <Link
                      href="/admin"
                      className="flex items-center gap-2.5 px-4 py-2.5 text-amber-400 hover:bg-white/5 font-medium transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Панель керування</span>
                    </Link>
                  )}

                  <Link
                    href="/profile"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-white hover:bg-white/5 transition-colors"
                  >
                    <UserIcon className="w-4 h-4 text-[#8491A5]" />
                    <span>Мій кабінет</span>
                  </Link>

                  <Link
                    href="/favorites"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-white hover:bg-white/5 transition-colors"
                  >
                    <Heart className="w-4 h-4 text-[#8491A5]" />
                    <span>Обрані автомобілі</span>
                  </Link>

                  <Link
                    href="/messages"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-white hover:bg-white/5 transition-colors"
                  >
                    <MessageSquare className="w-4 h-4 text-[#8491A5]" />
                    <span>Повідомлення</span>
                  </Link>

                  <div className="border-t border-white/10 my-1"></div>

                  <button
                    onClick={logout}
                    className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Вийти з акаунта</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={openAuthModal}
              className="flex items-center gap-2 bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-all"
            >
              <UserIcon className="w-4 h-4 text-[#8491A5]" />
              <span>Увійти</span>
            </button>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 text-[#8491A5] hover:text-white rounded-lg focus:outline-none"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* MOBILE EXPANDED MENU */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#080D18] px-4 pt-3 pb-6 space-y-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Швидкий пошук авто..."
              className="w-full bg-[#151E2E] text-white placeholder-[#8491A5] text-sm rounded-xl pl-10 pr-4 py-2.5 border border-white/10 focus:outline-none"
            />
            <Search className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3.5" />
          </form>

          <div className="grid grid-cols-2 gap-2 pt-2">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-[#151E2E] text-white text-sm font-medium"
                >
                  <Icon className="w-4 h-4 text-[#246BFD]" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>

          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm font-semibold"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Панель адміністратора</span>
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
