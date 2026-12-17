'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useComparison } from '@/context/ComparisonContext';
import { useFavorites } from '@/context/FavoritesContext';
import { api } from '@/lib/api';
import { plural } from '@/lib/catalog';

interface SavedSearch {
  id: string;
  name: string;
  query: string;
  /** Скільки авто підходить зараз. */
  count?: number;
}

export function Profile() {
  const { user, isLoading, isAdmin, openAuthModal, refreshUser, logout } = useAuth();
  const { favoritesCount } = useFavorites();
  const { compareCars } = useComparison();

  if (isLoading) return <p className="text-lg text-slate-600">Завантажуємо…</p>;

  if (!user) {
    return (
      <div className="max-w-xl">
        <h1 className="h-page">Мій кабінет</h1>
        <p className="mt-3 text-lg leading-relaxed text-slate-700">
          У кабінеті зберігаються обрані авто, порівняння та пошуки, щоб відкривати їх із телефона й компʼютера.
        </p>
        <button type="button" onClick={openAuthModal} className="btn-primary mt-6">Увійти або створити кабінет</button>
      </div>
    );
  }

  const links = [
    { href: '/favorites', label: 'Обране', note: `${favoritesCount} авто` },
    { href: '/compare', label: 'Порівняння', note: `${compareCars.length} авто` },
    { href: '/messages', label: 'Повідомлення', note: 'Чат із менеджером' },
    ...(isAdmin ? [{ href: '/admin', label: 'Адмінка', note: 'Оголошення та заявки' }] : []),
  ];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="h-page">{user.profile?.firstName || 'Мій кабінет'}</h1>
          <p className="mt-1 text-slate-600">{user.email}</p>
        </div>
        <button type="button" onClick={logout} className="btn-secondary">Вийти</button>
      </div>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="block rounded-3xl border border-slate-200 p-5 hover:border-godcar-blue">
              <span className="text-lg font-semibold">{l.label}</span>
              <span className="mt-0.5 block text-slate-600">{l.note}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-2">
        <SavedSearches />
        <Details key={user.id} user={user} onSaved={refreshUser} />
      </div>
    </>
  );
}

function SavedSearches() {
  const [items, setItems] = useState<SavedSearch[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.getSavedSearches();
        const list: SavedSearch[] = (res.items || []).map((s: any) => ({
          id: s.id,
          name: s.name,
          query: new URLSearchParams(s.parsedCriteria || {}).toString(),
        }));
        if (active) setItems(list);
        const counted = await Promise.all(
          list.map(async (s) => ({ ...s, count: (await api.getFacets(s.query).catch(() => ({}))).count }))
        );
        if (active) setItems(counted);
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const remove = async (id: string) => {
    const before = items;
    setItems((prev) => prev?.filter((s) => s.id !== id) || null);
    await api.deleteSavedSearch(id).catch(() => setItems(before));
  };

  return (
    <section>
      <h2 className="text-xl font-bold">Збережені пошуки</h2>
      {failed && <p className="mt-3 text-red-700">Не вдалося завантажити. Оновіть сторінку.</p>}
      {items?.length === 0 && (
        <p className="mt-3 leading-relaxed text-slate-700">
          Налаштуйте фільтри в <Link href="/cars" className="link">каталозі</Link> і натисніть «Зберегти пошук». Тут буде видно, скільки авто підходить зараз.
        </p>
      )}
      <ul className="mt-3 divide-y divide-slate-200">
        {items?.map((s) => (
          <li key={s.id} className="flex items-center gap-3 py-2">
            <Link href={`/cars?${s.query}`} className="min-w-0 flex-1 py-2 hover:text-godcar-blue">
              <span className="block truncate font-semibold">{s.name}</span>
              <span className="text-[0.9375rem] text-slate-600">
                {s.count === undefined ? 'Рахуємо…' : s.count === 0 ? 'Зараз таких немає' : `Зараз ${s.count} ${plural(s.count, 'авто', 'авто', 'авто')}`}
              </span>
            </Link>
            <button type="button" onClick={() => remove(s.id)} aria-label={`Видалити пошук: ${s.name}`} className="flex h-11 w-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-red-700">
              <Trash2 className="h-5 w-5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Details({ user, onSaved }: { user: NonNullable<ReturnType<typeof useAuth>['user']>; onSaved: () => Promise<void> }) {
  const [state, setState] = useState<{ status: 'idle' | 'saving' | 'saved' | 'error'; message?: string }>({ status: 'idle' });

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState({ status: 'saving' });
    try {
      await api.updateProfile(Object.fromEntries(new FormData(e.currentTarget)));
      await onSaved();
      setState({ status: 'saved' });
    } catch (error: any) {
      setState({ status: 'error', message: error.message });
    }
  };

  const fields = [
    { name: 'firstName', label: 'Імʼя', value: user.profile?.firstName, autoComplete: 'given-name' },
    { name: 'lastName', label: 'Прізвище', value: user.profile?.lastName, autoComplete: 'family-name' },
    { name: 'phone', label: 'Телефон', value: user.phone, autoComplete: 'tel', type: 'tel' },
    { name: 'city', label: 'Місто', value: user.profile?.city, autoComplete: 'address-level2' },
  ];

  return (
    <section>
      <h2 className="text-xl font-bold">Мої дані</h2>
      <form onSubmit={submit} onChange={() => setState({ status: 'idle' })} className="mt-4 grid gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <div key={f.name}>
            <label htmlFor={`me-${f.name}`} className="label">{f.label}</label>
            <input id={`me-${f.name}`} name={f.name} type={f.type || 'text'} defaultValue={f.value || ''} autoComplete={f.autoComplete} className="field" />
          </div>
        ))}
        <div className="flex items-center gap-4 sm:col-span-2">
          <button type="submit" disabled={state.status === 'saving'} className="btn-primary">{state.status === 'saving' ? 'Зберігаємо…' : 'Зберегти'}</button>
          <span role="status" className={state.status === 'error' ? 'text-red-700' : 'text-emerald-800'}>
            {state.status === 'saved' ? 'Збережено' : state.status === 'error' ? state.message || 'Не вдалося зберегти' : ''}
          </span>
        </div>
      </form>
    </section>
  );
}
