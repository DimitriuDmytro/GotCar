'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Phone,
  Send,
  MessageCircle,
  MessageSquare,
  CheckCircle,
  Sparkles,
  UploadCloud,
  Car,
  ShieldCheck,
  Clock,
  ArrowRight,
  X,
  Zap,
  Compass,
  Layers,
  AlertTriangle,
  Info,
  Crop,
  Star,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  GripVertical,
  Trash2,
} from 'lucide-react';
import { InstagramIcon } from '@/components/common/Icons';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { CAR_FEATURE_CATEGORIES } from '@/lib/carOptions';
import { PhotoEditorModal } from '@/components/common/PhotoEditorModal';
import { ACCEPTED_IMAGE_TYPES, processFilesWithHeicSupport } from '@/lib/imageUtils';
import { MarketPriceWidget } from '@/components/admin/MarketPriceWidget';

export default function SellPage() {
  const { user } = useAuth();

  const [contacts, setContacts] = useState({
    phone: '+380 99 491 42 88',
    whatsapp: 'https://wa.me/380994914288',
    viber: 'viber://chat?number=%2B380994914288',
    telegram: 'https://t.me/gotcarofficial',
    instagram: 'https://www.instagram.com/gotcar.official',
    threads: 'https://www.threads.net/@gotcar.official',
    email: 'gotcarofficial@gmail.com',
  });

  // 1. Contact information
  const [name, setName] = useState(user?.profile?.firstName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [contactMethod, setContactMethod] = useState('TELEGRAM');

  // 2. VIN & Verification
  const [vin, setVin] = useState('');
  const [isDecodingVin, setIsDecodingVin] = useState(false);
  const [vinSuccessInfo, setVinSuccessInfo] = useState<string | null>(null);
  const [vinError, setVinError] = useState<string | null>(null);
  const [vinDecodedData, setVinDecodedData] = useState<any>(null);
  const [vinDefinedSpecs, setVinDefinedSpecs] = useState<any[]>([]);
  const [vinUndefinedSpecs, setVinUndefinedSpecs] = useState<any[]>([]);
  const [vinDiscrepancies, setVinDiscrepancies] = useState<any[]>([]);

  // 3. Basic Vehicle Information
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2022');
  const [month, setMonth] = useState('');
  const [bodyType, setBodyType] = useState('SUV');
  const [color, setColor] = useState('');
  const [mileage, setMileage] = useState('');
  const [price, setPrice] = useState('');
  const [city, setCity] = useState(user?.profile?.city || 'Київ');
  const [region, setRegion] = useState('Київська обл.');

  // 4. Engine & Fuel System
  const [fuelType, setFuelType] = useState('Бензин');
  const [engineType, setEngineType] = useState('Рядний (I)');
  const [engineVolume, setEngineVolume] = useState('3.0');
  const [enginePower, setEnginePower] = useState('340');
  const [enginePowerKw, setEnginePowerKw] = useState('250');
  const [cylindersCount, setCylindersCount] = useState('6');
  const [aspiration, setAspiration] = useState('Турбонаддув (Turbo)');
  const [hybridType, setHybridType] = useState('Не гібрид');
  const [fuelConsumptionCity, setFuelConsumptionCity] = useState('');
  const [fuelConsumptionHighway, setFuelConsumptionHighway] = useState('');
  const [fuelConsumptionCombined, setFuelConsumptionCombined] = useState('');
  const [ecoStandard, setEcoStandard] = useState('Євро-6');

  // 5. Transmission & Drivetrain
  const [gearbox, setGearbox] = useState('Автомат');
  const [gearsCount, setGearsCount] = useState('8');
  const [driveType, setDriveType] = useState('Повний (AWD/4WD)');

  // 6. Body & Interior
  const [doorsCount, setDoorsCount] = useState('5');
  const [seatsCount, setSeatsCount] = useState('5');
  const [condition, setCondition] = useState('Ідеальний');

  // 7. History & Origin
  const [originCountry, setOriginCountry] = useState('Німеччина');
  const [firstRegistrationCountry, setFirstRegistrationCountry] = useState('Україна');
  const [ownersCount, setOwnersCount] = useState('1');
  const [technicalCondition, setTechnicalCondition] = useState('Офіційне обслуговування');
  const [isCustomsCleared, setIsCustomsCleared] = useState(true);
  const [hasServiceBook, setHasServiceBook] = useState(true);
  const [hasAccident, setHasAccident] = useState(false);
  const [accidentDescription, setAccidentDescription] = useState('');

  // 8. Equipment & Features (Multi-select)
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([
    'abs',
    'esp',
    'airbags',
    'leather',
    'heated_front_seats',
    'carplay',
    'android_auto',
    'led_headlights',
    'camera_360',
    'parktronic',
  ]);

  // 9. Additional description & Photos
  const [description, setDescription] = useState('');
  const [photosList, setPhotosList] = useState<string[]>([]);
  const [editingPhotoIdx, setEditingPhotoIdx] = useState<number | null>(null);

  // Page interaction states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [brandsList, setBrandsList] = useState<any[]>([]);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [isDragOverPhoto, setIsDragOverPhoto] = useState(false);
  const [autoMarkupEnabled, setAutoMarkupEnabled] = useState(true);
  const [markupUsd, setMarkupUsd] = useState(100);

  useEffect(() => {
    api.getContactSettings().then((res) => {
      if (res.success && res.settings) setContacts(res.settings);
    }).catch(() => {});

    api.getSiteSettings().then((res) => {
      if (res.success && res.settings) {
        if (res.settings.autoMarkupEnabled !== undefined) {
          setAutoMarkupEnabled(Boolean(res.settings.autoMarkupEnabled));
        }
        if (res.settings.markupUsd !== undefined && res.settings.markupUsd !== null) {
          setMarkupUsd(Math.max(0, Number(res.settings.markupUsd)));
        }
      }
    }).catch(() => {});

    api.getBrands().then((res) => {
      if (res.success && res.brands) setBrandsList(res.brands);
    }).catch(() => {});
  }, []);

  // Toggle equipment feature
  const toggleFeature = (key: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  // Decode VIN via server and auto-populate all form fields
  const handleDecodeVin = async () => {
    const clean = vin.trim().toUpperCase().replace(/\s+/g, '');
    if (!clean) {
      setVinError('Будь ласка, введіть 17-значний VIN-код автомобіля.');
      return;
    }
    if (clean.length !== 17) {
      setVinError(`VIN-код повинен містити рівно 17 символів (зараз введено ${clean.length}).`);
      return;
    }
    if (/[IOQ]/i.test(clean)) {
      setVinError('VIN-код не може містити літери I, O або Q (згідно з міжнародним стандартом ISO 3779).');
      return;
    }
    setIsDecodingVin(true);
    setVinError(null);
    setVinSuccessInfo(null);
    try {
      const res = await api.checkVin(clean, {
        brand: brand.trim() || undefined,
        model: model.trim() || undefined,
        year: Number(year) || undefined,
      });
      if (res.success && res.specs) {
        setVinDecodedData(res);
        setVinDefinedSpecs(res.definedSpecs || []);
        setVinUndefinedSpecs(res.undefinedSpecs || []);
        setVinDiscrepancies(res.discrepancies || []);

        const s = res.specs;
        if (s.make && s.make !== 'Невідомий виробник') setBrand(s.make);
        if (s.model && !s.model.includes('не розпізнано')) setModel(s.model);
        if (s.modelYear) setYear(String(s.modelYear));
        if (s.engineVolume) setEngineVolume(s.engineVolume.replace('L', '').trim());
        if (s.enginePower) setEnginePower(String(s.enginePower));
        if (s.enginePowerKw) setEnginePowerKw(String(s.enginePowerKw));
        if (s.cylinders) setCylindersCount(String(s.cylinders));
        if (s.fuelType) setFuelType(s.fuelType);
        if (s.driveType) setDriveType(s.driveType);
        if (s.bodyType) setBodyType(s.bodyType);
        if (s.doors) setDoorsCount(String(s.doors));
        if (s.transmission) setGearbox(s.transmission);
        if (s.plantCountry) setOriginCountry(s.plantCountry);
        if (s.color) setColor(s.color);
        if (s.aspiration) setAspiration(s.aspiration);
        else if (s.fuelType === 'Електро') setAspiration('Немає');

        setVinSuccessInfo(res.message || 'VIN-код успішно перевірено та характеристики підставлено у форму.');
      } else {
        setVinError(res.message || 'Не вдалося автоматично отримати характеристики за цим VIN.');
      }
    } catch (err: any) {
      setVinError(err.message || 'Помилка розпізнавання або некоректний VIN-код.');
    } finally {
      setIsDecodingVin(false);
    }
  };

  // Upload photos with HEIC support
  const [photoUploadStatus, setPhotoUploadStatus] = useState<string>('');

  const uploadFiles = async (files: File[]) => {
    if (!files || files.length === 0) return;
    setIsUploadingPhotos(true);
    setPhotoUploadStatus('Перевірка та конвертація фотографій (включаючи HEIC/iPhone)...');
    try {
      const processedFiles = await processFilesWithHeicSupport(files);
      setPhotoUploadStatus('Завантаження фотографій на сервер...');
      const uploadRes = await api.uploadPhotos(processedFiles);
      if (uploadRes.success && uploadRes.urls) {
        setPhotosList((prev) => [...prev, ...uploadRes.urls]);
      }
    } catch (err: any) {
      alert(err.message || 'Помилка завантаження фотографій.');
    } finally {
      setIsUploadingPhotos(false);
      setPhotoUploadStatus('');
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

  // Reorder photos handlers (drag & drop and quick buttons)
  const handleMovePhoto = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= photosList.length || fromIdx === toIdx) return;
    setPhotosList((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(fromIdx, 1);
      updated.splice(toIdx, 0, moved);
      return updated;
    });
  };

  const handleMakeMainPhoto = (idx: number) => {
    handleMovePhoto(idx, 0);
  };

  const handleMakeLastPhoto = (idx: number) => {
    handleMovePhoto(idx, photosList.length - 1);
  };

  const [draggedPhotoIdx, setDraggedPhotoIdx] = useState<number | null>(null);
  const [dragOverPhotoIdx, setDragOverPhotoIdx] = useState<number | null>(null);

  const handlePhotoDragStart = (e: React.DragEvent, idx: number) => {
    setDraggedPhotoIdx(idx);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
  };

  const handlePhotoDragOverItem = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverPhotoIdx !== targetIdx) {
      setDragOverPhotoIdx(targetIdx);
    }
  };

  const handlePhotoDropOnItem = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (draggedPhotoIdx !== null && draggedPhotoIdx !== targetIdx) {
      handleMovePhoto(draggedPhotoIdx, targetIdx);
    }
    setDraggedPhotoIdx(null);
    setDragOverPhotoIdx(null);
  };

  const handlePhotoDragEnd = () => {
    setDraggedPhotoIdx(null);
    setDragOverPhotoIdx(null);
  };

  // Submit complete vehicle submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanVin = vin.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanVin) {
      setError('VIN-код автомобіля обовʼязковий для оформлення заявки на продаж.');
      return;
    }
    if (cleanVin.length !== 17) {
      setError(`VIN-код повинен містити рівно 17 символів (введено ${cleanVin.length}).`);
      return;
    }
    if (/[IOQ]/i.test(cleanVin)) {
      setError('VIN-код не може містити літери I, O або Q (згідно з ISO 3779).');
      return;
    }

    if (!brand || !model || !year || !mileage || !price || !name || !phone) {
      setError('Будь ласка, заповніть обовʼязкові поля форми (імʼя, телефон, марка, модель, рік, пробіг, ціна).');
      return;
    }

    setIsSubmitting(true);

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
        vin: cleanVin,
        vinData: vinDecodedData,
        description,
        photos: photosList,
        specs: {
          month: month ? Number(month) : null,
          bodyType,
          color,
          region,
          fuelType,
          engineType,
          engineVolume,
          enginePower: Number(enginePower) || null,
          enginePowerKw: Number(enginePowerKw) || null,
          cylindersCount: Number(cylindersCount) || null,
          aspiration,
          hybridType,
          fuelConsumptionCity: Number(fuelConsumptionCity) || null,
          fuelConsumptionHighway: Number(fuelConsumptionHighway) || null,
          fuelConsumptionCombined: Number(fuelConsumptionCombined) || null,
          ecoStandard,
          gearbox,
          gearsCount: Number(gearsCount) || null,
          driveType,
          doorsCount: Number(doorsCount) || null,
          seatsCount: Number(seatsCount) || null,
          condition,
          originCountry,
          firstRegistrationCountry,
          ownersCount: Number(ownersCount) || null,
          hasAccident,
          accidentDescription: hasAccident ? accidentDescription : null,
          technicalCondition,
          isCustomsCleared,
          hasServiceBook,
        },
        features: selectedFeatures,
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 sm:py-12 space-y-8 sm:space-y-12">
      {/* 1. HERO BANNER */}
      <div className="bg-[#0B1220] text-white rounded-xl p-6 sm:p-12 border border-[#1E293B] relative overflow-hidden shadow-lg">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-[#1E293B]/60 to-transparent pointer-events-none" />

        <div className="max-w-3xl relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-[#162032] border-l-2 border-[#246BFD] text-xs font-bold uppercase tracking-wider text-[#93C5FD]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#246BFD]" />
            <span>Офіційний прийом автомобілів на реалізацію та продаж</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight tracking-tight">
            Хочете продати автомобіль через <span className="text-[#3B82F6]">GotCar</span>?
          </h1>

          <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed">
            Вам не потрібно самостійно займатися фотосесією чи відповідати на десятки спам-дзвінків.
            Заповніть детальну заявку нижче — команда GotCar верифікує VIN, підготує фірмову презентацію та розмістить автомобіль у преміальному каталозі.
          </p>
        </div>

        {/* Direct Contact Buttons */}
        <div className="mt-10 pt-8 border-t border-white/10 relative z-10">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8491A5] mb-4">
            Або звʼяжіться з персональним менеджером прямо зараз:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <a
              href={`tel:${contacts.phone.replace(/\s+/g, '')}`}
              className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 transition-all text-center group"
            >
              <Phone className="w-5 h-5 text-blue-400 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold text-white">Телефон</span>
              <span className="text-[10px] text-[#8491A5] mt-0.5">Дзвінок</span>
            </a>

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

      {/* 2. STEP-BY-STEP PROCESS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#246BFD] flex items-center justify-center font-bold text-sm">
            1
          </div>
          <h3 className="font-bold text-[#080D18] text-base">Повна заявка</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Введіть VIN-код, технічні параметри, комплектацію та бажану ціну.
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#246BFD] flex items-center justify-center font-bold text-sm">
            2
          </div>
          <h3 className="font-bold text-[#080D18] text-base">Верифікація VIN</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Система автоматично зчитує заводські характеристики та звіряє дані.
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#246BFD] flex items-center justify-center font-bold text-sm">
            3
          </div>
          <h3 className="font-bold text-[#080D18] text-base">Огляд та фото</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Адміністратор звʼязується з вами для узгодження фото та діагностики на СТО.
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#246BFD] flex items-center justify-center font-bold text-sm">
            4
          </div>
          <h3 className="font-bold text-[#080D18] text-base">Публікація</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Автомобіль розміщується в каталозі GotCar з верифікованим статусом.
          </p>
        </div>
      </div>

      {/* 3. COMPREHENSIVE SUBMISSION FORM */}
      <div className="bg-white rounded-3xl p-6 sm:p-12 border border-slate-200/80 shadow-premium max-w-5xl mx-auto">
        {isSubmitted ? (
          <div className="text-center py-12 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#080D18]">
              Дякуємо! Вашу заявку успішно прийнято.
            </h2>
            <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
              Менеджер GotCar отримав усі технічні характеристики та комплектацію автомобіля й зв'яжеться з вами найближчим часом для погодження подальших кроків.
            </p>
            <div className="pt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/cars"
                className="px-6 py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-xl text-xs font-bold shadow-md shadow-[#246BFD]/25 transition"
              >
                Перейти до каталогу
              </Link>
              <button
                type="button"
                onClick={() => setIsSubmitted(false)}
                className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
              >
                Надіслати ще одне авто
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-10">
            <div className="border-b border-slate-100 pb-5">
              <h2 className="text-2xl sm:text-3xl font-black text-[#080D18]">
                Форма подання автомобіля на продаж
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Вкажіть точні заводські параметри та комплектацію для створення преміальної сторінки авто
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 text-rose-700 text-xs font-semibold border border-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            {/* ========================================================= */}
            {/* БЛОК 1: ВАШІ КОНТАКТИ */}
            {/* ========================================================= */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                <Phone className="w-4 h-4 text-[#246BFD]" />
                <span>1. Ваші контакти для зв'язку</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Ваше ім'я *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="напр. Олександр"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD] transition"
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
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD] transition font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Бажаний зв'язок</label>
                  <select
                    value={contactMethod}
                    onChange={(e) => setContactMethod(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD] transition"
                  >
                    <option value="TELEGRAM">Telegram</option>
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="VIBER">Viber</option>
                    <option value="PHONE">Телефонний дзвінок</option>
                  </select>
                </div>
              </div>
            </div>

            {/* ========================================================= */}
            {/* БЛОК 2: VIN-ПЕРЕВІРКА ТА АВТОМАТИЧНЕ ДЕКОДУВАННЯ */}
            {/* ========================================================= */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                <ShieldCheck className="w-4 h-4 text-[#246BFD]" />
                <span>2. VIN-код автомобіля (Обов'язково)</span>
              </h3>

              <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-50/90 via-slate-50 to-indigo-50/70 border border-blue-200/80 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-blue-100 text-[#246BFD]">
                      <ShieldCheck className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      VIN-код автомобіля <span className="text-rose-500">* (Обовʼязково)</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
                        vin.length === 17
                          ? 'bg-emerald-100 text-emerald-800'
                          : vin.length > 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {vin.length}/17 символів
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
                      17 символів кузова (без I, O, Q)
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    required
                    maxLength={17}
                    value={vin}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase().replace(/\s+/g, '');
                      setVin(val);
                      if (/[IOQ]/i.test(val)) {
                        setVinError('Літери I, O, Q заборонені міжнародним стандартом VIN (ISO 3779).');
                      } else {
                        setVinError(null);
                      }
                    }}
                    placeholder="Введіть 17 символів (напр. WBA5R7C56M...)"
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-mono tracking-wider text-slate-800 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:border-[#246BFD] uppercase shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={handleDecodeVin}
                    disabled={isDecodingVin || vin.trim().length !== 17}
                    className="px-5 py-2.5 bg-[#246BFD] hover:bg-[#1D58D8] disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm shrink-0 cursor-pointer"
                  >
                    {isDecodingVin ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Перевірка...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Перевірити VIN</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Discrepancy Warnings */}
                {vinDiscrepancies && vinDiscrepancies.length > 0 && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1 text-xs text-amber-900">
                    <p className="font-bold flex items-center gap-1.5">
                      <span>⚠️ Виявлено розбіжності між VIN та зазначеними даними:</span>
                    </p>
                    <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-800">
                      {vinDiscrepancies.map((d: any, idx: number) => (
                        <li key={idx}>
                          {d.label}: по VIN «{d.decodedValue}», введено «{d.currentValue}»
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Decoded Specs Breakdown */}
                {vinDecodedData && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>Отримані характеристики за VIN (підставлено у форму нижче):</span>
                      <span className="text-emerald-700 flex items-center gap-1 font-semibold">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                        NHTSA / ISO-3779
                      </span>
                    </div>

                    {/* Defined Specs Grid */}
                    {vinDefinedSpecs && vinDefinedSpecs.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {vinDefinedSpecs.map((item: any, idx: number) => (
                          <div
                            key={idx}
                            className="bg-white p-2.5 rounded-xl border border-slate-200/90 shadow-2xs text-xs"
                          >
                            <span className="text-[10px] text-slate-400 block font-medium">
                              {item.label}
                            </span>
                            <span className="font-bold text-slate-800 block truncate">
                              {item.displayValue || item.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Undefined Specs Notice */}
                    {vinUndefinedSpecs && vinUndefinedSpecs.length > 0 && (
                      <div className="text-[11px] text-slate-500 bg-white/60 p-2.5 rounded-xl border border-slate-200/60">
                        <span className="font-semibold text-slate-600">Параметри для ручного уточнення у формі: </span>
                        {vinUndefinedSpecs.map((u: any) => u.label).join(', ')}.
                      </div>
                    )}
                  </div>
                )}

                {vinSuccessInfo && !vinDecodedData && (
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
            </div>

            {/* ========================================================= */}
            {/* БЛОК 3: ОСНОВНА ІНФОРМАЦІЯ ПРО АВТОМОБІЛЬ */}
            {/* ========================================================= */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                <Car className="w-4 h-4 text-[#246BFD]" />
                <span>3. Основна інформація про автомобіль</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Марка *</label>
                  <input
                    type="text"
                    required
                    list="sell-car-brands-list"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="напр. BMW або Porsche"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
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
                    placeholder="напр. X5 або Cayenne"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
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
                    placeholder="2022"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Місяць випуску</label>
                  <select
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="">Не вказано</option>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                      <option key={m} value={m}>
                        {m} місяць
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Тип кузова</label>
                  <select
                    value={bodyType}
                    onChange={(e) => setBodyType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="SUV">SUV (Кросовер / Позашляховик)</option>
                    <option value="Sedan">Седан</option>
                    <option value="Coupe">Купе</option>
                    <option value="Hatchback">Хетчбек</option>
                    <option value="Wagon">Універсал</option>
                    <option value="Convertible">Кабріолет</option>
                    <option value="Liftback">Ліфтбек</option>
                    <option value="Minivan">Мінівен</option>
                    <option value="Pickup">Пікап</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Колір кузова</label>
                  <input
                    type="text"
                    list="sell-car-colors-list"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="напр. Сірий, Білий, Чорний..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                  <datalist id="sell-car-colors-list">
                    <option value="Сірий" />
                    <option value="Чорний" />
                    <option value="Білий" />
                    <option value="Сріблястий" />
                    <option value="Синій" />
                    <option value="Червоний" />
                    <option value="Коричневий" />
                    <option value="Зелений" />
                    <option value="Жовтий" />
                    <option value="Бежевий" />
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Пробіг (км) *</label>
                  <input
                    type="number"
                    required
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    placeholder="напр. 45000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Бажана ціна ($ USD) *</label>
                  <input
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="напр. 48000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD] font-mono"
                  />
                  {autoMarkupEnabled && markupUsd > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {Number(price) > 0 && (
                        <div className="px-3 py-2 rounded-md bg-red-50 border border-red-300 text-xs font-bold text-red-700 flex items-center justify-between">
                          <span>Ціна з нашою націнкою (+${markupUsd}):</span>
                          <span className="font-mono text-sm font-black text-red-600">
                            ${(Number(price) + markupUsd).toLocaleString()} USD
                          </span>
                        </div>
                      )}
                      <p className="text-[11px] leading-snug font-bold text-red-600 bg-red-50/90 border border-red-300 rounded-md p-2.5">
                        ⚠️ Увага: Ціна авто на сайті буде вказана з нашою націнкою (+${markupUsd} USD)
                        {Number(price) > 0 ? ` — $${(Number(price) + markupUsd).toLocaleString()} USD` : ''}.
                        {' '}Ця ціна з націнкою при торгу з покупцем також обов&apos;язково враховується!
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Місто знаходження *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Київ"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                {user?.role === 'ADMIN' && (
                  <div className="sm:col-span-3">
                    <MarketPriceWidget
                      brand={brand}
                      model={model}
                      year={year}
                      priceUsd={autoMarkupEnabled && markupUsd > 0 && Number(price) > 0 ? Number(price) + markupUsd : price}
                      fuelType={fuelType}
                      theme="light"
                      onSelectPrice={(p) => setPrice(String(autoMarkupEnabled && markupUsd > 0 ? Math.max(0, p - markupUsd) : p))}
                    />
                  </div>
                )}

                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Область / Регіон</label>
                  <input
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="Київська обл."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>
              </div>
            </div>

            {/* ========================================================= */}
            {/* БЛОК 4: ДВИГУН ТА ПАЛИВНА СИСТЕМА */}
            {/* ========================================================= */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                <Zap className="w-4 h-4 text-[#246BFD]" />
                <span>4. Двигун та паливна система</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Тип пального</label>
                  <select
                    value={fuelType}
                    onChange={(e) => setFuelType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="Бензин">Бензин</option>
                    <option value="Дизель">Дизель</option>
                    <option value="Гібрид">Гібрид</option>
                    <option value="Plug-in Hybrid">Plug-in Hybrid</option>
                    <option value="Електро">Електро</option>
                    <option value="Газ / Бензин">Газ / Бензин</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Конфігурація двигуна</label>
                  <select
                    value={engineType}
                    onChange={(e) => setEngineType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="Рядний (I)">Рядний (I)</option>
                    <option value="V-подібний (V)">V-подібний (V)</option>
                    <option value="Опозитний (Boxer)">Опозитний (Boxer)</option>
                    <option value="W-подібний (W)">W-подібний (W)</option>
                    <option value="Електромотор">Електромотор</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Обʼєм двигуна (л)</label>
                  <input
                    type="text"
                    value={engineVolume}
                    onChange={(e) => setEngineVolume(e.target.value)}
                    placeholder="3.0"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Потужність (к.с.)</label>
                  <input
                    type="number"
                    value={enginePower}
                    onChange={(e) => setEnginePower(e.target.value)}
                    placeholder="340"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Потужність (кВт)</label>
                  <input
                    type="number"
                    value={enginePowerKw}
                    onChange={(e) => setEnginePowerKw(e.target.value)}
                    placeholder="250"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Кількість циліндрів</label>
                  <select
                    value={cylindersCount}
                    onChange={(e) => setCylindersCount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="">Не вказано</option>
                    <option value="3">3 циліндри</option>
                    <option value="4">4 циліндри</option>
                    <option value="5">5 циліндрів</option>
                    <option value="6">6 циліндрів</option>
                    <option value="8">8 циліндрів</option>
                    <option value="10">10 циліндрів</option>
                    <option value="12">12 циліндрів</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Тип наддуву</label>
                  <select
                    value={aspiration}
                    onChange={(e) => setAspiration(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="Немає">Немає (Без наддуву / Електро)</option>
                    <option value="Атмосферний">Атмосферний</option>
                    <option value="Турбонаддув (Turbo)">Турбонаддув (Turbo)</option>
                    <option value="Бітурбо (Bi-Turbo)">Бітурбо (Bi-Turbo)</option>
                    <option value="Твін-турбо (Twin-Turbo)">Твін-турбо (Twin-Turbo)</option>
                    <option value="Компресор (Supercharged)">Компресор (Supercharged)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Тип гібриду</label>
                  <select
                    value={hybridType}
                    onChange={(e) => setHybridType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="Не гібрид">Не гібрид</option>
                    <option value="MHEV (Мʼякий гібрид)">MHEV (Мʼякий гібрид)</option>
                    <option value="HEV (Класичний гібрид)">HEV (Класичний гібрид)</option>
                    <option value="PHEV (Plug-in гібрид)">PHEV (Plug-in гібрид)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Витрата місто (л/100км)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={fuelConsumptionCity}
                    onChange={(e) => setFuelConsumptionCity(e.target.value)}
                    placeholder="10.5"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Витрата траса (л/100км)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={fuelConsumptionHighway}
                    onChange={(e) => setFuelConsumptionHighway(e.target.value)}
                    placeholder="7.2"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Витрата змішаний (л/100км)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={fuelConsumptionCombined}
                    onChange={(e) => setFuelConsumptionCombined(e.target.value)}
                    placeholder="8.4"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Еко-стандарт</label>
                  <select
                    value={ecoStandard}
                    onChange={(e) => setEcoStandard(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="Євро-6">Євро-6</option>
                    <option value="Євро-5">Євро-5</option>
                    <option value="Євро-4">Євро-4</option>
                  </select>
                </div>
              </div>
            </div>

            {/* ========================================================= */}
            {/* БЛОК 5: ТРАНСМІСІЯ ТА ХОДОВА ЧАСТИНА */}
            {/* ========================================================= */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                <Compass className="w-4 h-4 text-[#246BFD]" />
                <span>5. Трансмісія та ходова частина</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Коробка передач</label>
                  <select
                    value={gearbox}
                    onChange={(e) => setGearbox(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="Автомат">Автоматична</option>
                    <option value="Механіка">Механічна</option>
                    <option value="Робот">Роботизована (DSG/DCT)</option>
                    <option value="Варіатор">Варіатор (CVT)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Кількість передач</label>
                  <select
                    value={gearsCount}
                    onChange={(e) => setGearsCount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="">Не вказано</option>
                    <option value="5">5 передач</option>
                    <option value="6">6 передач</option>
                    <option value="7">7 передач</option>
                    <option value="8">8 передач</option>
                    <option value="9">9 передач</option>
                    <option value="10">10 передач</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Привід</label>
                  <select
                    value={driveType}
                    onChange={(e) => setDriveType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="Повний (AWD/4WD)">Повний (AWD/4WD)</option>
                    <option value="Передній (FWD)">Передній (FWD)</option>
                    <option value="Задній (RWD)">Задній (RWD)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* ========================================================= */}
            {/* БЛОК 6: КУЗОВ ТА САЛОН */}
            {/* ========================================================= */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                <Layers className="w-4 h-4 text-[#246BFD]" />
                <span>6. Кузов та салон</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Кількість дверей</label>
                  <select
                    value={doorsCount}
                    onChange={(e) => setDoorsCount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="2">2 двері</option>
                    <option value="3">3 двері</option>
                    <option value="4">4 двері</option>
                    <option value="5">5 дверей</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Кількість місць</label>
                  <select
                    value={seatsCount}
                    onChange={(e) => setSeatsCount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="2">2 місця</option>
                    <option value="4">4 місця</option>
                    <option value="5">5 місць</option>
                    <option value="7">7 місць</option>
                    <option value="8">8 місць</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Загальний стан</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="Ідеальний">Ідеальний (без слідів експлуатації)</option>
                    <option value="Відмінний">Відмінний (доглянутий автомобіль)</option>
                    <option value="Хороший">Хороший (робочий стан)</option>
                    <option value="Потребує ремонту">Потребує ремонту</option>
                  </select>
                </div>
              </div>
            </div>

            {/* ========================================================= */}
            {/* БЛОК 7: ІСТОРІЯ ТА ПОХОДЖЕННЯ */}
            {/* ========================================================= */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                <Clock className="w-4 h-4 text-[#246BFD]" />
                <span>7. Історія, власники та походження</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Країна походження</label>
                  <input
                    type="text"
                    value={originCountry}
                    onChange={(e) => setOriginCountry(e.target.value)}
                    placeholder="Німеччина"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Перша реєстрація</label>
                  <input
                    type="text"
                    value={firstRegistrationCountry}
                    onChange={(e) => setFirstRegistrationCountry(e.target.value)}
                    placeholder="Україна"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Кількість власників</label>
                  <select
                    value={ownersCount}
                    onChange={(e) => setOwnersCount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="1">1 власник</option>
                    <option value="2">2 власники</option>
                    <option value="3">3 власники</option>
                    <option value="4">4+ власників</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Технічний статус / історія ТО</label>
                  <input
                    type="text"
                    value={technicalCondition}
                    onChange={(e) => setTechnicalCondition(e.target.value)}
                    placeholder="напр. Офіційне обслуговування на дилерському СТО, повна історія ТО"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>
              </div>

              {/* Legal and accident checkboxes */}
              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 font-bold select-none">
                  <input
                    type="checkbox"
                    checked={isCustomsCleared}
                    onChange={(e) => setIsCustomsCleared(e.target.checked)}
                    className="w-4 h-4 rounded text-[#246BFD] focus:ring-0 border-slate-300"
                  />
                  <span>Розмитнений в Україні</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 font-bold select-none">
                  <input
                    type="checkbox"
                    checked={hasServiceBook}
                    onChange={(e) => setHasServiceBook(e.target.checked)}
                    className="w-4 h-4 rounded text-[#246BFD] focus:ring-0 border-slate-300"
                  />
                  <span>Наявна сервісна книжка / електронна історія</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 font-bold select-none">
                  <input
                    type="checkbox"
                    checked={hasAccident}
                    onChange={(e) => setHasAccident(e.target.checked)}
                    className="w-4 h-4 rounded text-rose-500 focus:ring-0 border-slate-300"
                  />
                  <span>Автомобіль мав пошкодження або ДТП</span>
                </label>
              </div>

              {hasAccident && (
                <div className="mt-3">
                  <label className="block text-xs font-bold text-rose-600 mb-1.5">
                    Опис пошкоджень та відновлювальних робіт
                  </label>
                  <textarea
                    rows={2}
                    value={accidentDescription}
                    onChange={(e) => setAccidentDescription(e.target.value)}
                    placeholder="Вкажіть, які деталі фарбувалися чи замінювалися..."
                    className="w-full bg-rose-50/50 border border-rose-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-rose-500"
                  />
                </div>
              )}
            </div>

            {/* ========================================================= */}
            {/* БЛОК 8: КОМПЛЕКТАЦІЯ ТА ДОДАТКОВІ ОПЦІЇ */}
            {/* ========================================================= */}
            <div>
              <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#246BFD]" />
                  <span>8. Комплектація та додаткові опції</span>
                </h3>
                <span className="text-xs font-bold text-[#246BFD] bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded-lg">
                  Обрано: {selectedFeatures.length} опцій
                </span>
              </div>

              <div className="space-y-6">
                {CAR_FEATURE_CATEGORIES.map((cat, cIdx) => (
                  <div key={cIdx} className="space-y-2.5">
                    <h4 className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                      {cat.title}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {cat.items.map((opt) => {
                        const isSelected = selectedFeatures.includes(opt.key);
                        return (
                          <button
                            type="button"
                            key={opt.key}
                            onClick={() => toggleFeature(opt.key)}
                            className={`p-2.5 rounded-xl border text-left text-xs font-medium transition-all flex items-center justify-between gap-2 cursor-pointer ${
                              isSelected
                                ? 'bg-blue-50/80 text-[#246BFD] border-[#246BFD] shadow-2xs font-semibold'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <span className="truncate">{opt.label}</span>
                            <div
                              className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border ${
                                isSelected
                                  ? 'bg-[#246BFD] border-[#246BFD] text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {isSelected && <CheckCircle className="w-3 h-3 text-white" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ========================================================= */}
            {/* БЛОК 9: ОПИС ТА КОМЕНТАР */}
            {/* ========================================================= */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                <Info className="w-4 h-4 text-[#246BFD]" />
                <span>9. Опис автомобіля та коментар для адміністратора</span>
              </h3>

              <div>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Опишіть стан авто, особливості експлуатації, чи є додатковий комплект коліс, бронеплівка, тюнінг тощо..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#246BFD] leading-relaxed"
                />
              </div>
            </div>

            {/* ========================================================= */}
            {/* БЛОК 10: ФОТОГРАФІЇ АВТОМОБІЛЯ */}
            {/* ========================================================= */}
            <div>
              <div className="flex items-center justify-between mb-2 border-b border-slate-100 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <UploadCloud className="w-4 h-4 text-[#246BFD]" />
                  <span>10. Фотографії автомобіля</span>
                </h3>
                {photosList.length > 0 && (
                  <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Додано {photosList.length} фото</span>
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
                className={`border-2 border-dashed rounded-2xl p-7 flex flex-col items-center justify-center cursor-pointer transition-all ${
                  isDragOverPhoto
                    ? 'border-[#246BFD] bg-[#246BFD]/10 scale-[1.01]'
                    : 'border-slate-200 hover:border-[#246BFD] bg-slate-50/50'
                }`}
              >
                <UploadCloud className="w-9 h-9 text-[#246BFD] mb-2" />
                <span className="text-xs sm:text-sm font-bold text-slate-800 text-center">
                  {photoUploadStatus || (isUploadingPhotos ? 'Завантаження фотографій на сервер...' : 'Оберіть фотографії або перетягніть сюди')}
                </span>
                <span className="text-[11px] text-slate-400 mt-1 text-center">
                  Підтримуються JPG, PNG, WEBP та HEIC / HEIF з iPhone (до 20 фото)
                </span>
                <input
                  type="file"
                  multiple
                  disabled={isUploadingPhotos}
                  accept={ACCEPTED_IMAGE_TYPES}
                  onChange={handlePhotoUploadSim}
                  className="hidden"
                />
              </label>

              {photosList.length > 0 && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                    <span className="flex items-center gap-1.5 font-medium">
                      <GripVertical className="w-4 h-4 text-[#246BFD]" />
                      <span>Перетягуйте фото мишкою або змінюйте порядок кнопками ⬅️ ➡️</span>
                    </span>
                    <span className="text-[11px] font-bold text-[#246BFD]">
                      #1 — це головне фото обкладинки
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {photosList.map((url, idx) => {
                      const isMain = idx === 0;
                      const isDragged = draggedPhotoIdx === idx;
                      const isOver = dragOverPhotoIdx === idx;

                      return (
                        <div
                          key={idx}
                          draggable
                          onDragStart={(e) => handlePhotoDragStart(e, idx)}
                          onDragOver={(e) => handlePhotoDragOverItem(e, idx)}
                          onDrop={(e) => handlePhotoDropOnItem(e, idx)}
                          onDragEnd={handlePhotoDragEnd}
                          className={`relative aspect-[4/3] rounded-2xl overflow-hidden border-2 bg-slate-100 group transition-all shadow-xs ${
                            isMain
                              ? 'border-[#246BFD] ring-2 ring-[#246BFD]/20 shadow-md'
                              : isOver
                              ? 'border-[#246BFD] scale-105'
                              : isDragged
                              ? 'opacity-40 border-dashed border-slate-400'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <img src={url} alt={`Фото ${idx + 1}`} className="w-full h-full object-cover select-none" />

                          {/* Top Badges & Actions */}
                          <div className="absolute top-2 inset-x-2 flex items-center justify-between pointer-events-none">
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-sm pointer-events-auto flex items-center gap-1 ${
                                isMain
                                  ? 'bg-[#246BFD] text-white'
                                  : 'bg-black/70 backdrop-blur-md text-white'
                              }`}
                            >
                              {isMain ? <Star className="w-3 h-3 fill-white" /> : null}
                              <span>{isMain ? 'Головне' : `#${idx + 1}`}</span>
                            </span>

                            <div className="flex items-center gap-1 pointer-events-auto">
                              <button
                                type="button"
                                onClick={() => setEditingPhotoIdx(idx)}
                                className="p-1.5 rounded-lg bg-black/70 hover:bg-[#246BFD] text-white transition-colors backdrop-blur-md"
                                title="Редагувати / Smart Blur / Кадрувати"
                              >
                                <Crop className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemovePhoto(idx)}
                                className="p-1.5 rounded-lg bg-black/70 hover:bg-rose-600 text-white transition-colors backdrop-blur-md"
                                title="Видалити фото"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Bottom Reordering Controls */}
                          <div className="absolute bottom-2 inset-x-2 flex items-center justify-between bg-black/75 backdrop-blur-md p-1 rounded-xl text-white opacity-95 group-hover:opacity-100 transition-opacity">
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMovePhoto(idx, idx - 1)}
                                className="p-1 rounded-md hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                                title="Пересунути вліво (раніше)"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                disabled={idx === photosList.length - 1}
                                onClick={() => handleMovePhoto(idx, idx + 1)}
                                className="p-1 rounded-md hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                                title="Пересунути вправо (пізніше)"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="flex items-center gap-0.5">
                              {!isMain && (
                                <button
                                  type="button"
                                  onClick={() => handleMakeMainPhoto(idx)}
                                  className="px-2 py-0.5 rounded-md bg-[#246BFD] hover:bg-[#1E5AD6] text-white text-[10px] font-bold flex items-center gap-1 transition-colors"
                                  title="Зробити це фото першим (головним)"
                                >
                                  <Star className="w-3 h-3 fill-current" />
                                  <span>Першим</span>
                                </button>
                              )}

                              {idx < photosList.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleMakeLastPhoto(idx)}
                                  className="p-1 rounded-md hover:bg-white/20 text-white/80 hover:text-white transition-colors"
                                  title="Перемістити в самий кінець (останнім)"
                                >
                                  <ChevronsRight className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Photo Editor Modal for client submission */}
              {editingPhotoIdx !== null && photosList[editingPhotoIdx] && (
                <PhotoEditorModal
                  isOpen={editingPhotoIdx !== null}
                  imageUrl={photosList[editingPhotoIdx]}
                  onClose={() => setEditingPhotoIdx(null)}
                  onSave={(newUrl) => {
                    setPhotosList((prev) =>
                      prev.map((p, i) => (i === editingPhotoIdx ? newUrl : p))
                    );
                    setEditingPhotoIdx(null);
                  }}
                />
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={isSubmitting || isUploadingPhotos}
                className="w-full py-4 bg-[#246BFD] hover:bg-[#1D58D8] text-white rounded-2xl font-bold text-base shadow-xl shadow-[#246BFD]/30 transition-all transform hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Надсилаємо заявку адміністратору...</span>
                  </>
                ) : isUploadingPhotos ? (
                  <span>Зачекайте, фотографії завантажуються...</span>
                ) : (
                  <>
                    <span>Надіслати повну заявку на продаж авто</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
              <p className="text-center text-[11px] text-slate-400 mt-2">
                Адміністратор GotCar отримає всі вказані параметри та звʼяжеться з вами для підтвердження.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
