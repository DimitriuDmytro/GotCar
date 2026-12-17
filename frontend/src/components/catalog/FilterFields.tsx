'use client';

import { useId } from 'react';
import type { CarFilters, Facet, Facets } from '@/lib/catalog';

interface Props {
  value: CarFilters;
  facets: Facets;
  onChange: (next: CarFilters) => void;
}

const PRICES = [3000, 4000, 5000, 6000, 7000, 8000, 10000, 12000, 15000, 20000, 25000, 30000, 40000, 50000];
const MILEAGES = [50000, 100000, 150000, 200000, 250000, 300000];
const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: currentYear - 1994 }, (_, i) => currentYear - i);

const space = (n: number) => n.toLocaleString('uk-UA');

function Choices({ label, options, value, onChange }: { label: string; options: Facet[]; value?: string; onChange: (v?: string) => void }) {
  if (options.length < 2 && !value) return null;
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? undefined : o.value)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-[0.9375rem] font-medium transition-colors ${
                active
                  ? 'border-godcar-blue bg-godcar-blue text-white'
                  : 'border-slate-300 bg-white text-godcar-midnight hover:border-godcar-blue'
              }`}
            >
              {o.label}
              <span className={active ? 'text-white/80' : 'text-slate-500'}>{o.count}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function FilterFields({ value, facets, onChange }: Props) {
  const id = useId();
  const set = (patch: Partial<CarFilters>) => onChange({ ...value, page: undefined, ...patch });
  const num = (v: string) => (v ? Number(v) : undefined);
  const models = value.brand ? facets.models[value.brand] || [] : [];

  const numberSelect = (name: keyof CarFilters, label: string, empty: string, options: number[], text: (n: number) => string) => {
    const current = value[name] as number | undefined;
    // Значення з адресного рядка може не збігатися з кроком списку.
    const list = current && !options.includes(current) ? [current, ...options] : options;
    return (
      <select
        aria-label={label}
        value={current || ''}
        onChange={(e) => set({ [name]: num(e.target.value) })}
        className="field"
      >
        <option value="">{empty}</option>
        {list.map((n) => (
          <option key={n} value={n}>{text(n)}</option>
        ))}
      </select>
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor={`${id}-brand`} className="label">Марка</label>
        <select id={`${id}-brand`} value={value.brand || ''} onChange={(e) => set({ brand: e.target.value || undefined, model: undefined })} className="field">
          <option value="">Будь-яка</option>
          {value.brand && !facets.brands.some((b) => b.value === value.brand) && <option value={value.brand}>{value.brand}</option>}
          {facets.brands.map((b) => (
            <option key={b.value} value={b.value}>{b.label} ({b.count})</option>
          ))}
        </select>
      </div>

      {value.brand && (
        <div>
          <label htmlFor={`${id}-model`} className="label">Модель</label>
          <select id={`${id}-model`} value={value.model || ''} onChange={(e) => set({ model: e.target.value || undefined })} className="field">
            <option value="">Будь-яка</option>
            {value.model && !models.some((m) => m.value === value.model) && <option value={value.model}>{value.model}</option>}
            {models.map((m) => (
              <option key={m.value} value={m.value}>{m.label} ({m.count})</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <span className="label">Ціна, $</span>
        <div className="grid grid-cols-2 gap-2">
          {numberSelect('priceFrom', 'Ціна від', 'від', PRICES, (n) => `від ${space(n)}`)}
          {numberSelect('priceTo', 'Ціна до', 'до', PRICES, (n) => `до ${space(n)}`)}
        </div>
      </div>

      <div>
        <span className="label">Рік випуску</span>
        <div className="grid grid-cols-2 gap-2">
          {numberSelect('yearFrom', 'Рік від', 'від', YEARS, (n) => `від ${n}`)}
          {numberSelect('yearTo', 'Рік до', 'до', YEARS, (n) => `до ${n}`)}
        </div>
      </div>

      <div>
        <span className="label">Пробіг</span>
        {numberSelect('mileageTo', 'Пробіг до', 'Будь-який', MILEAGES, (n) => `до ${n / 1000} тис. км`)}
      </div>

      <Choices label="Коробка передач" options={facets.gearboxes} value={value.gearbox} onChange={(gearbox) => set({ gearbox })} />
      <Choices label="Паливо" options={facets.fuelTypes} value={value.fuelType} onChange={(fuelType) => set({ fuelType })} />
      <Choices label="Кузов" options={facets.bodyTypes} value={value.bodyType} onChange={(bodyType) => set({ bodyType })} />
      <Choices label="Привід" options={facets.driveTypes} value={value.driveType} onChange={(driveType) => set({ driveType })} />

      <div>
        <label htmlFor={`${id}-city`} className="label">Місто</label>
        <select id={`${id}-city`} value={value.city || ''} onChange={(e) => set({ city: e.target.value || undefined })} className="field">
          <option value="">Уся Україна</option>
          {value.city && !facets.cities.some((c) => c.value === value.city) && <option value={value.city}>{value.city}</option>}
          {facets.cities.map((c) => (
            <option key={c.value} value={c.value}>{c.label} ({c.count})</option>
          ))}
        </select>
      </div>

      <div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" checked={Boolean(value.noAccident)} onChange={(e) => set({ noAccident: e.target.checked || undefined })} className="h-5 w-5 accent-godcar-blue" />
          Без заявлених ДТП
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" checked={value.origin === 'usa'} onChange={(e) => set({ origin: e.target.checked ? 'usa' : undefined })} className="h-5 w-5 accent-godcar-blue" />
          Пригнані зі США
        </label>
      </div>
    </div>
  );
}