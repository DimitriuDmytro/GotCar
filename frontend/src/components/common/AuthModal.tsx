'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Dialog } from '@/components/common/Dialog';
import { useAuth } from '@/context/AuthContext';
import { useContacts } from '@/context/ContactsContext';

/** Вхід і реєстрація. Для реєстрації потрібні лише імʼя, пошта та пароль. */
export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, login, register } = useAuth();
  const { openContact } = useContacts();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isNew = mode === 'register';

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (key: string) => String(data.get(key) || '').trim();
    const password = String(data.get('password') || '');
    setBusy(true);
    setError('');
    try {
      if (isNew) await register({ firstName: text('name'), phone: text('phone'), email: text('email'), password });
      else await login(text('email'), password);
    } catch (err: any) {
      setError(err.message || 'Не вдалося. Спробуйте ще раз.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={isAuthModalOpen} onClose={closeAuthModal} title={isNew ? 'Створити кабінет' : 'Увійти'}>
      <p className="leading-relaxed text-slate-700">
        {isNew
          ? 'Обране, порівняння та збережені пошуки будуть доступні з будь-якого пристрою.'
          : 'Каталог і звʼязок із менеджером працюють без входу.'}
      </p>
      <form key={mode} onSubmit={submit} className="mt-5 space-y-4">
        {isNew && (
          <div>
            <label htmlFor="auth-name" className="label">Імʼя</label>
            <input id="auth-name" name="name" required minLength={2} autoComplete="given-name" className="field" />
          </div>
        )}
        <div>
          <label htmlFor="auth-email" className="label">Електронна пошта</label>
          <input id="auth-email" name="email" type="email" required autoComplete="email" className="field" />
        </div>
        {isNew && (
          <div>
            <label htmlFor="auth-phone" className="label">Телефон <span className="font-normal text-slate-500">(не обовʼязково)</span></label>
            <input id="auth-phone" name="phone" type="tel" autoComplete="tel" className="field" />
          </div>
        )}
        <div>
          <label htmlFor="auth-password" className="label">Пароль{isNew && <span className="font-normal text-slate-500"> (від 6 символів)</span>}</label>
          <div className="relative">
            <input
              id="auth-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete={isNew ? 'new-password' : 'current-password'}
              className="field pr-12"
            />
            <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Сховати пароль' : 'Показати пароль'} className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center text-slate-600 hover:text-godcar-blue">
              {showPassword ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
            </button>
          </div>
        </div>
        {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 font-medium text-red-800">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
          {isNew ? 'Створити кабінет' : 'Увійти'}
        </button>
      </form>
      {isNew && (
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Створюючи кабінет, ви погоджуєтеся з{' '}
          <Link href="/terms" onClick={closeAuthModal} className="link">умовами</Link> та{' '}
          <Link href="/privacy" onClick={closeAuthModal} className="link">політикою конфіденційності</Link>.
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={() => {
            setMode(isNew ? 'login' : 'register');
            setError('');
          }}
          className="link min-h-11"
        >
          {isNew ? 'У мене вже є кабінет' : 'Створити кабінет'}
        </button>
        {!isNew && (
          <button
            type="button"
            onClick={() => {
              closeAuthModal();
              openContact('Добрий день! Не можу увійти в кабінет GotCar, потрібна допомога з паролем.');
            }}
            className="link min-h-11"
          >
            Забули пароль?
          </button>
        )}
      </div>
    </Dialog>
  );
}
