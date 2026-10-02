'use client';

import React, { useState, useEffect } from 'react';
import { Users, Search, ShieldAlert, CheckCircle, Ban } from 'lucide-react';
import { api } from '@/lib/api';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const res = await api.adminGetUsers({ search });
      if (res.success) {
        setUsers(res.items || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleBlock = async (id: string) => {
    await api.adminToggleBlockUser(id);
    loadUsers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">Керування користувачами</h1>
        <p className="text-xs text-[#8491A5] mt-1">
          Список зареєстрованих клієнтів, активність та блокування облікових записів
        </p>
      </div>

      <div className="bg-[#151E2E] p-4 rounded-2xl border border-white/5 flex items-center gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Пошук за email, телефоном або імʼям..."
            className="w-full bg-[#080D18] border border-white/10 rounded-xl px-4 py-2.5 pl-10 text-xs text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD]"
          />
          <Search className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
        </div>
        <button
          onClick={loadUsers}
          className="px-5 py-2.5 bg-[#246BFD] text-white rounded-xl text-xs font-bold"
        >
          Шукати
        </button>
      </div>

      <div className="bg-[#151E2E] rounded-3xl border border-white/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#080D18] text-[#8491A5] uppercase tracking-wider font-bold text-[10px]">
              <tr>
                <th className="p-4 px-6">Користувач</th>
                <th className="p-4">Телефон</th>
                <th className="p-4">Роль</th>
                <th className="p-4">Активність</th>
                <th className="p-4">Реєстрація</th>
                <th className="p-4">Статус</th>
                <th className="p-4 px-6 text-right">Дія</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#8491A5]">Завантаження...</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#8491A5]">Користувачів не знайдено.</td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-4 px-6">
                      <div className="font-bold text-white">
                        {u.profile?.firstName ? `${u.profile.firstName} ${u.profile.lastName || ''}` : 'Клієнт'}
                      </div>
                      <div className="text-[11px] text-[#8491A5]">{u.email}</div>
                    </td>
                    <td className="p-4">{u.phone || '—'}</td>
                    <td className="p-4 font-mono font-bold text-[10px]">
                      <span className={`px-2 py-0.5 rounded-full ${u.role === 'ADMIN' ? 'bg-red-500/20 text-red-400' : 'bg-slate-500/20 text-slate-400'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4 text-[#8491A5]">
                      ♡ {u.favoritesCount || 0} • ♥ {u.likesCount || 0} • 📥 {u.submissionsCount || 0}
                    </td>
                    <td className="p-4 text-[#8491A5]">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        u.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                      }`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="p-4 px-6 text-right">
                      {u.role !== 'ADMIN' && (
                        <button
                          onClick={() => handleToggleBlock(u.id)}
                          className={`p-1.5 rounded-lg text-xs font-semibold ${
                            u.status === 'ACTIVE'
                              ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                          }`}
                        >
                          {u.status === 'ACTIVE' ? 'Заблокувати' : 'Розблокувати'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
