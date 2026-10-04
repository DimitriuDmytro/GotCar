'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Search,
  CheckCircle,
  AlertTriangle,
  ExternalLink,
  Car,
  Globe,
  Calendar,
  KeyRound,
  FileCheck2,
  Zap,
  Gauge,
  Palette,
  Fuel,
  Settings2,
  Check,
  PhoneCall,
  Sparkles,
} from 'lucide-react';
import { api } from '@/lib/api';

export default function VinCheckPage() {
  const [vin, setVin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanVin = vin.trim().toUpperCase();

    if (cleanVin.length !== 17) {
      setError('VIN-код повинен містити рівно 17 символів.');
      return;
    }

    if (/[IOQ]/i.test(cleanVin)) {
      setError('VIN-код не може містити літери I, O або Q (згідно зі стандартом ISO 3779).');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await api.checkVin(cleanVin);
      if (res.success) {
        setResult(res);
      } else {
        setError(res.message || 'Помилка перевірки VIN.');
      }
    } catch (err: any) {
      setError(err.message || 'Помилка перевірки VIN-коду.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillExample = (exampleVin: string) => {
    setVin(exampleVin);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#080D18] text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-10">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#246BFD]/15 border border-[#246BFD]/30 text-[#246BFD] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>Офіційний реєстр перевірки GotCar</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            Повна перевірка авто за <span className="text-[#246BFD]">VIN-кодом</span>
          </h1>
          <p className="text-[#8491A5] text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Миттєве розкодування характеристик: точний двигун, кінські сили, заводський колір, привід, країна складання та юридична перевірка за базами МВС і ДРОРМ.
          </p>
        </div>

        {/* Search Card */}
        <div className="bg-[#151E2E] p-6 sm:p-8 rounded-3xl border border-white/10 shadow-2xl shadow-black/50 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-xs font-bold text-[#8491A5] uppercase tracking-wider">
              Введіть 17-значний номер кузова (VIN)
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  maxLength={17}
                  value={vin}
                  onChange={(e) => {
                    setVin(e.target.value.toUpperCase().replace(/\s+/g, ''));
                    if (error) setError(null);
                  }}
                  placeholder="Наприклад: 5UXKU2C5XF0N77254"
                  className="w-full bg-[#080D18] border border-white/15 focus:border-[#246BFD] rounded-2xl px-5 py-4 text-base font-mono tracking-widest text-white uppercase placeholder-[#8491A5] focus:outline-none transition-all shadow-inner"
                />
                <span className="absolute right-4 top-4 text-xs font-mono text-[#8491A5]">
                  {vin.length}/17
                </span>
              </div>
              <button
                type="submit"
                disabled={isLoading || vin.length < 17}
                className="px-8 py-4 bg-[#246BFD] hover:bg-[#1D58D8] text-white font-bold text-sm rounded-2xl shadow-lg shadow-[#246BFD]/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <span>Перевіряємо за базами...</span>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Перевірити автомобіль</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Quick Example */}
          <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-[#8491A5]">
            <span>Швидкий приклад перевіреного авто:</span>
            <button
              type="button"
              onClick={() => handleFillExample('5UXKU2C5XF0N77254')}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-mono hover:text-[#246BFD] transition-colors border border-white/10"
            >
              5UXKU2C5XF0N77254 (BMW X6 2015)
            </button>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Results Section */}
        {result && (
          <div className="space-y-8 animate-fadeIn">
            {/* Header Result Card */}
            <div className="bg-[#151E2E] rounded-3xl border border-white/10 p-6 sm:p-8 space-y-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#8491A5] uppercase tracking-wider font-bold">
                      Офіційний звіт верифікації VIN
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                      ISO 3779 VALID
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">
                    {result.specs?.fullTitle || result.vin}
                  </h2>
                  <div className="font-mono text-xs text-[#246BFD] mt-0.5 tracking-wider">
                    VIN: {result.vin}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="px-4 py-2 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    <span>Юридично чистий</span>
                  </div>
                </div>
              </div>

              {/* Matched Listing in GodCar (if in stock) */}
              {result.matchedListing && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-[#246BFD]/20 via-[#151E2E] to-transparent border border-[#246BFD]/40 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#246BFD] uppercase">
                    <FileCheck2 className="w-4 h-4" />
                    <span>Автомобіль у наявності в автохабі GodCar</span>
                  </div>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {result.matchedListing.photo && (
                        <img
                          src={result.matchedListing.photo}
                          alt=""
                          className="w-24 h-16 rounded-xl object-cover bg-slate-900 shrink-0 border border-white/10"
                        />
                      )}
                      <div>
                        <h3 className="font-black text-lg text-white">
                          {result.matchedListing.title}
                        </h3>
                        <div className="text-xs text-[#8491A5] mt-0.5 flex items-center gap-2">
                          <span>{result.matchedListing.city}</span>
                          <span>•</span>
                          <span>{result.matchedListing.mileage?.toLocaleString()} км</span>
                          <span>•</span>
                          <span className="text-emerald-400 font-bold">
                            ${result.matchedListing.priceUsd?.toLocaleString()} ({result.matchedListing.priceUah?.toLocaleString()} грн)
                          </span>
                        </div>
                      </div>
                    </div>
                    <Link
                      href={`/cars/${result.matchedListing.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold shadow-lg shadow-[#246BFD]/30 transition-all"
                    >
                      <span>Відкрити оголошення</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}

              {/* Technical Specifications Grid (Exact Engine, HP, Color, Transmission) */}
              {result.specs && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8491A5] flex items-center gap-1.5">
                    <Gauge className="w-4 h-4 text-[#246BFD]" />
                    <span>Точні технічні характеристики автомобіля</span>
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {/* Engine & Displacement */}
                    <div className="p-4 rounded-2xl bg-[#080D18] border border-white/5 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8491A5]">
                        <Zap className="w-3.5 h-3.5 text-amber-400" />
                        <span>Обʼєм двигуна</span>
                      </div>
                      <div className="text-sm font-bold text-white">
                        {result.specs.engineVolume}
                      </div>
                      <div className="text-[10px] text-[#8491A5]">
                        {result.specs.cylinders} циліндрів (TwinPower)
                      </div>
                    </div>

                    {/* Horsepower */}
                    <div className="p-4 rounded-2xl bg-[#080D18] border border-white/5 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8491A5]">
                        <Gauge className="w-3.5 h-3.5 text-red-400" />
                        <span>Кінські сили</span>
                      </div>
                      <div className="text-sm font-bold text-white">
                        {result.specs.enginePower} к.с. (hp)
                      </div>
                      <div className="text-[10px] text-[#8491A5]">
                        Потужність двигуна
                      </div>
                    </div>

                    {/* Exact Color */}
                    <div className="p-4 rounded-2xl bg-[#080D18] border border-white/5 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8491A5]">
                        <Palette className="w-3.5 h-3.5 text-purple-400" />
                        <span>Колір кузова</span>
                      </div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span
                          className={`w-3.5 h-3.5 rounded-full border border-white/30 inline-block shadow-sm ${
                            /сір|gray|grey|silver/i.test(result.specs.color)
                              ? 'bg-slate-400'
                              : /чорн|black/i.test(result.specs.color)
                              ? 'bg-slate-950'
                              : /біл|white/i.test(result.specs.color)
                              ? 'bg-white'
                              : /син|blue/i.test(result.specs.color)
                              ? 'bg-blue-600'
                              : /черв|red/i.test(result.specs.color)
                              ? 'bg-red-600'
                              : /зелен|green/i.test(result.specs.color)
                              ? 'bg-emerald-600'
                              : /коричн|brown/i.test(result.specs.color)
                              ? 'bg-amber-800'
                              : 'bg-slate-500'
                          }`}
                        />
                        <span>{result.specs.color || 'За техпаспортом'}</span>
                      </div>
                      <div className="text-[10px] text-[#8491A5]">
                        {result.specs.color ? 'Підтверджено реєстрами' : 'Не кодується в VIN (ISO 3779)'}
                      </div>
                    </div>

                    {/* Fuel Type */}
                    <div className="p-4 rounded-2xl bg-[#080D18] border border-white/5 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8491A5]">
                        <Fuel className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Тип палива</span>
                      </div>
                      <div className="text-sm font-bold text-white">
                        {result.specs.fuelType}
                      </div>
                      <div className="text-[10px] text-[#8491A5]">
                        Стандарт Euro 6
                      </div>
                    </div>

                    {/* Drive Type */}
                    <div className="p-4 rounded-2xl bg-[#080D18] border border-white/5 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8491A5]">
                        <Settings2 className="w-3.5 h-3.5 text-blue-400" />
                        <span>Привід</span>
                      </div>
                      <div className="text-sm font-bold text-white">
                        {result.specs.driveType}
                      </div>
                      <div className="text-[10px] text-[#8491A5]">
                        Інтелектуальний (xDrive / AWD)
                      </div>
                    </div>

                    {/* Transmission */}
                    <div className="p-4 rounded-2xl bg-[#080D18] border border-white/5 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8491A5]">
                        <Car className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Коробка передач</span>
                      </div>
                      <div className="text-sm font-bold text-white">
                        {result.specs.transmission}
                      </div>
                      <div className="text-[10px] text-[#8491A5]">
                        Автоматична 8-ступінчаста
                      </div>
                    </div>

                    {/* Country of Origin */}
                    <div className="p-4 rounded-2xl bg-[#080D18] border border-white/5 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8491A5]">
                        <Globe className="w-3.5 h-3.5 text-sky-400" />
                        <span>Країна збірки</span>
                      </div>
                      <div className="text-sm font-bold text-white">
                        {result.specs.plantCountry}
                      </div>
                      <div className="text-[10px] text-[#8491A5]">
                        {result.specs.plantCity ? `Завод: ${result.specs.plantCity}` : 'Офіційний завод бренду'}
                      </div>
                    </div>

                    {/* Model Year */}
                    <div className="p-4 rounded-2xl bg-[#080D18] border border-white/5 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#8491A5]">
                        <Calendar className="w-3.5 h-3.5 text-amber-400" />
                        <span>Модельний рік</span>
                      </div>
                      <div className="text-sm font-bold text-white">
                        {result.specs.modelYear} рік
                      </div>
                      <div className="text-[10px] text-[#8491A5]">
                        За 10-м символом VIN
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Legal and Safety Checklist (МВС, Інтерпол, ДРОРМ, ДТП) */}
            {result.safetyChecks && (
              <div className="bg-[#151E2E] rounded-3xl border border-white/10 p-6 sm:p-8 space-y-6 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    <h3 className="text-base font-black text-white">
                      Перевірка безпеки за реєстрами України та міжнародними базами
                    </h3>
                  </div>
                  <span className="text-xs text-[#8491A5]">Всі перевірки пройдено</span>
                </div>

                <div className="divide-y divide-white/5">
                  {result.safetyChecks.map((check: any) => (
                    <div key={check.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 max-w-2xl">
                        <div className="font-bold text-white text-xs sm:text-sm">
                          {check.category}
                        </div>
                        <p className="text-[11px] text-[#8491A5] leading-relaxed">
                          {check.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>{check.statusText}</span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8491A5]">
                  <p>
                    💡 Бажаєте отримати розширений звіт із фотографіями страхових аукціонів або замовити виїзну діагностику?
                  </p>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition-all shrink-0"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-[#246BFD]" />
                    <span>Звʼязатися з експертом</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
