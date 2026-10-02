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
} from 'lucide-react';
import { api } from '@/lib/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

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
      href: '/admin/listings',
      badge: 'Аналітика',
    },
    {
      label: 'Лайків',
      value: metrics.totalLikes,
      icon: Heart,
      color: 'text-rose-400',
      bg: 'bg-rose-500/10',
      href: '/admin/listings',
      badge: 'Інтерес',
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
          <h1 className="text-2xl sm:text-3xl font-black text-white">Панель керування GodCar</h1>
          <p className="text-xs text-[#8491A5] mt-1">
            Огляд ключових показників платформи, заявок клієнтів та історії модерації
          </p>
        </div>

        <Link
          href="/admin/listings/create"
          className="inline-flex items-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-lg shadow-[#246BFD]/30 transition-all transform hover:-translate-y-0.5"
        >
          <span>+ Створити авто</span>
        </Link>
      </div>

      {/* 8 Metric Cards Grid - Active Interactive Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((m, idx) => {
          const Icon = m.icon;
          return (
            <Link
              key={idx}
              href={m.href}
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
                <div className="text-2xl font-black text-white group-hover:text-[#246BFD] transition-colors">
                  {m.value}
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

      {/* Activity Chart & Trends Simulation */}
      <div className="bg-[#151E2E] p-6 rounded-3xl border border-white/5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <TrendingUp className="w-4 h-4 text-[#246BFD]" />
            <span>Динаміка платформи за останні 6 місяців</span>
          </div>
          <span className="text-xs text-[#8491A5]">Нові авто / Перегляди / Заявки</span>
        </div>

        <div className="grid grid-cols-6 gap-2 pt-4">
          {chartData?.map((item: any, i: number) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className="w-full bg-[#080D18] h-32 rounded-xl p-2 flex flex-col justify-end items-center gap-1.5 relative overflow-hidden">
                <div
                  className="w-full bg-[#246BFD] rounded-lg transition-all"
                  style={{ height: `${Math.min(100, item.cars * 5)}%` }}
                  title={`Авто: ${item.cars}`}
                />
              </div>
              <span className="text-xs font-bold text-[#8491A5]">{item.month}</span>
            </div>
          ))}
        </div>
      </div>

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
    </div>
  );
}
