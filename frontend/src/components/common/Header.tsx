'use client';

import React, { useState, useEffect } from 'react';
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
  Send,
} from 'lucide-react';
import { InstagramIcon } from './Icons';
import { useAuth } from '@/context/AuthContext';
import { useComparison } from '@/context/ComparisonContext';
import { useFavorites } from '@/context/FavoritesContext';

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAdmin, openAuthModal, logout } = useAuth();
  const { compareCars } = useComparison();
  const { favoritesCount } = useFavorites();
  const [searchQuery, setSearchQuery] = useState('');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Lock background scroll when mobile drawer is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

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
      badge: favoritesCount > 0 ? favoritesCount : null,
    },
    {
      label: 'Повідомлення',
      href: '/messages',
      icon: MessageSquare,
      badge: user?.stats?.unreadNotificationsCount || null,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#080D18]/95 backdrop-blur-md border-b border-white/10 text-white transition-all">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          {/* LOGO */}
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3.5 group focus:outline-none shrink-0">
            <div className="relative w-9 h-9 sm:w-12 sm:h-12 shrink-0 group-hover:scale-105 transition-transform duration-200">
              <Image
                src="/logo.png"
                alt="GotCar Logo"
                width={48}
                height={48}
                unoptimized
                className="w-full h-full object-contain filter drop-shadow-[0_2px_12px_rgba(36,107,253,0.35)]"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-xl sm:text-2xl tracking-widest text-white leading-tight font-sans">
                GOT<span className="text-[#246BFD]">CAR</span>
              </span>
              <span className="text-[9px] sm:text-[10px] text-[#8491A5] uppercase tracking-wider font-medium hidden sm:block">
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
              className="w-full bg-[#151E2E] text-white placeholder-[#8491A5] text-sm rounded-full pl-10 pr-4 py-2 border border-white/10 focus:outline-none focus:border-[#246BFD] focus:ring-1 focus:ring-[#246BFD] transition-all"
            />
            <Search className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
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
          <div className="flex items-center gap-2 sm:gap-3">
            {/* SPECIAL BUTTON: "ПРОДАТИ АВТО" -> /sell */}
            <Link
              href="/sell"
              className="flex items-center gap-1.5 sm:gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs sm:text-sm font-semibold px-3 sm:px-4 py-1.5 sm:py-2.5 rounded-xl shadow-md shadow-[#246BFD]/25 transition-all transform hover:-translate-y-0.5 active:scale-95"
            >
              <Tag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Продати авто</span>
              <span className="sm:hidden font-bold">Продати</span>
            </Link>

            {/* USER PROFILE / LOGIN (Desktop only, mobile accesses via bottom nav and drawer) */}
            {user ? (
              <div className="relative hidden sm:block">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white text-sm px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl transition-all"
                >
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center font-bold text-xs">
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
                className="hidden sm:flex items-center gap-1.5 sm:gap-2 bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white text-xs sm:text-sm font-semibold px-2.5 sm:px-4 py-1.5 sm:py-2.5 rounded-xl transition-all"
              >
                <UserIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#8491A5]" />
                <span>Увійти</span>
              </button>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 text-[#8491A5] hover:text-white rounded-xl bg-white/5 active:scale-95 transition-all focus:outline-none"
              aria-label="Меню"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER OVERLAY (Modal sheet, does NOT stretch the sticky header) */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop (tap to close) */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Slide-out Drawer Panel */}
          <div className="relative z-10 w-full max-w-[320px] ml-auto h-full bg-[#080D18] border-l border-white/10 flex flex-col p-5 shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-200">
            {/* Top Bar inside Drawer */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 relative">
                  <Image src="/logo.png" alt="Logo" width={32} height={32} unoptimized className="object-contain" />
                </div>
                <span className="font-black text-lg tracking-wider text-white">
                  GOT<span className="text-[#246BFD]">CAR</span>
                </span>
              </div>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 text-[#8491A5] hover:text-white rounded-xl bg-white/5 active:scale-95 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* User Profile Card inside Drawer (if logged in) */}
            {user && (
              <Link
                href="/profile"
                onClick={() => setIsMobileMenuOpen(false)}
                className="mt-4 p-3 rounded-2xl bg-[#151E2E] border border-white/10 flex items-center gap-3 hover:bg-[#1E2A3F] transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center font-bold text-sm shrink-0">
                  {user.profile?.firstName?.[0] || user.email[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {user.profile?.firstName ? `${user.profile.firstName} ${user.profile.lastName || ''}` : user.email.split('@')[0]}
                  </p>
                  <p className="text-xs text-[#8491A5] truncate">{user.email}</p>
                </div>
                {isAdmin && (
                  <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-bold uppercase shrink-0">
                    Admin
                  </span>
                )}
              </Link>
            )}

            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="mt-4 relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Швидкий пошук авто..."
                className="w-full bg-[#151E2E] text-white placeholder-[#8491A5] text-sm rounded-xl pl-10 pr-4 py-2.5 border border-white/10 focus:outline-none focus:border-[#246BFD]"
              />
              <Search className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
            </form>

            {/* Navigation Links */}
            <div className="mt-5 space-y-1 flex-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center justify-between p-3 rounded-xl transition-all ${
                      isActive
                        ? 'bg-[#246BFD]/15 text-[#246BFD] font-bold border border-[#246BFD]/30'
                        : 'text-white hover:bg-white/5 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-5 h-5 text-[#246BFD]" />
                      <span className="text-sm">{link.label}</span>
                    </div>
                    {link.badge ? (
                      <span className="bg-[#246BFD] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {link.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}

              {user && (
                <Link
                  href="/profile"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 p-3 rounded-xl text-white hover:bg-white/5 font-medium transition-all"
                >
                  <UserIcon className="w-5 h-5 text-[#246BFD]" />
                  <span className="text-sm">Мій кабінет</span>
                </Link>
              )}

              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm font-semibold mt-2"
                >
                  <ShieldCheck className="w-5 h-5" />
                  <span>Панель адміністратора</span>
                </Link>
              )}
            </div>

            {/* Sell & Auth Actions in Drawer */}
            <div className="pt-4 border-t border-white/10 space-y-2 mt-4">
              <Link
                href="/sell"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 w-full bg-[#246BFD] hover:bg-[#1D58D8] text-white text-sm font-bold py-3 rounded-xl shadow-lg shadow-[#246BFD]/30 active:scale-95 transition-all"
              >
                <Tag className="w-4 h-4" />
                <span>Продати автомобіль</span>
              </Link>

              {user ? (
                <button
                  onClick={() => {
                    logout();
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex items-center justify-center gap-2 w-full bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold py-2.5 rounded-xl border border-red-500/20 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Вийти з акаунта</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    openAuthModal();
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex items-center justify-center gap-2 w-full bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white text-sm font-semibold py-2.5 rounded-xl transition-all"
                >
                  <UserIcon className="w-4 h-4 text-[#8491A5]" />
                  <span>Увійти в акаунт</span>
                </button>
              )}

              {/* Social Channels in Drawer */}
              <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-2">
                <a
                  href="https://www.instagram.com/gotcar.official"
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-pink-500/10 hover:bg-pink-500/20 text-pink-400 border border-pink-500/20 text-xs font-semibold transition-all"
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                  <span>Instagram</span>
                </a>
                <a
                  href="https://t.me/gotcarofficial"
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 text-xs font-semibold transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Telegram</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
