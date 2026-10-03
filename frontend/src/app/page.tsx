'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ShieldCheck,
  CheckCircle,
  ArrowRight,
  Sparkles,
  PhoneCall,
  Clock,
  Car,
  ChevronRight,
  FileCheck,
} from 'lucide-react';
import { api } from '@/lib/api';
import { VehicleCard } from '@/components/cards/VehicleCard';

export default function HomePage() {
  const router = useRouter();

  // Search state
  const [brands, setBrands] = useState<any[]>([]);
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [priceTo, setPriceTo] = useState('');
  const [yearFrom, setYearFrom] = useState('');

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
    if (priceTo) params.append('priceTo', priceTo);
    if (yearFrom) params.append('yearFrom', yearFrom);
    router.push(`/cars?${params.toString()}`);
  };

  const currentModels =
    brands.find((b) => b.slug === selectedBrand || b.id === selectedBrand)?.models || [];

  return (
    <div className="space-y-16 pb-16">
      {/* 1. HERO SECTION */}
      <section className="relative bg-[#080D18] text-white pt-16 pb-24 overflow-hidden border-b border-white/10">
        {/* Subtle background glow & automotive silhouette */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-[#246BFD]/20 via-transparent to-transparent pointer-events-none" />
        <div className="absolute right-0 top-1/4 -mr-40 opacity-15 pointer-events-none">
          <Car className="w-[600px] h-[600px] text-[#246BFD]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#151E2E] border border-white/10 text-xs font-semibold text-[#246BFD]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Автомобільна площадка нового покоління</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight">
              Знайди автомобіль <br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-[#246BFD]">
                своєї мрії
              </span>
            </h1>

            <p className="text-lg text-[#8491A5] font-normal leading-relaxed max-w-2xl">
              Переглядай перевірені пропозиції та знаходь авто без зайвих складнощів. Кожне авто проходить комплексну перевірку експертами GotCar.
            </p>
          </div>

          {/* QUICK SEARCH WIDGET (Card inside Hero) */}
          <div className="mt-10 bg-[#151E2E]/90 backdrop-blur-xl border border-white/15 rounded-3xl p-6 shadow-2xl">
            <form onSubmit={handleHeroSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Brand */}
              <div>
                <label className="block text-xs font-semibold text-[#8491A5] uppercase tracking-wider mb-1.5">
                  Марка
                </label>
                <select
                  value={selectedBrand}
                  onChange={(e) => {
                    setSelectedBrand(e.target.value);
                    setSelectedModel('');
                  }}
                  className="w-full bg-[#080D18] text-white text-sm font-medium border border-white/10 rounded-xl px-3.5 py-3 focus:outline-none focus:border-[#246BFD] transition-colors"
                >
                  <option value="">Всі марки</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.slug}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Model */}
              <div>
                <label className="block text-xs font-semibold text-[#8491A5] uppercase tracking-wider mb-1.5">
                  Модель
                </label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  disabled={!selectedBrand}
                  className="w-full bg-[#080D18] text-white text-sm font-medium border border-white/10 rounded-xl px-3.5 py-3 focus:outline-none focus:border-[#246BFD] transition-colors disabled:opacity-40"
                >
                  <option value="">Всі моделі</option>
                  {currentModels.map((m: any) => (
                    <option key={m.id} value={m.slug}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Price To */}
              <div>
                <label className="block text-xs font-semibold text-[#8491A5] uppercase tracking-wider mb-1.5">
                  Ціна до ($)
                </label>
                <input
                  type="number"
                  placeholder="напр. 50000"
                  value={priceTo}
                  onChange={(e) => setPriceTo(e.target.value)}
                  className="w-full bg-[#080D18] text-white text-sm font-medium border border-white/10 rounded-xl px-3.5 py-3 focus:outline-none focus:border-[#246BFD] transition-colors placeholder-[#8491A5]"
                />
              </div>

              {/* Year From */}
              <div>
                <label className="block text-xs font-semibold text-[#8491A5] uppercase tracking-wider mb-1.5">
                  Рік від
                </label>
                <input
                  type="number"
                  placeholder="напр. 2020"
                  value={yearFrom}
                  onChange={(e) => setYearFrom(e.target.value)}
                  className="w-full bg-[#080D18] text-white text-sm font-medium border border-white/10 rounded-xl px-3.5 py-3 focus:outline-none focus:border-[#246BFD] transition-colors placeholder-[#8491A5]"
                />
              </div>

              {/* Submit Button */}
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white text-sm font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-[#246BFD]/30 transition-all transform hover:-translate-y-0.5"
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
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-black text-[#080D18]">Популярні бренди</h2>
            <p className="text-sm text-slate-500">Оберіть марку для швидкого перегляду пропозицій</p>
          </div>
          <Link
            href="/cars"
            className="text-xs font-bold text-[#246BFD] hover:text-[#1D58D8] flex items-center gap-1"
          >
            <span>Всі марки</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3">
          {brands.slice(0, 8).map((b) => (
            <Link
              key={b.id}
              href={`/cars?brand=${b.slug}`}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-[#246BFD] shadow-sm hover:shadow-md transition-all text-center flex flex-col items-center justify-center gap-2 group"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden group-hover:scale-110 transition-transform">
                {b.logoUrl ? (
                  <img src={b.logoUrl} alt={b.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-black text-slate-800 text-sm">{b.name[0]}</span>
                )}
              </div>
              <span className="font-bold text-xs text-slate-800 group-hover:text-[#246BFD] transition-colors">
                {b.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. NEW ARRIVALS / FEATURED LISTINGS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#246BFD] tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Свіжі надходження</span>
            </div>
            <h2 className="text-3xl font-black text-[#080D18]">Нові автомобілі на платформі</h2>
          </div>
          <Link
            href="/cars?sort=newest"
            className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#080D18] hover:text-[#246BFD] shadow-sm hover:shadow transition-all"
          >
            <span>Дивитися всі ({newestCars.length})</span>
            <ArrowRight className="w-4 h-4 text-[#246BFD]" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-2xl h-80 animate-pulse border border-slate-200" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newestCars.slice(0, 8).map((car) => (
              <VehicleCard key={car.id} car={car} />
            ))}
          </div>
        )}

        <div className="mt-8 text-center sm:hidden">
          <Link
            href="/cars"
            className="inline-flex items-center justify-center gap-2 w-full py-3.5 bg-white border border-slate-200 text-[#080D18] font-bold text-sm rounded-xl shadow-sm"
          >
            <span>Переглянути весь каталог</span>
            <ArrowRight className="w-4 h-4 text-[#246BFD]" />
          </Link>
        </div>
      </section>

      {/* 4. CTA: "ХОЧЕТЕ ПРОДАТИ АВТОМОБІЛЬ?" (Section 18) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#080D18] text-white rounded-3xl p-8 sm:p-12 border border-white/10 relative overflow-hidden shadow-2xl">
          <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-gradient-to-l from-[#246BFD]/20 to-transparent pointer-events-none" />
          
          <div className="max-w-2xl relative z-10 space-y-4">
            <span className="inline-block bg-[#246BFD]/20 text-[#246BFD] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              Ексклюзивний сервіс GotCar
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white leading-tight">
              Хочете продати автомобіль?
            </h2>
            <p className="text-base text-[#8491A5] leading-relaxed">
              Зв'яжіться з GotCar — ми допоможемо підготувати та розмістити ваше авто на платформі. Вам не потрібно витрачати час на дзвінки чи складання описів — усе робить наша команда.
            </p>

            <div className="pt-4 flex flex-wrap items-center gap-4">
              <Link
                href="/sell"
                className="flex items-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white font-bold px-6 py-3.5 rounded-xl shadow-lg shadow-[#246BFD]/30 transition-all transform hover:-translate-y-0.5"
              >
                <span>Розмістити автомобіль</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/faq"
                className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white font-semibold text-sm transition-all"
              >
                <span>Як це працює?</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. WHY GOTCAR ADVANTAGES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-10">
          <h2 className="text-3xl font-black text-[#080D18]">Чому обирають GotCar</h2>
          <p className="text-sm text-slate-500 mt-2">
            Створюємо новий стандарт безпеки та комфорту при купівлі перевіреного транспорту
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-premium space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#246BFD] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[#080D18]">Повна перевірка історії та VIN</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Жодних «котів у мішку». Кожне авто перевіряється на наявність ДТП, юридичних обмежень, реальний пробіг та історію обслуговування.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-premium space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#246BFD] flex items-center justify-center">
              <FileCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[#080D18]">Модеровані оголошення</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              На GotCar публікують авто виключно сертифіковані менеджери платформи. Тільки справжні якісні фотографії та правдиві описи.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-premium space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#246BFD] flex items-center justify-center">
              <PhoneCall className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-[#080D18]">Прямий контактний хаб</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Зв'язуйтесь через будь-який зручний канал: Telegram, WhatsApp, Viber або живий чат на платформі. Ми завжди на зв'язку.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
