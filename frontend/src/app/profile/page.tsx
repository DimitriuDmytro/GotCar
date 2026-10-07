'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  User,
  Heart,
  Scale,
  BookmarkPlus,
  Bell,
  Settings,
  ShieldCheck,
  CheckCircle,
  Trash2,
  ExternalLink,
  Car,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { VehicleCard } from '@/components/cards/VehicleCard';

export default function ProfilePage() {
  const { user, openAuthModal, refreshUser } = useAuth();

  const [activeTab, setActiveTab] = useState<'profile' | 'liked' | 'searches' | 'notifications'>('profile');

  // Profile Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [notificationEmail, setNotificationEmail] = useState(true);
  const [notificationPriceDrop, setNotificationPriceDrop] = useState(true);
  const [notificationNewMatch, setNotificationNewMatch] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Tab Data
  const [likedCars, setLikedCars] = useState<any[]>([]);
  const [savedSearches, setSavedSearches] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      setFirstName(user.profile?.firstName || '');
      setLastName(user.profile?.lastName || '');
      setPhone(user.phone || '');
      setCity(user.profile?.city || '');
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;

    if (activeTab === 'liked') {
      api.getLiked().then((res) => {
        if (res.success) setLikedCars(res.items || []);
      });
    } else if (activeTab === 'searches') {
      api.getSavedSearches().then((res) => {
        if (res.success) setSavedSearches(res.items || []);
      });
    } else if (activeTab === 'notifications') {
      api.getNotifications().then((res) => {
        if (res.success) setNotifications(res.items || []);
      });
    }
  }, [activeTab, user]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.updateProfile({
        firstName,
        lastName,
        phone,
        city,
        notificationEmail,
        notificationPriceDrop,
        notificationNewMatch,
      });
      await refreshUser();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message || 'Помилка оновлення профілю.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSearch = async (id: string) => {
    await api.deleteSavedSearch(id);
    setSavedSearches((prev) => prev.filter((s) => s.id !== id));
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl text-center space-y-4 shadow-premium border border-slate-200">
        <div className="w-16 h-16 rounded-full bg-blue-50 text-[#246BFD] flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold text-[#080D18]">Особистий кабінет GotCar</h1>
        <p className="text-xs text-slate-500">
          Будь ласка, увійдіть до системи для керування профілем, сповіщеннями та збереженими пошуками.
        </p>
        <button
          onClick={openAuthModal}
          className="w-full py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold shadow-md"
        >
          Увійти
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header bar */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-premium flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#246BFD] to-blue-400 text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-[#246BFD]/25">
            {firstName?.[0] || user.email[0].toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#080D18]">
              {firstName ? `${firstName} ${lastName}` : 'Особистий кабінет'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
          </div>
        </div>

        <Link
          href="/sell"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#080D18] text-xs font-bold transition-colors"
        >
          <span>Хочете продати авто?</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#246BFD]" />
        </Link>
      </div>

      {/* Tabs Layout: Left Menu + Right Content */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 items-start">
        {/* Navigation Sidebar */}
        <aside className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-premium space-y-1">
          <button
            onClick={() => setActiveTab('profile')}
            className={`w-full text-left flex items-center gap-3 p-3 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'profile'
                ? 'bg-[#246BFD] text-white shadow-md shadow-[#246BFD]/20'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Особисті дані</span>
          </button>

          <Link
            href="/favorites"
            className="w-full text-left flex items-center justify-between p-3 rounded-2xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition-all"
          >
            <div className="flex items-center gap-3">
              <Heart className="w-4 h-4 text-rose-500" />
              <span>Обрані авто</span>
            </div>
            {user.stats?.favoritesCount ? (
              <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-full">
                {user.stats.favoritesCount}
              </span>
            ) : null}
          </Link>

          <button
            onClick={() => setActiveTab('liked')}
            className={`w-full text-left flex items-center justify-between p-3 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'liked'
                ? 'bg-[#246BFD] text-white shadow-md shadow-[#246BFD]/20'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <Heart className="w-4 h-4" />
              <span>Лайкнуті авто</span>
            </div>
          </button>

          <Link
            href="/compare"
            className="w-full text-left flex items-center gap-3 p-3 rounded-2xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition-all"
          >
            <Scale className="w-4 h-4 text-[#246BFD]" />
            <span>Порівняння</span>
          </Link>

          <button
            onClick={() => setActiveTab('searches')}
            className={`w-full text-left flex items-center gap-3 p-3 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'searches'
                ? 'bg-[#246BFD] text-white shadow-md shadow-[#246BFD]/20'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>Збережені пошуки</span>
          </button>

          <button
            onClick={() => setActiveTab('notifications')}
            className={`w-full text-left flex items-center justify-between p-3 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'notifications'
                ? 'bg-[#246BFD] text-white shadow-md shadow-[#246BFD]/20'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4" />
              <span>Сповіщення</span>
            </div>
            {user.stats?.unreadNotificationsCount ? (
              <span className="text-[10px] bg-red-500 text-white font-bold px-1.5 py-0.2 rounded-full">
                {user.stats.unreadNotificationsCount}
              </span>
            ) : null}
          </button>
        </aside>

        {/* Content Section */}
        <div className="md:col-span-3">
          {activeTab === 'profile' && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-xl font-bold text-[#080D18]">Редагування профілю</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Оновіть свої особисті дані та налаштування персоналізації
                </p>
              </div>

              {saveSuccess && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-2 border border-emerald-200">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>Дані успішно збережено!</span>
                </div>
              )}

              <form onSubmit={handleProfileSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Ім'я</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Прізвище</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Номер телефону</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Місто</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#246BFD]"
                    />
                  </div>
                </div>

                {/* Notification Preferences */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <h3 className="text-sm font-bold text-[#080D18]">Налаштування розумних сповіщень</h3>
                  <div className="space-y-2.5">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationPriceDrop}
                        onChange={(e) => setNotificationPriceDrop(e.target.checked)}
                        className="rounded border-slate-300 text-[#246BFD] focus:ring-[#246BFD] w-4 h-4"
                      />
                      <span className="text-xs text-slate-700 font-medium">
                        Сповіщати про зниження ціни на збережені авто (Price Drop Alert 💰)
                      </span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationNewMatch}
                        onChange={(e) => setNotificationNewMatch(e.target.checked)}
                        className="rounded border-slate-300 text-[#246BFD] focus:ring-[#246BFD] w-4 h-4"
                      />
                      <span className="text-xs text-slate-700 font-medium">
                        Сповіщати про появу нових авто за моїми збереженими пошуками (Smart Match 🔔)
                      </span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationEmail}
                        onChange={(e) => setNotificationEmail(e.target.checked)}
                        className="rounded border-slate-300 text-[#246BFD] focus:ring-[#246BFD] w-4 h-4"
                      />
                      <span className="text-xs text-slate-700 font-medium">
                        Отримувати копії важливих повідомлень на email
                      </span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold shadow-md shadow-[#246BFD]/25 transition-all disabled:opacity-50"
                >
                  {isSaving ? 'Зберігаємо...' : 'Зберегти зміни'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'liked' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-[#080D18]">Лайкнуті автомобілі</h2>
              {likedCars.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 text-xs text-slate-500">
                  Ви ще не ставили лайки автомобілям.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {likedCars.map((car) => (
                    <VehicleCard key={car.id} car={car} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'searches' && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-6">
              <h2 className="text-xl font-bold text-[#080D18]">Збережені пошуки</h2>
              {savedSearches.length === 0 ? (
                <p className="text-xs text-slate-500">
                  У вас немає збережених пошуків. Зберігайте фільтри у каталозі, щоб отримувати швидкий доступ та сповіщення.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {savedSearches.map((s) => (
                    <div key={s.id} className="py-4 flex items-center justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-sm text-[#080D18]">{s.name}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Створено: {new Date(s.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/cars?${new URLSearchParams(s.parsedCriteria || {}).toString()}`}
                          className="px-3 py-1.5 bg-blue-50 text-[#246BFD] rounded-lg text-xs font-bold hover:bg-blue-100"
                        >
                          Переглянути
                        </Link>
                        <button
                          onClick={() => handleDeleteSearch(s.id)}
                          className="p-2 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
              <h2 className="text-xl font-bold text-[#080D18]">Центр сповіщень</h2>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-500">Нових сповіщень немає.</p>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        n.isRead ? 'bg-white border-slate-200' : 'bg-blue-50/60 border-blue-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <h4 className="font-bold text-xs text-[#080D18]">{n.title}</h4>
                          <p className="text-xs text-slate-600">{n.message}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {new Date(n.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      {n.linkUrl && (
                        <Link
                          href={n.linkUrl}
                          className="inline-block mt-2 text-xs font-bold text-[#246BFD] hover:underline"
                        >
                          Відкрити оголошення →
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
