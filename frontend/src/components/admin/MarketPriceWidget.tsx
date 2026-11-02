'use client';

import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  X,
  Lock,
  AlertCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface MarketPriceWidgetProps {
  brand: string;
  model: string;
  year: number | string;
  priceUsd?: number | string;
  fuelType?: string;
  theme?: 'dark' | 'light';
  onSelectPrice?: (price: number) => void;
  compactButton?: boolean;
}

export function MarketPriceWidget({
  brand,
  model,
  year,
  priceUsd,
  fuelType,
  theme = 'dark',
  onSelectPrice,
  compactButton = false,
}: MarketPriceWidgetProps) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [lastQueryKey, setLastQueryKey] = useState<string>('');
  const [useFuelFilter, setUseFuelFilter] = useState<boolean>(false);
  const [showOffers, setShowOffers] = useState<boolean>(false);

  // Strict Admin-Only Guard: never render anything for non-admins
  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const cleanBrand = (brand || '').trim();
  const cleanModel = (model || '').trim();
  const cleanYear = Number(year) || 0;
  const numericPrice = Number(priceUsd) || 0;
  const currentQueryKey = `${cleanBrand.toLowerCase()}|${cleanModel.toLowerCase()}|${cleanYear}|${(fuelType || '').toLowerCase()}`;

  const fetchMarketData = async (force = false) => {
    if (!cleanBrand || !cleanModel || !cleanYear) {
      setError('Спочатку вкажіть марку, модель та рік випуску авто.');
      setIsOpen(true);
      return;
    }

    if (!force && data && lastQueryKey === currentQueryKey) {
      setIsOpen((prev) => !prev);
      return;
    }

    setIsOpen(true);
    setIsLoading(true);
    setError(null);

    try {
      const res = await api.adminGetMarketPrice({
        brand: cleanBrand,
        model: cleanModel,
        year: cleanYear,
        priceUsd: numericPrice || undefined,
        fuelType: fuelType || undefined,
      });

      if (res.success && res.stats) {
        setData(res);
        setLastQueryKey(currentQueryKey);
      } else {
        setError(res.message || 'Не вдалося отримати дані з AUTO.RIA.');
      }
    } catch (err: any) {
      setError(err?.message || 'Помилка зʼєднання з сервером при аналізі цін AUTO.RIA.');
    } finally {
      setIsLoading(false);
    }
  };

  const activeStats = useMemo(() => {
    if (!data) return null;
    const base = useFuelFilter && data.fuelStats ? data.fuelStats : data.stats;
    if (!base) return null;

    const { minPrice, lowThreshold, avgPrice, medianPrice, highThreshold, maxPrice, count, sampleOffers } = base;

    let verdict: 'LOW' | 'AVERAGE' | 'HIGH' | null = null;
    let verdictLabel = '';
    let verdictShort = '';
    let verdictDescription = '';
    let diffFromAvgUsd = 0;
    let diffFromAvgPercent = 0;
    let diffFromMedianUsd = 0;
    let positionPercent = 50;

    if (numericPrice > 0) {
      diffFromAvgUsd = Math.round(numericPrice - avgPrice);
      diffFromAvgPercent = avgPrice > 0 ? Math.round(((numericPrice - avgPrice) / avgPrice) * 100) : 0;
      diffFromMedianUsd = Math.round(numericPrice - medianPrice);

      if (maxPrice > minPrice) {
        const rawPos = ((numericPrice - minPrice) / (maxPrice - minPrice)) * 100;
        positionPercent = Math.max(3, Math.min(97, Math.round(rawPos)));
      }

      if (numericPrice <= lowThreshold) {
        verdict = 'LOW';
        verdictLabel = 'Низ ринку (Дуже вигідна ціна)';
        verdictShort = 'Низ ринку';
        verdictDescription =
          'Ціна нижча за 75% пропозицій на AUTO.RIA. Автомобіль у нижньому ціновому сегменті ринку.';
      } else if (numericPrice <= highThreshold) {
        verdict = 'AVERAGE';
        verdictLabel = 'Середня ціна (В ринку)';
        verdictShort = 'Середня ціна';
        verdictDescription =
          'Ціна знаходиться точно в ринковому діапазоні AUTO.RIA (між 25% та 75% аналогічних авто).';
      } else {
        verdict = 'HIGH';
        verdictLabel = 'Вище ринку';
        verdictShort = 'Вище ринку';
        verdictDescription =
          'Ціна вища за 75% пропозицій на AUTO.RIA. Підходить для авто в ідеальному стані або топовій комплектації.';
      }
    }

    return {
      count,
      minPrice,
      lowThreshold,
      avgPrice,
      medianPrice,
      highThreshold,
      maxPrice,
      verdict,
      verdictLabel,
      verdictShort,
      verdictDescription,
      diffFromAvgUsd,
      diffFromAvgPercent,
      diffFromMedianUsd,
      positionPercent,
      sampleOffers: sampleOffers || [],
    };
  }, [data, useFuelFilter, numericPrice]);

  const isLight = theme === 'light';

  return (
    <div className="w-full space-y-2.5">
      {/* Trigger Button Row */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fetchMarketData(false)}
          disabled={isLoading}
          className={`inline-flex items-center gap-2 font-bold transition-all cursor-pointer shadow-sm ${
            compactButton ? 'px-3 py-1.5 text-xs rounded-xl' : 'px-4 py-2.5 text-xs rounded-xl'
          } ${
            isLight
              ? 'bg-[#080D18] hover:bg-[#151E2E] text-white border border-slate-800'
              : 'bg-[#246BFD]/15 hover:bg-[#246BFD]/25 text-[#60A5FA] border border-[#246BFD]/40'
          }`}
          title="Перевірити ринкову ціну автомобіля на AUTO.RIA (доступно тільки адміністраторам)"
        >
          {isLoading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#246BFD]" />
          ) : (
            <BarChart3 className="w-3.5 h-3.5 text-[#246BFD]" />
          )}
          <span>{isLoading ? 'Аналізуємо AUTO.RIA...' : 'Середня ціна (AUTO.RIA)'}</span>
          <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
            ADMIN
          </span>
        </button>

        {/* Quick Live Verdict Pill when data is already loaded */}
        {activeStats && activeStats.verdict && lastQueryKey === currentQueryKey && (
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
              activeStats.verdict === 'LOW'
                ? isLight
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : activeStats.verdict === 'AVERAGE'
                ? isLight
                  ? 'bg-blue-50 text-blue-700 border-blue-300'
                  : 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                : isLight
                ? 'bg-amber-50 text-amber-800 border-amber-300'
                : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
            }`}
          >
            {activeStats.verdict === 'LOW' && <TrendingDown className="w-3.5 h-3.5" />}
            {activeStats.verdict === 'AVERAGE' && <CheckCircle2 className="w-3.5 h-3.5" />}
            {activeStats.verdict === 'HIGH' && <TrendingUp className="w-3.5 h-3.5" />}
            <span>{activeStats.verdictShort}</span>
            <span className="font-mono text-[11px] opacity-90">
              (сер. ${activeStats.avgPrice.toLocaleString()})
            </span>
          </button>
        )}
      </div>

      {/* Expanded Analytics Panel */}
      {isOpen && (
        <div
          className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-all shadow-xl ${
            isLight
              ? 'bg-slate-900 text-white border-slate-800'
              : 'bg-[#080D18] text-white border-[#246BFD]/35'
          }`}
        >
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-7 h-7 rounded-lg bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-xs sm:text-sm font-black text-white uppercase tracking-wide">
                    Аналіз ринкових цін AUTO.RIA
                  </h4>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    <Lock className="w-2.5 h-2.5" />
                    Видимо лише адміністраторам
                  </span>
                </div>
                {data?.resolved && (
                  <p className="text-[11px] text-[#8491A5] mt-0.5">
                    Модель на AUTO.RIA:{' '}
                    <strong className="text-white">
                      {data.resolved.brandName} {data.resolved.modelName} ({data.resolved.yearRange} р.)
                    </strong>{' '}
                    • Проаналізовано <strong className="text-emerald-400">{activeStats?.count || 0} авто</strong>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {data?.fuelStats && (
                <div className="flex items-center bg-[#151E2E] p-0.5 rounded-lg border border-white/10 mr-1">
                  <button
                    type="button"
                    onClick={() => setUseFuelFilter(false)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                      !useFuelFilter ? 'bg-[#246BFD] text-white' : 'text-[#8491A5] hover:text-white'
                    }`}
                  >
                    Всі ({data.stats?.count || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseFuelFilter(true)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                      useFuelFilter ? 'bg-[#246BFD] text-white' : 'text-[#8491A5] hover:text-white'
                    }`}
                  >
                    {data.fuelStats.fuelLabel} ({data.fuelStats.count})
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => fetchMarketData(true)}
                disabled={isLoading}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#8491A5] hover:text-white transition-colors cursor-pointer"
                title="Оновити актуальні дані з AUTO.RIA"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#246BFD]' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-[#8491A5] hover:text-rose-400 transition-colors cursor-pointer"
                title="Закрити панель"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-2">
              <RefreshCw className="w-7 h-7 text-[#246BFD] animate-spin" />
              <p className="text-xs font-bold text-white">
                Завантажуємо та аналізуємо оголошення {cleanBrand} {cleanModel} ({cleanYear}) з AUTO.RIA...
              </p>
              <p className="text-[11px] text-[#8491A5]">
                Визначаємо низ ринку, середню ціну та медіану
              </p>
            </div>
          )}

          {/* Error State */}
          {!isLoading && error && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold">{error}</div>
                <p className="text-[11px] text-rose-300/80">
                  Перевірте правильність написання марки, моделі та року випуску.
                </p>
              </div>
            </div>
          )}

          {/* Loaded Analytics Content */}
          {!isLoading && !error && activeStats && (
            <div className="space-y-4">
              {/* Verdict Box for Current Car Price */}
              {numericPrice > 0 ? (
                <div
                  className={`p-3.5 sm:p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    activeStats.verdict === 'LOW'
                      ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                      : activeStats.verdict === 'AVERAGE'
                      ? 'bg-blue-500/10 border-blue-500/35 text-blue-200'
                      : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wider ${
                          activeStats.verdict === 'LOW'
                            ? 'bg-emerald-500 text-slate-950'
                            : activeStats.verdict === 'AVERAGE'
                            ? 'bg-[#246BFD] text-white'
                            : 'bg-amber-500 text-slate-950'
                        }`}
                      >
                        {activeStats.verdictLabel}
                      </span>
                      <span className="text-xs font-bold text-white font-mono">
                        Вказана ціна: ${numericPrice.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {activeStats.verdictDescription}
                    </p>
                  </div>

                  <div className="sm:text-right shrink-0 bg-black/30 px-3.5 py-2 rounded-xl border border-white/10">
                    <div className="text-[10px] text-[#8491A5] uppercase">Відхилення від середньої</div>
                    <div
                      className={`text-sm font-black font-mono ${
                        activeStats.diffFromAvgUsd <= 0 ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {activeStats.diffFromAvgUsd > 0 ? '+' : ''}
                      ${activeStats.diffFromAvgUsd.toLocaleString()} ({activeStats.diffFromAvgPercent > 0 ? '+' : ''}
                      {activeStats.diffFromAvgPercent}%)
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-[#8491A5]">
                  Введіть ціну авто в поле <strong className="text-white">«Ціна USD ($)»</strong>, щоб побачити, де саме вона знаходиться на шкалі (низ ринку, середня чи вище ринку).
                </div>
              )}

              {/* Visual AUTO.RIA Market Price Thermometer Bar */}
              <div className="bg-[#151E2E] p-4 rounded-xl border border-white/10 space-y-3">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-emerald-400 flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" />
                    Низ ринку (&le; ${activeStats.lowThreshold.toLocaleString()})
                  </span>
                  <span className="text-blue-400">
                    Середня: ${activeStats.avgPrice.toLocaleString()}
                  </span>
                  <span className="text-amber-400 flex items-center gap-1">
                    Вище ринку (&ge; ${activeStats.highThreshold.toLocaleString()})
                    <TrendingUp className="w-3.5 h-3.5" />
                  </span>
                </div>

                {/* Thermometer Track */}
                <div className="relative pt-5 pb-2">
                  {/* Pin for our price */}
                  {numericPrice > 0 && (
                    <div
                      className="absolute top-0 -translate-x-1/2 z-20 flex flex-col items-center transition-all duration-300"
                      style={{ left: `${activeStats.positionPercent}%` }}
                    >
                      <span className="px-2 py-0.5 rounded bg-white text-[#080D18] font-mono font-black text-[10px] shadow-lg whitespace-nowrap border border-[#246BFD]">
                        Наше авто: ${numericPrice.toLocaleString()}
                      </span>
                      <div className="w-0.5 h-2.5 bg-white" />
                    </div>
                  )}

                  <div className="h-3.5 w-full rounded-full overflow-hidden flex border border-white/15 bg-[#080D18]">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400"
                      style={{ width: '25%' }}
                      title={`Низ ринку: $${activeStats.minPrice.toLocaleString()} – $${activeStats.lowThreshold.toLocaleString()}`}
                    />
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 via-[#246BFD] to-sky-400 border-x border-white/25"
                      style={{ width: '50%' }}
                      title={`Середній ринок: $${activeStats.lowThreshold.toLocaleString()} – $${activeStats.highThreshold.toLocaleString()}`}
                    />
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-rose-500"
                      style={{ width: '25%' }}
                      title={`Вище ринку: $${activeStats.highThreshold.toLocaleString()} – $${activeStats.maxPrice.toLocaleString()}`}
                    />
                  </div>

                  <div className="flex justify-between text-[10px] font-mono text-[#8491A5] mt-1.5">
                    <span>Мін: ${activeStats.minPrice.toLocaleString()}</span>
                    <span>25%: ${activeStats.lowThreshold.toLocaleString()}</span>
                    <span className="text-white font-bold">Медіана: ${activeStats.medianPrice.toLocaleString()}</span>
                    <span>75%: ${activeStats.highThreshold.toLocaleString()}</span>
                    <span>Макс: ${activeStats.maxPrice.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* 4 Key Metrics Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div
                  onClick={() => onSelectPrice && onSelectPrice(activeStats.lowThreshold)}
                  className={`p-3 rounded-xl bg-[#151E2E] border border-emerald-500/25 ${
                    onSelectPrice ? 'cursor-pointer hover:border-emerald-400 transition-colors' : ''
                  }`}
                  title={onSelectPrice ? 'Клікніть, щоб підставити цю ціну у поле' : undefined}
                >
                  <span className="text-[10px] font-bold uppercase text-emerald-400 block">
                    🟢 Низ ринку (25%)
                  </span>
                  <span className="text-base sm:text-lg font-black font-mono text-white mt-0.5 block">
                    ${activeStats.lowThreshold.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-[#8491A5] block">
                    від ${activeStats.minPrice.toLocaleString()}
                  </span>
                </div>

                <div
                  onClick={() => onSelectPrice && onSelectPrice(activeStats.avgPrice)}
                  className={`p-3 rounded-xl bg-[#151E2E] border-2 border-[#246BFD]/50 ${
                    onSelectPrice ? 'cursor-pointer hover:border-[#246BFD] transition-colors' : ''
                  }`}
                  title={onSelectPrice ? 'Клікніть, щоб підставити середню ціну у поле' : undefined}
                >
                  <span className="text-[10px] font-bold uppercase text-[#60A5FA] block">
                    🔵 Середня ціна
                  </span>
                  <span className="text-base sm:text-lg font-black font-mono text-white mt-0.5 block">
                    ${activeStats.avgPrice.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-[#8491A5] block">
                    по {activeStats.count} авто
                  </span>
                </div>

                <div
                  onClick={() => onSelectPrice && onSelectPrice(activeStats.medianPrice)}
                  className={`p-3 rounded-xl bg-[#151E2E] border border-white/10 ${
                    onSelectPrice ? 'cursor-pointer hover:border-white/30 transition-colors' : ''
                  }`}
                  title={onSelectPrice ? 'Клікніть, щоб підставити медіанну ціну у поле' : undefined}
                >
                  <span className="text-[10px] font-bold uppercase text-slate-300 block">
                    🎯 Медіана ринку
                  </span>
                  <span className="text-base sm:text-lg font-black font-mono text-white mt-0.5 block">
                    ${activeStats.medianPrice.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-[#8491A5] block">
                    50% дешевше / дорожче
                  </span>
                </div>

                <div
                  onClick={() => onSelectPrice && onSelectPrice(activeStats.highThreshold)}
                  className={`p-3 rounded-xl bg-[#151E2E] border border-amber-500/25 ${
                    onSelectPrice ? 'cursor-pointer hover:border-amber-400 transition-colors' : ''
                  }`}
                  title={onSelectPrice ? 'Клікніть, щоб підставити цю ціну у поле' : undefined}
                >
                  <span className="text-[10px] font-bold uppercase text-amber-400 block">
                    🟠 Вище ринку (75%)
                  </span>
                  <span className="text-base sm:text-lg font-black font-mono text-white mt-0.5 block">
                    ${activeStats.highThreshold.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-[#8491A5] block">
                    до ${activeStats.maxPrice.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Footer Actions: Show Sample AUTO.RIA Listings & Direct Link */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowOffers((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#60A5FA] hover:text-white transition-colors cursor-pointer"
                >
                  {showOffers ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  <span>
                    {showOffers
                      ? 'Сховати список оголошень з AUTO.RIA'
                      : `Показати реальні оголошення з AUTO.RIA (${activeStats.sampleOffers.length})`}
                  </span>
                </button>

                {data?.riaSearchUrl && (
                  <a
                    href={data.riaSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-white border border-white/10 transition-colors"
                  >
                    <span>Відкрити пошук на AUTO.RIA</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#246BFD]" />
                  </a>
                )}
              </div>

              {/* Sample Offers List from AUTO.RIA */}
              {showOffers && activeStats.sampleOffers.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 max-h-64 overflow-y-auto pr-1">
                  {activeStats.sampleOffers.map((offer: any) => (
                    <a
                      key={offer.id}
                      href={offer.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/5 hover:border-[#246BFD]/40 transition-all group"
                    >
                      {offer.photo ? (
                        <img
                          src={offer.photo}
                          alt={offer.title}
                          className="w-14 h-10 rounded-lg object-cover shrink-0 bg-black"
                        />
                      ) : (
                        <div className="w-14 h-10 rounded-lg bg-black/40 shrink-0 flex items-center justify-center text-[10px] text-[#8491A5]">
                          RIA
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white truncate group-hover:text-[#60A5FA]">
                            {offer.title}
                          </span>
                          <span className="text-xs font-black font-mono text-emerald-400 shrink-0">
                            ${offer.priceUsd?.toLocaleString()}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#8491A5] truncate mt-0.5">
                          {[offer.mileage, offer.fuel, offer.gearbox, offer.city]
                            .filter(Boolean)
                            .join(' • ') || offer.subtitle || 'Дивитися на AUTO.RIA'}
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
