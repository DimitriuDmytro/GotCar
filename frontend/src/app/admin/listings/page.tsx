'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Car,
  Search,
  PlusCircle,
  Eye,
  EyeOff,
  Trash2,
  ExternalLink,
  Edit,
  DollarSign,
  CheckCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatVehicleTitle } from '@/components/common/VehicleTitle';

function AdminListingsContent() {
  const searchParams = useSearchParams();
  const urlStatus = searchParams.get('status');
  const [listings, setListings] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(urlStatus || 'ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (urlStatus) {
      setStatusFilter(urlStatus);
    }
  }, [urlStatus]);

  const loadListings = async () => {
    setIsLoading(true);
    try {
      const res = await api.getListings({
        search,
        status: statusFilter,
        limit: 50,
      });
      if (res.success) {
        setListings(res.items || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadListings();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadListings();
  };

  const handlePublish = async (id: string, title?: string) => {
    try {
      const res = await api.adminPublishListing(id);
      if (res.success) {
        setSuccessMessage(`Оголошення ${title ? `"${title}"` : ''} успішно опубліковано на сайті!`);
        setTimeout(() => setSuccessMessage(null), 6000);
      }
      loadListings();
    } catch (err: any) {
      alert(err.message || 'Помилка публікації');
    }
  };

  const handleHide = async (id: string) => {
    await api.adminHideListing(id);
    loadListings();
  };

  const handleDelete = async (id: string, title: string) => {
    if (confirm(`Ви впевнені, що хочете повністю та безповоротно видалити "${title}"?\n\nВсі фотографії, зв'язки та дані оголошення будуть видалені з сайту. Цю дію неможливо скасувати.`)) {
      await api.adminDeleteListing(id);
      loadListings();
    }
  };

  const handlePriceChange = async (id: string, currentPrice: number) => {
    const newPrice = prompt('Введіть нову ціну в USD ($):', String(currentPrice));
    if (newPrice && !isNaN(Number(newPrice))) {
      await api.adminUpdateListing(id, { priceUsd: Number(newPrice) });
      loadListings();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">Керування автомобілями</h1>
          <p className="text-xs text-[#8491A5] mt-1">
            Публікація, редагування, зміна цін та архівація оголошень GotCar
          </p>
        </div>

        <Link
          href="/admin/listings/create"
          className="inline-flex items-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-md shadow-[#246BFD]/25 transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Додати автомобіль</span>
        </Link>
      </div>

      {/* Success Banner */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-300 hover:text-white text-xs">
            ✕
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-[#151E2E] p-4 rounded-2xl border border-white/5 flex flex-col sm:flex-row items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Пошук за назвою, VIN, ID або містом..."
            className="w-full bg-[#080D18] border border-white/10 rounded-xl px-4 py-2.5 pl-10 text-xs text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD]"
          />
          <Search className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-56 bg-[#080D18] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#246BFD]"
        >
          <option value="ALL">Всі статуси (Всі авто)</option>
          <option value="PUBLISHED">🟢 PUBLISHED (Опубліковано)</option>
          <option value="RESERVED">🟡 RESERVED (Заброньовано)</option>
          <option value="SOLD">🔴 SOLD (Продано)</option>
          <option value="HIDDEN">🔒 HIDDEN (Приховано)</option>
          <option value="DRAFT">📝 DRAFT (Чернетка)</option>
        </select>
      </div>

      {/* Listings Table */}
      <div className="bg-[#151E2E] rounded-3xl border border-white/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#080D18] text-[#8491A5] uppercase tracking-wider font-bold text-[10px]">
              <tr>
                <th className="p-4 px-6">Авто</th>
                <th className="p-4">Рік / Пробіг</th>
                <th className="p-4">Ціна USD</th>
                <th className="p-4">Буст & Метрики</th>
                <th className="p-4">Місто</th>
                <th className="p-4">Статус</th>
                <th className="p-4 px-6 text-right">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#8491A5]">
                    Завантаження списку авто...
                  </td>
                </tr>
              ) : listings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#8491A5]">
                    Автомобілів не знайдено.
                  </td>
                </tr>
              ) : (
                listings.map((car) => {
                  const photo =
                    car.photos?.find((p: any) => p.isMain)?.url ||
                    car.photos?.[0]?.url ||
                    'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=200';
                  return (
                    <tr key={car.id} className="hover:bg-white/5 transition-colors">
                      <td className="p-4 px-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={photo}
                            alt=""
                            className="w-14 h-10 object-cover rounded-lg bg-slate-900 shrink-0"
                          />
                          <div>
                            <div className="font-bold text-white text-xs line-clamp-1">{formatVehicleTitle(car)}</div>
                            <div className="text-[10px] text-[#8491A5] flex items-center gap-1.5 mt-0.5">
                              <span>{car.brand?.name}</span>
                              <span>•</span>
                              <span>{car.bodyType}</span>
                              {car.badge && (
                                <span className="bg-[#246BFD]/20 text-[#246BFD] font-bold px-1.5 py-0.2 rounded text-[9px]">
                                  {car.badge}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-white">{car.year} р.</div>
                        <div className="text-[11px] text-[#8491A5]">{car.mileage?.toLocaleString()} км</div>
                      </td>
                      <td className="p-4">
                        <div className="font-black text-white">${car.priceUsd?.toLocaleString()}</div>
                        {car.oldPriceUsd && car.oldPriceUsd > car.priceUsd && (
                          <div className="text-[10px] text-rose-400 line-through">
                            ${car.oldPriceUsd.toLocaleString()}
                          </div>
                        )}
                        <button
                          onClick={() => handlePriceChange(car.id, car.priceUsd)}
                          className="text-[10px] text-[#246BFD] hover:underline flex items-center gap-0.5 mt-0.5"
                        >
                          <DollarSign className="w-3 h-3" />
                          Змінити
                        </button>
                      </td>
                      <td className="p-4 text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="text-rose-400 font-bold" title="В обраному">
                            ❤️ {car.favoritesCount || 0}
                          </span>
                          <span className="text-blue-400 font-bold" title="Перегляди">
                            👀 {car.viewsCount || 0}
                          </span>
                          {car.viewersNow ? (
                            <span className="text-emerald-400 font-bold" title="Дивляться зараз">
                              🔥 {car.viewersNow}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="p-4">{car.city}</td>
                      <td className="p-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              car.status === 'PUBLISHED'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : car.status === 'RESERVED'
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                : car.status === 'SOLD'
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                : car.status === 'DRAFT'
                                ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                : 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
                            }`}
                          >
                            {car.status === 'PUBLISHED'
                              ? '🟢 В НАЯВНОСТІ'
                              : car.status === 'RESERVED'
                              ? '🟡 ЗАБРОНЬОВАНО'
                              : car.status === 'SOLD'
                              ? '🔴 ПРОДАНО'
                              : car.status === 'HIDDEN'
                              ? '🔒 ПРИХОВАНО'
                              : '📝 ЧЕРНЕТКА'}
                          </span>
                          {car.status === 'PUBLISHED' && (
                            car.isTelegramPublished ? (
                              <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-full border border-sky-500/20" title="Опубліковано в Telegram-каналі">
                                <span>✈️</span> В Telegram
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[9px] font-medium text-slate-400 bg-slate-500/10 px-2 py-0.5 rounded-full border border-slate-500/20" title="Очікує публікації ботом">
                                <span>⏳</span> Очікує TG
                              </span>
                            )
                          )}
                        </div>
                      </td>
                      <td className="p-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {car.status !== 'PUBLISHED' ? (
                            <button
                              onClick={() => handlePublish(car.id, car.title)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 text-[11px] font-bold transition-all border border-emerald-500/30 shadow-sm shadow-emerald-500/10"
                              title="Опублікувати на сайт"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Опублікувати</span>
                            </button>
                          ) : (
                            <>
                              <Link
                                href={`/cars/${car.id}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#246BFD]/20 text-[#246BFD] hover:bg-[#246BFD]/30 text-[11px] font-bold transition-all border border-[#246BFD]/30"
                                title="Переглянути на сайті"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>На сайті</span>
                              </Link>
                              <button
                                onClick={() => handleHide(car.id)}
                                className="p-1.5 rounded-xl bg-slate-500/20 text-slate-400 hover:bg-slate-500/30 transition-all"
                                title="Зняти з сайту (приховати)"
                              >
                                <EyeOff className="w-4 h-4" />
                              </button>
                            </>
                          )}

                          <Link
                            href={`/admin/listings/${car.id}`}
                            className="p-1.5 rounded-xl bg-white/5 text-[#8491A5] hover:text-white hover:bg-white/10 transition-all"
                            title="Редагувати характеристики та фото"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>

                          <button
                            onClick={() => handleDelete(car.id, car.title)}
                            className="p-1.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all"
                            title="Повністю видалити оголошення"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

export default function AdminListingsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#8491A5]">Завантаження каталогу...</div>}>
      <AdminListingsContent />
    </Suspense>
  );
}
