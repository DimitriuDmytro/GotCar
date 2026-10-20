'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  SlidersHorizontal,
  X,
  Search,
  RotateCcw,
  BookmarkPlus,
  ArrowUpDown,
  Car,
} from 'lucide-react';
import { api } from '@/lib/api';
import { VehicleCard } from '@/components/cards/VehicleCard';
import { useAuth } from '@/context/AuthContext';

const CURRENT_YEAR = new Date().getFullYear();
const YEARS_LIST = Array.from({ length: CURRENT_YEAR - 1990 + 1 }, (_, i) => CURRENT_YEAR - i);

function CarsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, openAuthModal } = useAuth();

  // URL Query Sync
  const currentBrand = searchParams.get('brand') || '';
  const currentModel = searchParams.get('model') || '';
  const currentPriceFrom = searchParams.get('priceFrom') || '';
  const currentPriceTo = searchParams.get('priceTo') || '';
  const currentYearFrom = searchParams.get('yearFrom') || '';
  const currentYearTo = searchParams.get('yearTo') || '';
  const currentMileageTo = searchParams.get('mileageTo') || '';
  const currentBodyType = searchParams.get('bodyType') || '';
  const currentFuelType = searchParams.get('fuelType') || '';
  const currentGearbox = searchParams.get('gearbox') || '';
  const currentDriveType = searchParams.get('driveType') || '';
  const currentCity = searchParams.get('city') || '';
  const currentSort = searchParams.get('sort') || 'newest';
  const currentSearch = searchParams.get('search') || '';
  const currentStatus = searchParams.get('status') || '';
  const currentPage = Number(searchParams.get('page')) || 1;

  // Local filter states
  const [brand, setBrand] = useState(currentBrand);
  const [model, setModel] = useState(currentModel);
  const [priceFrom, setPriceFrom] = useState(currentPriceFrom);
  const [priceTo, setPriceTo] = useState(currentPriceTo);
  const [yearFrom, setYearFrom] = useState(currentYearFrom);
  const [yearTo, setYearTo] = useState(currentYearTo);
  const [mileageTo, setMileageTo] = useState(currentMileageTo);
  const [bodyType, setBodyType] = useState(currentBodyType);
  const [fuelType, setFuelType] = useState(currentFuelType);
  const [gearbox, setGearbox] = useState(currentGearbox);
  const [driveType, setDriveType] = useState(currentDriveType);
  const [city, setCity] = useState(currentCity);
  const [sort, setSort] = useState(currentSort);
  const [search, setSearch] = useState(currentSearch);
  const [status, setStatus] = useState(currentStatus);

  // Metadata
  const [brands, setBrands] = useState<any[]>([]);
  const [cars, setCars] = useState<any[]>([]);
  const [pagination, setPagination] = useState<any>({ total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  // Sync state when URL changes
  useEffect(() => {
    setBrand(currentBrand);
    setModel(currentModel);
    setPriceFrom(currentPriceFrom);
    setPriceTo(currentPriceTo);
    setYearFrom(currentYearFrom);
    setYearTo(currentYearTo);
    setMileageTo(currentMileageTo);
    setBodyType(currentBodyType);
    setFuelType(currentFuelType);
    setGearbox(currentGearbox);
    setDriveType(currentDriveType);
    setCity(currentCity);
    setSort(currentSort);
    setSearch(currentSearch);
    setStatus(currentStatus);
  }, [searchParams]);

  // Load brands list
  useEffect(() => {
    api.getBrands().then((res) => {
      if (res.success) setBrands(res.brands || []);
    });
  }, []);

  // Fetch listings based on URL query
  useEffect(() => {
    async function fetchListings() {
      setIsLoading(true);
      try {
        const res = await api.getListings({
          brand: currentBrand,
          model: currentModel,
          priceFrom: currentPriceFrom,
          priceTo: currentPriceTo,
          yearFrom: currentYearFrom,
          yearTo: currentYearTo,
          mileageTo: currentMileageTo,
          bodyType: currentBodyType,
          fuelType: currentFuelType,
          gearbox: currentGearbox,
          driveType: currentDriveType,
          city: currentCity,
          sort: currentSort,
          search: currentSearch,
          status: currentStatus || undefined,
          page: currentPage,
          limit: 12,
        });

        if (res.success) {
          setCars(res.items || []);
          setPagination(res.pagination || { total: 0, totalPages: 1 });
        }
      } catch (err) {
        console.error('Error fetching catalog:', err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchListings();
  }, [searchParams]);

  // Apply filters to URL
  const applyFilters = (customPage = 1, overrides: Record<string, string> = {}) => {
    const params = new URLSearchParams();
    const effectiveBrand = overrides.brand !== undefined ? overrides.brand : brand;
    const effectiveModel = overrides.model !== undefined ? overrides.model : model;
    const effectivePriceFrom = overrides.priceFrom !== undefined ? overrides.priceFrom : priceFrom;
    const effectivePriceTo = overrides.priceTo !== undefined ? overrides.priceTo : priceTo;
    const effectiveYearFrom = overrides.yearFrom !== undefined ? overrides.yearFrom : yearFrom;
    const effectiveYearTo = overrides.yearTo !== undefined ? overrides.yearTo : yearTo;
    const effectiveMileageTo = overrides.mileageTo !== undefined ? overrides.mileageTo : mileageTo;
    const effectiveBodyType = overrides.bodyType !== undefined ? overrides.bodyType : bodyType;
    const effectiveFuelType = overrides.fuelType !== undefined ? overrides.fuelType : fuelType;
    const effectiveGearbox = overrides.gearbox !== undefined ? overrides.gearbox : gearbox;
    const effectiveDriveType = overrides.driveType !== undefined ? overrides.driveType : driveType;
    const effectiveCity = overrides.city !== undefined ? overrides.city : city;
    const effectiveSort = overrides.sort !== undefined ? overrides.sort : sort;
    const effectiveSearch = overrides.search !== undefined ? overrides.search : search;
    const effectiveStatus = overrides.status !== undefined ? overrides.status : status;

    if (effectiveBrand) params.append('brand', effectiveBrand);
    if (effectiveModel) params.append('model', effectiveModel);
    if (effectivePriceFrom) params.append('priceFrom', effectivePriceFrom);
    if (effectivePriceTo) params.append('priceTo', effectivePriceTo);
    if (effectiveYearFrom) params.append('yearFrom', effectiveYearFrom);
    if (effectiveYearTo) params.append('yearTo', effectiveYearTo);
    if (effectiveMileageTo) params.append('mileageTo', effectiveMileageTo);
    if (effectiveBodyType) params.append('bodyType', effectiveBodyType);
    if (effectiveFuelType) params.append('fuelType', effectiveFuelType);
    if (effectiveGearbox) params.append('gearbox', effectiveGearbox);
    if (effectiveDriveType) params.append('driveType', effectiveDriveType);
    if (effectiveCity) params.append('city', effectiveCity);
    if (effectiveSort) params.append('sort', effectiveSort);
    if (effectiveSearch) params.append('search', effectiveSearch);
    if (effectiveStatus) params.append('status', effectiveStatus);
    if (customPage > 1) params.append('page', String(customPage));

    router.push(`/cars?${params.toString()}`);
    setIsMobileFiltersOpen(false);
  };

  const resetFilters = () => {
    setBrand('');
    setModel('');
    setPriceFrom('');
    setPriceTo('');
    setYearFrom('');
    setYearTo('');
    setMileageTo('');
    setBodyType('');
    setFuelType('');
    setGearbox('');
    setDriveType('');
    setCity('');
    setSearch('');
    setStatus('');
    router.push('/cars');
    setIsMobileFiltersOpen(false);
  };

  // Dependent Models
  const activeBrandObj = brands.find((b) => b.slug === brand || b.id === brand);
  const availableModels = activeBrandObj?.models || [];

  const handleSaveSearch = async () => {
    if (!user) {
      openAuthModal();
      return;
    }
    const name = prompt('Вкажіть назву для збереженого пошуку:', `${brand ? brand.toUpperCase() : 'Авто'} до $${priceTo || 'будь-яка'}`);
    if (name) {
      try {
        await api.saveSearch({
          name,
          criteria: { brand, model, priceTo, yearFrom, bodyType },
        });
        alert('Пошук збережено! Ви отримуватимете сповіщення про нові авто за цими параметрами.');
      } catch (e: any) {
        alert(e.message || 'Помилка збереження.');
      }
    }
  };

  const bodyTypes = ['SUV', 'Sedan', 'Coupe', 'Hatchback', 'Wagon', 'Convertible', 'Pickup', 'Minivan'];
  const fuelTypes = ['Бензин', 'Дизель', 'Гібрид', 'Електро', 'LPG'];
  const gearboxes = ['Автомат', 'Механіка', 'Робот', 'Варіатор'];
  const driveTypes = ['Повний', 'Передній', 'Задній'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 sm:py-8 space-y-6">
      {/* Top Header / Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-[#080D18]">Каталог перевірених автомобілів</h1>
          <div className="flex flex-wrap items-center gap-2 mt-0.5">
            <p className="text-xs text-slate-500">
              Знайдено <span className="font-bold text-[#246BFD]">{pagination.total}</span> пропозицій
            </p>
            {currentSearch && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-[#246BFD] text-xs font-bold">
                <span>Пошук: «{currentSearch}»</span>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    applyFilters(1, { search: '' });
                  }}
                  className="hover:text-slate-900"
                  title="Очистити пошук"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Mobile Filter Button */}
          <button
            onClick={() => setIsMobileFiltersOpen(true)}
            className="lg:hidden flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#080D18] text-white text-xs font-semibold"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#246BFD]" />
            <span>Фільтри</span>
          </button>

          {/* Save Search Button */}
          <button
            onClick={handleSaveSearch}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#246BFD] text-xs font-semibold transition-colors border border-slate-200"
            title="Зберегти пошук та отримувати сповіщення"
          >
            <BookmarkPlus className="w-4 h-4 text-[#246BFD]" />
            <span className="hidden sm:inline">Зберегти пошук</span>
          </button>

          {/* Sorting Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-100 rounded-xl px-3 py-2 border border-slate-200">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                const params = new URLSearchParams(searchParams.toString());
                params.set('sort', e.target.value);
                params.delete('page');
                router.push(`/cars?${params.toString()}`);
              }}
              className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="newest">Найновіші спочатку</option>
              <option value="cheapest">Найдешевші</option>
              <option value="most_expensive">Найдорожчі</option>
              <option value="mileage_asc">Найменший пробіг</option>
              <option value="mileage_desc">Найбільший пробіг</option>
            </select>
          </div>
        </div>
      </div>

      {/* Availability Status Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: '', label: 'Всі пропозиції' },
          { id: 'AVAILABLE', label: '🟢 В наявності' },
          { id: 'RESERVED', label: '🟡 Заброньовані' },
          { id: 'SOLD', label: '🔴 Продані (Архів)' },
        ].map((tab) => {
          const isActive = (currentStatus || '') === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setStatus(tab.id);
                const p = new URLSearchParams(searchParams.toString());
                if (tab.id) p.set('status', tab.id);
                else p.delete('status');
                p.delete('page');
                router.push(`/cars?${p.toString()}`);
              }}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap border ${
                isActive
                  ? 'bg-[#080D18] text-white border-[#080D18] shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 2-COLUMN LAYOUT: FILTERS (Left) + RESULTS (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* DESKTOP FILTERS SIDEBAR */}
        <aside className="hidden lg:block lg:col-span-1 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-premium sticky top-28 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="font-extrabold text-sm uppercase tracking-wider text-[#080D18] flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#246BFD]" />
              Фільтри
            </span>
            <button
              onClick={resetFilters}
              className="text-xs text-slate-400 hover:text-[#246BFD] flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Скинути
            </button>
          </div>

          {/* Quick Keyword Search */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Ключові слова</label>
            <div className="relative flex items-center">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    applyFilters(1, { search });
                  }
                }}
                placeholder="VIN, місто, марка, модель..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 pl-9 pr-7 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
              />
              <button
                type="button"
                onClick={() => applyFilters(1, { search })}
                className="absolute left-3 top-2.5 text-slate-400 hover:text-[#246BFD]"
                title="Шукати"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    applyFilters(1, { search: '' });
                  }}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
                  title="Очистити"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Brand */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Марка</label>
            <select
              value={brand}
              onChange={(e) => {
                const val = e.target.value;
                setBrand(val);
                setModel('');
                applyFilters(1, { brand: val, model: '' });
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
            >
              <option value="">Всі марки</option>
              {brands.map((b: any) => (
                <option key={b.id || b.slug} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Model (Dependent) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Модель</label>
            <select
              value={model}
              onChange={(e) => {
                const val = e.target.value;
                setModel(val);
                applyFilters(1, { model: val });
              }}
              disabled={!brand}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD] disabled:opacity-40"
            >
              <option value="">Всі моделі</option>
              {availableModels.map((m: any) => (
                <option key={m.id} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          {/* Year Range (перше рік від, друге рік до) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Рік випуску</label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={yearFrom}
                onChange={(e) => {
                  const val = e.target.value;
                  setYearFrom(val);
                  applyFilters(1, { yearFrom: val });
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
              >
                <option value="">Рік від</option>
                {YEARS_LIST.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <select
                value={yearTo}
                onChange={(e) => {
                  const val = e.target.value;
                  setYearTo(val);
                  applyFilters(1, { yearTo: val });
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
              >
                <option value="">Рік до</option>
                {YEARS_LIST.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Price Range */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Ціна, $</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Від"
                value={priceFrom}
                onChange={(e) => setPriceFrom(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') applyFilters(1); }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
              />
              <input
                type="number"
                placeholder="До"
                value={priceTo}
                onChange={(e) => setPriceTo(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') applyFilters(1); }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
              />
            </div>
          </div>

          {/* Body Type */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Тип кузова</label>
            <select
              value={bodyType}
              onChange={(e) => {
                const val = e.target.value;
                setBodyType(val);
                applyFilters(1, { bodyType: val });
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
            >
              <option value="">Всі типи кузова</option>
              {bodyTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Fuel Type */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Пальне</label>
            <select
              value={fuelType}
              onChange={(e) => {
                const val = e.target.value;
                setFuelType(val);
                applyFilters(1, { fuelType: val });
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
            >
              <option value="">Будь-яке пальне</option>
              {fuelTypes.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          {/* Gearbox */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Коробка передач</label>
            <select
              value={gearbox}
              onChange={(e) => {
                const val = e.target.value;
                setGearbox(val);
                applyFilters(1, { gearbox: val });
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
            >
              <option value="">Всі коробки</option>
              {gearboxes.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Drive Type */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Привід</label>
            <select
              value={driveType}
              onChange={(e) => {
                const val = e.target.value;
                setDriveType(val);
                applyFilters(1, { driveType: val });
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
            >
              <option value="">Будь-який привід</option>
              {driveTypes.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => applyFilters(1)}
            className="w-full bg-[#246BFD] hover:bg-[#1D58D8] text-white py-3 rounded-xl font-bold text-xs shadow-md shadow-[#246BFD]/25 transition-all"
          >
            Застосувати фільтри
          </button>
        </aside>

        {/* RESULTS GRID (Right) */}
        <div className="lg:col-span-3 space-y-6">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="bg-white rounded-2xl h-84 animate-pulse border border-slate-200" />
              ))}
            </div>
          ) : cars.length === 0 ? (
            /* Empty State */
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-premium space-y-4">
              <div className="w-16 h-16 rounded-full bg-blue-50 text-[#246BFD] flex items-center justify-center mx-auto">
                <Car className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-[#080D18]">Автомобілів за такими критеріями не знайдено</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Спробуйте розширити пошук або скинути частину фільтрів, щоб переглянути більше пропозицій.
              </p>
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-md transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Скинути всі фільтри</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {cars.map((car) => (
                <VehicleCard key={car.id} car={car} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => applyFilters(p)}
                  className={`w-10 h-10 rounded-xl text-xs font-bold transition-all ${
                    p === currentPage
                      ? 'bg-[#246BFD] text-white shadow-md shadow-[#246BFD]/30'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MOBILE FILTERS DRAWER */}
      {isMobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm lg:hidden">
          <div className="w-full max-w-xs sm:max-w-sm bg-white h-full p-6 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="font-bold text-base text-[#080D18]">Фільтри пошуку</span>
              <button onClick={() => setIsMobileFiltersOpen(false)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Марка</label>
              <select
                value={brand}
                onChange={(e) => {
                  setBrand(e.target.value);
                  setModel('');
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
              >
                <option value="">Всі марки</option>
                {brands.map((b: any) => (
                  <option key={b.id || b.slug} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Модель</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                disabled={!brand}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
              >
                <option value="">Всі моделі</option>
                {availableModels.map((m: any) => (
                  <option key={m.id} value={m.slug}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Рік випуску (перше рік від, друге рік до) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Рік випуску</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={yearFrom}
                  onChange={(e) => setYearFrom(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                >
                  <option value="">Рік від</option>
                  {YEARS_LIST.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <select
                  value={yearTo}
                  onChange={(e) => setYearTo(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                >
                  <option value="">Рік до</option>
                  {YEARS_LIST.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Ціна */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Ціна, $</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={priceFrom}
                  onChange={(e) => setPriceFrom(e.target.value)}
                  placeholder="Від"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                />
                <input
                  type="number"
                  value={priceTo}
                  onChange={(e) => setPriceTo(e.target.value)}
                  placeholder="До"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                />
              </div>
            </div>

            <div className="pt-4 flex gap-2">
              <button
                onClick={resetFilters}
                className="flex-1 py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Скинути
              </button>
              <button
                onClick={() => applyFilters(1)}
                className="flex-1 py-3 rounded-xl bg-[#246BFD] text-white text-xs font-bold shadow-md shadow-[#246BFD]/30"
              >
                Показати
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CatalogPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm font-semibold">Завантаження каталогу...</div>}>
      <CarsContent />
    </Suspense>
  );
}
