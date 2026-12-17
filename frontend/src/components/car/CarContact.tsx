'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MessageCircle, Phone } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useContacts } from '@/context/ContactsContext';
import { api } from '@/lib/api';
import { telHref } from '@/lib/site';

interface Props {
  carId: string;
  /** Текст, який підставиться в повідомлення менеджеру. */
  message: string;
}

/** Кнопки звʼязку: у картці з ціною та, на телефоні, закріплені внизу екрана. */
export function CarContact({ carId, message }: Props) {
  const router = useRouter();
  const { contacts, openContact } = useContacts();
  const { user, isAdmin, openAuthModal } = useAuth();
  const track = () => void api.trackContactClick(carId).catch(() => {});

  const write = () => {
    track();
    openContact(message);
  };

  const openChat = async () => {
    if (!user) return openAuthModal();
    const base = isAdmin ? '/admin/messages' : '/messages';
    try {
      const { conversation } = await api.createConversation({ listingId: carId });
      router.push(conversation ? `${base}?convId=${conversation.id}` : base);
    } catch {
      router.push(base);
    }
  };

  return (
    <>
      <div className="hidden gap-2 lg:grid">
        <a href={telHref(contacts.phone)} onClick={track} className="btn-primary">
          <Phone className="h-5 w-5" aria-hidden />
          {contacts.phone}
        </a>
        <button type="button" onClick={write} className="btn-secondary">
          <MessageCircle className="h-5 w-5 text-godcar-blue" aria-hidden />
          Написати менеджеру
        </button>
      </div>
      <p className="text-[0.9375rem] text-slate-600 lg:mt-3">
        {contacts.workingHours}.{' '}
        <button type="button" onClick={openChat} className="link">Написати в чаті на сайті</button>
      </p>

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-slate-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <a href={telHref(contacts.phone)} onClick={track} className="btn-primary flex-1">
          <Phone className="h-5 w-5" aria-hidden /> Подзвонити
        </a>
        <button type="button" onClick={write} className="btn-secondary flex-1">
          <MessageCircle className="h-5 w-5 text-godcar-blue" aria-hidden /> Написати
        </button>
      </div>
    </>
  );
}

/** Рахує перегляд один раз на відвідувача (дублі відсіює сервер). */
export function TrackView({ carId }: { carId: string }) {
  useEffect(() => {
    api.trackView(carId).catch(() => {});
  }, [carId]);
  return null;
}