'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Car,
  PlusCircle,
  UploadCloud,
  CheckCircle,
  Trash2,
  Star,
  ArrowLeft,
  Sparkles,
  Video,
  Crop,
  Flame,
  Zap,
  Heart,
  Eye,
} from 'lucide-react';
import { api } from '@/lib/api';
import { PhotoEditorModal } from '@/components/common/PhotoEditorModal';

function CreateListingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Brands & Models
  const [brands, setBrands] = useState<any[]>([]);

  // Form states
  const [brandId, setBrandId] = useState(searchParams.get('brandId') || '');
  const [modelId, setModelId] = useState(searchParams.get('modelId') || '');
  const [year, setYear] = useState(searchParams.get('year') || '2022');
  const [priceUsd, setPriceUsd] = useState(searchParams.get('priceUsd') || '');
  const [mileage, setMileage] = useState(searchParams.get('mileage') || '');
  const [bodyType, setBodyType] = useState('SUV');
  const [fuelType, setFuelType] = useState('Бензин');
  const [engineVolume, setEngineVolume] = useState('3.0');
  const [enginePower, setEnginePower] = useState('340');
  const [gearbox, setGearbox] = useState('Автомат');
  const [driveType, setDriveType] = useState('Повний');
  const [color, setColor] = useState('Чорний');
  const [city, setCity] = useState(searchParams.get('city') || 'Київ');
  const [region, setRegion] = useState('Київська обл.');
  const [vin, setVin] = useState(searchParams.get('vin') || '');
  const [description, setDescription] = useState(searchParams.get('description') || '');
  const submissionId = searchParams.get('submissionId');

  // Marketing & Sales Boost states
  const [isBoostEnabled, setIsBoostEnabled] = useState(true);
  const [oldPriceUsd, setOldPriceUsd] = useState('');
  const [badge, setBadge] = useState('');
  const [isHot, setIsHot] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [boostLikes, setBoostLikes] = useState('0');
  const [viewsCount, setViewsCount] = useState('0');
  const [viewersNow, setViewersNow] = useState('5');
  const [discountUntil, setDiscountUntil] = useState('');

  // Photo URLs (prioritize client submission photos from query params)
  const [photoUrls, setPhotoUrls] = useState<string[]>(() => {
    try {
      const qPhotos = searchParams.get('photos');
      if (qPhotos) {
        const parsed = JSON.parse(qPhotos);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const clean = parsed.filter((u: string) => u && !u.startsWith('blob:'));
          if (clean.length > 0) return clean;
        }
      }
    } catch {}
    return ['https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1200'];
  });
  const [newPhotoInput, setNewPhotoInput] = useState('');
  const [mainPhotoIdx, setMainPhotoIdx] = useState(0);
  const [editingPhotoIdx, setEditingPhotoIdx] = useState<number | null>(null);

  // Video URLs
  const [videoUrls, setVideoUrls] = useState<string[]>([]);
  const [newVideoInput, setNewVideoInput] = useState('');
  const [isVideoUploading, setIsVideoUploading] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync photos from searchParams or fetch from submission if needed
  useEffect(() => {
    const qPhotos = searchParams.get('photos');
    if (qPhotos) {
      try {
        const parsed = JSON.parse(qPhotos);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const clean = parsed.filter((u: string) => u && !u.startsWith('blob:'));
          if (clean.length > 0) {
            setPhotoUrls(clean);
          }
        }
      } catch {}
    } else if (submissionId) {
      // Fallback: fetch submission details directly if photos wasn't in URL
      api.adminGetSubmissions({ id: submissionId }).then((res) => {
        if (res.success && res.items && res.items.length > 0) {
          const sub = res.items[0];
          const subPhotos = sub.parsedPhotos?.filter((u: string) => u && !u.startsWith('blob:')) || [];
          if (subPhotos.length > 0) {
            setPhotoUrls(subPhotos);
          }
        }
      }).catch(() => {});
    }
  }, [searchParams, submissionId]);

  useEffect(() => {
    api.getBrands().then((res) => {
      if (res.success && res.brands) {
        setBrands(res.brands);
        const paramBrandId = searchParams.get('brandId');
        const paramBrandName = searchParams.get('brandName');
        const paramModelId = searchParams.get('modelId');
        const paramModelName = searchParams.get('modelName');

        let matchedBrand = res.brands.find((b: any) => b.id === paramBrandId);
        if (!matchedBrand && paramBrandName) {
          matchedBrand = res.brands.find(
            (b: any) => b.name.toLowerCase() === paramBrandName.toLowerCase()
          );
        }

        if (matchedBrand) {
          setBrandId(matchedBrand.id);
          let matchedModel = matchedBrand.models?.find((m: any) => m.id === paramModelId);
          if (!matchedModel && paramModelName) {
            matchedModel = matchedBrand.models?.find(
              (m: any) => m.name.toLowerCase() === paramModelName.toLowerCase()
            );
          }
          if (matchedModel) {
            setModelId(matchedModel.id);
          }
        } else if (!brandId && res.brands.length > 0) {
          setBrandId(res.brands[0].id);
        }
      }
    });
  }, []);

  const activeBrand = brands.find((b) => b.id === brandId);
  const availableModels = activeBrand?.models || [];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      setIsUploading(true);
      try {
        const res = await api.uploadPhotos(files);
        if (res.success && res.urls) {
          setPhotoUrls((prev) => {
            const filtered = prev.filter((u) => !u.includes('unsplash.com'));
            return [...filtered, ...res.urls];
          });
        }
      } catch (err: any) {
        alert(err.message || 'Помилка завантаження фотографій.');
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleAddPhoto = () => {
    if (newPhotoInput.trim()) {
      setPhotoUrls((prev) => {
        const filtered = prev.filter((u) => !u.includes('unsplash.com'));
        return [...filtered, newPhotoInput.trim()];
      });
      setNewPhotoInput('');
    }
  };

  const handleRemovePhoto = (idx: number) => {
    setPhotoUrls((prev) => prev.filter((_, i) => i !== idx));
    if (mainPhotoIdx === idx) setMainPhotoIdx(0);
    else if (mainPhotoIdx > idx) setMainPhotoIdx((prev) => prev - 1);
  };

  const [isDecodingVin, setIsDecodingVin] = useState(false);

  const handleAutofillVin = async () => {
    const cleanVin = vin.trim().toUpperCase().replace(/\s+/g, '');
    if (cleanVin.length !== 17) {
      alert(`VIN-код повинен містити 17 символів (введено ${cleanVin.length}).`);
      return;
    }
    setIsDecodingVin(true);
    try {
      const res = await api.checkVin(cleanVin);
      if (res.success && res.specs) {
        const s = res.specs;
        if (s.modelYear) setYear(String(s.modelYear));
        if (s.engineVolume) setEngineVolume(s.engineVolume.replace('L', ''));
        if (s.enginePower) setEnginePower(String(s.enginePower));
        if (s.fuelType) setFuelType(s.fuelType);
        if (s.driveType) setDriveType(s.driveType);
        if (s.bodyType) setBodyType(s.bodyType);
        if (s.color) setColor(s.color.split(' ')[0] || s.color);

        if (s.make) {
          const normMake = s.make.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, '');
          const matchedB = brands.find((b) => {
            const bNorm = b.name.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, '');
            return bNorm === normMake || bNorm.includes(normMake) || normMake.includes(bNorm);
          });
          if (matchedB) {
            setBrandId(matchedB.id);
            if (s.model) {
              const normModel = s.model.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, '');
              const matchedM = matchedB.models?.find((m: any) => {
                const mNorm = m.name.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, '');
                return mNorm === normModel || mNorm.includes(normModel) || normModel.includes(mNorm);
              });
              if (matchedM) setModelId(matchedM.id);
            }
          }
        }
      }
    } catch (err: any) {
      alert(err.message || 'Помилка автозаповнення за VIN.');
    } finally {
      setIsDecodingVin(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsVideoUploading(true);
    try {
      const res = await api.uploadVideo(file);
      if (res.success && res.url) {
        setVideoUrls((prev) => [...prev, res.url]);
      }
    } catch (err: any) {
      alert(err.message || 'Помилка завантаження відео.');
    } finally {
      setIsVideoUploading(false);
      e.target.value = '';
    }
  };

  const handleAddVideoUrl = () => {
    if (newVideoInput.trim()) {
      setVideoUrls((prev) => [...prev, newVideoInput.trim()]);
      setNewVideoInput('');
    }
  };

  const handleRemoveVideo = (index: number) => {
    setVideoUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (targetStatus: 'PUBLISHED' | 'DRAFT') => {
    if (!brandId || !modelId || !priceUsd || !year || !mileage) {
      setError('Будь ласка, заповніть обовʼязкові поля (марка, модель, рік, ціна, пробіг).');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const photosPayload = photoUrls.map((url, idx) => ({
        url,
        isMain: idx === mainPhotoIdx,
        order: idx,
      }));

      const res = await api.adminCreateListing({
        brandId,
        modelId,
        year: Number(year),
        priceUsd: Number(priceUsd),
        mileage: Number(mileage),
        bodyType,
        fuelType,
        engineVolume,
        enginePower: Number(enginePower) || null,
        gearbox,
        driveType,
        color,
        city,
        region,
        vin,
        description,
        status: targetStatus,
        isHot,
        isFeatured,
        isBoostEnabled,
        badge: badge || null,
        oldPriceUsd: oldPriceUsd ? Number(oldPriceUsd) : null,
        boostLikes: Number(boostLikes) || 0,
        viewsCount: Number(viewsCount) || 0,
        viewersNow: viewersNow ? Number(viewersNow) : null,
        discountUntil: discountUntil ? new Date(discountUntil).toISOString() : null,
        photos: photosPayload,
        videos: videoUrls,
      });

      if (res.success) {
        if (submissionId && res.listing?.id) {
          try {
            await api.adminUpdateSubmissionStatus(
              submissionId,
              'PUBLISHED',
              `Опубліковано як оголошення #${res.listing.id}`
            );
          } catch {}
        }
        router.push('/admin/listings');
      }
    } catch (err: any) {
      setError(err.message || 'Помилка збереження оголошення.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick increment helpers for boost
  const addLikes = (amount: number) => {
    setBoostLikes((prev) => String((Number(prev) || 0) + amount));
  };

  const addViews = (amount: number) => {
    setViewsCount((prev) => String((Number(prev) || 0) + amount));
  };

  // 1-Click Clear / Reset all boost fields
  const handleResetBoost = () => {
    setBadge('');
    setOldPriceUsd('');
    setDiscountUntil('');
    setBoostLikes('0');
    setViewsCount('0');
    setViewersNow('5');
    setIsHot(false);
  };

  const numPrice = Number(priceUsd) || 0;
  const numOldPrice = Number(oldPriceUsd) || 0;
  const discountAmount = numOldPrice > numPrice ? numOldPrice - numPrice : 0;
  const discountPercent = numOldPrice > numPrice ? Math.round((discountAmount / numOldPrice) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-1.5 text-xs text-[#8491A5] hover:text-white transition-colors mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Назад</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Створення нового автомобіля
          </h1>
          <p className="text-xs text-[#8491A5]">
            Введіть характеристики, додайте фотографії та опублікуйте на платформі GodCar
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Main Form */}
      <div className="bg-[#151E2E] p-8 rounded-3xl border border-white/5 space-y-8">
        {/* Block 1: Brand & Model & Year */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
            1. Марка, модель та рік
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Марка *</label>
              <select
                value={brandId}
                onChange={(e) => {
                  setBrandId(e.target.value);
                  setModelId('');
                }}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              >
                <option value="">Оберіть марку</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Модель *</label>
              <select
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                disabled={!brandId}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD] disabled:opacity-40"
              >
                <option value="">Оберіть модель</option>
                {availableModels.map((m: any) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Рік випуску *</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              />
            </div>
          </div>
        </div>

        {/* Block 2: Price & Mileage */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
            2. Вартість та пробіг
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Ціна USD ($) *</label>
              <input
                type="number"
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                placeholder="48000"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              />
              <span className="text-[10px] text-[#8491A5] mt-1 block">
                Ціна в грн (UAH) буде розрахована автоматично за курсом
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Пробіг (км) *</label>
              <input
                type="number"
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                placeholder="42000"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              />
            </div>
          </div>
        </div>

        {/* SPECIAL BLOCK: MARKETING & SALES BOOST */}
        <div className="bg-gradient-to-br from-[#0c1527] to-[#121c32] p-6 rounded-2xl border-2 border-[#246BFD]/30 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-4 gap-3">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-400 animate-pulse" />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    Маркетинг, буст продажів та накрутка метрик
                  </h3>
                  <span className="text-[10px] font-bold text-[#246BFD] bg-[#246BFD]/15 px-2 py-0.5 rounded-md">
                    GotCar Sales Booster 🚀
                  </span>
                </div>
                <p className="text-[11px] text-[#8491A5] mt-0.5">
                  Керування знижками, плашками, лічильниками онлайн та штучною популярністю
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {/* MASTER TOGGLE SWITCH: ON / OFF */}
              <label className="flex items-center gap-2 cursor-pointer bg-[#080D18] px-3.5 py-2 rounded-xl border border-white/10 hover:border-white/20 transition-all select-none">
                <input
                  type="checkbox"
                  checked={isBoostEnabled}
                  onChange={(e) => setIsBoostEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-[#246BFD] focus:ring-0 bg-transparent border-white/30"
                />
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  {isBoostEnabled ? (
                    <span className="text-emerald-400 font-extrabold flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Буст увімкнено
                    </span>
                  ) : (
                    <span className="text-slate-400 font-bold flex items-center gap-1">
                      ⚪ Буст вимкнено
                    </span>
                  )}
                </span>
              </label>

              {/* 1-CLICK RESET BUTTON */}
              <button
                type="button"
                onClick={handleResetBoost}
                className="text-[11px] font-bold text-slate-300 hover:text-rose-300 px-3 py-2 rounded-xl bg-white/5 hover:bg-rose-500/15 border border-white/10 transition-all flex items-center gap-1.5"
                title="Очистити всі поля бусту в 1 клік"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Очистити все (в 1 клік)</span>
              </button>
            </div>
          </div>

          {!isBoostEnabled && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold flex items-center justify-between">
              <span>⚪ Маркетинговий буст зараз <strong>повністю вимкнено</strong> для цього авто. На сайті відображатимуться лише реальні органічні дані без знижок, таймерів та накручених метрик.</span>
              <button
                type="button"
                onClick={() => setIsBoostEnabled(true)}
                className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-black text-[11px] shrink-0 hover:bg-amber-400 transition-all ml-3"
              >
                Увімкнути
              </button>
            </div>
          )}

          {/* Inputs Container - dimmed when boost is disabled */}
          <div className={`space-y-6 transition-all ${!isBoostEnabled ? 'opacity-40 pointer-events-none' : ''}`}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {/* 1. Marketing Badge */}
              <div>
                <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">
                  Маркетинговий стікер (бейдж)
                </label>
                <select
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
                >
                  <option value="">Немає (Звичайне)</option>
                  <option value="HOT_DEAL">🔥 HOT_DEAL (Гаряча пропозиція)</option>
                  <option value="TOP_PRICE">⚡ TOP_PRICE (Найкраща ціна)</option>
                  <option value="EXCLUSIVE">⭐ EXCLUSIVE (Ексклюзивне авто)</option>
                  <option value="MINT_CONDITION">💎 MINT_CONDITION (Ідеальний стан)</option>
                  <option value="FRESH_IMPORT">🚗 FRESH_IMPORT (Свіжопригнане)</option>
                  <option value="URGENT">📉 URGENT (Терміновий продаж)</option>
                </select>
              </div>

              {/* 2. Old Price (Discount) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#8491A5]">Стара ціна ($) (для знижки)</label>
                  {discountAmount > 0 && (
                    <span className="text-[10px] font-bold text-rose-400">
                      Знижка -${discountAmount.toLocaleString()} (-{discountPercent}%)
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  value={oldPriceUsd}
                  onChange={(e) => setOldPriceUsd(e.target.value)}
                  placeholder="Наприклад: 135000"
                  className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
                />
              </div>

              {/* 3. Discount Deadline Timer */}
              <div>
                <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">
                  Дедлайн знижки (Таймер на сайті)
                </label>
                <input
                  type="date"
                  value={discountUntil}
                  onChange={(e) => setDiscountUntil(e.target.value)}
                  className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
                />
              </div>

              {/* 4. Fake Likes Boost */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#8491A5] flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-rose-400" />
                    <span>Накрутка лайків (Вподобайки)</span>
                  </label>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={boostLikes}
                    onChange={(e) => setBoostLikes(e.target.value)}
                    className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => addLikes(10)}
                    className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold"
                    title="Додати 10 лайків"
                  >
                    +10
                  </button>
                  <button
                    type="button"
                    onClick={() => addLikes(50)}
                    className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold"
                    title="Додати 50 лайків"
                  >
                    +50
                  </button>
                </div>
              </div>

              {/* 5. Views Count Boost */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#8491A5] flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-blue-400" />
                    <span>Кількість переглядів</span>
                  </label>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={viewsCount}
                    onChange={(e) => setViewsCount(e.target.value)}
                    className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => addViews(100)}
                    className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold"
                    title="Додати 100 переглядів"
                  >
                    +100
                  </button>
                  <button
                    type="button"
                    onClick={() => addViews(500)}
                    className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold"
                    title="Додати 500 переглядів"
                  >
                    +500
                  </button>
                </div>
              </div>

              {/* 6. Viewers Now */}
              <div>
                <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">
                  Глядачів зараз онлайн на сайті
                </label>
                <input
                  type="number"
                  value={viewersNow}
                  onChange={(e) => setViewersNow(e.target.value)}
                  placeholder="5"
                  className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white font-mono"
                />
              </div>
            </div>

            {/* Checkboxes row */}
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 font-semibold">
                <input
                  type="checkbox"
                  checked={isHot}
                  onChange={(e) => setIsHot(e.target.checked)}
                  className="w-4 h-4 rounded text-[#246BFD] focus:ring-0 bg-[#080D18] border-white/20"
                />
                <span className="flex items-center gap-1">
                  <Flame className="w-4 h-4 text-rose-500" />
                  Гаряча пропозиція (isHot)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 font-semibold">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 rounded text-[#246BFD] focus:ring-0 bg-[#080D18] border-white/20"
                />
                <span className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-amber-400" />
                  Закріпити на головній сторінці (isFeatured)
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Block 3: Technical Specifications */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
            3. Комплектація та техпаспорт
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Тип кузова</label>
              <select
                value={bodyType}
                onChange={(e) => setBodyType(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="SUV">SUV (Кросовер / Позашляховик)</option>
                <option value="Sedan">Седан</option>
                <option value="Coupe">Купе</option>
                <option value="Hatchback">Хетчбек</option>
                <option value="Wagon">Універсал</option>
                <option value="Convertible">Кабріолет</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Пальне</label>
              <select
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="Бензин">Бензин</option>
                <option value="Дизель">Дизель</option>
                <option value="Гібрид">Гібрид</option>
                <option value="Електро">Електро</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Обʼєм двигуна (л)</label>
              <input
                type="text"
                value={engineVolume}
                onChange={(e) => setEngineVolume(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Потужність (к.с.)</label>
              <input
                type="number"
                value={enginePower}
                onChange={(e) => setEnginePower(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Коробка передач</label>
              <select
                value={gearbox}
                onChange={(e) => setGearbox(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="Автомат">Автомат</option>
                <option value="Механіка">Механіка</option>
                <option value="Робот">Робот</option>
                <option value="Варіатор">Варіатор</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Привід</label>
              <select
                value={driveType}
                onChange={(e) => setDriveType(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="Повний">Повний (AWD/4WD)</option>
                <option value="Передній">Передній (FWD)</option>
                <option value="Задній">Задній (RWD)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Колір</label>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Місто</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#8491A5]">VIN-код (17 симв.)</label>
                {vin.length === 17 && (
                  <button
                    type="button"
                    onClick={handleAutofillVin}
                    disabled={isDecodingVin}
                    className="text-[10px] text-[#246BFD] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{isDecodingVin ? 'Розшифровка...' : 'Автозаповнити за VIN'}</span>
                  </button>
                )}
              </div>
              <input
                type="text"
                maxLength={17}
                value={vin}
                onChange={(e) => setVin(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                placeholder="WBAJU8100N0V12345"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs font-mono text-white uppercase"
              />
            </div>
          </div>
        </div>

        {/* Block 4: Description */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
            4. Опис автомобіля
          </h3>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Вкажіть комплектацію, стан ЛФП, сервісну історію..."
            className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3.5 text-xs text-white leading-relaxed"
          />
        </div>

        {/* Block 5: Photos & Main Selection */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
            5. Фотографії автомобіля
          </h3>

          {/* File upload from disk */}
          <div className="mb-4">
            <label className="border-2 border-dashed border-white/10 hover:border-[#246BFD] rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors bg-[#080D18]/50 group">
              <UploadCloud className="w-8 h-8 text-[#246BFD] mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold text-white">
                {isUploading ? 'Завантаження фотографій на сервер...' : 'Завантажити фотографії з компʼютера'}
              </span>
              <span className="text-[11px] text-[#8491A5] mt-1">Оберіть файли з диска (JPG, PNG, WEBP)</span>
              <input
                type="file"
                multiple
                disabled={isUploading}
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={newPhotoInput}
              onChange={(e) => setNewPhotoInput(e.target.value)}
              placeholder="Або вставте посилання на фото (напр. /uploads/... або URL)"
              className="flex-1 bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={handleAddPhoto}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl"
            >
              + Додати URL
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {photoUrls.map((url, idx) => (
              <div
                key={idx}
                className={`relative aspect-[16/10] rounded-xl overflow-hidden border-2 bg-slate-900 group ${
                  idx === mainPhotoIdx ? 'border-[#246BFD]' : 'border-white/10'
                }`}
              >
                <img src={url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setMainPhotoIdx(idx)}
                  className={`absolute top-2 left-2 p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                    idx === mainPhotoIdx ? 'bg-[#246BFD] text-white' : 'bg-black/60 text-white hover:bg-black'
                  }`}
                  title="Зробити головним"
                >
                  <Star className="w-3.5 h-3.5 fill-current" />
                  {idx === mainPhotoIdx && <span className="text-[10px]">Головне</span>}
                </button>
                <div className="absolute top-2 right-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingPhotoIdx(idx)}
                    className="p-1.5 rounded-lg bg-black/60 hover:bg-[#246BFD] text-white flex items-center gap-1 text-[11px] font-semibold transition-colors"
                    title="Редагувати фото (масштаб, пропорції, ширина/висота)"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Редагувати</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(idx)}
                    className="p-1.5 rounded-lg bg-black/60 hover:bg-rose-600 text-white transition-colors"
                    title="Видалити фото"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {editingPhotoIdx !== null && photoUrls[editingPhotoIdx] && (
            <PhotoEditorModal
              isOpen={true}
              imageUrl={photoUrls[editingPhotoIdx]}
              onClose={() => setEditingPhotoIdx(null)}
              onSave={(newUrl) => {
                setPhotoUrls((prev) => {
                  const updated = [...prev];
                  updated[editingPhotoIdx] = newUrl;
                  return updated;
                });
                setEditingPhotoIdx(null);
              }}
            />
          )}
        </div>

        {/* Block 6: Video Review */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2 border-b border-white/5 pb-2 flex items-center gap-2">
            <Video className="w-4 h-4 text-[#246BFD]" />
            <span>6. Відеоогляд автомобіля (опціонально)</span>
          </h3>
          <p className="text-[11px] text-[#8491A5] mb-4">
            Вставте посилання на відео з YouTube/Vimeo або завантажте відеофайл з компʼютера (MP4/WebM).
          </p>

          <div className="mb-4">
            <label className="border-2 border-dashed border-white/10 hover:border-[#246BFD] rounded-2xl p-5 flex flex-col items-center justify-center cursor-pointer transition-colors bg-[#080D18]/50 group">
              <Video className="w-7 h-7 text-[#246BFD] mb-1.5 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold text-white">
                {isVideoUploading ? 'Завантаження відео на сервер...' : 'Завантажити відеофайл з компʼютера (MP4, WebM)'}
              </span>
              <span className="text-[11px] text-[#8491A5] mt-1">До 100 МБ</span>
              <input
                type="file"
                disabled={isVideoUploading}
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleVideoUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={newVideoInput}
              onChange={(e) => setNewVideoInput(e.target.value)}
              placeholder="Або вставте посилання на YouTube / Vimeo / MP4"
              className="flex-1 bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={handleAddVideoUrl}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl"
            >
              + Додати відео
            </button>
          </div>

          {videoUrls.length > 0 && (
            <div className="space-y-2">
              {videoUrls.map((vUrl, vIdx) => (
                <div key={vIdx} className="flex items-center justify-between p-3 rounded-xl bg-[#080D18] border border-white/5">
                  <div className="flex items-center gap-2 overflow-hidden text-xs text-white">
                    <Video className="w-4 h-4 text-[#246BFD] shrink-0" />
                    <span className="truncate font-mono text-[11px]">{vUrl}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveVideo(vIdx)}
                    className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 text-rose-400 text-xs shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-white/5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSubmit('DRAFT')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all disabled:opacity-50"
          >
            Зберегти як чернетку (DRAFT)
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSubmit('PUBLISHED')}
            className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold shadow-lg shadow-[#246BFD]/30 transition-all disabled:opacity-50"
          >
            {isSubmitting ? 'Публікуємо...' : 'Опублікувати зараз (PUBLISH)'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CreateListingPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#8491A5]">Завантаження форми...</div>}>
      <CreateListingForm />
    </Suspense>
  );
}
