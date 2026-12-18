'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Loader2, Send } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useContacts } from '@/context/ContactsContext';
import { api } from '@/lib/api';
import { formatUsd } from '@/lib/catalog';

interface Conversation {
  id: string;
  lastMessageText: string | null;
  lastMessageAt: string | null;
  unreadUserCount: number;
  listing: { id: string; title: string; priceUsd: number } | null;
}

interface Message {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
}

const titleOf = (c: Conversation) => c.listing?.title || 'Загальне питання';
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });

function dayOf(iso: string) {
  const date = new Date(iso);
  return date.toDateString() === new Date().toDateString()
    ? 'Сьогодні'
    : date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
}

/** Викликає `load` одразу, а далі за розкладом, поки вкладка відкрита на екрані. */
function usePolling(load: () => void, ms: number, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    load();
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), ms);
    return () => clearInterval(timer);
  }, [load, ms, enabled]);
}

/** Чат клієнта з менеджером. Нові повідомлення підтягуються самі, без оновлення сторінки. */
export function Chat() {
  const router = useRouter();
  const convId = useSearchParams().get('convId');
  const { user, isLoading: authLoading, isAdmin, openAuthModal } = useAuth();
  const { contacts, openContact } = useContacts();
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [starting, setStarting] = useState(false);
  const [wide, setWide] = useState(false);

  useEffect(() => {
    if (isAdmin) router.replace(convId ? `/admin/messages?convId=${convId}` : '/admin/messages');
  }, [isAdmin, convId, router]);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const update = () => setWide(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const load = useCallback(async () => {
    try {
      setConversations((await api.getConversations()).conversations || []);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  usePolling(load, 15000, Boolean(user) && !isAdmin);

  const start = async () => {
    setStarting(true);
    try {
      const { conversation } = await api.createConversation({});
      await load();
      router.replace(`/messages?convId=${conversation.id}`);
    } catch {
      setFailed(true);
    } finally {
      setStarting(false);
    }
  };

  const otherWays = (
    <button type="button" onClick={() => openContact()} className="btn-secondary">Telegram, Viber або дзвінок</button>
  );

  if (authLoading || isAdmin) return <p className="text-lg text-slate-600">Завантажуємо…</p>;

  if (!user) {
    return (
      <div className="max-w-xl">
        <h1 className="h-page">Повідомлення</h1>
        <p className="mt-3 text-lg leading-relaxed text-slate-700">
          Щоб писати менеджеру на сайті й бачити відповіді, увійдіть у кабінет. Без входу можна написати в месенджер або подзвонити.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={openAuthModal} className="btn-primary">Увійти</button>
          {otherWays}
        </div>
      </div>
    );
  }

  const list = conversations || [];
  // На телефоні спершу показуємо список, щоб не позначати повідомлення прочитаними без перегляду.
  const active = list.find((c) => c.id === convId) || (!convId && (wide || list.length === 1) ? list[0] : undefined);

  return (
    <>
      <h1 className={`h-page ${active ? 'max-lg:sr-only' : ''}`}>Повідомлення</h1>
      {failed && <p role="alert" className="mt-3 font-medium text-red-700">Немає звʼязку із сервером. Перевірте інтернет.</p>}

      {!conversations && !failed && <p className="mt-4 text-lg text-slate-600">Завантажуємо…</p>}

      {conversations && !list.length && (
        <div className="mt-3 max-w-xl">
          <p className="text-lg leading-relaxed text-slate-700">
            Розмов поки немає. Запитайте про авто з каталогу, продаж свого авто чи будь-що інше.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={start} disabled={starting} className="btn-primary">Написати менеджеру</button>
            {otherWays}
          </div>
        </div>
      )}

      {list.length > 0 && (
        <div className="lg:mt-6 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-10">
          <div className={active ? 'max-lg:hidden' : 'mt-4 lg:mt-0'}>
            <ul className="divide-y divide-slate-200 border-y border-slate-200">
              {list.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/messages?convId=${c.id}`}
                    replace
                    aria-current={c.id === active?.id ? 'true' : undefined}
                    className={`flex items-center gap-3 px-3 py-3 hover:bg-godcar-ice ${c.id === active?.id ? 'bg-godcar-ice' : ''}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{titleOf(c)}</span>
                      <span className="block truncate text-[0.9375rem] text-slate-600">{c.lastMessageText || 'Ще немає повідомлень'}</span>
                    </span>
                    {c.unreadUserCount > 0 && c.id !== active?.id && (
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-godcar-blue px-1.5 text-sm font-bold text-white">
                        <span className="sr-only">Непрочитаних: </span>
                        {c.unreadUserCount}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
            {!list.some((c) => !c.listing) && (
              <button type="button" onClick={start} disabled={starting} className="link mt-2 min-h-11">Поставити загальне питання</button>
            )}
          </div>

          {active && (
            <Thread
              key={active.id}
              conversation={active}
              userId={user.id}
              hasOthers={list.length > 1}
              hours={contacts.workingHours}
              onContact={() => openContact()}
              onSent={load}
            />
          )}
        </div>
      )}
    </>
  );
}

interface ThreadProps {
  conversation: Conversation;
  userId: string;
  hasOthers: boolean;
  hours: string;
  onContact: () => void;
  onSent: () => void;
}

function Thread({ conversation, userId, hasOthers, hours, onContact, onSent }: ThreadProps) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const count = messages?.length || 0;

  const load = useCallback(async () => {
    try {
      const fresh: Message[] = (await api.getMessages(conversation.id)).messages || [];
      setMessages((prev) => (prev && prev.length >= fresh.length ? prev : fresh));
      setError('');
    } catch {
      setError('Не вдалося завантажити повідомлення. Перевірте інтернет.');
    }
  }, [conversation.id]);
  usePolling(load, 5000, true);

  useEffect(() => {
    if (count) endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [count]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    setError('');
    try {
      const { message } = await api.sendMessage(conversation.id, { text: value });
      setMessages((prev) => (prev?.some((m) => m.id === message.id) ? prev : [...(prev || []), message]));
      setText('');
      onSent();
    } catch {
      setError('Повідомлення не надіслано. Спробуйте ще раз.');
    } finally {
      setSending(false);
    }
  };

  const { listing } = conversation;

  return (
    <section aria-label={titleOf(conversation)} className="flex min-h-[70dvh] flex-col lg:min-h-[32rem]">
      {hasOthers && (
        <Link href="/messages" replace className="link -mt-3 inline-flex min-h-11 items-center gap-1.5 self-start lg:hidden">
          <ArrowLeft className="h-5 w-5" aria-hidden />
          Усі розмови
        </Link>
      )}
      <div className="border-b border-slate-200 pb-3">
        {listing ? (
          <Link href={`/cars/${listing.id}`} className="text-lg font-semibold hover:text-godcar-blue">
            {listing.title}
            {listing.priceUsd > 0 && <span className="font-normal text-slate-600">, {formatUsd(listing.priceUsd)}</span>}
          </Link>
        ) : (
          <h2 className="text-lg font-semibold">Загальне питання</h2>
        )}
        <p className="mt-0.5 text-[0.9375rem] text-slate-600">
          Менеджер відповідає в робочий час: {hours}.{' '}
          <button type="button" onClick={onContact} className="link">Потрібно швидше?</button>
        </p>
      </div>

      <div className="flex-1 py-4" aria-live="polite">
        {!messages && !error && <p className="text-slate-600">Завантажуємо…</p>}
        {messages?.length === 0 && <p className="text-lg text-slate-700">Напишіть перше повідомлення нижче.</p>}
        <ol className="space-y-2">
          {messages?.map((m, i) => {
            const mine = m.senderId === userId;
            const newDay = i === 0 || dayOf(messages[i - 1].createdAt) !== dayOf(m.createdAt);
            return (
              <li key={m.id}>
                {newDay && <p className="py-2 text-center text-sm text-slate-600">{dayOf(m.createdAt)}</p>}
                <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-3xl px-4 py-2.5 sm:max-w-[70%] ${mine ? 'bg-godcar-blue text-white' : 'bg-godcar-ice'}`}>
                    <span className="sr-only">{mine ? 'Ви: ' : 'Менеджер: '}</span>
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                    <p className={`mt-0.5 text-right text-xs ${mine ? 'text-blue-100' : 'text-slate-600'}`}>{timeOf(m.createdAt)}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        {/* Мітка кінця розмови: відступ не дає останньому повідомленню сховатися під полем вводу. */}
        <div ref={endRef} className="scroll-mb-28" />
      </div>

      <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:mx-0 sm:px-0">
        {error && <p role="alert" className="mb-2 font-medium text-red-700">{error}</p>}
        <form onSubmit={send} className="flex gap-2">
          <label htmlFor="chat-text" className="sr-only">Повідомлення</label>
          <input
            id="chat-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            autoComplete="off"
            enterKeyHint="send"
            placeholder="Ваше повідомлення"
            className="field"
          />
          <button type="submit" disabled={!text.trim() || sending} aria-label="Надіслати" className="btn-primary w-12 shrink-0 px-0">
            {sending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Send className="h-5 w-5" aria-hidden />}
          </button>
        </form>
      </div>
    </section>
  );
}
