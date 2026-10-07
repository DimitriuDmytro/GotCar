'use client';

import React from 'react';
import Link from 'next/link';
import { Scale, X, Trash2, ArrowRight, PhoneCall, Check } from 'lucide-react';
import { useComparison } from '@/context/ComparisonContext';
import { formatVehicleTitle } from '@/components/common/VehicleTitle';
import { Watermark } from '@/components/common/Watermark';

export default function ComparePage() {
  const { compareCars, removeFromCompare, clearCompare } = useComparison();

  if (compareCars.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-blue-50 text-[#246BFD] flex items-center justify-center mx-auto">
          <Scale className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-black text-[#080D18]">Порівняння автомобілів порожнє</h1>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Ви ще не додали жодного авто для порівняння. Перейдіть до каталогу та натисніть на іконку ваг біля вподобаних авто (максимум 3).
        </p>
        <Link
          href="/cars"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold shadow-md shadow-[#246BFD]/25 transition-all"
        >
          <span>Переглянути автомобілі</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const fields = [
    { label: 'Ціна USD', key: 'priceUsd', format: (v: any) => v != null && !isNaN(Number(v)) ? `$${Number(v).toLocaleString()}` : '—' },
    { label: 'Ціна UAH', key: 'priceUah', format: (v: any) => v != null && !isNaN(Number(v)) ? `≈ ${Number(v).toLocaleString()} грн` : '—' },
    { label: 'Рік випуску', key: 'year' },
    { label: 'Пробіг', key: 'mileage', format: (v: any) => v != null && !isNaN(Number(v)) ? `${Number(v).toLocaleString()} км` : '—' },
    { label: 'Двигун', key: 'engineVolume', format: (v: any, c: any) => `${v || '—'} л (${c?.enginePower ? `${c.enginePower} к.с.` : '—'}${c?.enginePowerKw ? `, ${c.enginePowerKw} кВт` : ''})` },
    { label: 'Паливо', key: 'fuelType' },
    { label: 'Коробка передач', key: 'gearbox' },
    { label: 'Привід', key: 'driveType' },
    { label: 'Тип кузова', key: 'bodyType' },
    { label: 'Колір', key: 'color' },
    { label: 'Стан авто', key: 'condition', format: (v: any) => v || 'Відмінний' },
    { label: 'Митниця', key: 'isCustomsCleared', format: (v: any) => v ? 'Розмитнено' : 'Не розмитнено' },
    { label: 'ДТП', key: 'hasAccident', format: (v: any, c: any) => v ? (c?.accidentDescription || 'Були пошкодження') : 'Без ДТП' },
    { label: 'Місто', key: 'city' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#080D18]">Порівняння характеристик</h1>
          <p className="text-xs text-slate-500 mt-1">
            Обрано {compareCars.length} з 3 можливих автомобілів
          </p>
        </div>

        <button
          onClick={clearCompare}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-semibold transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Очистити все</span>
        </button>
      </div>

      {/* Comparison Grid Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-premium overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          {/* Top Cars Row */}
          <thead>
            <tr className="border-b border-slate-100">
              <th className="p-6 w-1/4 align-top text-xs font-bold text-slate-400 uppercase tracking-wider">
                Автомобіль
              </th>
              {compareCars.map((car) => {
                const photo =
                  car.photos?.find((p: any) => p && typeof p === 'object' && p.isMain)?.url ||
                  (typeof car.photos?.[0] === 'string' ? car.photos[0] : car.photos?.[0]?.url) ||
                  'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=600';
                return (
                  <th key={car.id} className="p-6 w-1/4 align-top">
                    <div className="space-y-3 relative group">
                      <button
                        onClick={() => removeFromCompare(car.id)}
                        className="absolute -top-2 -right-2 p-1.5 rounded-full bg-slate-100 hover:bg-rose-500 hover:text-white text-slate-400 transition-colors shadow-sm"
                        title="Видалити"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 relative">
                        <img src={photo} alt={formatVehicleTitle(car)} className="w-full h-full object-cover" />
                        <Watermark size="sm" position="bottom-left" />
                      </div>

                      <Link href={`/cars/${car.id}`} className="block hover:text-[#246BFD] transition-colors">
                        <div className="font-extrabold text-base text-[#080D18] line-clamp-2">
                          {formatVehicleTitle(car)}
                        </div>
                      </Link>

                      <div className="text-lg font-black text-[#246BFD]">
                        ${car.priceUsd.toLocaleString()}
                      </div>

                      <Link
                        href={`/cars/${car.id}`}
                        className="inline-flex items-center justify-center w-full py-2 bg-slate-100 hover:bg-[#246BFD] text-slate-700 hover:text-white rounded-xl text-xs font-bold transition-colors"
                      >
                        Переглянути авто
                      </Link>
                    </div>
                  </th>
                );
              })}

              {/* Empty placeholder slots if < 3 */}
              {Array.from({ length: 3 - compareCars.length }).map((_, idx) => (
                <th key={idx} className="p-6 w-1/4 align-middle text-center bg-slate-50/50">
                  <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 space-y-2">
                    <Scale className="w-6 h-6 text-slate-300 mx-auto" />
                    <p className="text-xs text-slate-400 font-medium">Вільне місце для порівняння</p>
                    <Link
                      href="/cars"
                      className="inline-block text-xs font-bold text-[#246BFD] hover:underline"
                    >
                      + Обрати авто з каталогу
                    </Link>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          {/* Matrix Body */}
          <tbody className="divide-y divide-slate-100 text-xs">
            {fields.map((field) => (
              <tr key={field.key} className="hover:bg-slate-50/50 transition-colors">
                <td className="p-4 px-6 font-bold text-slate-500 bg-slate-50/30">
                  {field.label}
                </td>
                {compareCars.map((car) => {
                  const val = car[field.key];
                  const formatted = field.format ? field.format(val, car) : val;
                  return (
                    <td key={car.id} className="p-4 px-6 font-bold text-[#080D18]">
                      {formatted || '—'}
                    </td>
                  );
                })}
                {Array.from({ length: 3 - compareCars.length }).map((_, idx) => (
                  <td key={idx} className="p-4 px-6 text-slate-300">
                    —
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
