'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Phone,
  Send,
  MessageCircle,
  MessageSquare,
  Mail,
  CheckCircle,
  Sparkles,
  UploadCloud,
  Car,
  ShieldCheck,
  Clock,
  ArrowRight,
  X,
} from 'lucide-react';
import { InstagramIcon } from '@/components/common/Icons';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function SellPage() {
  const { user } = useAuth();

  const [contacts, setContacts] = useState({
    phone: '+380 67 111 22 33',
    whatsapp: 'https://wa.me/380671112233',
    viber: 'viber://chat?number=%2B380671112233',
    telegram: 'https://t.me/gotcar_ua',
    instagram: 'https://instagram.com/gotcar.ua',
    email: 'info@gotcar.ua',
  });

  // Form states
  const [name, setName] = useState(user?.profile?.firstName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [contactMethod, setContactMethod] = useState('TELEGRAM');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2021');
  const [mileage, setMileage] = useState('');
  const [price, setPrice] = useState('');
  const [city, setCity] = useState(user?.profile?.city || 'Київ');
  const [vin, setVin] = useState('');
  const [description, setDescription] = useState('');
  const [photosList, setPhotosList] = useState<string[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isDecodingVin, setIsDecodingVin] = useState(false);
  const [vinSuccessInfo, setVinSuccessInfo] = useState<string | null>(null);
  const [vinError, setVinError] = useState<string | null>(null);

  const handleDecodeVin = async () => {
    const clean = vin.trim().toUpperCase().replace(/\s+/g, '');
    if (clean.length !== 17) {
      setVinError(`VIN-код повинен містити рівно 17 символів (введено ${clean.length}).`);
      return;
    }
    setIsDecodingVin(true);
    setVinError(null);
    setVinSuccessInfo(null);
    try {
      const res = await api.checkVin(clean);
      if (res.success && res.specs) {
        const s = res.specs;
        if (s.make && s.make !== 'Невідомий виробник') setBrand(s.make);
        if (s.model && !s.model.includes('не розпізнано')) setModel(s.model);
        if (s.modelYear) setYear(String(s.modelYear));

        const details = [
          s.make,
          s.model,
          s.modelYear ? `(${s.modelYear})` : '',
          s.engineVolume ? `${s.engineVolume}` : '',
          s.fuelType,
          s.plantCountry ? `[${s.plantCountry}]` : ''
        ].filter(Boolean).join(' • ');

        setVinSuccessInfo(`Успішно підтягнуто: ${details}`);
      } else {
        setVinError(res.message || 'Не вдалося автоматично отримати характеристики за цим VIN.');
      }
    } catch (err: any) {
      setVinError(err.message || 'Помилка розпізнавання або некоректний VIN-код.');
    } finally {
      setIsDecodingVin(false);
    }
  };

  const [brandsList, setBrandsList] = useState<any[]>([]);

  useEffect(() => {
    api.getContactSettings().then((res) => {
      if (res.success && res.settings) setContacts(res.settings);
    }).catch(() => {});

    api.getBrands().then((res) => {
      if (res.success && res.brands) setBrandsList(res.brands);
    }).catch(() => {});
  }, []);

  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [isDragOverPhoto, setIsDragOverPhoto] = useState(false);

  const uploadFiles = async (files: File[]) => {
    if (!files || files.length === 0) return;
    setIsUploadingPhotos(true);
    try {
      const uploadRes = await api.uploadPhotos(files);
      if (uploadRes.success && uploadRes.urls) {
        setPhotosList((prev) => [...prev, ...uploadRes.urls]);
      }
    } catch (err: any) {
      alert(err.message || 'Помилка завантаження фотографій.');
    } finally {
      setIsUploadingPhotos(false);
    }
  };

  const handlePhotoUploadSim = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await uploadFiles(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const handleDropPhotos = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverPhoto(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await uploadFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleRemovePhoto = (index: number) => {
    setPhotosList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await api.submitVehicle({
        name,
        phone,
        contactMethod,
        brand,
        model,
        year: Number(year),
        mileage: Number(mileage),
        price: Number(price),
        city,
        vin,
        description,
        photos: photosList,
      });

      if (res.success) {
        setIsSubmitted(true);
      }
    } catch (err: any) {
      setError(err.message || 'Помилка надсилання заявки.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* 1. HERO EXPLANATION SECTION (Sections 19, 20) */}
      <div className="bg-[#080D18] text-white rounded-3xl p-8 sm:p-14 border border-white/10 relative overflow-hidden shadow-2xl">
        <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#246BFD]/25 via-transparent to-transparent pointer-events-none" />

        <div className="max-w-3xl relative z-10 space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#151E2E] border border-white/10 text-xs font-semibold text-[#246BFD]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Преміальний продаж авто без клопоту</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight">
            Хочете продати автомобіль через <span className="text-[#246BFD]">GodCar</span>?
          </h1>

          <p className="text-base sm:text-lg text-[#8491A5] leading-relaxed">
            Вам не потрібно самостійно створювати оголошення чи витрачати час на десятки дзвінків.
            Надішліть нам інформацію про автомобіль або зв'яжіться з нами зручним способом — решту зробить команда GodCar: перевірка, професійна зйомка, оформлення та публікація.
          </p>
        </div>

        {/* 2. BIG DIRECT CONTACT BUTTONS (Section 20) */}
        <div className="mt-10 pt-8 border-t border-white/10 relative z-10">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8491A5] mb-4">
            Звʼяжіться з менеджером напряму прямо зараз:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* Phone */}
            <a
              href={`tel:${contacts.phone.replace(/\s+/g, '')}`}
              className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 transition-all text-center group"
            >
              <Phone className="w-5 h-5 text-blue-400 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold text-white">Телефон</span>
              <span className="text-[10px] text-[#8491A5] mt-0.5">Дзвінок</span>
            </a>

            {/* Telegram */}
            <a
              href={contacts.telegram}
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 transition-all text-center group"
            >
              <Send className="w-5 h-5 text-sky-400 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold text-white">Telegram</span>
              <span className="text-[10px] text-[#8491A5] mt-0.5">Чат з нами</span>
            </a>

            {/* WhatsApp */}
            <a
              href={contacts.whatsapp}
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 transition-all text-center group"
            >
              <MessageCircle className="w-5 h-5 text-emerald-400 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold text-white">WhatsApp</span>
              <span className="text-[10px] text-[#8491A5] mt-0.5">Месенджер</span>
            </a>

            {/* Viber */}
            <a
              href={contacts.viber}
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 transition-all text-center group"
            >
              <MessageSquare className="w-5 h-5 text-purple-400 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold text-white">Viber</span>
              <span className="text-[10px] text-[#8491A5] mt-0.5">Повідомлення</span>
            </a>

            {/* Instagram */}
            <a
              href={contacts.instagram}
              target="_blank"
              rel="noreferrer"
              className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 transition-all text-center group"
            >
              <InstagramIcon className="w-5 h-5 text-pink-400 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold text-white">Instagram</span>
              <span className="text-[10px] text-[#8491A5] mt-0.5">Direct</span>
            </a>

            {/* Chat GodCar */}
            <Link
              href="/messages"
              className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#246BFD] hover:bg-[#1D58D8] text-white transition-all text-center shadow-lg shadow-[#246BFD]/30 group"
            >
              <MessageSquare className="w-5 h-5 text-white mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold text-white">Чат GotCar</span>
              <span className="text-[10px] text-blue-100 mt-0.5">Внутрішній</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 3. STEP-BY-STEP PROCESS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#246BFD] flex items-center justify-center font-bold text-sm">
            1
          </div>
          <h3 className="font-bold text-[#080D18] text-base">Заявка</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Ви заповнюєте форму нижче або пишете менеджеру в месенджері.
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#246BFD] flex items-center justify-center font-bold text-sm">
            2
          </div>
          <h3 className="font-bold text-[#080D18] text-base">Узгодження</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Менеджер звʼязується з вами, уточнює деталі та погоджує бажану ціну.
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#246BFD] flex items-center justify-center font-bold text-sm">
            3
          </div>
          <h3 className="font-bold text-[#080D18] text-base">Перевірка</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Перевіряємо історію авто, готуємо фірмовий опис та сертифікуємо оголошення.
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#246BFD] flex items-center justify-center font-bold text-sm">
            4
          </div>
          <h3 className="font-bold text-[#080D18] text-base">Публікація</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Адміністратор публікує автомобіль у каталозі GotCar для тисяч покупців.
          </p>
        </div>
      </div>

      {/* 4. SUBMISSION FORM (Section 21) */}
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200/80 shadow-premium max-w-4xl mx-auto">
        {isSubmitted ? (
          <div className="text-center py-12 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black text-[#080D18]">
              Дякуємо! Заявку отримано.
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Менеджер GotCar зв'яжеться з вами найближчим часом через обраний спосіб зв'язку для узгодження деталей розміщення.
            </p>
            <div className="pt-4 flex justify-center gap-3">
              <Link
                href="/cars"
                className="px-6 py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold shadow-md"
              >
                Перейти до каталогу
              </Link>
              <button
                onClick={() => setIsSubmitted(false)}
                className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                Надіслати ще одну заявку
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-2xl font-black text-[#080D18]">Форма заявки на розміщення авто</h2>
              <p className="text-xs text-slate-500 mt-1">
                Заповніть базову інформацію — решту ми уточнимо під час короткого дзвінка
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-2xl bg-red-50 text-red-700 text-xs font-medium border border-red-200">
                {error}
              </div>
            )}

            {/* Block 1: Contact info */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
                1. Ваші контакти
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Ваше ім'я *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Олександр"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Номер телефону *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+380 67 123 45 67"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Бажаний зв'язок</label>
                  <select
                    value={contactMethod}
                    onChange={(e) => setContactMethod(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="TELEGRAM">Telegram</option>
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="VIBER">Viber</option>
                    <option value="PHONE">Телефонний дзвінок</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Block 2: Vehicle details */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
                2. Інформація про автомобіль
              </h3>

              {/* VIN Auto-fill Card */}
              <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50/80 via-slate-50 to-indigo-50/60 border border-blue-100/90 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-blue-100 text-[#246BFD]">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      Швидке автозаповнення за VIN-кодом
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium">
                    17 символів кузова (з техпаспорта або вікна авто)
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    maxLength={17}
                    value={vin}
                    onChange={(e) => {
                      setVin(e.target.value.toUpperCase().replace(/\s+/g, ''));
                      setVinError(null);
                    }}
                    placeholder="напр. WBA5R7C56M... або TMBJH7NE6K..."
                    className="flex-1 bg-white border border-slate-200/90 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-mono tracking-wider text-slate-800 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:border-[#246BFD] uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleDecodeVin}
                    disabled={isDecodingVin || !vin.trim()}
                    className="px-5 py-2.5 bg-[#246BFD] hover:bg-[#1D58D8] disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm shrink-0 cursor-pointer"
                  >
                    {isDecodingVin ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Підтягуємо дані...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Підтягнути дані по VIN</span>
                      </>
                    )}
                  </button>
                </div>

                {vinSuccessInfo && (
                  <div className="flex items-start gap-2 p-3 bg-emerald-50/90 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{vinSuccessInfo}</span>
                  </div>
                )}

                {vinError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
                    {vinError}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Марка *</label>
                  <input
                    type="text"
                    required
                    list="sell-car-brands-list"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="напр. BMW або Toyota"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                  <datalist id="sell-car-brands-list">
                    {brandsList.map((b) => (
                      <option key={b.id} value={b.name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Модель *</label>
                  <input
                    type="text"
                    required
                    list="sell-car-models-list"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="напр. X5 або Camry"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                  <datalist id="sell-car-models-list">
                    {brandsList
                      .find((b) => b.name.toLowerCase() === brand.trim().toLowerCase())
                      ?.models?.map((m: any) => (
                        <option key={m.id} value={m.name} />
                      ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Рік випуску *</label>
                  <input
                    type="number"
                    required
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="2021"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Пробіг (км) *</label>
                  <input
                    type="number"
                    required
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    placeholder="45000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Орієнтовна ціна ($) *</label>
                  <input
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="48000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Місто *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Київ"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>
              </div>
            </div>

            {/* Block 3: VIN & Comment */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
                3. Додатково (необов'язково)
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    VIN-код (17 символів, необов'язково)
                  </label>
                  <input
                    type="text"
                    maxLength={17}
                    value={vin}
                    onChange={(e) => setVin(e.target.value.toUpperCase())}
                    placeholder="WBAJU8100N0V12345"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-mono text-slate-800 uppercase focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Коментар / Комплектація
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Опишіть стан авто, комплектацію, чи є сервісна книжка, підкраси тощо..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                {/* Photo upload file input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Фотографії автомобіля
                    </label>
                    {photosList.length > 0 && (
                      <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Додано {photosList.length} якісних фото</span>
                      </span>
                    )}
                  </div>

                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragOverPhoto(true);
                    }}
                    onDragLeave={() => setIsDragOverPhoto(false)}
                    onDrop={handleDropPhotos}
                    className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all ${
                      isDragOverPhoto
                        ? 'border-[#246BFD] bg-[#246BFD]/10 scale-[1.01]'
                        : 'border-slate-200 hover:border-[#246BFD] bg-slate-50/50'
                    }`}
                  >
                    <UploadCloud className="w-8 h-8 text-[#246BFD] mb-2" />
                    <span className="text-xs font-bold text-slate-700">
                      {isUploadingPhotos ? 'Завантаження фотографій на сервер...' : 'Оберіть фотографії або перетягніть сюди'}
                    </span>
                    <span className="text-[11px] text-slate-400 mt-1">Підтримуються JPG, PNG, WEBP (до 20 фото)</span>
                    <input
                      type="file"
                      multiple
                      disabled={isUploadingPhotos}
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoUploadSim}
                      className="hidden"
                    />
                  </label>

                  {photosList.length > 0 && (
                    <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
                      {photosList.map((url, idx) => (
                        <div key={idx} className="relative w-20 h-16 rounded-xl overflow-hidden shrink-0 border border-slate-200 group">
                          <img src={url} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            className="absolute top-1 right-1 p-1 rounded-full bg-black/70 hover:bg-rose-600 text-white transition-colors"
                            title="Видалити фото"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          {idx === 0 && (
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#246BFD] text-white text-[8px] font-bold">
                              Головне
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isUploadingPhotos}
              className="w-full py-4 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-2xl font-bold text-base shadow-xl shadow-[#246BFD]/30 transition-all transform hover:-translate-y-0.5 disabled:opacity-50"
            >
              {isSubmitting ? 'Надсилаємо заявку...' : isUploadingPhotos ? 'Зачекайте, фотографії завантажуються...' : 'Надіслати заявку на розміщення'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
