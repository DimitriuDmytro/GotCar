'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  Search,
  MessageSquare,
  Car,
  ShoppingBag,
  ExternalLink,
  Phone,
  CheckCircle,
  Ban,
  ArrowRight,
  Sparkles,
  Inbox,
  Heart,
} from 'lucide-react';
import { api } from '@/lib/api';

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'sellers' | 'buyers'>('all');
  const [counts, setCounts] = useState({ all: 0, sellers: 0, buyers: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isOpeningChatId, setIsOpeningChatId] = useState<string | null>(null);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const res = await api.adminGetUsers({
        search,
        userType: activeTab === 'all' ? undefined : activeTab,
      });
      if (res.success) {
        setUsers(res.items || []);
        if (res.counts) {
          setCounts(res.counts);
        } else {
          // Fallback calculate counts
          const items = res.items || [];
          const sellers = items.filter((u: any) => u.sellingCars?.length > 0 || u.submissionsCount > 0).length;
          const buyers = items.filter((u: any) => u.buyingCars?.length > 0 || u.favoritesCount > 0 || u.likesCount > 0).length;
          setCounts({ all: items.length, sellers, buyers });
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [activeTab]);

  const handleToggleBlock = async (id: string) => {
    await api.adminToggleBlockUser(id);
    loadUsers();
  };

  const handleOpenChat = async (user: any) => {
    setIsOpeningChatId(user.id);
    try {
      if (user.conversationId) {
        router.push(`/admin/messages?convId=${user.conversationId}`);
        return;
      }
      // Create new conversation with this user
      const prof = Array.isArray(user.profile) ? user.profile[0] : user.profile;
      const userName = prof?.firstName ? `${prof.firstName} ${prof.lastName || ''}`.trim() : (prof?.name || user.email);
      const res = await api.createConversation({
        targetUserId: user.id,
        subject: `Діалог з ${userName}`,
      });
      if (res.success && res.conversation) {
        router.push(`/admin/messages?convId=${res.conversation.id}`);
      } else {
        router.push('/admin/messages');
      }
    } catch (err) {
      console.error('Error starting chat with user:', err);
      router.push('/admin/messages');
    } finally {
      setIsOpeningChatId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2.5">
            <span>Керування клієнтами та користувачами</span>
          </h1>
          <p className="text-xs text-[#8491A5] mt-1">
            База зареєстрованих клієнтів: наміри (купівля чи продаж авто), конкретні машини та прямий зв'язок у чаті
          </p>
        </div>
      </div>

      {/* 3 Main Tabs: All / Sellers / Buyers */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
            activeTab === 'all'
              ? 'bg-[#246BFD] text-white shadow-lg shadow-[#246BFD]/30 ring-1 ring-white/20'
              : 'bg-[#151E2E] text-[#8491A5] hover:text-white hover:bg-[#1A263B] border border-white/5'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Усі користувачі</span>
          <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px]">
            {counts.all || users.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sellers')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
            activeTab === 'sellers'
              ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30 ring-1 ring-white/20'
              : 'bg-[#151E2E] text-[#8491A5] hover:text-white hover:bg-[#1A263B] border border-white/5'
          }`}
        >
          <Car className="w-3.5 h-3.5 text-amber-400" />
          <span>Користувачі продажу авто (Продавці)</span>
          <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px]">
            {counts.sellers}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('buyers')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
            activeTab === 'buyers'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 ring-1 ring-white/20'
              : 'bg-[#151E2E] text-[#8491A5] hover:text-white hover:bg-[#1A263B] border border-white/5'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" />
          <span>Користувачі купівлі авто (Покупці)</span>
          <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px]">
            {counts.buyers}
          </span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-[#151E2E] p-3 sm:p-4 rounded-2xl border border-white/5 flex items-center gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadUsers()}
            placeholder="Швидкий пошук за email, телефоном, імʼям або назвою автомобіля..."
            className="w-full bg-[#080D18] border border-white/10 rounded-xl px-4 py-2.5 pl-10 text-xs text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD]"
          />
          <Search className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
        </div>
        <button
          onClick={loadUsers}
          className="px-5 py-2.5 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold shadow-md shadow-[#246BFD]/25 transition-all"
        >
          Шукати
        </button>
      </div>

      {/* Users Table */}
      <div className="bg-[#151E2E] rounded-3xl border border-white/5 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#080D18] text-[#8491A5] uppercase tracking-wider font-bold text-[10px]">
              <tr>
                <th className="p-4 px-6">Користувач</th>
                <th className="p-4">Телефон</th>
                <th className="p-4">Намір клієнта</th>
                <th className="p-4 min-w-[240px]">Автомобіль (Купує / Продає)</th>
                <th className="p-4">Активність</th>
                <th className="p-4">Реєстрація</th>
                <th className="p-4">Статус</th>
                <th className="p-4 px-6 text-right">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-[#8491A5]">
                    Завантаження списку користувачів...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-[#8491A5]">
                    Користувачів у цій категорії не знайдено.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const fullName = u.profile?.firstName
                    ? `${u.profile.firstName} ${u.profile.lastName || ''}`.trim()
                    : 'Клієнт';

                  const hasSelling = u.sellingCars && u.sellingCars.length > 0;
                  const hasBuying = u.buyingCars && u.buyingCars.length > 0;

                  return (
                    <tr key={u.id} className="hover:bg-white/5 transition-colors">
                      {/* User Info */}
                      <td className="p-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#246BFD]/20 to-[#60A5FA]/10 border border-white/10 flex items-center justify-center font-black text-sm text-[#246BFD] shrink-0">
                            {fullName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-white flex items-center gap-1.5">
                              <span>{fullName}</span>
                              <span
                                className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
                                  u.role === 'ADMIN'
                                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                    : 'bg-slate-500/20 text-slate-400'
                                }`}
                              >
                                {u.role}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#8491A5]">{u.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="p-4">
                        {u.phone ? (
                          <a
                            href={`tel:${String(u.phone).replace(/\s+/g, '')}`}
                            className="font-mono text-xs text-[#246BFD] hover:underline flex items-center gap-1 font-bold"
                          >
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{u.phone}</span>
                          </a>
                        ) : (
                          <span className="text-[#8491A5]">—</span>
                        )}
                      </td>

                      {/* Client Intent Badge */}
                      <td className="p-4">
                        {hasSelling && hasBuying ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-400 border border-sky-500/30">
                            <span>🔄 Продає & Купує</span>
                          </span>
                        ) : hasSelling ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            <Car className="w-3 h-3" />
                            <span>Продавець авто</span>
                          </span>
                        ) : hasBuying ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            <ShoppingBag className="w-3 h-3" />
                            <span>Покупець авто</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-500/20 text-slate-400">
                            <span>👤 Відвідувач</span>
                          </span>
                        )}
                      </td>

                      {/* Exact Cars (Selling or Buying) */}
                      <td className="p-4">
                        <div className="space-y-1.5">
                          {/* Selling Cars */}
                          {hasSelling &&
                            u.sellingCars.map((c: any) => (
                              <div
                                key={c.id}
                                className="flex items-center justify-between gap-2 p-1.5 px-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs"
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">
                                    Продає:
                                  </span>
                                  <Link
                                    href="/admin/submissions"
                                    className="font-bold text-white hover:text-amber-300 truncate"
                                    title="Перейти до заявки в CRM"
                                  >
                                    {c.title || `${c.brand || ''} ${c.model || ''} (${c.year || ''})`.trim() || 'Автомобіль'}
                                  </Link>
                                </div>
                                <span className="text-emerald-400 font-mono font-black shrink-0 text-[11px]">
                                  ${Number(c.price).toLocaleString()}
                                </span>
                              </div>
                            ))}

                          {/* Buying / Favorited Cars */}
                          {hasBuying &&
                            u.buyingCars.map((c: any) => (
                              <div
                                key={c.id}
                                className="flex items-center justify-between gap-2 p-1.5 px-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs"
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider">
                                    Цікавиться:
                                  </span>
                                  <Link
                                    href={`/cars/${c.id}`}
                                    target="_blank"
                                    className="font-bold text-white hover:text-emerald-300 truncate"
                                    title="Відкрити авто в каталозі"
                                  >
                                    {c.title}
                                  </Link>
                                </div>
                                <span className="text-emerald-400 font-mono font-black shrink-0 text-[11px]">
                                  ${Number(c.price).toLocaleString()}
                                </span>
                              </div>
                            ))}

                          {!hasSelling && !hasBuying && (
                            <span className="text-[#8491A5] text-[11px] italic">
                              Немає активних авто
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Activity */}
                      <td className="p-4 text-[#8491A5] text-[11px]">
                        <div className="flex items-center gap-2">
                          <span title="В обраному">♡ {u.favoritesCount || 0}</span>
                          <span title="Лайків">♥ {u.likesCount || 0}</span>
                          <span title="Заявок на продаж">📥 {u.submissionsCount || 0}</span>
                        </div>
                      </td>

                      {/* Registration Date */}
                      <td className="p-4 text-[#8491A5] text-[11px]">
                        {new Date(u.createdAt).toLocaleDateString('uk-UA')}
                      </td>

                      {/* Status */}
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            u.status === 'ACTIVE'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-red-500/20 text-red-400'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>

                      {/* Actions: Chat & Block */}
                      <td className="p-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Chat Button */}
                          <button
                            type="button"
                            onClick={() => handleOpenChat(u)}
                            disabled={isOpeningChatId === u.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold transition-all shadow-md shadow-[#246BFD]/20 transform hover:-translate-y-0.5 disabled:opacity-50"
                            title="Відкрити діалог з клієнтом"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>{isOpeningChatId === u.id ? 'Відкриваємо...' : 'Чат'}</span>
                          </button>

                          {/* Block/Unblock Button */}
                          {u.role !== 'ADMIN' && (
                            <button
                              type="button"
                              onClick={() => handleToggleBlock(u.id)}
                              className={`p-1.5 px-2.5 rounded-xl text-xs font-semibold transition-colors ${
                                u.status === 'ACTIVE'
                                  ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                                  : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                              }`}
                              title={u.status === 'ACTIVE' ? 'Заблокувати клієнта' : 'Розблокувати'}
                            >
                              {u.status === 'ACTIVE' ? 'Заблокувати' : 'Розблокувати'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
