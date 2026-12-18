'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Flag, CheckCircle, XCircle, ExternalLink } from 'lucide-react';
import { api } from '@/lib/api';

const REASONS: Record<string, string> = {
  WRONG_INFO: 'Опис не відповідає дійсності',
  ALREADY_SOLD: 'Авто вже продане',
  WRONG_PRICE: 'Неправильна ціна',
  INCORRECT_VIN: 'Неправильний VIN-код',
  OTHER: 'Інше',
};

export default function AdminReportsPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadReports = async () => {
    setIsLoading(true);
    try {
      const res = await api.adminGetReports();
      if (res.success) {
        setReports(res.reports || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleUpdateStatus = async (id: string, status: string) => {
    // We can call reports update API
    await fetch(`/api/admin/reports/${id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('godcar_token')}`,
      },
      body: JSON.stringify({ status }),
    });
    loadReports();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">Скарги на оголошення</h1>
        <p className="text-xs text-[#8491A5] mt-1">
          Повідомлення користувачів про неточності, застарілі ціни або продані автомобілі
        </p>
      </div>

      <div className="bg-[#151E2E] rounded-3xl border border-white/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#080D18] text-[#8491A5] uppercase tracking-wider font-bold text-[10px]">
              <tr>
                <th className="p-4 px-6">Автомобіль</th>
                <th className="p-4">Причина</th>
                <th className="p-4">Коментар</th>
                <th className="p-4">Дата</th>
                <th className="p-4">Статус</th>
                <th className="p-4 px-6 text-right">Дія</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#8491A5]">Завантаження...</td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#8491A5]">Активних скарг немає.</td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-4 px-6">
                      <Link
                        href={`/cars/${r.listing.id}`}
                        target="_blank"
                        className="font-bold text-white hover:text-[#246BFD] flex items-center gap-1.5"
                      >
                        <span>{r.listing.title}</span>
                        <ExternalLink className="w-3 h-3 text-[#8491A5]" />
                      </Link>
                    </td>
                    <td className="p-4 font-semibold text-amber-400">
                      {REASONS[r.reason] || r.reason}
                    </td>
                    <td className="p-4 max-w-xs truncate">{r.comment}</td>
                    <td className="p-4 text-[#8491A5]">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.status === 'PENDING' ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="p-4 px-6 text-right">
                      {r.status === 'PENDING' && (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleUpdateStatus(r.id, 'REVIEWED')}
                            className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 rounded-lg hover:bg-emerald-500/30"
                          >
                            Розглянуто
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(r.id, 'DISMISSED')}
                            className="px-2.5 py-1 bg-slate-500/20 text-slate-400 rounded-lg hover:bg-slate-500/30"
                          >
                            Відхилити
                          </button>
                        </div>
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
