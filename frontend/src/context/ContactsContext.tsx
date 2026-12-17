'use client';

import { createContext, useCallback, useContext, useState } from 'react';
import { ContactModal } from '@/components/common/ContactModal';
import { type ContactInfo, DEFAULT_CONTACTS } from '@/lib/site';

interface ContactsContextType {
  contacts: ContactInfo;
  /** Відкриває вікно зі способами звʼязку. Текст підставляється в повідомлення менеджеру. */
  openContact: (message?: string) => void;
}

const ContactsContext = createContext<ContactsContextType>({
  contacts: DEFAULT_CONTACTS,
  openContact: () => {},
});

export function ContactsProvider({ contacts, children }: { contacts: ContactInfo; children: React.ReactNode }) {
  const [state, setState] = useState<{ open: boolean; message?: string }>({ open: false });
  const openContact = useCallback((message?: string) => setState({ open: true, message }), []);

  return (
    <ContactsContext.Provider value={{ contacts, openContact }}>
      {children}
      <ContactModal
        isOpen={state.open}
        message={state.message}
        contacts={contacts}
        onClose={() => setState({ open: false })}
      />
    </ContactsContext.Provider>
  );
}

export const useContacts = () => useContext(ContactsContext);