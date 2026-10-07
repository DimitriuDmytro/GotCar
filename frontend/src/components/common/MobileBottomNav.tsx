'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Car, Heart, MessageSquare, User, PhoneCall } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useFavorites } from '@/context/FavoritesContext';
import { ContactModal } from './ContactModal';
import { api } from '@/lib/api';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { user, openAuthModal } = useAuth();
  const { favoritesCount } = useFavorites();
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [contacts, setContacts] = useState({
    phone: '+380 67 111 22 33',
    whatsapp: 'https://wa.me/380671112233',
    viber: 'viber://chat?number=%2B380671112233',
    telegram: 'https://t.me/gotcarofficial',
    instagram: 'https://www.instagram.com/gotcar.official',
    email: 'info@gotcar.ua',
  });

  useEffect(() => {
    api.getContactSettings().then((res) => {
      if (res.success && res.settings) setContacts(res.settings);
    }).catch(() => {});
  }, []);

  // Hide mobile bottom nav on admin routes
  if (pathname.startsWith('/admin')) {
    return null;
  }

  const navItems = [
    { label: 'Головна', href: '/', icon: Home },
    { label: 'Авто', href: '/cars', icon: Car },
    { label: 'Обране', href: '/favorites', icon: Heart, badge: favoritesCount > 0 ? favoritesCount : undefined },
    { label: 'Повідомлення', href: '/messages', icon: MessageSquare, badge: user?.stats?.unreadNotificationsCount },
    { label: 'Профіль', href: user ? '/profile' : '#login', icon: User, onClick: user ? undefined : openAuthModal },
  ];

  return (
    <>
      {/* Floating Sticky Contact Button (Compact Mobile FAB) */}
      <div className="fixed bottom-20 right-3.5 z-30 md:hidden">
        <button
          onClick={() => setIsContactOpen(true)}
          aria-label="Звʼязатися з нами"
          className="w-12 h-12 rounded-full flex items-center justify-center bg-[#246BFD] hover:bg-[#1D58D8] text-white shadow-xl shadow-[#246BFD]/45 border border-white/20 transform active:scale-90 transition-all"
        >
          <PhoneCall className="w-5 h-5 animate-pulse" />
        </button>
      </div>

      {/* Bottom Nav Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 md:hidden bg-[#080D18]/95 backdrop-blur-md border-t border-white/10 px-2 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-5 items-center justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            if (item.onClick) {
              return (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className="flex flex-col items-center justify-center py-1 text-[#8491A5] hover:text-white"
                >
                  <Icon className="w-5 h-5 mb-1" />
                  <span className="text-[10px] font-medium">{item.label}</span>
                </button>
              );
            }

            return (
              <Link
                key={item.label}
                href={item.href}
                className={`relative flex flex-col items-center justify-center py-1 transition-colors ${
                  isActive ? 'text-[#246BFD]' : 'text-[#8491A5] hover:text-white'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5 mb-1" />
                  {item.badge ? (
                    <span className="absolute -top-1 -right-2 bg-[#246BFD] text-white text-[9px] font-bold px-1 rounded-full min-w-3 text-center">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <ContactModal
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
        contacts={contacts}
      />
    </>
  );
}
