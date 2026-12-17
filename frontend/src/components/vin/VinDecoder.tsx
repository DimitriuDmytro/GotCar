'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { ContactButton } from '@/components/common/ContactButton';
import { api } from '@/lib/api';
import { trackEvent } from '@/lib/analytics';
import { bodyLabel, carHref, cleanCountry, formatUsd } from '@/lib/catalog';

interface Result {
  vin: string;
  specs: { make: string; model: string; modelYear?: number };
  definedSpecs: { key: string; label: string; displayValue: string }[];
  isWanted: boolean | null;
  matchedListing: { id: string; slug: string; title: string; year: number; priceUsd: number; city: string; status: string } | null;
}

const display = (s: { key: string; displayValue: string }) =>
  s.key === 'bodyType' ? bodyLabel(s.displayValue) : s.key === 'country' ? cleanCountry(s.displayValue) : s.displayValue;

const clean = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17);

function problem(vin: string): string {
  if (vin.length !== 17) return `VIN має 17 символів, а тут ${vin.length}. Перевірте, чи нічого не пропущено.`;
  if (/[IOQ]/.test(vin)) return 'У VIN не буває літер I, O та Q. Найімовірніше, це цифри 1 або 0.';
  return '';
}

export function VinDecoder() {
  const initial = clean(useSearchParams().get('vin') || '');
  const [vin, setVin] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);

  const check = useCallback(async (value: string) => {
    const issue = problem(value);
    setError(issue);
    setResult(null);
    if (issue) return;
    setLoading(true);
    try {
      setResult(await api.checkVin(value));
      trackEvent('VIN', 'VIN_CHECK');
    } catch (e: any) {
      setError(e.message || 'Сервіс не відповідає. Спробуйте за хвилину.');
    } finally {
      setLoading(false);
    }
  }, []);

  // З картки авто приходять уже з номером, тож одразу показуємо відповідь.
  useEffect(() => {
    if (initial) check(initial);
  }, [initial, check]);

  const car = result?.matchedListing;

  return (
    <div className="mt-8">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          check(vin);
        }}
        noValidate
      >
        <label htmlFor="vin" className="label">VIN-код</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="vin"
            value={vin}
            onChange={(e) => {
              setVin(clean(e.target.value));
              setError('');
            }}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="WAUZZZ4F57N012345"
            aria-invalid={error ? true : undefined}
            aria-describedby="vin-hint"
            className="field tracking-[0.06em] sm:flex-1"
          />
          <button type="submit" disabled={loading} className="btn-primary sm:px-8">
            {loading && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
            {loading ? 'Розшифровуємо…' : 'Розшифрувати'}
          </button>
        </div>
        <p id="vin-hint" role={error ? 'alert' : undefined} className={`mt-2 text-[0.9375rem] ${error ? 'font-medium text-red-700' : 'text-slate-600'}`}>
          {error || (vin ? `Введено ${vin.length} із 17` : '17 латинських літер і цифр')}
        </p>
      </form>

      <div aria-live="polite">
        {result && (
          <section className="mt-8 rounded-3xl bg-godcar-ice p-5 sm:p-7">
            <h2 className="text-2xl font-bold">
              {[result.specs.make, result.specs.model].filter(Boolean).join(' ') || 'Не вдалося визначити модель'}
              {result.specs.modelYear ? `, ${result.specs.modelYear}` : ''}
            </h2>
            <p className="mt-1 tracking-[0.06em] text-slate-600">{result.vin}</p>

            {result.isWanted && (
              <p className="mt-4 flex gap-2 rounded-2xl bg-red-50 px-4 py-3 font-medium text-red-800">
                <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />
                За даними реєстру авто може бути в розшуку. Не купуйте його без перевірки в сервісному центрі МВС.
              </p>
            )}

            {result.definedSpecs.length > 0 ? (
              <dl className="mt-5 grid gap-x-8 sm:grid-cols-2">
                {result.definedSpecs.map((s) => (
                  <div key={s.key} className="flex justify-between gap-4 border-b border-slate-300/70 py-2.5">
                    <dt className="text-slate-600">{s.label}</dt>
                    <dd className="text-right font-medium">{display(s)}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-4 leading-relaxed">Формат коду правильний, але виробник не передає розшифровку у відкриті бази. Так буває з європейськими авто.</p>
            )}
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-slate-600">
              Дані з бази NHTSA (США) та стандарту ISO 3779. Для авто, зібраних для Європи, відомо менше, а модельний рік може на рік відрізнятися від року випуску.
            </p>

            {car && (
              <p className="mt-5 border-t border-slate-300/70 pt-5">
                Це авто є на GotCar:{' '}
                <Link href={carHref(car)} className="link">
                  {car.title}, {formatUsd(car.priceUsd)}{car.status === 'SOLD' ? ' (продано)' : ''}
                </Link>
              </p>
            )}
            {!car && (
              <ContactButton message={`Добрий день! Хочу запитати про авто з VIN ${result.vin}.`} className="btn-secondary mt-6">
                Запитати менеджера про це авто
              </ContactButton>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
