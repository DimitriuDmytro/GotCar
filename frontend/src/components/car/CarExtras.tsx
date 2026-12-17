'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Pencil, Share2 } from 'lucide-react';
import { Dialog } from '@/components/common/Dialog';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import type { CarCard } from '@/lib/catalog';

const MarketPriceWidget = dynamic(() =>
  import('@/components/admin/MarketPriceWidget').then((m) => m.MarketPriceWidget)
);

export function ShareButton({ carId, title }: { carId: string; title: string }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
      api.trackShare(carId).catch(() => {});
    } catch {
      // Людина закрила вікно «Поділитися».
    }
  };

  return (
    <button type="button" onClick={share} className="btn-secondary flex-1 px-3">
      <Share2 className="h-5 w-5" aria-hidden />
      <span aria-live="polite">{copied ? 'Скопійовано' : 'Поділитися'}</span>
    </button>
  );
}

const REASONS = [
  ['WRONG_INFO', 'Опис не відповідає дійсності'],
  ['ALREADY_SOLD', 'Авто вже продане'],
  ['WRONG_PRICE', 'Неправильна ціна'],
  ['INCORRECT_VIN', 'Неправильний VIN-код'],
  ['OTHER', 'Інше'],
];

export function ReportButton({ carId }: { carId: string }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setStatus('sending');
    try {
      await api.adminCreateReport({ listingId: carId, reason: form.get('reason'), comment: form.get('comment') });
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStatus('idle');
          setOpen(true);
        }}
        className="py-2 text-[0.9375rem] text-slate-600 underline underline-offset-4 hover:text-godcar-midnight"
      >
        Повідомити про помилку в оголошенні
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Повідомити про помилку">
        {status === 'sent' ? (
          <p className="text-lg">Дякуємо, ми перевіримо це оголошення.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="report-reason" className="label">Що не так</label>
              <select id="report-reason" name="reason" className="field">
                {REASONS.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="report-comment" className="label">Подробиці (необовʼязково)</label>
              <textarea id="report-comment" name="comment" rows={4} maxLength={2000} className="field h-auto py-3" />
            </div>
            {status === 'error' && (
              <p role="alert" className="text-rose-700">Не вдалося надіслати. Перевірте інтернет і спробуйте ще раз.</p>
            )}
            <button type="submit" disabled={status === 'sending'} className="btn-primary w-full">
              {status === 'sending' ? 'Надсилаємо…' : 'Надіслати'}
            </button>
          </form>
        )}
      </Dialog>
    </>
  );
}

/** Видно лише адміністратору: редагування та порівняння з ринком. */
export function AdminTools({ car }: { car: CarCard }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return null;
  return (
    <div className="mt-6 space-y-3 rounded-3xl border border-dashed border-slate-400 p-4">
      <p className="text-sm text-slate-600">Це бачить лише адміністратор</p>
      <Link href={`/admin/listings/${car.id}`} className="btn-secondary w-full">
        <Pencil className="h-5 w-5" aria-hidden /> Редагувати оголошення
      </Link>
      <MarketPriceWidget
        brand={car.brand}
        model={car.model}
        year={car.year}
        priceUsd={car.priceUsd}
        fuelType={car.fuelType}
        theme="light"
      />
    </div>
  );
}