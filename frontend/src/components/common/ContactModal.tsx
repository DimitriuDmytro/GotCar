'use client';

import React from 'react';
import Link from 'next/link';
import { Phone, Send, MessageCircle, Mail, MessageSquare, X } from 'lucide-react';
import { InstagramIcon } from './Icons';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  carTitle?: string;
  contacts: {
    phone: string;
    whatsapp: string;
    viber: string;
    telegram: string;
    instagram: string;
    email: string;
    threads?: string;
  };
}

export function ContactModal({ isOpen, onClose, carTitle, contacts }: ContactModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#151E2E] border border-white/10 rounded-3xl w-full max-w-md p-6 text-white shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute right-5 top-5 p-2 rounded-full hover:bg-white/10 text-[#8491A5] hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center mx-auto mb-3">
            <Phone className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold">Звʼязатися з GotCar</h3>
          {carTitle ? (
            <p className="text-xs text-[#8491A5]">
              Запит щодо авто: <span className="text-white font-medium">{carTitle}</span>
            </p>
          ) : (
            <p className="text-xs text-[#8491A5]">
              Оберіть зручний для вас канал звʼязку з нашими експертами:
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Phone */}
          <a
            href={`tel:${contacts.phone.replace(/\s+/g, '')}`}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all font-medium text-sm"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4" />
            </div>
            <div className="truncate">
              <div className="text-xs text-[#8491A5]">Телефон</div>
              <div className="text-white font-semibold text-xs truncate">{contacts.phone}</div>
            </div>
          </a>

          {/* Telegram */}
          <a
            href={contacts.telegram}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all font-medium text-sm"
          >
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-[#8491A5]">Канал & Чат</div>
              <div className="text-white font-semibold text-xs">Telegram</div>
            </div>
          </a>

          {/* Instagram */}
          <a
            href={contacts.instagram}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all font-medium text-sm"
          >
            <div className="w-9 h-9 rounded-xl bg-pink-500/20 text-pink-400 flex items-center justify-center shrink-0">
              <InstagramIcon className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-[#8491A5]">Instagram</div>
              <div className="text-white font-semibold text-xs truncate">@gotcar.official</div>
            </div>
          </a>

          {/* WhatsApp */}
          <a
            href={contacts.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all font-medium text-sm"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-[#8491A5]">Месенджер</div>
              <div className="text-white font-semibold text-xs">WhatsApp</div>
            </div>
          </a>

          {/* Viber */}
          <a
            href={contacts.viber}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all font-medium text-sm"
          >
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-[#8491A5]">Месенджер</div>
              <div className="text-white font-semibold text-xs">Viber</div>
            </div>
          </a>
        </div>

        {/* Actions */}
        <div className="mt-4 pt-4 border-t border-white/10 space-y-2.5">
          <a
            href="https://t.me/gotcarmanager"
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 bg-[#229ED9] hover:bg-[#1E8EC4] text-white py-3 rounded-2xl font-bold text-sm transition-all shadow-lg shadow-[#229ED9]/25"
          >
            <Send className="w-4 h-4" />
            <span>Написати в особисті в Telegram (@gotcarmanager)</span>
          </a>

          <Link
            href="/messages"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white py-3 rounded-2xl font-semibold text-sm transition-all shadow-lg shadow-[#246BFD]/25"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Написати у внутрішній чат GotCar</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
