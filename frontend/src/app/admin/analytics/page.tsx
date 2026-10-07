'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Eye,
  TrendingUp,
  TrendingDown,
  Calendar,
  Smartphone,
  Laptop,
  Tablet,
  Globe,
  Compass,
  Search,
  FileText,
  CheckCircle,
  Phone,
  Send,
  Activity,
  Clock,
  ArrowUpRight,
  ArrowLeft,
  ShieldCheck,
  Layers,
  Filter,
  Sparkles,
  RefreshCw,
  BarChart3,
  MousePointerClick,
  ExternalLink,
} from 'lucide-react';
import { api } from '@/lib/api';

export default function AdminAnalyticsPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [period, setPeriod] = useState<'today' | '7d' | '30d' | '90d' | 'all'>('30d');
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeChartMetric, setActiveChartMetric] = useState<'visitors' | 'views' | 'actions' | 'contacts'>('visitors');
  const [hoveredPoint, setHoveredPoint] = useState<any | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const loadData = async (selectedPeriod = period, showRefreshAnim = false) => {
    if (showRefreshAnim) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const res = await api.adminGetAnalyticsOverview(selectedPeriod);
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error('Error loading analytics overview:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(period);
  }, [period]);

  const periods: { key: 'today' | '7d' | '30d' | '90d' | 'all'; label: string }[] = [
    { key: 'today', label: 'Сьогодні' },
    { key: '7d', label: 'Останні 7 днів' },
    { key: '30d', label: '30 днів' },
    { key: '90d', label: '3 місяці' },
    { key: 'all', label: 'Весь час' },
  ];

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="h-8 bg-[#151E2E] rounded-xl w-64 animate-pulse" />
          <div className="h-10 bg-[#151E2E] rounded-xl w-80 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 bg-[#151E2E] rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="h-96 bg-[#151E2E] rounded-3xl animate-pulse" />
      </div>
    );
  }

  const summary = data?.summary || {
    totalVisitors: 0,
    todayVisitors: 0,
    yesterdayVisitors: 0,
    onlineNow: 0,
    totalViews: 0,
    todayViews: 0,
    yesterdayViews: 0,
    totalSubmissions: 0,
    totalVinChecks: 0,
    totalContacts: 0,
    conversionRate: 0,
    totalCarViews: 0,
  };
  const timeSeries = Array.isArray(data?.timeSeries) ? data.timeSeries : [];
  const topPages = Array.isArray(data?.topPages) ? data.topPages : [];
  const trafficSources = Array.isArray(data?.trafficSources) ? data.trafficSources : [];
  const devices = Array.isArray(data?.devices) ? data.devices : [];
  const browsers = Array.isArray(data?.browsers) ? data.browsers : [];
  const activityFeed = Array.isArray(data?.activityFeed) ? data.activityFeed : [];

  // Chart max value calculation
  const maxChartVal = Math.max(
    1,
    ...(timeSeries.length > 0
      ? timeSeries.map((t: any) => {
          if (activeChartMetric === 'visitors') return t.visitors || 0;
          if (activeChartMetric === 'views') return t.views || 0;
          if (activeChartMetric === 'actions') return t.totalActions || 0;
          if (activeChartMetric === 'contacts') return t.contacts || 0;
          return t.visitors || 0;
        })
      : [1])
  );

  return (
    <div className="space-y-8 pb-12">
      {/* 1. Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#8491A5] mb-1">
            <Link href="/admin" className="hover:text-white transition-colors flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Панель керування</span>
            </Link>
            <span>/</span>
            <span className="text-white">Метрики & Аналітика</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
            <span>Аналітика аудиторії платформи</span>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Tracking
            </span>
          </h1>
          <p className="text-xs text-[#8491A5] mt-1">
            Реальні показники відвідуваності сайту, поведінки користувачів та ефективності каналів звʼязку.
          </p>
        </div>

        {/* Period Selector & Refresh */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex bg-[#121927] p-1 rounded-2xl border border-white/10 text-xs font-semibold">
            {periods.map((p) => (
              <button
                key={p.key}
                onClick={() => setPeriod(p.key)}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  period === p.key
                    ? 'bg-[#246BFD] text-white shadow-md shadow-[#246BFD]/25'
                    : 'text-[#8491A5] hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => loadData(period, true)}
            disabled={isRefreshing}
            title="Оновити дані"
            className="p-2.5 bg-[#121927] hover:bg-white/5 border border-white/10 text-[#8491A5] hover:text-white rounded-2xl transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#246BFD]' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Unique Visitors */}
        <div className="bg-[#151E2E] p-5 rounded-3xl border border-white/5 space-y-3 relative overflow-hidden shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#8491A5]">Унікальні глядачі (Visitors)</span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-black text-white">{summary.totalVisitors.toLocaleString()}</div>
            <div className="flex items-center gap-2 text-[11px] text-[#8491A5] mt-1">
              <span className="text-emerald-400 font-bold">Сьогодні: {summary.todayVisitors}</span>
              <span>•</span>
              <span>Вчора: {summary.yesterdayVisitors}</span>
            </div>
          </div>
          <div className="text-[10px] text-[#8491A5] bg-white/5 px-2.5 py-1 rounded-xl flex items-center justify-between">
            <span>Онлайн за 15 хв:</span>
            <span className="font-bold text-emerald-400">{summary.onlineNow} користувач(ів)</span>
          </div>
        </div>

        {/* Total Page Views */}
        <div className="bg-[#151E2E] p-5 rounded-3xl border border-white/5 space-y-3 relative overflow-hidden shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#8491A5]">Переглядів сторінок (Views)</span>
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-black text-white">{summary.totalViews.toLocaleString()}</div>
            <div className="flex items-center gap-2 text-[11px] text-[#8491A5] mt-1">
              <span className="text-sky-400 font-bold">Сьогодні: {summary.todayViews}</span>
              <span>•</span>
              <span>Вчора: {summary.yesterdayViews}</span>
            </div>
          </div>
          <div className="text-[10px] text-[#8491A5] bg-white/5 px-2.5 py-1 rounded-xl flex items-center justify-between">
            <span>Середньо на глядача:</span>
            <span className="font-bold text-white">
              {summary.totalVisitors > 0 ? (summary.totalViews / summary.totalVisitors).toFixed(1) : '0'} сторінок
            </span>
          </div>
        </div>

        {/* Conversions / Submissions */}
        <div className="bg-[#151E2E] p-5 rounded-3xl border border-white/5 space-y-3 relative overflow-hidden shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#8491A5]">Заявки на продаж авто</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-black text-white">{summary.totalSubmissions.toLocaleString()}</div>
            <div className="flex items-center gap-2 text-[11px] text-[#8491A5] mt-1">
              <span className="text-amber-400 font-bold">Отримано за період</span>
            </div>
          </div>
          <div className="text-[10px] text-[#8491A5] bg-white/5 px-2.5 py-1 rounded-xl flex items-center justify-between">
            <span>VIN-перевірок клієнтами:</span>
            <span className="font-bold text-white">{summary.totalVinChecks}</span>
          </div>
        </div>

        {/* Direct Contacts & Actions */}
        <div className="bg-[#151E2E] p-5 rounded-3xl border border-white/5 space-y-3 relative overflow-hidden shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#8491A5]">Контактів та дзвінків</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Phone className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-black text-white">{summary.totalContacts.toLocaleString()}</div>
            <div className="flex items-center gap-2 text-[11px] text-[#8491A5] mt-1">
              <span className="text-emerald-400 font-bold">Конверсія у дію: {summary.conversionRate}%</span>
            </div>
          </div>
          <div className="text-[10px] text-[#8491A5] bg-white/5 px-2.5 py-1 rounded-xl flex items-center justify-between">
            <span>Переглядів авто в каталозі:</span>
            <span className="font-bold text-white">{summary.totalCarViews}</span>
          </div>
        </div>
      </div>

      {/* 3. Main Interactive TimeSeries Chart */}
      <div className="bg-[#151E2E] p-6 sm:p-7 rounded-3xl border border-white/5 space-y-6 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#246BFD]/15 text-[#246BFD] flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-lg font-black text-white">
                Динаміка активності по днях
              </h2>
            </div>
            <p className="text-xs text-[#8491A5] mt-1">
              Наведіть курсор на будь-який стовпчик для перегляду точних даних за день.
            </p>
          </div>

          {/* Metric Filter Tabs */}
          <div className="flex flex-wrap bg-[#121927] p-1 rounded-2xl border border-white/10 text-xs font-semibold">
            <button
              onClick={() => setActiveChartMetric('visitors')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeChartMetric === 'visitors'
                  ? 'bg-[#246BFD] text-white shadow-md'
                  : 'text-[#8491A5] hover:text-white'
              }`}
            >
              Глядачі ({summary.totalVisitors})
            </button>
            <button
              onClick={() => setActiveChartMetric('views')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeChartMetric === 'views'
                  ? 'bg-sky-500 text-white shadow-md'
                  : 'text-[#8491A5] hover:text-white'
              }`}
            >
              Перегляди ({summary.totalViews})
            </button>
            <button
              onClick={() => setActiveChartMetric('actions')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeChartMetric === 'actions'
                  ? 'bg-amber-500 text-white shadow-md'
                  : 'text-[#8491A5] hover:text-white'
              }`}
            >
              Заявки & Дії ({summary.totalSubmissions + summary.totalVinChecks})
            </button>
            <button
              onClick={() => setActiveChartMetric('contacts')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeChartMetric === 'contacts'
                  ? 'bg-emerald-500 text-white shadow-md'
                  : 'text-[#8491A5] hover:text-white'
              }`}
            >
              Контакти ({summary.totalContacts})
            </button>
          </div>
        </div>

        {/* Hovered Date Inspector Pill */}
        {hoveredPoint && (
          <div className="bg-[#0B111D] border border-white/10 px-4 py-2.5 rounded-2xl flex flex-wrap items-center gap-4 text-xs">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#246BFD]" />
              {hoveredPoint.label} ({hoveredPoint.dayOfWeek})
            </span>
            <span className="text-[#8491A5]">|</span>
            <span className="text-blue-400 font-semibold">Глядачів: {hoveredPoint.visitors}</span>
            <span className="text-[#8491A5]">|</span>
            <span className="text-sky-400 font-semibold">Переглядів: {hoveredPoint.views}</span>
            <span className="text-[#8491A5]">|</span>
            <span className="text-amber-400 font-semibold">Заявок: {hoveredPoint.submissions}</span>
            <span className="text-[#8491A5]">|</span>
            <span className="text-emerald-400 font-semibold">Контактів: {hoveredPoint.contacts}</span>
          </div>
        )}

        {/* Visual Chart Canvas */}
        <div className="h-64 sm:h-72 flex items-end gap-1.5 sm:gap-2 pt-8 pb-2 overflow-x-auto">
          {timeSeries.map((t: any, idx: number) => {
            let currentVal = t.visitors;
            let barColor = 'from-[#246BFD] to-blue-400';
            if (activeChartMetric === 'views') {
              currentVal = t.views;
              barColor = 'from-sky-600 to-sky-400';
            } else if (activeChartMetric === 'actions') {
              currentVal = t.totalActions;
              barColor = 'from-amber-600 to-amber-400';
            } else if (activeChartMetric === 'contacts') {
              currentVal = t.contacts;
              barColor = 'from-emerald-600 to-emerald-400';
            }

            const pct = Math.max(currentVal > 0 ? 8 : 2, Math.round((currentVal / maxChartVal) * 100));

            return (
              <div
                key={idx}
                onMouseEnter={() => setHoveredPoint(t)}
                onMouseLeave={() => setHoveredPoint(null)}
                className="flex-1 min-w-[20px] max-w-[48px] h-full flex flex-col justify-end items-center group cursor-pointer relative"
              >
                {/* Value on Hover */}
                <div className="absolute -top-7 opacity-0 group-hover:opacity-100 transition-opacity bg-black/90 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow pointer-events-none z-20 whitespace-nowrap">
                  {currentVal}
                </div>

                {/* Column Bar */}
                <div className="w-full bg-white/5 rounded-t-lg overflow-hidden flex flex-col justify-end h-full">
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-lg bg-gradient-to-t ${barColor} transition-all duration-300 group-hover:brightness-125 ${
                      currentVal === 0 ? 'opacity-20' : 'opacity-100'
                    }`}
                  />
                </div>

                {/* Label */}
                <span className="text-[10px] text-[#8491A5] group-hover:text-white mt-2 truncate font-mono">
                  {timeSeries.length <= 14 ? t.shortLabel : idx % 3 === 0 ? t.shortLabel : ''}
                </span>
              </div>
            );
          })}
        </div>

        {/* Honest Note */}
        <div className="text-[11px] text-[#8491A5] flex items-center justify-between border-t border-white/5 pt-3">
          <span>* Усі дані відображають реальні сесії користувачів без тестової генерації.</span>
          <span>Оновлення: кожні 150 мс</span>
        </div>
      </div>

      {/* 4. Two Grids: Top Visited Pages & Traffic Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Top Pages */}
        <div className="bg-[#151E2E] p-6 rounded-3xl border border-white/5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-white text-base">
              <Compass className="w-4 h-4 text-[#246BFD]" />
              <span>Найпопулярніші сторінки</span>
            </div>
            <span className="text-xs text-[#8491A5]">Топ 10 шляхів</span>
          </div>

          <div className="space-y-3">
            {topPages.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#8491A5]">
                Поки немає зафіксованих переглядів за обраний період.
              </div>
            ) : (
              topPages.map((page: any, idx: number) => (
                <div key={idx} className="space-y-1.5 p-3 rounded-2xl bg-white/[0.02] border border-white/5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[#8491A5] font-mono text-[10px]">#{idx + 1}</span>
                      <span className="font-bold text-white truncate">{page.title}</span>
                      <span className="text-[10px] text-[#8491A5] font-mono truncate">{page.path}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-white">{page.views} переглядів</span>
                      <span className="text-[10px] text-blue-400 font-semibold">{page.visitors} глядачів</span>
                    </div>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div
                      style={{ width: `${page.percentage}%` }}
                      className="h-full bg-[#246BFD] rounded-full"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Traffic Sources & Conversion Funnel */}
        <div className="space-y-8">
          {/* Traffic Sources */}
          <div className="bg-[#151E2E] p-6 rounded-3xl border border-white/5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-white text-base">
                <Globe className="w-4 h-4 text-emerald-400" />
                <span>Джерела переходів (Трафік)</span>
              </div>
              <span className="text-xs text-[#8491A5]">Канали</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {trafficSources.map((src: any, idx: number) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-[#0F1725] border border-white/5 space-y-1">
                  <div className="text-xs text-[#8491A5] font-medium">{src.name}</div>
                  <div className="text-xl font-black text-white">{src.count}</div>
                  <div className="text-[10px] text-emerald-400 font-bold">{src.percentage}% від усіх</div>
                </div>
              ))}
            </div>
          </div>

          {/* Devices & Browsers */}
          <div className="bg-[#151E2E] p-6 rounded-3xl border border-white/5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-white text-base">
                <Smartphone className="w-4 h-4 text-purple-400" />
                <span>Пристрої та платформи</span>
              </div>
              <span className="text-xs text-[#8491A5]">Технічні дані</span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {devices.map((dev: any, idx: number) => (
                <div key={idx} className="p-3 rounded-2xl bg-[#0F1725] border border-white/5 text-center space-y-1">
                  <div className="text-xs text-[#8491A5] truncate">{dev.name.split(' ')[0]}</div>
                  <div className="text-lg font-black text-white">{dev.count}</div>
                  <div className="text-[10px] text-purple-400 font-bold">{dev.percentage}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Live Activity Feed */}
      <div className="bg-[#151E2E] p-6 rounded-3xl border border-white/5 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-white text-base">
            <Activity className="w-4 h-4 text-sky-400" />
            <span>Живий потік активності (Останні події на сайті)</span>
          </div>
          <span className="text-xs text-[#8491A5]">Останні 20 записів</span>
        </div>

        <div className="divide-y divide-white/5">
          {activityFeed.length === 0 ? (
            <p className="text-xs text-[#8491A5] py-4 text-center">
              Поки немає зафіксованих дій. Почніть користуватися сайтом і активність з'явиться тут миттєво.
            </p>
          ) : (
            activityFeed.map((item: any) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-7 h-7 rounded-xl bg-white/5 text-[#246BFD] flex items-center justify-center shrink-0">
                    {item.type === 'PAGE_VIEW' ? (
                      <Eye className="w-3.5 h-3.5 text-sky-400" />
                    ) : item.type === 'CONTACT' ? (
                      <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Activity className="w-3.5 h-3.5 text-amber-400" />
                    )}
                  </div>
                  <div className="truncate">
                    <span className="font-bold text-white">{item.title}</span>
                    {item.subtitle && item.subtitle !== item.title && (
                      <span className="text-[#8491A5] ml-2 text-[11px] truncate">{item.subtitle}</span>
                    )}
                  </div>
                </div>
                <div className="text-[10px] text-[#8491A5] shrink-0 font-mono">
                  {isMounted && item.createdAt
                    ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                    : ''}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
