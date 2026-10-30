'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  ArrowRight,
  Loader2,
  Globe,
} from 'lucide-react';
import { InstagramIcon } from './Icons';
import { useAuth } from '@/context/AuthContext';
import { useComparison } from '@/context/ComparisonContext';
import { useFavorites } from '@/context/FavoritesContext';
import { api } from '@/lib/api';
import { formatVehicleTitle } from './VehicleTitle';

const QUICK_SEARCH_BRANDS = [
  { name: 'BMW', slug: 'bmw' },
  { name: 'Mercedes-Benz', slug: 'mercedes-benz' },
  { name: 'Audi', slug: 'audi' },
  { name: 'Volkswagen', slug: 'volkswagen' },
  { name: 'Toyota', slug: 'toyota' },
  { name: 'Lexus', slug: 'lexus' },
  { name: 'Porsche', slug: 'porsche' },
  { name: 'Škoda', slug: 'skoda' },
];

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAdmin, openAuthModal, logout } = useAuth();
  const { compareCars } = useComparison();
  const { favoritesCount } = useFavorites();

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [isSearching, setIsSearching] = useState(false);

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close menus on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsSearchOpen(false);
    setIsUserMenuOpen(false);
  }, [pathname]);

  // Close search dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Debounced live search when user types in search menu
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearchTotal(0);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.getListings({
          search: trimmed,
          limit: 6,
        });
        if (res.success) {
          setSearchResults(res.items || []);
          setSearchTotal(res.pagination?.total ?? (res.items?.length || 0));
        }
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery]);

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
    const q = searchQuery.trim();
    if (q) {
      router.push(`/cars?search=${encodeURIComponent(q)}`);
      setIsSearchOpen(false);
      setIsMobileMenuOpen(false);
    } else {
      router.push('/cars');
      setIsSearchOpen(false);
      setIsMobileMenuOpen(false);
    }
  };

  const navLinks = [
    { label: 'Автомобілі', href: '/cars', icon: Car },
    { label: 'Авто з США', href: '/usa-cars', icon: Globe },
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
      <header className="sticky top-0 z-40 bg-[#080D18] border-b border-white/10 text-white">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-5 lg:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-2 xl:gap-3">
          {/* LOGO */}
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group focus:outline-none shrink-0">
            <img
              src="/logo-icon.svg"
              alt="GotCar"
              className="h-9 sm:h-10 w-auto shrink-0 object-contain"
            />
            <div className="flex flex-col">
              <span className="font-black text-xl sm:text-[22px] tracking-wider text-white leading-tight font-sans whitespace-nowrap">
                GOT<span className="text-[#246BFD]">CAR</span>
              </span>
              <span className="text-[9px] text-[#8491A5] uppercase tracking-widest font-semibold hidden sm:block whitespace-nowrap">
                Automotive Hub
              </span>
            </div>
          </Link>

          {/* INTERACTIVE SEARCH MENU (Desktop & Tablet) */}
          <div ref={searchContainerRef} className="relative hidden md:block w-44 lg:w-44 xl:w-56 2xl:w-64 shrink-0">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                placeholder="Пошук: марка, модель..."
                className="w-full bg-[#151E2E] text-white placeholder-[#8491A5] text-xs xl:text-[13px] rounded-md pl-8 pr-7 py-2 border border-white/15 focus:outline-none focus:border-[#246BFD] transition-colors"
              />
              <button
                type="submit"
                onClick={(e) => {
                  if (!searchQuery.trim() && !isSearchOpen) {
                    e.preventDefault();
                    setIsSearchOpen(true);
                    searchInputRef.current?.focus();
                  }
                }}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8491A5] hover:text-white transition-colors"
                title="Пошук"
              >
                <Search className="w-4 h-4" />
              </button>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8491A5] hover:text-white"
                  title="Очистити"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            {/* LIVE SEARCH DROPDOWN PANEL */}
            {isSearchOpen && (
              <div className="absolute left-0 mt-2 w-[420px] max-w-[90vw] bg-[#151E2E] border border-white/15 rounded-lg shadow-2xl z-50 overflow-hidden">
                {searchQuery.trim() ? (
                  <div className="divide-y divide-white/10">
                    <div className="px-4 py-2.5 bg-[#080D18]/80 flex items-center justify-between text-[11px] font-bold text-[#8491A5] uppercase tracking-wider">
                      <span>Результати пошуку «{searchQuery.trim()}»</span>
                      {isSearching ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#246BFD]" />
                      ) : (
                        <span className="text-[#246BFD]">{searchTotal} знайдено</span>
                      )}
                    </div>

                    {isSearching && searchResults.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#8491A5]">
                        Шукаємо автомобілі...
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="p-6 text-center space-y-2">
                        <p className="text-xs font-semibold text-white">
                          За запитом «{searchQuery.trim()}» авто не знайдено
                        </p>
                        <p className="text-[11px] text-[#8491A5]">
                          Спробуйте ввести іншу марку, модель, місто або перегляньте весь каталог
                        </p>
                        <Link
                          href="/cars"
                          onClick={() => setIsSearchOpen(false)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#246BFD] hover:underline pt-1"
                        >
                          <span>Переглянути всі автомобілі</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    ) : (
                      <>
                        <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                          {searchResults.map((car) => {
                            const thumb =
                              car.photos?.find((p: any) => p?.isMain)?.url ||
                              car.photos?.[0]?.url ||
                              (typeof car.photos?.[0] === 'string' ? car.photos[0] : '') ||
                              'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=300';
                            return (
                              <Link
                                key={car.id}
                                href={`/cars/${car.id}`}
                                onClick={() => setIsSearchOpen(false)}
                                className="flex items-center gap-3 p-3 hover:bg-white/5 transition-colors group"
                              >
                                <div className="w-16 h-11 rounded bg-[#080D18] overflow-hidden shrink-0 border border-white/10">
                                  <img
                                    src={thumb}
                                    alt={formatVehicleTitle(car)}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-bold text-white group-hover:text-[#246BFD] truncate transition-colors">
                                    {formatVehicleTitle(car, { includeYear: true })}
                                  </p>
                                  <p className="text-[11px] text-[#8491A5] truncate">
                                    {car.mileage
                                      ? `${Math.round(car.mileage / 1000)} тис. км`
                                      : '0 км'}{' '}
                                    • {car.fuelType} • {car.city}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <span className="text-xs font-black font-mono text-emerald-400">
                                    ${car.priceUsd?.toLocaleString()}
                                  </span>
                                </div>
                              </Link>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={handleSearchSubmit}
                          className="w-full px-4 py-2.5 bg-[#080D18] hover:bg-[#246BFD] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                        >
                          <span>Показати всі результати ({searchTotal})</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="p-4 space-y-4">
                    <div>
                      <p className="text-[10px] font-bold text-[#8491A5] uppercase tracking-wider mb-2">
                        Швидкий вибір марки
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_SEARCH_BRANDS.map((b) => (
                          <Link
                            key={b.slug}
                            href={`/cars?brand=${b.slug}`}
                            onClick={() => setIsSearchOpen(false)}
                            className="px-2.5 py-1.5 rounded bg-[#080D18] hover:bg-[#246BFD] text-xs font-semibold text-slate-200 hover:text-white border border-white/10 transition-colors"
                          >
                            {b.name}
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-3">
                      <p className="text-[10px] font-bold text-[#8491A5] uppercase tracking-wider mb-2">
                        Популярні категорії
                      </p>
                      <div className="grid grid-cols-2 gap-1.5 text-xs">
                        <Link
                          href="/cars?status=AVAILABLE"
                          onClick={() => setIsSearchOpen(false)}
                          className="px-3 py-2 rounded bg-[#080D18] hover:bg-white/5 text-slate-200 border border-white/10 flex items-center justify-between"
                        >
                          <span>🟢 В наявності</span>
                          <ArrowRight className="w-3 h-3 text-[#246BFD]" />
                        </Link>
                        <Link
                          href="/cars?bodyType=SUV"
                          onClick={() => setIsSearchOpen(false)}
                          className="px-3 py-2 rounded bg-[#080D18] hover:bg-white/5 text-slate-200 border border-white/10 flex items-center justify-between"
                        >
                          <span>Позашляховики SUV</span>
                          <ArrowRight className="w-3 h-3 text-[#246BFD]" />
                        </Link>
                        <Link
                          href="/cars?bodyType=Sedan"
                          onClick={() => setIsSearchOpen(false)}
                          className="px-3 py-2 rounded bg-[#080D18] hover:bg-white/5 text-slate-200 border border-white/10 flex items-center justify-between"
                        >
                          <span>Седани</span>
                          <ArrowRight className="w-3 h-3 text-[#246BFD]" />
                        </Link>
                        <Link
                          href="/cars?priceTo=15000"
                          onClick={() => setIsSearchOpen(false)}
                          className="px-3 py-2 rounded bg-[#080D18] hover:bg-white/5 text-slate-200 border border-white/10 flex items-center justify-between"
                        >
                          <span>Авто до $15,000</span>
                          <ArrowRight className="w-3 h-3 text-[#246BFD]" />
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* NAVIGATION LINKS (Desktop) */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 shrink-0">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative flex items-center gap-1.5 px-2 xl:px-2.5 py-2 rounded-md text-xs xl:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-white bg-white/10'
                      : 'text-[#8491A5] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0 ${isActive ? 'text-[#246BFD]' : 'text-[#8491A5]'}`} />
                  <span>{link.label}</span>
                  {link.badge ? (
                    <span className="bg-[#246BFD] text-white text-[10px] font-bold px-1.5 py-0.5 rounded min-w-4 text-center shrink-0">
                      {link.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* RIGHT ACTIONS */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Mobile Quick Search Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2 text-[#8491A5] hover:text-white rounded-md bg-white/5 border border-white/10"
              aria-label="Пошук"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* SPECIAL BUTTON: "ПРОДАТИ АВТО" -> /sell */}
            <Link
              href="/sell"
              className="flex items-center gap-1.5 bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs xl:text-[13px] font-bold px-3 xl:px-3.5 py-2 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Tag className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Продати авто</span>
              <span className="sm:hidden font-bold">Продати</span>
            </Link>

            {/* USER PROFILE / LOGIN */}
            {user ? (
              <div className="relative hidden sm:block">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/15 text-white text-xs sm:text-sm px-2.5 py-1.5 rounded-md transition-colors"
                >
                  <div className="w-6 h-6 rounded bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center font-bold text-xs">
                    {user.profile?.firstName?.[0] || user.email[0].toUpperCase()}
                  </div>
                  <span className="hidden sm:inline font-medium max-w-24 truncate">
                    {user.profile?.firstName || user.email.split('@')[0]}
                  </span>
                </button>

                {/* Dropdown Menu */}
                {isUserMenuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 bg-[#151E2E] border border-white/15 rounded-lg shadow-2xl py-1.5 z-50 text-sm"
                    onClick={() => setIsUserMenuOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-white/10">
                      <p className="font-semibold text-white truncate">
                        {user.profile?.firstName ? `${user.profile.firstName} ${user.profile.lastName || ''}` : user.email}
                      </p>
                      <p className="text-xs text-[#8491A5] truncate">{user.email}</p>
                      {isAdmin && (
                        <span className="inline-block mt-1 text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded font-bold">
                          ADMINISTRATOR
                        </span>
                      )}
                    </div>

                    {isAdmin && (
                      <Link
                        href="/admin"
                        className="flex items-center gap-2.5 px-4 py-2 text-amber-400 hover:bg-white/5 font-medium transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Панель керування</span>
                      </Link>
                    )}

                    <Link
                      href="/profile"
                      className="flex items-center gap-2.5 px-4 py-2 text-white hover:bg-white/5 transition-colors"
                    >
                      <UserIcon className="w-4 h-4 text-[#8491A5]" />
                      <span>Мій кабінет</span>
                    </Link>

                    <Link
                      href="/favorites"
                      className="flex items-center gap-2.5 px-4 py-2 text-white hover:bg-white/5 transition-colors"
                    >
                      <Heart className="w-4 h-4 text-[#8491A5]" />
                      <span>Обрані автомобілі</span>
                    </Link>

                    <Link
                      href="/messages"
                      className="flex items-center gap-2.5 px-4 py-2 text-white hover:bg-white/5 transition-colors"
                    >
                      <MessageSquare className="w-4 h-4 text-[#8491A5]" />
                      <span>Повідомлення</span>
                    </Link>

                    <div className="border-t border-white/10 my-1"></div>

                    <button
                      onClick={logout}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-red-400 hover:bg-red-500/10 transition-colors"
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
                className="hidden sm:flex items-center gap-1.5 bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/15 text-white text-xs sm:text-sm font-semibold px-3 py-2 rounded-md transition-colors"
              >
                <UserIcon className="w-4 h-4 text-[#8491A5]" />
                <span>Увійти</span>
              </button>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 text-[#8491A5] hover:text-white rounded-md bg-white/5 border border-white/10 transition-colors focus:outline-none"
              aria-label="Меню"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER OVERLAY */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <div className="relative z-10 w-full max-w-[330px] ml-auto h-full bg-[#080D18] border-l border-white/10 flex flex-col p-5 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <Link
                href="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-2.5"
              >
                <img src="/logo-icon.svg" alt="GotCar" className="h-8 w-auto shrink-0 object-contain" />
                <span className="font-black text-lg tracking-wider text-white">
                  GOT<span className="text-[#246BFD]">CAR</span>
                </span>
              </Link>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 text-[#8491A5] hover:text-white rounded-md bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {user && (
              <Link
                href="/profile"
                onClick={() => setIsMobileMenuOpen(false)}
                className="mt-4 p-3 rounded-md bg-[#151E2E] border border-white/10 flex items-center gap-3 hover:bg-[#1E2A3F]"
              >
                <div className="w-10 h-10 rounded bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center font-bold text-sm shrink-0">
                  {user.profile?.firstName?.[0] || user.email[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {user.profile?.firstName ? `${user.profile.firstName} ${user.profile.lastName || ''}` : user.email.split('@')[0]}
                  </p>
                  <p className="text-xs text-[#8491A5] truncate">{user.email}</p>
                </div>
                {isAdmin && (
                  <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-bold uppercase shrink-0">
                    Admin
                  </span>
                )}
              </Link>
            )}

            {/* Mobile Search Form + Instant Results */}
            <form onSubmit={handleSearchSubmit} className="mt-4 flex gap-1.5">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Марка, модель, місто..."
                  className="w-full bg-[#151E2E] text-white placeholder-[#8491A5] text-xs rounded-md pl-8 pr-3 py-2.5 border border-white/15 focus:outline-none focus:border-[#246BFD]"
                />
                <Search className="w-3.5 h-3.5 text-[#8491A5] absolute left-2.5 top-3" />
              </div>
              <button
                type="submit"
                className="px-3 py-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold rounded-md shrink-0"
              >
                Знайти
              </button>
            </form>

            {searchQuery.trim() && searchResults.length > 0 && (
              <div className="mt-2 bg-[#151E2E] border border-white/10 rounded-md divide-y divide-white/5 max-h-60 overflow-y-auto">
                {searchResults.map((car) => (
                  <Link
                    key={car.id}
                    href={`/cars/${car.id}`}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 hover:bg-white/5 text-xs"
                  >
                    <span className="font-bold text-white truncate pr-2">
                      {formatVehicleTitle(car, { includeYear: true })}
                    </span>
                    <span className="font-mono font-bold text-emerald-400 shrink-0">
                      ${car.priceUsd?.toLocaleString()}
                    </span>
                  </Link>
                ))}
              </div>
            )}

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
                    className={`flex items-center justify-between p-3 rounded-md transition-colors ${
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
                      <span className="bg-[#246BFD] text-white text-[10px] font-bold px-2 py-0.5 rounded">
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
                  className="flex items-center gap-3 p-3 rounded-md text-white hover:bg-white/5 font-medium"
                >
                  <UserIcon className="w-5 h-5 text-[#246BFD]" />
                  <span className="text-sm">Мій кабінет</span>
                </Link>
              )}

              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 p-3 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm font-semibold mt-2"
                >
                  <ShieldCheck className="w-5 h-5" />
                  <span>Панель адміністратора</span>
                </Link>
              )}
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2 mt-4">
              <Link
                href="/sell"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 w-full bg-[#246BFD] hover:bg-[#1D58D8] text-white text-sm font-bold py-3 rounded-md"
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
                  className="flex items-center justify-center gap-2 w-full bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold py-2.5 rounded-md border border-red-500/20"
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
                  className="flex items-center justify-center gap-2 w-full bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white text-sm font-semibold py-2.5 rounded-md"
                >
                  <UserIcon className="w-4 h-4 text-[#8491A5]" />
                  <span>Увійти в акаунт</span>
                </button>
              )}

              <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-2">
                <a
                  href="https://www.instagram.com/gotcar.official"
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-pink-500/10 hover:bg-pink-500/20 text-pink-400 border border-pink-500/20 text-xs font-semibold"
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                  <span>Instagram</span>
                </a>
                <a
                  href="https://t.me/gotcarofficial"
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 text-xs font-semibold"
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
