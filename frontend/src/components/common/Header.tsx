'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart, LayoutDashboard, LogOut, Menu, MessageSquare, Phone, Scale, Search, User, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useComparison } from '@/context/ComparisonContext';
import { useContacts } from '@/context/ContactsContext';
import { useFavorites } from '@/context/FavoritesContext';
import { telHref } from '@/lib/site';
import { HeaderSearch } from './HeaderSearch';
import { Logo } from './Logo';

const NAV = [
  { href: '/cars', label: 'Каталог' },
  { href: '/sell', label: 'Продати авто' },
  { href: '/usa-cars', label: 'Авто з США' },
  { href: '/vin-check', label: 'Перевірка VIN' },
  { href: '/contact', label: 'Контакти' },
];

const iconButton =
  'relative flex h-11 w-11 items-center justify-center rounded-full text-godcar-midnight transition-colors hover:bg-slate-100';

function Counter({ value }: { value: number }) {
  if (!value) return null;
  return (
    <span className="absolute right-0.5 top-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-godcar-blue px-1 text-xs font-bold text-white">
      {value > 9 ? '9+' : value}
    </span>
  );
}

export function Header() {
  const pathname = usePathname() || '/';
  const { user, isAdmin, openAuthModal, logout } = useAuth();
  const { favoritesCount } = useFavorites();
  const { compareCars } = useComparison();
  const { contacts } = useContacts();
  const [panel, setPanel] = useState<'menu' | 'search' | 'account' | null>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setPanel(null), []);

  useEffect(close, [pathname, close]);

  useEffect(() => {
    if (panel !== 'account' && panel !== 'menu') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const onClick = (e: MouseEvent) => {
      if (panel === 'account' && !accountRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [panel, close]);

  const toggle = (name: typeof panel) => setPanel((current) => (current === name ? null : name));
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const unread = user?.stats?.unreadNotificationsCount || 0;

  const accountLinks = user && (
    <>
      {isAdmin && (
        <Link href="/admin" onClick={close} className="flex min-h-11 items-center gap-3 rounded-xl px-3 hover:bg-godcar-ice">
          <LayoutDashboard className="h-5 w-5 text-slate-500" aria-hidden /> Адмін-панель
        </Link>
      )}
      <Link href="/profile" onClick={close} className="flex min-h-11 items-center gap-3 rounded-xl px-3 hover:bg-godcar-ice">
        <User className="h-5 w-5 text-slate-500" aria-hidden /> Профіль{unread > 0 && ` (${unread})`}
      </Link>
      <Link href="/messages" onClick={close} className="flex min-h-11 items-center gap-3 rounded-xl px-3 hover:bg-godcar-ice">
        <MessageSquare className="h-5 w-5 text-slate-500" aria-hidden /> Повідомлення
      </Link>
      <button type="button" onClick={logout} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-godcar-ice">
        <LogOut className="h-5 w-5 text-slate-500" aria-hidden /> Вийти
      </button>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="page flex h-16 items-center gap-2">
        <Logo />

        <nav aria-label="Головне меню" className="ml-6 hidden items-center lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className={`whitespace-nowrap rounded-xl px-3 py-2 text-[0.9375rem] font-medium transition-colors hover:text-godcar-blue ${
                isActive(item.href) ? 'text-godcar-blue' : 'text-godcar-midnight'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center">
          <a href={telHref(contacts.phone)} className="mr-2 hidden items-center gap-2 whitespace-nowrap font-semibold text-godcar-midnight hover:text-godcar-blue xl:flex">
            <Phone className="h-[1.125rem] w-[1.125rem] text-godcar-blue" aria-hidden />
            {contacts.phone}
          </a>
          <a href={telHref(contacts.phone)} aria-label={`Подзвонити: ${contacts.phone}`} className={`${iconButton} xl:hidden`}>
            <Phone className="h-5 w-5 text-godcar-blue" aria-hidden />
          </a>
          <button type="button" onClick={() => toggle('search')} aria-label="Пошук авто" aria-expanded={panel === 'search'} className={iconButton}>
            <Search className="h-5 w-5" aria-hidden />
          </button>
          <Link href="/compare" aria-label={`Порівняння: ${compareCars.length}`} className={`${iconButton} max-sm:hidden`}>
            <Scale className="h-5 w-5" aria-hidden />
            <Counter value={compareCars.length} />
          </Link>
          <Link href="/favorites" aria-label={`Обране: ${favoritesCount}`} className={`${iconButton} max-sm:hidden`}>
            <Heart className="h-5 w-5" aria-hidden />
            <Counter value={favoritesCount} />
          </Link>

          <div ref={accountRef} className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => (user ? toggle('account') : openAuthModal())}
              aria-label={user ? 'Мій кабінет' : 'Увійти'}
              aria-expanded={user ? panel === 'account' : undefined}
              className={iconButton}
            >
              <User className="h-5 w-5" aria-hidden />
              <Counter value={unread} />
            </button>
            {panel === 'account' && user && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-3xl border border-slate-200 bg-white p-2 shadow-premium-hover">
                <p className="truncate px-3 pb-2 pt-1 text-sm text-slate-600">{user.email}</p>
                {accountLinks}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggle('menu')}
            aria-label={panel === 'menu' ? 'Закрити меню' : 'Відкрити меню'}
            aria-expanded={panel === 'menu'}
            className={`${iconButton} lg:hidden`}
          >
            {panel === 'menu' ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
          </button>
        </div>
      </div>

      {panel === 'search' && <HeaderSearch onClose={close} />}

      {panel === 'menu' && (
        <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-slate-200 bg-white pb-24 shadow-premium-hover lg:hidden">
          <nav aria-label="Меню" className="page py-3">
            {[...NAV, { href: '/compare', label: compareCars.length ? `Порівняння (${compareCars.length})` : 'Порівняння' }, { href: '/faq', label: 'Часті запитання' }].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                className={`flex min-h-12 items-center rounded-xl px-3 text-lg font-medium ${isActive(item.href) ? 'text-godcar-blue' : 'text-godcar-midnight'}`}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-slate-200 pt-2">
              {accountLinks || (
                <button
                  type="button"
                  onClick={() => {
                    close();
                    openAuthModal();
                  }}
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-lg font-medium"
                >
                  <User className="h-5 w-5 text-slate-500" aria-hidden /> Увійти або зареєструватися
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}