'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Car,
  UploadCloud,
  CheckCircle,
  Trash2,
  Star,
  ArrowLeft,
  ExternalLink,
  Save,
  Sparkles,
  Video,
  Crop,
} from 'lucide-react';
import { api } from '@/lib/api';
import { PhotoEditorModal } from '@/components/common/PhotoEditorModal';

export default function EditListingPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [brands, setBrands] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [brandId, setBrandId] = useState('');
  const [modelId, setModelId] = useState('');
  const [year, setYear] = useState('2022');
  const [priceUsd, setPriceUsd] = useState('');
  const [mileage, setMileage] = useState('');
  const [bodyType, setBodyType] = useState('SUV');
  const [fuelType, setFuelType] = useState('Бензин');
  const [engineVolume, setEngineVolume] = useState('3.0');
  const [enginePower, setEnginePower] = useState('340');
  const [gearbox, setGearbox] = useState('Автомат');
  const [driveType, setDriveType] = useState('Повний');
  const [color, setColor] = useState('Чорний');
  const [city, setCity] = useState('Київ');
  const [region, setRegion] = useState('Київська обл.');
  const [vin, setVin] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('PUBLISHED');

  // Photo URLs
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [newPhotoInput, setNewPhotoInput] = useState('');
  const [mainPhotoIdx, setMainPhotoIdx] = useState(0);
  const [editingPhotoIdx, setEditingPhotoIdx] = useState<number | null>(null);

  // Video URLs
  const [videoUrls, setVideoUrls] = useState<string[]>([]);
  const [newVideoInput, setNewVideoInput] = useState('');
  const [isVideoUploading, setIsVideoUploading] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      setIsLoading(true);
      try {
        const [brandsRes, listingRes] = await Promise.all([
          api.getBrands(),
          api.getListing(id),
        ]);

        if (brandsRes.success && brandsRes.brands) {
          setBrands(brandsRes.brands);
        }

        if (listingRes.success && listingRes.listing) {
          const l = listingRes.listing;
          setTitle(l.title || '');
          setBrandId(l.brandId || '');
          setModelId(l.modelId || '');
          setYear(String(l.year || ''));
          setPriceUsd(String(l.priceUsd || ''));
          setMileage(String(l.mileage || ''));
          setBodyType(l.bodyType || 'SUV');
          setFuelType(l.fuelType || 'Бензин');
          setEngineVolume(l.engineVolume || '3.0');
          setEnginePower(String(l.enginePower || ''));
          setGearbox(l.gearbox || 'Автомат');
          setDriveType(l.driveType || 'Повний');
          setColor(l.color || 'Чорний');
          setCity(l.city || 'Київ');
          setRegion(l.region || 'Київська обл.');
          setVin(l.vin || '');
          setDescription(l.description || '');
          setStatus(l.status || 'PUBLISHED');

          if (l.photos && l.photos.length > 0) {
            setPhotoUrls(l.photos.map((p: any) => p.url));
            const mainIdx = l.photos.findIndex((p: any) => p.isMain);
            setMainPhotoIdx(mainIdx >= 0 ? mainIdx : 0);
          }

          if (l.videos && l.videos.length > 0) {
            setVideoUrls(l.videos.map((v: any) => v.url));
          }
        }
      } catch (err: any) {
        setError(err.message || 'Помилка завантаження даних оголошення.');
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [id]);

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

  const handleAddPhotoUrl = () => {
    if (newPhotoInput.trim()) {
      setPhotoUrls((prev) => [...prev, newPhotoInput.trim()]);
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
    if (vin.length !== 17) return;
    setIsDecodingVin(true);
    try {
      const res = await api.checkVin(vin);
      if (res.success && res.specs) {
        const s = res.specs;
        if (s.modelYear) setYear(String(s.modelYear));
        if (s.engineVolume) setEngineVolume(s.engineVolume.replace('L', ''));
        if (s.enginePower) setEnginePower(String(s.enginePower));
        if (s.fuelType) setFuelType(s.fuelType);
        if (s.driveType) setDriveType(s.driveType);
        if (s.bodyType) setBodyType(s.bodyType);
        if (s.color) setColor(s.color);

        if (s.make) {
          const matchedB = brands.find((b) => b.name.toLowerCase() === s.make.toLowerCase());
          if (matchedB) {
            setBrandId(matchedB.id);
            if (s.model) {
              const matchedM = matchedB.models?.find((m: any) => m.name.toLowerCase() === s.model.toLowerCase());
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandId || !modelId || !priceUsd || !year || !mileage) {
      setError('Будь ласка, заповніть обовʼязкові поля (марка, модель, рік, ціна, пробіг).');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const photosPayload = photoUrls.map((url, idx) => ({
        url,
        isMain: idx === mainPhotoIdx,
        order: idx,
      }));

      const res = await api.adminUpdateListing(id, {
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
        status,
        photos: photosPayload,
        videos: videoUrls,
      });

      if (res.success) {
        setSuccessMsg('Зміни успішно збережено!');
      }
    } catch (err: any) {
      setError(err.message || 'Помилка збереження змін.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-xs text-[#8491A5]">
        Завантаження автомобіля #{id}...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            onClick={() => router.push('/admin/listings')}
            className="inline-flex items-center gap-1.5 text-xs text-[#8491A5] hover:text-white transition-colors mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>До списку автомобілів</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Редагування автомобіля: {title}
          </h1>
          <p className="text-xs text-[#8491A5]">
            Завантажуйте власні фото з пристрою, змінюйте характеристики та оновлюйте ціну
          </p>
        </div>

        <Link
          href={`/cars/${id}`}
          target="_blank"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/10"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Переглянути на сайті</span>
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
          <Link
            href={`/cars/${id}`}
            target="_blank"
            className="underline text-white hover:text-emerald-300 ml-4 inline-flex items-center gap-1"
          >
            <span>Відкрити на сайті</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="bg-[#151E2E] p-8 rounded-3xl border border-white/5 space-y-8">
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
            2. Вартість, пробіг та статус
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Ціна USD ($) *</label>
              <input
                type="number"
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Пробіг (км) *</label>
              <input
                type="number"
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Статус на сайті *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              >
                <option value="PUBLISHED">PUBLISHED (Опубліковано)</option>
                <option value="DRAFT">DRAFT (Чернетка)</option>
                <option value="HIDDEN">HIDDEN (Приховано)</option>
                <option value="SOLD">SOLD (Продано)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Block 3: Location & VIN */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
            3. Локація та VIN
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Місто *</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Область</label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#8491A5]">VIN-код</label>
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
            className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3.5 text-xs text-white leading-relaxed"
          />
        </div>

        {/* Block 5: Photos */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
            5. Фотографії автомобіля
          </h3>

          {/* Upload from Computer */}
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
              onClick={handleAddPhotoUrl}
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
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold shadow-lg shadow-[#246BFD]/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{isSubmitting ? 'Зберігаємо...' : 'Зберегти зміни'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
