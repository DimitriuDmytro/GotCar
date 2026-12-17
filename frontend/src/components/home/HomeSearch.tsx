'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { type Facet, catalogHref } from '@/lib/catalog';

const BUDGETS = [5000, 7000, 10000, 15000, 20000, 30000];

/** Три питання, з яких починається пошук. Без JavaScript форма працює як звичайний GET до /cars. */
export function HomeSearch({ brands, models }: { brands: Facet[]; models: Record<string, Facet[]> }) {
  const router = useRouter();
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [priceTo, setPriceTo] = useState('');

  return (
    <form
      action="/cars"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(
          catalogHref({
            brand: brand || undefined,
            model: model || undefined,
            priceTo: Number(priceTo) || undefined,
          })
        );
      }}
      className="grid gap-3 sm:grid-cols-2"
    >
      <div>
        <label htmlFor="home-brand" className="label">Марка</label>
        <select
          id="home-brand"
          name="brand"
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            setModel('');
          }}
          className="field"
        >
          <option value="">Будь-яка</option>
          {brands.map((b) => (
            <option key={b.value} value={b.value}>{b.label} ({b.count})</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="home-model" className="label">Модель</label>
        <select id="home-model" name="model" value={model} onChange={(e) => setModel(e.target.value)} disabled={!brand} className="field">
          <option value="">{brand ? 'Будь-яка' : 'Спершу марка'}</option>
          {(models[brand] || []).map((m) => (
            <option key={m.value} value={m.value}>{m.label} ({m.count})</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="home-price" className="label">Бюджет</label>
        <select id="home-price" name="priceTo" value={priceTo} onChange={(e) => setPriceTo(e.target.value)} className="field">
          <option value="">Будь-який</option>
          {BUDGETS.map((n) => (
            <option key={n} value={n}>до ${n.toLocaleString('uk-UA')}</option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn-primary self-end">
        <Search className="h-5 w-5" aria-hidden />
        Знайти авто
      </button>
    </form>
  );
}