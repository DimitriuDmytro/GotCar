'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { X, Mail, Lock, User, Phone, CheckCircle, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, login, register } = useAuth();
  const [tab, setTab] = useState<'login' | 'register'>('login');

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [phone, setPhone] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (tab === 'login') {
        await login(email, password);
      } else {
        await register({ email, password, firstName, phone });
      }
    } catch (err: any) {
      setError(err.message || 'Помилка авторизації.');
    } finally {
      setIsLoading(false);
    }
  };

  const fillQuickCredentials = (type: 'admin' | 'user') => {
    setTab('login');
    setError(null);
    if (type === 'admin') {
      setEmail('admin@godcar.ua');
      setPassword('GodCarAdmin2026!');
    } else {
      setEmail('user@godcar.ua');
      setPassword('UserGodCar2026!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-[#151E2E] border border-white/10 rounded-3xl w-full max-w-md p-6 sm:p-8 text-white shadow-2xl relative">
        <button
          onClick={closeAuthModal}
          className="absolute right-5 top-5 p-2 rounded-full hover:bg-white/10 text-[#8491A5] hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 mb-2">
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/20 shrink-0 bg-white p-0.5">
              <Image
                src="/logo.jpg"
                alt="GotCar Logo"
                width={32}
                height={32}
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <span className="font-extrabold text-xl tracking-wider">
              GOT<span className="text-[#246BFD]">CAR</span>
            </span>
          </div>
          <h2 className="text-xl font-bold">
            {tab === 'login' ? 'Вхід до облікового запису' : 'Створення акаунта'}
          </h2>
          <p className="text-xs text-[#8491A5] mt-1">
            {tab === 'login'
              ? 'Увійдіть, щоб зберігати обране та спілкуватися в чаті'
              : 'Приєднуйтесь до преміум авторинку України'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-[#080D18] p-1 rounded-xl mb-5 border border-white/5">
          <button
            type="button"
            onClick={() => { setTab('login'); setError(null); }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
              tab === 'login' ? 'bg-[#246BFD] text-white shadow-md' : 'text-[#8491A5] hover:text-white'
            }`}
          >
            Вхід
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setError(null); }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
              tab === 'register' ? 'bg-[#246BFD] text-white shadow-md' : 'text-[#8491A5] hover:text-white'
            }`}
          >
            Реєстрація
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#8491A5] mb-1">Ваше імʼя</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Олександр"
                    className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 text-sm text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD]"
                  />
                  <User className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8491A5] mb-1">Номер телефону</label>
                <div className="relative">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+380 50 123 45 67"
                    className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 text-sm text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD]"
                  />
                  <Phone className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[#8491A5] mb-1">Електронна пошта</label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 text-sm text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD]"
              />
              <Mail className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8491A5] mb-1">Пароль</label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 text-sm text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD]"
              />
              <Lock className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white py-3 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-[#246BFD]/25 disabled:opacity-50"
          >
            {isLoading ? 'Зачекайте...' : tab === 'login' ? 'Увійти' : 'Зареєструватися'}
          </button>
        </form>

        {/* Demo Fast Fill Buttons */}
        <div className="mt-6 pt-4 border-t border-white/10">
          <p className="text-[11px] text-[#8491A5] text-center mb-2.5">
            Швидкий тестовий вхід в один клік:
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillQuickCredentials('admin')}
              className="px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400 text-xs font-semibold transition-colors"
            >
              👑 Адміністратор
            </button>
            <button
              type="button"
              onClick={() => fillQuickCredentials('user')}
              className="px-3 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 text-xs font-semibold transition-colors"
            >
              👤 Користувач
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
