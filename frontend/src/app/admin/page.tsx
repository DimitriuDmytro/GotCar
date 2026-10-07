'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Car,
  CheckCircle,
  EyeOff,
  Users,
  Inbox,
  Eye,
  Heart,
  MessageSquare,
  ArrowRight,
  TrendingUp,
  Clock,
  ShieldCheck,
  BarChart3,
  ExternalLink,
  Edit,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import PlatformAnalytics from '@/components/admin/PlatformAnalytics';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showFavoritesModal, setShowFavoritesModal] = useState(false);

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await api.getDashboardStats();
        if (res.success) {
          setStats(res);
        }
      } catch (err) {
        console.error('Error loading admin stats:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadStats();
  }, []);

  if (isLoading || !stats) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-[#151E2E] rounded-xl w-48 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="h-28 bg-[#151E2E] rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const { metrics, recentSubmissions, recentAuditLogs, chartData } = stats;

  const metricCards = [
    {
      label: 'Всього авто',
      value: metrics.totalCars,
      icon: Car,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
      href: '/admin/listings',
      badge: 'Каталог',
    },
    {
      label: 'Опубліковано',
      value: metrics.activeCars,
      icon: CheckCircle,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      href: '/admin/listings?status=PUBLISHED',
      badge: 'На сайті',
    },
    {
      label: 'Нові заявки на продаж',
      value: metrics.newSubmissions,
      icon: Inbox,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      href: '/admin/submissions?status=NEW',
      highlight: true,
      badge: 'Потребують уваги',
    },
    {
      label: 'Користувачі',
      value: metrics.totalUsers,
      icon: Users,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10',
      href: '/admin/users',
      badge: 'База',
    },
    {
      label: 'Переглядів',
      value: metrics.totalViews?.toLocaleString(),
      icon: Eye,
      color: 'text-sky-400',
      bg: 'bg-sky-500/10',
      href: '/admin/analytics',
      badge: 'Аналітика',
    },
    {
      label: 'В обраному',
      value: metrics.totalFavorites ?? 0,
      icon: Heart,
      color: 'text-rose-400',
      bg: 'bg-rose-500/10',
      href: '#favorites-section',
      onClick: () => setShowFavoritesModal(true),
      badge: `${stats.favoritedCars?.length || 0} авто`,
    },
    {
      label: 'Повідомлень',
      value: metrics.totalMessages,
      icon: MessageSquare,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10',
      href: '/admin/messages',
      badge: 'Живий чат',
    },
    {
      label: 'Приховані авто',
      value: metrics.hiddenCars,
      icon: EyeOff,
      color: 'text-slate-400',
      bg: 'bg-slate-500/10',
      href: '/admin/listings?status=HIDDEN',
      badge: 'Чернетки',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">Панель керування GotCar</h1>
          <p className="text-xs text-[#8491A5] mt-1">
            Огляд ключових показників платформи, заявок клієнтів та живої аналітики аудиторії
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/analytics"
            className="inline-flex items-center gap-2 bg-[#121927] hover:bg-white/5 border border-white/10 text-white px-4 py-2.5 rounded-xl font-bold text-xs transition-all"
          >
            <BarChart3 className="w-4 h-4 text-[#246BFD]" />
            <span>Метрики & Аналітика</span>
          </Link>

          <Link
            href="/admin/listings/create"
            className="inline-flex items-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-lg shadow-[#246BFD]/30 transition-all transform hover:-translate-y-0.5"
          >
            <span>+ Створити авто</span>
          </Link>
        </div>
      </div>

      {/* 8 Metric Cards Grid - Active Interactive Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((m: any, idx) => {
          const Icon = m.icon;
          return (
            <Link
              key={idx}
              href={m.href}
              onClick={(e) => {
                if (m.onClick) {
                  e.preventDefault();
                  m.onClick();
                }
              }}
              className={`group p-5 rounded-2xl bg-[#151E2E] hover:bg-[#1A2538] border transition-all duration-200 transform hover:-translate-y-1 hover:shadow-xl cursor-pointer block relative overflow-hidden ${
                m.highlight
                  ? 'border-amber-500/50 shadow-lg shadow-amber-500/10 hover:border-amber-400'
                  : 'border-white/5 hover:border-[#246BFD]/50 hover:shadow-[#246BFD]/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#8491A5] group-hover:text-white transition-colors">
                  {m.label}
                </span>
                <div
                  className={`w-8 h-8 rounded-xl ${m.bg} ${m.color} flex items-center justify-center group-hover:scale-110 transition-transform`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <div className="text-2xl font-black text-white group-hover:text-[#246BFD] transition-colors">
                    {m.value}
                  </div>
                  {m.badge && (
                    <div className="text-[10px] text-[#8491A5] font-semibold mt-0.5">
                      {m.badge}
                    </div>
                  )}
                </div>
                <span className="text-[10px] font-semibold text-[#8491A5] group-hover:text-white flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Перейти</span>
                  <span>→</span>
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Interactive Platform Analytics: 6 Months & 30/31 Days Drill-Down */}
      <PlatformAnalytics chartData={chartData} />

      {/* Two Columns: Recent Submissions + Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Submissions */}
        <div className="bg-[#151E2E] p-6 rounded-3xl border border-white/5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-white text-base">
              <Inbox className="w-4 h-4 text-amber-400" />
              <span>Останні заявки на продаж</span>
            </div>
            <Link href="/admin/submissions" className="text-xs font-bold text-[#246BFD] hover:underline">
              Всі заявки →
            </Link>
          </div>

          <div className="divide-y divide-white/5 text-xs">
            {recentSubmissions?.length === 0 ? (
              <p className="text-[#8491A5] py-4">Немає нових заявок.</p>
            ) : (
              recentSubmissions?.map((sub: any) => (
                <Link
                  key={sub.id}
                  href="/admin/submissions"
                  className="py-3 flex items-center justify-between gap-3 hover:bg-white/5 px-2 rounded-xl transition-colors group block"
                >
                  <div>
                    <div className="font-bold text-white group-hover:text-[#246BFD] transition-colors">
                      {sub.brand} {sub.model} ({sub.year})
                    </div>
                    <div className="text-[11px] text-[#8491A5]">
                      {sub.name} • {sub.phone} • ${sub.price?.toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        sub.status === 'NEW' ? 'bg-amber-500/20 text-amber-400' : 'bg-blue-500/20 text-blue-400'
                      }`}
                    >
                      {sub.status}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#8491A5] group-hover:text-white transition-colors" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Audit Log (Section 74) */}
        <div className="bg-[#151E2E] p-6 rounded-3xl border border-white/5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-white text-base">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Журнал дій адміністратора (Audit Log)</span>
            </div>
          </div>

          <div className="divide-y divide-white/5 text-xs">
            {recentAuditLogs?.length === 0 ? (
              <p className="text-[#8491A5] py-4">Записів у журналі немає.</p>
            ) : (
              recentAuditLogs?.map((log: any) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="font-mono text-[11px] font-bold text-emerald-400">
                      {log.action}
                    </span>
                    <p className="text-[11px] text-[#8491A5]">
                      Обʼєкт: {log.entity} {log.entityId ? `#${log.entityId.slice(0, 8)}` : ''}
                    </p>
                  </div>
                  <span className="text-[10px] text-[#8491A5] shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Favorited Cars Section (Автомобілі в обраному у клієнтів) */}
      <div id="favorites-section" className="bg-[#151E2E] p-6 sm:p-8 rounded-3xl border border-white/5 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <span>Автомобілі в обраному у клієнтів</span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  {stats.favoritedCars?.length || 0} авто
                </span>
              </h2>
              <p className="text-xs text-[#8491A5] mt-0.5">
                Які саме автомобілі клієнти додали до списку обраного, скільки збережень має кожне авто та хто саме зберіг
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold text-[#8491A5]">
            <span>Всього збережень: <strong className="text-white">{metrics.totalFavorites || 0}</strong></span>
          </div>
        </div>

        {(!stats.favoritedCars || stats.favoritedCars.length === 0) ? (
          <div className="py-12 text-center text-xs text-[#8491A5]">
            <Heart className="w-8 h-8 mx-auto text-slate-700 mb-2" />
            Наразі жодне авто ще не додано в обране користувачами.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stats.favoritedCars.map((car: any) => (
              <div
                key={car.id}
                className="bg-[#080D18] p-5 rounded-2xl border border-white/5 hover:border-white/10 transition-all flex flex-col justify-between gap-4"
              >
                <div className="flex gap-4">
                  <div className="w-24 h-20 rounded-xl bg-slate-800 overflow-hidden shrink-0 relative">
                    {car.photo ? (
                      <img
                        src={car.photo}
                        alt={car.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-600 text-[10px]">
                        Немає фото
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-black text-white truncate hover:text-[#246BFD]">
                        {car.title}
                      </h3>
                      <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                        <Heart className="w-3 h-3 fill-current" />
                        <span>{car.favoritesCount}</span>
                      </span>
                    </div>

                    <div className="text-xs font-bold text-[#246BFD] mt-1">
                      ${car.priceUsd?.toLocaleString()}
                      {car.priceUah && (
                        <span className="text-[11px] text-[#8491A5] font-normal ml-1.5">
                          ≈ {car.priceUah.toLocaleString()} грн
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-[#8491A5] mt-1 flex items-center gap-2">
                      <span>{car.year} рік</span>
                      <span>•</span>
                      <span>{car.mileage ? `${car.mileage.toLocaleString()} км` : 'Без пробігу'}</span>
                    </div>
                  </div>
                </div>

                {/* Users who favorited this vehicle */}
                <div className="bg-[#151E2E]/80 rounded-xl p-3 border border-white/5 space-y-2">
                  <div className="text-[10px] font-bold text-[#8491A5] uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3 h-3 text-rose-400" />
                    <span>Хто додав в обране ({car.users?.length || 0}):</span>
                  </div>

                  {(!car.users || car.users.length === 0) ? (
                    <p className="text-[11px] text-[#8491A5]">Анонімний відвідувач (гість)</p>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {car.users.map((u: any, uIdx: number) => (
                        <div
                          key={uIdx}
                          className="flex items-center justify-between text-[11px] text-[#8491A5] bg-[#080D18]/60 px-2.5 py-1.5 rounded-lg border border-white/5"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-white font-medium truncate">
                              {u.phone || u.email || 'Користувач'}
                            </span>
                            {u.role === 'ADMIN' && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold">
                                ADMIN
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500 shrink-0 ml-2">
                            {new Date(u.favoritedAt).toLocaleDateString('uk-UA')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/5">
                  <a
                    href={`/cars/${car.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-all border border-white/10"
                  >
                    <span>На сайті</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <Link
                    href={`/admin/listings/${car.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold transition-all shadow-sm"
                  >
                    <span>Редагувати</span>
                    <Edit className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Modal: Автомобілі в обраному */}
      {showFavoritesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#151E2E] border border-white/10 rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center">
                  <Heart className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">Автомобілі в обраному</h3>
                  <p className="text-xs text-[#8491A5]">
                    Всього збережень: {metrics.totalFavorites || 0} • Авто у списках: {stats.favoritedCars?.length || 0}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowFavoritesModal(false)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-[#8491A5] hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {(!stats.favoritedCars || stats.favoritedCars.length === 0) ? (
                <div className="py-12 text-center text-xs text-[#8491A5]">
                  <Heart className="w-8 h-8 mx-auto text-slate-700 mb-2" />
                  Жодне авто ще не додано в обране.
                </div>
              ) : (
                stats.favoritedCars.map((car: any) => (
                  <div
                    key={car.id}
                    className="p-4 rounded-2xl bg-[#080D18] border border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-16 h-14 rounded-xl bg-slate-800 overflow-hidden shrink-0">
                        {car.photo ? (
                          <img src={car.photo} alt={car.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-600">
                            Авто
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-white text-sm hover:text-[#246BFD]">
                          {car.title}
                        </div>
                        <div className="text-xs text-[#246BFD] font-bold">
                          ${car.priceUsd?.toLocaleString()} • {car.year} р.
                        </div>
                        <div className="text-[11px] text-[#8491A5] mt-0.5">
                          {car.users?.length ? `Зберегли: ${car.users.map((u: any) => u.phone || u.email).join(', ')}` : 'Гість'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5 fill-current" />
                        <span>{car.favoritesCount}</span>
                      </span>
                      <a
                        href={`/cars/${car.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
                        title="Відкрити на сайті"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <Link
                        href={`/admin/listings/${car.id}`}
                        className="p-2 rounded-xl bg-[#246BFD] hover:bg-[#1D58D8] text-white transition-colors"
                        title="Редагувати в адмінці"
                      >
                        <Edit className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-white/5 bg-[#0e1626] flex justify-end">
              <button
                onClick={() => setShowFavoritesModal(false)}
                className="px-5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-colors"
              >
                Закрити
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
