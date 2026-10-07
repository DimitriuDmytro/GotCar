'use client';

import React, { useState, useEffect } from 'react';
import { Settings, Save, CheckCircle, RefreshCw, Eye } from 'lucide-react';
import { api } from '@/lib/api';

export default function AdminSettingsPage() {
  const [contacts, setContacts] = useState({
    phone: '',
    whatsapp: '',
    viber: '',
    telegram: '',
    instagram: '',
    threads: '',
    email: '',
    address: '',
    workingHours: '',
  });

  const [siteSettings, setSiteSettings] = useState({
    heroTitle: '',
    heroSubtitle: '',
    usdToUahRate: 41.5,
    showViewsToPublic: false,
    showLikesToPublic: false,
  });

  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [telegramToken, setTelegramToken] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');
  const [isTelegramConfigured, setIsTelegramConfigured] = useState(false);
  const [isTestingTelegram, setIsTestingTelegram] = useState(false);
  const [telegramStatusMsg, setTelegramStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadSettings() {
      const [cRes, sRes, tRes] = await Promise.all([
        api.getContactSettings(),
        api.getSiteSettings(),
        api.adminGetTelegramSettings().catch(() => ({ success: false })),
      ]);
      if (cRes.success && cRes.settings) setContacts(cRes.settings);
      if (sRes.success && sRes.settings) setSiteSettings(sRes.settings);
      if (tRes && tRes.success) {
        setIsTelegramConfigured(tRes.configured);
        if (tRes.token) setTelegramToken(tRes.token);
        if (tRes.chatId) setTelegramChatId(tRes.chatId);
      }
    }
    loadSettings();
  }, []);

  const handleTestTelegram = async () => {
    setIsTestingTelegram(true);
    setTelegramStatusMsg(null);
    try {
      const res = await api.adminTestTelegram({ token: telegramToken, chatId: telegramChatId });
      if (res.success) {
        setTelegramStatusMsg('Повідомлення надіслано! Перевірте свій Telegram чат.');
        setIsTelegramConfigured(true);
      } else {
        alert(res.message || 'Помилка надсилання тесту.');
      }
    } catch (e: any) {
      alert(e.message || 'Помилка надсилання тесту в Telegram.');
    } finally {
      setIsTestingTelegram(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await Promise.all([
        api.adminUpdateContactSettings(contacts),
        api.adminUpdateSiteSettings(siteSettings),
        api.adminUpdateTelegramSettings({ token: telegramToken, chatId: telegramChatId }).catch(() => {}),
      ]);
      setIsTelegramConfigured(Boolean(telegramToken && telegramChatId));
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (e: any) {
      alert(e.message || 'Помилка збереження налаштувань.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">
          Налаштування контактів та сайту (Contact Hub)
        </h1>
        <p className="text-xs text-[#8491A5] mt-1">
          Зміна контактних даних компанії, посилань на месенджери та курсу валют у реальному часі
        </p>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>Налаштування збережено! Зміни миттєво набули чинності на всьому сайті.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-[#151E2E] p-8 rounded-3xl border border-white/5 space-y-8">
        {/* Block 1: Contact Hub */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
            1. Контактні канали GodCar
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Основний номер телефону</label>
              <input
                type="text"
                value={contacts.phone}
                onChange={(e) => setContacts({ ...contacts, phone: e.target.value })}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Email компанії</label>
              <input
                type="email"
                value={contacts.email}
                onChange={(e) => setContacts({ ...contacts, email: e.target.value })}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Telegram посилання</label>
              <input
                type="text"
                value={contacts.telegram}
                onChange={(e) => setContacts({ ...contacts, telegram: e.target.value })}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">WhatsApp посилання</label>
              <input
                type="text"
                value={contacts.whatsapp}
                onChange={(e) => setContacts({ ...contacts, whatsapp: e.target.value })}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Viber посилання</label>
              <input
                type="text"
                value={contacts.viber}
                onChange={(e) => setContacts({ ...contacts, viber: e.target.value })}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Instagram профіль</label>
              <input
                type="text"
                value={contacts.instagram}
                onChange={(e) => setContacts({ ...contacts, instagram: e.target.value })}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Threads профіль</label>
              <input
                type="text"
                value={contacts.threads || ''}
                onChange={(e) => setContacts({ ...contacts, threads: e.target.value })}
                placeholder="https://www.threads.net/@gotcar.official"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Адреса офісу</label>
              <input
                type="text"
                value={contacts.address}
                onChange={(e) => setContacts({ ...contacts, address: e.target.value })}
                placeholder="Залиште порожнім для формату онлайн-сервісу"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Графік роботи</label>
              <input
                type="text"
                value={contacts.workingHours}
                onChange={(e) => setContacts({ ...contacts, workingHours: e.target.value })}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>
          </div>
        </div>

        {/* Block 2: Currency Rates & Text */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
            2. Курс валюти та тексти
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Курс USD до UAH (грн/$)</label>
              <input
                type="number"
                step="0.1"
                value={siteSettings.usdToUahRate}
                onChange={(e) => setSiteSettings({ ...siteSettings, usdToUahRate: Number(e.target.value) })}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Головний слоган Hero</label>
              <input
                type="text"
                value={siteSettings.heroTitle}
                onChange={(e) => setSiteSettings({ ...siteSettings, heroTitle: e.target.value })}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>
          </div>
        </div>

        {/* Block 3: Telegram Bot Notifications */}
        <div>
          <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>3. Telegram Бот (Миттєві сповіщення про заявки)</span>
              {isTelegramConfigured ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Активно ✅
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  Не налаштовано ⚠️
                </span>
              )}
            </h3>
          </div>

          <p className="text-xs text-[#8491A5] mb-4">
            Коли користувач відправляє заявку на продаж авто через форму сайту, GodCar Бот миттєво відправить повідомлення з усіма даними в ваш Telegram!
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">
                Telegram Bot Token (створити через @BotFather)
              </label>
              <input
                type="password"
                value={telegramToken}
                onChange={(e) => setTelegramToken(e.target.value)}
                placeholder="7123456789:AAEj..."
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">
                Telegram Chat ID або Group ID (дізнатися через @userinfobot)
              </label>
              <input
                type="text"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="Наприклад: 123456789 або -100123456789"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isTestingTelegram || !telegramToken || !telegramChatId}
              onClick={handleTestTelegram}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-40 flex items-center gap-1.5"
            >
              {isTestingTelegram ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Відправляємо тест...</span>
                </>
              ) : (
                <>
                  <span>🔔 Надіслати тестове сповіщення в Telegram</span>
                </>
              )}
            </button>

            {telegramStatusMsg && (
              <span className="text-xs font-medium text-emerald-400">
                {telegramStatusMsg}
              </span>
            )}
          </div>
        </div>

        {/* Block 4: Public Statistics Visibility */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2 border-b border-white/5 pb-2 flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#246BFD]" />
            <span>4. Публічна статистика автомобілів</span>
          </h3>
          <p className="text-xs text-[#8491A5] mb-4">
            Керуйте відображенням лічильників переглядів та вподобань для публічних відвідувачів платформи. За замовчуванням лічильники приховані. Адміністратори завжди мають повний доступ до аналітики. Фоновий підрахунок переглядів і збережень працює завжди незалежно від цих налаштувань.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Toggle 1: Show Views */}
            <div className="p-4 rounded-2xl bg-[#080D18] border border-white/10 flex items-start justify-between gap-4">
              <div>
                <label htmlFor="showViewsToPublic" className="block text-xs font-bold text-white mb-1 cursor-pointer">
                  Показувати кількість переглядів усім
                </label>
                <p className="text-[11px] text-[#8491A5]">
                  Відображати кількість переглядів автомобіля публічним відвідувачам у каталозі та на сторінці авто
                </p>
              </div>
              <input
                id="showViewsToPublic"
                type="checkbox"
                checked={Boolean(siteSettings.showViewsToPublic)}
                onChange={(e) => setSiteSettings({ ...siteSettings, showViewsToPublic: e.target.checked })}
                className="w-5 h-5 accent-[#246BFD] rounded cursor-pointer shrink-0 mt-0.5"
              />
            </div>

            {/* Toggle 2: Show Likes */}
            <div className="p-4 rounded-2xl bg-[#080D18] border border-white/10 flex items-start justify-between gap-4">
              <div>
                <label htmlFor="showLikesToPublic" className="block text-xs font-bold text-white mb-1 cursor-pointer">
                  Показувати кількість збережень/вподобань усім
                </label>
                <p className="text-[11px] text-[#8491A5]">
                  Відображати сумарну кількість вподобань публічним відвідувачам (кнопка вподобайки залишається активною для збереження авто)
                </p>
              </div>
              <input
                id="showLikesToPublic"
                type="checkbox"
                checked={Boolean(siteSettings.showLikesToPublic)}
                onChange={(e) => setSiteSettings({ ...siteSettings, showLikesToPublic: e.target.checked })}
                className="w-5 h-5 accent-[#246BFD] rounded cursor-pointer shrink-0 mt-0.5"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="px-8 py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold shadow-lg shadow-[#246BFD]/30 transition-all flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Зберігаємо...' : 'Зберегти всі налаштування'}</span>
        </button>
      </form>
    </div>
  );
}
