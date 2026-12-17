'use client';

import { MessageCircle, Phone, Send } from 'lucide-react';
import { Dialog } from './Dialog';
import { type ContactInfo, managerLink, telHref } from '@/lib/site';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  contacts: ContactInfo;
  message?: string;
}

/** WhatsApp приймає готовий текст, Viber — ні. */
export const whatsappLink = (url: string, message?: string) =>
  message ? `${url}${url.includes('?') ? '&' : '?'}text=${encodeURIComponent(message)}` : url;

export function ContactModal({ isOpen, onClose, contacts, message }: Props) {
  const messengers = [
    { label: 'Telegram', href: managerLink(message), icon: Send, color: 'text-[#1B86BD]' },
    { label: 'Viber', href: contacts.viber, icon: MessageCircle, color: 'text-[#6D57D8]' },
    { label: 'WhatsApp', href: contacts.whatsapp && whatsappLink(contacts.whatsapp, message), icon: MessageCircle, color: 'text-[#128C4B]' },
  ].filter((m) => m.href);

  return (
    <Dialog open={isOpen} onClose={onClose} title="Звʼязатися з GotCar">
      <a href={telHref(contacts.phone)} onClick={onClose} className="btn-primary w-full">
        <Phone className="h-5 w-5" aria-hidden />
        {contacts.phone}
      </a>
      <p className="mt-2 text-center text-[0.9375rem] text-slate-600">{contacts.workingHours}</p>

      <p className="mb-2 mt-6 font-medium">Або напишіть нам</p>
      <div className="grid gap-2">
        {messengers.map(({ label, href, icon: Icon, color }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="btn-secondary w-full justify-start"
          >
            <Icon className={`h-5 w-5 ${color}`} aria-hidden />
            {label}
          </a>
        ))}
      </div>
    </Dialog>
  );
}