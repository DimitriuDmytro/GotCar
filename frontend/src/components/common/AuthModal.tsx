'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  Eye,
  EyeOff,
  CheckCircle,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const UKRAINIAN_CITIES = [
  'Київ',
  'Львів',
  'Одеса',
  'Дніпро',
  'Харків',
  'Запоріжжя',
  'Вінниця',
  'Івано-Франківськ',
  'Тернопіль',
  'Полтава',
  'Чернівці',
  'Ужгород',
  'Луцьк',
  'Хмельницький',
  'Черкаси',
  'Рівне',
  'Житомир',
  'Кропивницький',
  'Миколаїв',
  'Чернігів',
  'Суми',
  'Кривий Ріг',
  'Біла Церква',
  'Кременчук',
];

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, login, register } = useAuth();
  const [tab, setTab] = useState<'login' | 'register'>('login');

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Київ');
  const [agreeTerms, setAgreeTerms] = useState(true);

  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value;
    // Auto-prefix friendly format if user enters digits
    if (val.length === 1 && /^\d$/.test(val)) {
      if (val === '0') val = '+380 ';
      else val = '+380 ' + val;
    }
    setPhone(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Client-side validations for registration
    if (tab === 'register') {
      if (!firstName.trim() || firstName.trim().length < 2) {
        setError("Будь ласка, вкажіть ваше ім'я (мінімум 2 символи).");
        return;
      }
      if (!lastName.trim() || lastName.trim().length < 2) {
        setError('Будь ласка, вкажіть ваше прізвище (мінімум 2 символи).');
        return;
      }
      const digits = phone.replace(/\D/g, '');
      if (!phone.trim() || digits.length < 10) {
        setError('Будь ласка, вкажіть дійсний номер телефону (наприклад: +380 50 123 45 67).');
        return;
      }
      if (!city.trim()) {
        setError('Будь ласка, вкажіть ваше місто.');
        return;
      }
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Будь ласка, вкажіть коректну адресу електронної пошти.');
        return;
      }
      if (!password || password.length < 6) {
        setError('Пароль повинен містити щонайменше 6 символів.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Паролі не співпадають. Перевірте введені паролі.');
        return;
      }
      if (!agreeTerms) {
        setError('Для реєстрації необхідно погодитися з Умовами використання та Політикою конфіденційності.');
        return;
      }
    }

    setIsLoading(true);

    try {
      if (tab === 'login') {
        await login(email, password);
      } else {
        await register({
          email: email.trim(),
          password,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          city: city.trim(),
        });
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#151E2E] border border-white/10 rounded-3xl w-full max-w-lg p-6 sm:p-8 text-white shadow-2xl relative max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute right-4 top-4 sm:right-5 sm:top-5 p-2 rounded-full hover:bg-white/10 text-[#8491A5] hover:text-white transition-colors cursor-pointer"
          title="Закрити"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2.5 mb-2">
            <div className="relative w-9 h-9 rounded-full overflow-hidden border border-white/20 shrink-0 bg-white p-0.5 shadow-md shadow-[#246BFD]/30">
              <Image
                src="/logo.jpg"
                alt="GotCar Logo"
                width={36}
                height={36}
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <span className="font-extrabold text-2xl tracking-wider font-sans">
              GOT<span className="text-[#246BFD]">CAR</span>
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            {tab === 'login' ? 'Вхід до особистого кабінету' : 'Реєстрація нового користувача'}
          </h2>
          <p className="text-xs text-[#8491A5] mt-1 max-w-sm mx-auto leading-relaxed">
            {tab === 'login'
              ? 'Увійдіть, щоб зберігати обрані авто, записуватися на огляд та спілкуватися в чаті'
              : 'Створіть власний акаунт для доступу до повного функціоналу автоплатформи'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-[#080D18] p-1 rounded-xl mb-6 border border-white/5">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              tab === 'login'
                ? 'bg-[#246BFD] text-white shadow-md shadow-[#246BFD]/30'
                : 'text-[#8491A5] hover:text-white'
            }`}
          >
            Вхід
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              tab === 'register'
                ? 'bg-[#246BFD] text-white shadow-md shadow-[#246BFD]/30'
                : 'text-[#8491A5] hover:text-white'
            }`}
          >
            Реєстрація
          </button>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-5 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs flex items-start gap-2.5 leading-relaxed">
            <ShieldAlert className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'register' && (
            <>
              {/* Row 1: Name and Surname */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Імʼя <span className="text-[#246BFD]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Олександр"
                      className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 text-sm text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD] transition-colors"
                    />
                    <User className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Прізвище <span className="text-[#246BFD]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Коваленко"
                      className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 text-sm text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD] transition-colors"
                    />
                    <User className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
                  </div>
                </div>
              </div>

              {/* Row 2: Phone and City */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Номер телефону <span className="text-[#246BFD]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={handlePhoneChange}
                      placeholder="+380 50 123 45 67"
                      className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 text-sm font-mono text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD] transition-colors"
                    />
                    <Phone className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Місто проживання <span className="text-[#246BFD]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      list="ua-city-options"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Київ"
                      className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 text-sm text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD] transition-colors"
                    />
                    <MapPin className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
                    <datalist id="ua-city-options">
                      {UKRAINIAN_CITIES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Email */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Електронна пошта <span className="text-[#246BFD]">*</span>
            </label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 text-sm text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD] transition-colors"
              />
              <Mail className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
            </div>
          </div>

          {/* Passwords */}
          {tab === 'login' ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Пароль <span className="text-[#246BFD]">*</span>
                </label>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Введіть ваш пароль"
                  className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 pr-10 text-sm text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD] transition-colors"
                />
                <Lock className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-2.5 p-0.5 text-[#8491A5] hover:text-white transition-colors"
                  title={showPassword ? 'Приховати пароль' : 'Показати пароль'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Пароль <span className="text-[#246BFD]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Мінімум 6 символів"
                    className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 pr-9 text-sm text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD] transition-colors"
                  />
                  <Lock className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 p-0.5 text-[#8491A5] hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Повторіть пароль <span className="text-[#246BFD]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Повторіть пароль"
                    className="w-full bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 pl-10 pr-9 text-sm text-white placeholder-[#8491A5] focus:outline-none focus:border-[#246BFD] transition-colors"
                  />
                  <Lock className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-3" />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-2.5 p-0.5 text-[#8491A5] hover:text-white transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Terms checkbox for Registration */}
          {tab === 'register' && (
            <label className="flex items-start gap-2.5 text-xs text-[#8491A5] cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-white/20 bg-[#080D18] text-[#246BFD] focus:ring-[#246BFD] focus:ring-offset-0 cursor-pointer accent-[#246BFD]"
              />
              <span className="leading-relaxed">
                Я погоджуюся з{' '}
                <Link
                  href="/terms"
                  target="_blank"
                  className="text-[#246BFD] hover:underline font-semibold"
                >
                  Умовами сервісу
                </Link>{' '}
                та{' '}
                <Link
                  href="/privacy"
                  target="_blank"
                  className="text-[#246BFD] hover:underline font-semibold"
                >
                  Політикою конфіденційності
                </Link>{' '}
                GotCar
              </span>
            </label>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white py-3.5 rounded-xl font-bold text-sm transition-all shadow-lg shadow-[#246BFD]/30 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Зачекайте...</span>
              </>
            ) : tab === 'login' ? (
              <>
                <span>Увійти до акаунта</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                <span>Створити обліковий запис</span>
              </>
            )}
          </button>
        </form>

        {/* Switch tab link */}
        <div className="mt-4 text-center">
          {tab === 'login' ? (
            <p className="text-xs text-[#8491A5]">
              Не маєте акаунта?{' '}
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setError(null);
                }}
                className="text-[#246BFD] hover:underline font-bold cursor-pointer"
              >
                Зареєструватися зараз
              </button>
            </p>
          ) : (
            <p className="text-xs text-[#8491A5]">
              Вже маєте акаунт?{' '}
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError(null);
                }}
                className="text-[#246BFD] hover:underline font-bold cursor-pointer"
              >
                Увійти
              </button>
            </p>
          )}
        </div>

        {/* Demo Fast Fill Buttons (Only on Login tab) */}
        {tab === 'login' && (
          <div className="mt-6 pt-4 border-t border-white/10">
            <p className="text-[11px] text-[#8491A5] text-center mb-2.5">
              Швидкий тестовий вхід в один клік:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillQuickCredentials('admin')}
                className="px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400 text-xs font-semibold transition-colors cursor-pointer"
              >
                👑 Адміністратор
              </button>
              <button
                type="button"
                onClick={() => fillQuickCredentials('user')}
                className="px-3 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 text-xs font-semibold transition-colors cursor-pointer"
              >
                👤 Користувач
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
