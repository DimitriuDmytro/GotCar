'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Car, Heart, MessageCircle, PlusCircle, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useContacts } from '@/context/ContactsContext';
import { useFavorites } from '@/context/FavoritesContext';

const item = 'relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium';

export function MobileBottomNav() {
  const pathname = usePathname() || '/';
  const { user, openAuthModal } = useAuth();
  const { favoritesCount } = useFavorites();
  const { openContact } = useContacts();

  // На сторінці авто внизу стоять кнопки дзвінка, у чаті — поле повідомлення.
  const isCarPage = /^\/cars\/[^/]+$/.test(pathname);
  if (pathname.startsWith('/admin') || pathname.startsWith('/messages') || isCarPage) return null;

  const tone = (active: boolean) => (active ? 'text-godcar-blue' : 'text-slate-600');

  return (
    <nav
      aria-label="Швидкі дії"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="flex h-16">
        <Link href="/cars" className={`${item} ${tone(pathname.startsWith('/cars'))}`}>
          <Car className="h-6 w-6" aria-hidden />
          Каталог
        </Link>
        <Link href="/favorites" className={`${item} ${tone(pathname === '/favorites')}`}>
          <span className="relative">
            <Heart className="h-6 w-6" aria-hidden />
            {favoritesCount > 0 && (
              <span className="absolute -right-2.5 -top-1 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-godcar-blue px-1 text-xs font-bold text-white">
                {favoritesCount > 9 ? '9+' : favoritesCount}
              </span>
            )}
          </span>
          Обране
        </Link>
        <Link href="/sell" className={`${item} ${tone(pathname === '/sell')}`}>
          <PlusCircle className="h-6 w-6" aria-hidden />
          Продати
        </Link>
        <button type="button" onClick={() => openContact()} className={`${item} ${tone(false)}`}>
          <MessageCircle className="h-6 w-6" aria-hidden />
          Звʼязок
        </button>
        {user ? (
          <Link href="/profile" className={`${item} ${tone(pathname === '/profile')}`}>
            <User className="h-6 w-6" aria-hidden />
            Кабінет
          </Link>
        ) : (
          <button type="button" onClick={openAuthModal} className={`${item} ${tone(false)}`}>
            <User className="h-6 w-6" aria-hidden />
            Увійти
          </button>
        )}
      </div>
    </nav>
  );
}