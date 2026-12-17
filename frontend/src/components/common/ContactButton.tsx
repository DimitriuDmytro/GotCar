'use client';

import { useContacts } from '@/context/ContactsContext';

/** Кнопка, що відкриває вікно звʼязку з готовим текстом повідомлення. */
export function ContactButton({ message, className = 'btn-primary', children }: { message?: string; className?: string; children: React.ReactNode }) {
  const { openContact } = useContacts();
  return (
    <button type="button" onClick={() => openContact(message)} className={className}>
      {children}
    </button>
  );
}