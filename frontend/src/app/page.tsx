'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ShieldCheck,
  ArrowRight,
  PhoneCall,
  Car,
  ChevronRight,
  FileCheck,
} from 'lucide-react';
import { api } from '@/lib/api';
import { VehicleCard } from '@/components/cards/VehicleCard';
import { BrandLogo } from '@/components/common/BrandLogo';

const CURRENT_YEAR = new Date().getFullYear();
const YEARS_LIST = Array.from({ length: CURRENT_YEAR - 1990 + 1 }, (_, i) => CURRENT_YEAR - i);

export default function HomePage() {
  const router = useRouter();

  // Search state
  const [brands, setBrands] = useState<any[]>([]);
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [priceTo, setPriceTo] = useState('');

  // Listings data
  const [featuredCars, setFeaturedCars] = useState<any[]>([]);
  const [newestCars, setNewestCars] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [brandsRes, featuredRes, newestRes] = await Promise.all([
          api.getBrands(),
          api.getListings({ limit: 4, sort: 'newest' }),
          api.getListings({ limit: 8, sort: 'newest' }),
        ]);

        if (brandsRes.success) setBrands(brandsRes.brands || []);
        if (featuredRes.success) setFeaturedCars(featuredRes.items || []);
        if (newestRes.success) setNewestCars(newestRes.items || []);
      } catch (err) {
        console.error('Error loading home data:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedBrand) params.append('brand', selectedBrand);
    if (selectedModel) params.append('model', selectedModel);
    if (yearFrom) params.append('yearFrom', yearFrom);
    if (yearTo) params.append('yearTo', yearTo);
    if (priceTo) params.append('priceTo', priceTo);
    router.push(`/cars?${params.toString()}`);
  };

  const currentModels =
    brands.find((b) => b.slug === selectedBrand || b.id === selectedBrand)?.models || [];

  const popularBrandsList = React.useMemo(() => {
    const popularPriority = [
      'bmw',
      'mercedes-benz',
      'audi',
      'porsche',
      'volkswagen',
      'toyota',
      'lexus',
      'land-rover',
    ];
    const priorityItems = popularPriority
      .map((slug) => brands.find((b) => b.slug === slug))
      .filter((b): b is any => Boolean(b));

    const remaining = brands.filter((b) => !popularPriority.includes(b.slug));
    const merged = [...priorityItems, ...remaining];
    return merged.slice(0, 8);
  }, [brands]);

  return (
    <div className="space-y-10 sm:space-y-14 pb-28 sm:pb-16">
      {/* 1. HERO SECTION */}
      <section className="relative z-20 bg-[#080D18] text-white pt-8 pb-12 sm:pt-14 sm:pb-16 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#151E2E] border-l-2 border-[#246BFD] text-xs font-bold uppercase tracking-wider text-slate-200">
              <span>Перевірений автомобільний каталог України</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
              Знайди автомобіль своєї мрії
            </h1>

            <p className="text-sm sm:text-base text-[#8491A5] font-normal leading-relaxed max-w-2xl">
              Переглядай перевірені пропозиції та знаходь авто без зайвих складнощів. Кожне авто проходить комплексну перевірку експертами GotCar.
            </p>
          </div>

          {/* QUICK SEARCH WIDGET */}
          <div className="mt-6 sm:mt-8 bg-[#151E2E] border border-white/15 rounded-lg p-4 sm:p-5 shadow-dark">
            <form onSubmit={handleHeroSearch} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {/* Brand Selector */}
              <div>
                <label className="block text-[11px] font-bold text-[#8491A5] uppercase tracking-wider mb-1.5">
                  Марка
                </label>
                <select
                  value={selectedBrand}
                  onChange={(e) => {
                    setSelectedBrand(e.target.value);
                    setSelectedModel('');
                  }}
                  className="w-full bg-[#080D18] text-white text-xs sm:text-sm font-medium border border-white/15 rounded-md px-3 py-2.5 focus:outline-none focus:border-[#246BFD] transition-colors"
                >
                  <option value="">Всі марки</option>
                  {brands.map((b: any) => (
                    <option key={b.id || b.slug} value={b.slug}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Model */}
              <div>
                <label className="block text-[11px] font-bold text-[#8491A5] uppercase tracking-wider mb-1.5">
                  Модель
                </label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  disabled={!selectedBrand}
                  className="w-full bg-[#080D18] text-white text-xs sm:text-sm font-medium border border-white/15 rounded-md px-3 py-2.5 focus:outline-none focus:border-[#246BFD] transition-colors disabled:opacity-40"
                >
                  <option value="">Всі моделі</option>
                  {currentModels.map((m: any) => (
                    <option key={m.id} value={m.slug}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Рік від */}
              <div>
                <label className="block text-[11px] font-bold text-[#8491A5] uppercase tracking-wider mb-1.5">
                  Рік від
                </label>
                <select
                  value={yearFrom}
                  onChange={(e) => setYearFrom(e.target.value)}
                  className="w-full bg-[#080D18] text-white text-xs sm:text-sm font-medium border border-white/15 rounded-md px-3 py-2.5 focus:outline-none focus:border-[#246BFD] transition-colors"
                >
                  <option value="">Рік від</option>
                  {YEARS_LIST.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              {/* Рік до */}
              <div>
                <label className="block text-[11px] font-bold text-[#8491A5] uppercase tracking-wider mb-1.5">
                  Рік до
                </label>
                <select
                  value={yearTo}
                  onChange={(e) => setYearTo(e.target.value)}
                  className="w-full bg-[#080D18] text-white text-xs sm:text-sm font-medium border border-white/15 rounded-md px-3 py-2.5 focus:outline-none focus:border-[#246BFD] transition-colors"
                >
                  <option value="">Рік до</option>
                  {YEARS_LIST.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              {/* Ціна до ($) */}
              <div>
                <label className="block text-[11px] font-bold text-[#8491A5] uppercase tracking-wider mb-1.5">
                  Ціна до ($)
                </label>
                <input
                  type="number"
                  placeholder="напр. 50000"
                  value={priceTo}
                  onChange={(e) => setPriceTo(e.target.value)}
                  className="w-full bg-[#080D18] text-white text-xs sm:text-sm font-medium border border-white/15 rounded-md px-3 py-2.5 focus:outline-none focus:border-[#246BFD] transition-colors placeholder-[#8491A5]"
                />
              </div>

              {/* Submit Button */}
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs sm:text-sm font-bold py-2.5 px-5 rounded-md transition-colors"
                >
                  <Search className="w-4 h-4" />
                  <span>Знайти авто</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 2. POPULAR BRANDS QUICK SELECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-5">
          <div className="border-l-4 border-[#246BFD] pl-3">
            <h2 className="text-xl sm:text-2xl font-black text-[#080D18]">Популярні бренди</h2>
            <p className="text-xs sm:text-sm text-slate-500">Оберіть марку для швидкого перегляду пропозицій</p>
          </div>
          <Link
            href="/cars"
            className="text-xs font-bold text-[#246BFD] hover:text-[#1D58D8] flex items-center gap-1"
          >
            <span>Всі марки</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2.5">
          {popularBrandsList.map((b) => (
            <Link
              key={b.id || b.slug}
              href={`/cars?brand=${b.slug}`}
              className="bg-white rounded-md p-3.5 border border-slate-200 hover:border-[#246BFD] transition-colors text-center flex flex-col items-center justify-center gap-2 group"
            >
              <div className="w-12 h-12 flex items-center justify-center p-1.5">
                <BrandLogo
                  slug={b.slug}
                  name={b.name}
                  logoUrl={b.logoUrl}
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-bold text-xs text-slate-800 group-hover:text-[#246BFD] transition-colors truncate max-w-full">
                {b.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 2.1 POPULAR MODELS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-5">
          <div className="border-l-4 border-[#246BFD] pl-3">
            <h2 className="text-xl sm:text-2xl font-black text-[#080D18]">Популярні моделі</h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Найбільш запитувані моделі з перевіреною історією та повною комплектацією
            </p>
          </div>
          <Link
            href="/cars"
            className="text-xs font-bold text-[#246BFD] hover:text-[#1D58D8] flex items-center gap-1"
          >
            <span>Всі авто</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          {[
            { brand: 'BMW', model: '5 Series', brandSlug: 'bmw', modelSlug: '5-series', body: 'Седан' },
            { brand: 'BMW', model: 'X5', brandSlug: 'bmw', modelSlug: 'x5', body: 'SUV' },
            { brand: 'Mercedes-Benz', model: 'E-Class', brandSlug: 'mercedes-benz', modelSlug: 'e-class', body: 'Седан' },
            { brand: 'Audi', model: 'A6', brandSlug: 'audi', modelSlug: 'a6', body: 'Седан / Універсал' },
            { brand: 'Porsche', model: 'Cayenne', brandSlug: 'porsche', modelSlug: 'cayenne', body: 'Преміум SUV' },
            { brand: 'Volkswagen', model: 'Passat', brandSlug: 'volkswagen', modelSlug: 'passat', body: 'Седан / Універсал' },
          ].map((item, idx) => {
            const count = newestCars.filter((c) => {
              const bName = c.brand?.name || c.brandName || '';
              const mName = c.model?.name || c.modelName || '';
              return (
                bName.toLowerCase().includes(item.brand.toLowerCase()) &&
                mName.toLowerCase().includes(item.model.toLowerCase())
              );
            }).length;

            return (
              <Link
                key={idx}
                href={`/cars?brand=${item.brandSlug}&search=${encodeURIComponent(item.model)}`}
                className="bg-white rounded-md p-3.5 border border-slate-200 hover:border-[#246BFD] transition-colors group flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                    {item.body}
                  </span>
                  <h3 className="font-bold text-sm text-[#080D18] group-hover:text-[#246BFD] transition-colors line-clamp-1">
                    {item.brand} {item.model}
                  </h3>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                  <span>{count > 0 ? `${count} в наявності` : 'Каталог'}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#246BFD]" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. NEW ARRIVALS / FEATURED LISTINGS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div className="border-l-4 border-[#246BFD] pl-3">
            <span className="block text-[11px] font-bold uppercase text-[#246BFD] tracking-wider">
              Свіжі надходження
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#080D18]">Нові автомобілі на платформі</h2>
          </div>
          <Link
            href="/cars?sort=newest"
            className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-md bg-white border border-slate-200 hover:border-slate-400 text-xs font-bold text-[#080D18] transition-colors"
          >
            <span>Дивитися всі ({newestCars.length})</span>
            <ArrowRight className="w-4 h-4 text-[#246BFD]" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-lg h-80 animate-pulse border border-slate-200" />
            ))}
          </div>
        ) : newestCars.length === 0 ? (
          <div className="bg-white rounded-lg p-10 text-center border border-slate-200 max-w-2xl mx-auto space-y-4">
            <div className="w-12 h-12 rounded-md bg-blue-50 text-[#246BFD] flex items-center justify-center mx-auto">
              <Car className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[#080D18]">Каталог оновлюється</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              Наші експерти завершують перевірку та діагностику перших автомобілів. Ви можете розмістити заявку на продаж свого авто або перевірити будь-який VIN-код прямо зараз.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/sell"
                className="px-5 py-2.5 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-md text-xs font-bold transition-colors"
              >
                Продати авто через GotCar
              </Link>
              <Link
                href="/vin-check"
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-bold transition-colors"
              >
                Перевірити за VIN-кодом
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {newestCars.slice(0, 8).map((car) => (
              <VehicleCard key={car.id} car={car} />
            ))}
          </div>
        )}

        <div className="mt-6 text-center sm:hidden">
          <Link
            href="/cars"
            className="inline-flex items-center justify-center gap-2 w-full py-3 bg-white border border-slate-200 text-[#080D18] font-bold text-sm rounded-md"
          >
            <span>Переглянути весь каталог</span>
            <ArrowRight className="w-4 h-4 text-[#246BFD]" />
          </Link>
        </div>
      </section>

      {/* 4. CTA: "ХОЧЕТЕ ПРОДАТИ АВТОМОБІЛЬ?" */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#080D18] text-white rounded-lg p-7 sm:p-10 border border-white/10">
          <div className="max-w-2xl space-y-3">
            <span className="inline-block bg-[#151E2E] border-l-2 border-[#246BFD] text-slate-200 text-xs font-bold px-3 py-1 uppercase tracking-wider">
              Сервіс комісійного продажу GotCar
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-white leading-tight">
              Хочете продати автомобіль?
            </h2>
            <p className="text-sm sm:text-base text-[#8491A5] leading-relaxed">
              Зв&apos;яжіться з GotCar — ми допоможемо підготувати та розмістити ваше авто на платформі. Вам не потрібно витрачати час на дзвінки чи складання описів — усе робить наша команда.
            </p>

            <div className="pt-3 flex flex-wrap items-center gap-3">
              <Link
                href="/sell"
                className="flex items-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white font-bold px-6 py-3 rounded-md text-xs sm:text-sm transition-colors"
              >
                <span>Розмістити автомобіль</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/faq"
                className="flex items-center gap-2 px-5 py-3 rounded-md bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/15 text-white font-semibold text-xs sm:text-sm transition-colors"
              >
                <span>Як це працює?</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. WHY GOTCAR ADVANTAGES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-l-4 border-[#246BFD] pl-3 mb-6">
          <h2 className="text-2xl sm:text-3xl font-black text-[#080D18]">Чому обирають GotCar</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Створюємо новий стандарт безпеки та комфорту при купівлі перевіреного транспорту
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-lg p-6 border border-slate-200 space-y-3">
            <div className="w-10 h-10 rounded-md bg-slate-900 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-[#246BFD]" />
            </div>
            <h3 className="text-lg font-bold text-[#080D18]">Повна перевірка історії та VIN</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Жодних «котів у мішку». Кожне авто перевіряється на наявність ДТП, юридичних обмежень, реальний пробіг та історію обслуговування.
            </p>
          </div>

          <div className="bg-white rounded-lg p-6 border border-slate-200 space-y-3">
            <div className="w-10 h-10 rounded-md bg-slate-900 text-white flex items-center justify-center">
              <FileCheck className="w-5 h-5 text-[#246BFD]" />
            </div>
            <h3 className="text-lg font-bold text-[#080D18]">Модеровані оголошення</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              На GotCar публікують авто виключно сертифіковані менеджери платформи. Тільки справжні якісні фотографії та правдиві описи.
            </p>
          </div>

          <div className="bg-white rounded-lg p-6 border border-slate-200 space-y-3">
            <div className="w-10 h-10 rounded-md bg-slate-900 text-white flex items-center justify-center">
              <PhoneCall className="w-5 h-5 text-[#246BFD]" />
            </div>
            <h3 className="text-lg font-bold text-[#080D18]">Прямий контактний хаб</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Зв&apos;язуйтесь через будь-який зручний канал: Telegram, WhatsApp, Viber або живий чат на платформі. Ми завжди на зв&apos;язку.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
