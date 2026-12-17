'use client';

import { useState } from 'react';
import { Bookmark } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';

/** Зберігає поточні умови в кабінеті. */
export function SaveSearchButton({ name, query }: { name: string; query: string }) {
  const { user, openAuthModal } = useAuth();
  const [state, setState] = useState<{ query: string; status: 'saving' | 'saved' | 'error' } | null>(null);
  const status = state?.query === query ? state.status : null;

  const save = async () => {
    if (!user) return openAuthModal();
    setState({ query, status: 'saving' });
    try {
      await api.saveSearch({ name, criteria: Object.fromEntries(new URLSearchParams(query)) });
      setState({ query, status: 'saved' });
    } catch {
      setState({ query, status: 'error' });
    }
  };

  return (
    <button type="button" onClick={save} disabled={status === 'saving' || status === 'saved'} className="chip disabled:text-slate-600">
      <Bookmark className={`h-4 w-4 ${status === 'saved' ? 'fill-current' : ''}`} aria-hidden />
      {status === 'saved' ? 'Збережено в кабінеті' : status === 'error' ? 'Не вдалося зберегти, повторити' : 'Зберегти пошук'}
    </button>
  );
}