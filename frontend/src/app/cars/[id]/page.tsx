'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Heart,
  Scale,
  Share2,
  Flag,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Calendar,
  Gauge,
  Fuel,
  Cog,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Phone,
  Send,
  MessageCircle,
  MessageSquare,
  Copy,
  Check,
  Video,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useComparison } from '@/context/ComparisonContext';
import { VehicleCard } from '@/components/cards/VehicleCard';

export default function CarDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { user, openAuthModal } = useAuth();
  const { toggleCompare, isInCompare } = useComparison();

  const [car, setCar] = useState<any>(null);
  const [contacts, setContacts] = useState<any>({
    phone: '+380 67 111 22 33',
    whatsapp: 'https://wa.me/380671112233',
    viber: 'viber://chat?number=%2B380671112233',
    telegram: 'https://t.me/godcar_ua',
    instagram: 'https://instagram.com/godcar.ua',
  });
  const [isLoading, setIsLoading] = useState(true);

  // Gallery
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(1);

  // Likes & Favorites
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);

  // VIN Check
  const [vinLoading, setVinLoading] = useState(false);
  const [vinResult, setVinResult] = useState<any>(null);

  // Share popover
  const [copiedLink, setCopiedLink] = useState(false);

  // Report modal
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('WRONG_INFO');
  const [reportComment, setReportComment] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const [carRes, contactsRes] = await Promise.all([
          api.getListing(id),
          api.getContactSettings(),
        ]);

        if (carRes.success && carRes.listing) {
          setCar(carRes.listing);
          setIsLiked(carRes.listing.isLiked);
          setLikesCount(carRes.listing.likesCount);
          setIsFavorite(carRes.listing.isFavorite);
        }
        if (contactsRes.success && contactsRes.settings) {
          setContacts(contactsRes.settings);
        }
      } catch (err) {
        console.error('Error loading car details:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [id]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 space-y-6">
        <div className="h-10 bg-white rounded-2xl w-1/3 animate-pulse" />
        <div className="h-[500px] bg-white rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="max-w-2xl mx-auto my-20 p-8 bg-white rounded-3xl text-center space-y-4 shadow-sm">
        <h2 className="text-2xl font-bold">Оголошення не знайдено</h2>
        <p className="text-sm text-slate-500">Можливо, автомобіль уже продано або оголошення було приховано.</p>
        <Link href="/cars" className="inline-block px-6 py-3 bg-[#246BFD] text-white rounded-xl text-sm font-bold">
          Перейти до каталогу
        </Link>
      </div>
    );
  }

  const photos = car.photos?.length ? car.photos.map((p: any) => p.url) : [
    'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1200',
  ];

  const handleLike = async () => {
    if (!user) {
      openAuthModal();
      return;
    }
    try {
      const res = await api.toggleLike(car.id);
      if (res.success) {
        setIsLiked(res.isLiked);
        setLikesCount(res.count);
      }
    } catch (e) {}
  };

  const handleFavorite = async () => {
    if (!user) {
      openAuthModal();
      return;
    }
    try {
      const res = await api.toggleFavorite(car.id);
      if (res.success) setIsFavorite(res.isFavorite);
    } catch (e) {}
  };

  const handleCheckVin = async () => {
    setVinLoading(true);
    try {
      const res = await api.checkVin(car.vin);
      setVinResult(res);
    } catch (err: any) {
      setVinResult({ available: false, message: err.message });
    } finally {
      setVinLoading(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    api.trackShare(car.id).catch(() => {});
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleContactClick = (method: string) => {
    api.trackContactClick(car.id).catch(() => {});
  };

  const handleStartChat = async () => {
    if (!user) {
      openAuthModal();
      return;
    }
    try {
      const conv = await api.createConversation({
        listingId: car.id,
        subject: `Питання щодо ${car.title}`,
      });
      if (conv.success) {
        router.push(`/messages?convId=${conv.conversation.id}`);
      }
    } catch (e) {
      router.push('/messages');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminCreateReport({
        listingId: car.id,
        reason: reportReason,
        comment: reportComment,
        userId: user?.id,
      });
      setReportSuccess(true);
      setTimeout(() => {
        setIsReportOpen(false);
        setReportSuccess(false);
        setReportComment('');
      }, 2000);
    } catch (e) {}
  };

  const compared = isInCompare(car.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Top Breadcrumb & Action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/cars"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#246BFD] transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Назад до каталогу</span>
        </Link>

        <div className="flex items-center gap-2">
          {/* Compare */}
          <button
            onClick={() => toggleCompare(car)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
              compared
                ? 'bg-[#246BFD] text-white border-[#246BFD]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>{compared ? 'У порівнянні' : 'Порівняти'}</span>
          </button>

          {/* Favorite */}
          <button
            onClick={handleFavorite}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
              isFavorite
                ? 'bg-rose-500 text-white border-rose-500'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            <span>Обране</span>
          </button>

          {/* Like */}
          <button
            onClick={handleLike}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
              isLiked
                ? 'bg-rose-50 text-rose-600 border-rose-200'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current text-rose-500' : 'text-slate-400'}`} />
            <span>{likesCount}</span>
          </button>

          {/* Share */}
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-xs font-bold text-slate-700 transition-all"
            title="Скопіювати посилання"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
            <span>{copiedLink ? 'Скопійовано!' : 'Поділитися'}</span>
          </button>

          {/* Report */}
          <button
            onClick={() => setIsReportOpen(true)}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:border-rose-200 text-slate-400 hover:text-rose-500 transition-colors"
            title="Поскаржитися на оголошення"
          >
            <Flag className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Details Grid: Left 2 cols (Gallery + Specs), Right 1 col (Sticky Contact Hub) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* LEFT COLUMN: Gallery & Specs */}
        <div className="lg:col-span-2 space-y-8">
          {/* Header details */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-premium space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#080D18] text-white text-xs font-bold px-3 py-1 rounded-lg">
                {car.year} рік
              </span>
              <span className="bg-blue-50 text-[#246BFD] text-xs font-bold px-3 py-1 rounded-lg">
                {car.bodyType}
              </span>
              {car.vinVerified && (
                <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Перевірений VIN
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#080D18]">{car.title}</h1>

            <div className="flex flex-wrap items-baseline gap-4 pt-1">
              <span className="text-3xl sm:text-4xl font-black text-[#246BFD]">
                ${car.priceUsd.toLocaleString()}
              </span>
              <span className="text-base font-semibold text-slate-500">
                ≈ {car.priceUah.toLocaleString()} грн
              </span>
            </div>
          </div>

          {/* Photo Gallery with Lightbox */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-premium space-y-3">
            <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-slate-950 group">
              <img
                src={photos[activePhotoIdx]}
                alt={car.title}
                className="w-full h-full object-cover cursor-pointer"
                onClick={() => setIsFullscreen(true)}
              />

              {/* Prev / Next controls */}
              {photos.length > 1 && (
                <>
                  <button
                    onClick={() => setActivePhotoIdx((prev) => (prev > 0 ? prev - 1 : photos.length - 1))}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-sm transition-all"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setActivePhotoIdx((prev) => (prev < photos.length - 1 ? prev + 1 : 0))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-sm transition-all"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Fullscreen Button */}
              <button
                onClick={() => setIsFullscreen(true)}
                className="absolute right-3 bottom-3 p-2 rounded-xl bg-black/60 hover:bg-black/90 text-white backdrop-blur-sm transition-all"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>

            {/* Thumbnail Navigation */}
            {photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {photos.map((url: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`relative w-20 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                      idx === activePhotoIdx ? 'border-[#246BFD] scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Specifications Table */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-6">
            <h2 className="text-xl font-bold text-[#080D18]">Технічні характеристики</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Марка та модель</span>
                <span className="font-bold text-[#080D18]">{car.brand.name} {car.model.name}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Рік випуску</span>
                <span className="font-bold text-[#080D18]">{car.year}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Пробіг</span>
                <span className="font-bold text-[#080D18]">{car.mileage.toLocaleString()} км</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Двигун</span>
                <span className="font-bold text-[#080D18]">{car.engineVolume} л ({car.enginePower ? `${car.enginePower} к.с.` : '—'})</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Тип пального</span>
                <span className="font-bold text-[#080D18]">{car.fuelType}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Коробка передач</span>
                <span className="font-bold text-[#080D18]">{car.gearbox}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Привід</span>
                <span className="font-bold text-[#080D18]">{car.driveType}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Колір</span>
                <span className="font-bold text-[#080D18]">{car.color}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Місто</span>
                <span className="font-bold text-[#080D18]">{car.city}, {car.region}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Статус</span>
                <span className="font-bold text-emerald-600">В наявності</span>
              </div>
            </div>
          </div>

          {/* VIN Check Block (Sections 35, 36) */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#080D18] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#246BFD]" />
                  <span>Перевірка VIN-коду</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Офіційний ідентифікаційний номер кузова</p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="font-mono font-bold text-base tracking-widest text-[#080D18]">
                {car.vin || 'VIN не вказано'}
              </span>
              <button
                onClick={handleCheckVin}
                disabled={vinLoading || !car.vin}
                className="px-4 py-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold rounded-xl shadow-md transition-all disabled:opacity-50"
              >
                {vinLoading ? 'Перевіряємо...' : 'Перевірити VIN'}
              </button>
            </div>

            {vinResult && (
              <div className={`p-4 rounded-2xl text-xs flex items-start gap-3 border ${
                vinResult.available
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}>
                {vinResult.available ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                )}
                <div>
                  <div className="font-bold">{vinResult.message || 'Результат перевірки:'}</div>
                  {vinResult.report && (
                    <pre className="mt-2 text-[10px] overflow-x-auto">{JSON.stringify(vinResult.report, null, 2)}</pre>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
            <h2 className="text-xl font-bold text-[#080D18]">Опис автомобіля</h2>
            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line font-normal">
              {car.description}
            </div>
          </div>

          {/* Video Review Block (if videos exist) */}
          {car.videos && car.videos.length > 0 && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
              <h2 className="text-xl font-bold text-[#080D18] flex items-center gap-2">
                <Video className="w-5 h-5 text-[#246BFD]" />
                <span>Відеоогляд автомобіля</span>
              </h2>
              <div className="space-y-4">
                {car.videos.map((vid: any, vIdx: number) => {
                  const vUrl = typeof vid === 'string' ? vid : vid.url;
                  const ytMatch = vUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
                  const vimeoMatch = vUrl.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|)(\d+)(?:$|\/|\?)/);

                  if (ytMatch && ytMatch[1]) {
                    return (
                      <div key={vIdx} className="relative aspect-video rounded-2xl overflow-hidden bg-black shadow-md">
                        <iframe
                          src={`https://www.youtube.com/embed/${ytMatch[1]}`}
                          title="Відеоогляд авто"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      </div>
                    );
                  }

                  if (vimeoMatch && (vimeoMatch[3] || vimeoMatch[1])) {
                    const vimeoId = vimeoMatch[3] || vimeoMatch[1];
                    return (
                      <div key={vIdx} className="relative aspect-video rounded-2xl overflow-hidden bg-black shadow-md">
                        <iframe
                          src={`https://player.vimeo.com/video/${vimeoId}`}
                          title="Відеоогляд авто"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      </div>
                    );
                  }

                  const isLocal = vUrl.startsWith('/uploads/');
                  const fullUrl = isLocal ? `http://localhost:4000${vUrl}` : vUrl;

                  return (
                    <div key={vIdx} className="relative rounded-2xl overflow-hidden bg-black shadow-md">
                      <video
                        src={fullUrl}
                        controls
                        className="w-full rounded-2xl max-h-[500px]"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Sticky Contact Hub (Section 37) */}
        <aside className="lg:col-span-1 bg-[#080D18] text-white p-6 sm:p-8 rounded-3xl border border-white/10 shadow-2xl sticky top-28 space-y-6">
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-[#246BFD] uppercase tracking-wider">
              Менеджер GodCar на звʼязку
            </span>
            <h3 className="text-xl font-bold">Зацікавив автомобіль?</h3>
            <p className="text-xs text-[#8491A5] leading-relaxed">
              Звʼяжіться з нашою командою для запису на тест-драйв, огляду на СТО або бронювання.
            </p>
          </div>

          {/* Direct Contact Buttons */}
          <div className="space-y-2.5">
            {/* Phone */}
            <a
              href={`tel:${contacts.phone.replace(/\s+/g, '')}`}
              onClick={() => handleContactClick('phone')}
              className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white font-semibold text-sm transition-all"
            >
              <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="truncate">
                <div className="text-[10px] text-[#8491A5]">Подзвонити напряму</div>
                <div className="text-xs">{contacts.phone}</div>
              </div>
            </a>

            {/* Telegram */}
            <a
              href={contacts.telegram}
              target="_blank"
              rel="noreferrer"
              onClick={() => handleContactClick('telegram')}
              className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white font-semibold text-sm transition-all"
            >
              <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                <Send className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] text-[#8491A5]">Написати в месенджер</div>
                <div className="text-xs">Telegram</div>
              </div>
            </a>

            {/* WhatsApp */}
            <a
              href={contacts.whatsapp}
              target="_blank"
              rel="noreferrer"
              onClick={() => handleContactClick('whatsapp')}
              className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white font-semibold text-sm transition-all"
            >
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] text-[#8491A5]">Написати в месенджер</div>
                <div className="text-xs">WhatsApp</div>
              </div>
            </a>

            {/* Viber */}
            <a
              href={contacts.viber}
              target="_blank"
              rel="noreferrer"
              onClick={() => handleContactClick('viber')}
              className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white font-semibold text-sm transition-all"
            >
              <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] text-[#8491A5]">Написати в месенджер</div>
                <div className="text-xs">Viber</div>
              </div>
            </a>
          </div>

          {/* Internal Live Chat Button */}
          <div className="pt-2">
            <button
              onClick={handleStartChat}
              className="w-full flex items-center justify-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white py-3.5 rounded-2xl font-bold text-sm shadow-lg shadow-[#246BFD]/30 transition-all transform hover:-translate-y-0.5"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Написати в чаті GodCar</span>
            </button>
          </div>
        </aside>
      </div>

      {/* SIMILAR CARS SECTION (Section 47) */}
      {car.similarCars && car.similarCars.length > 0 && (
        <section className="pt-8 border-t border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-black text-[#080D18]">Схожі пропозиції</h2>
              <p className="text-xs text-slate-500">Автомобілі цього ж класу або бренду</p>
            </div>
            <Link href="/cars" className="text-xs font-bold text-[#246BFD] hover:underline">
              Дивитися всі
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {car.similarCars.map((s: any) => (
              <VehicleCard key={s.id} car={s} />
            ))}
          </div>
        </section>
      )}

      {/* FULLSCREEN LIGHTBOX */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between text-white pb-4">
            <span className="text-sm font-semibold">{car.title} ({activePhotoIdx + 1}/{photos.length})</span>
            
            {/* Zoom Controls Bar */}
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
              <button
                type="button"
                onClick={() => setLightboxZoom((z) => Math.max(0.6, z - 0.25))}
                className="p-1 hover:text-[#246BFD] transition-colors"
                title="Віддалити"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono font-bold w-12 text-center">
                {Math.round(lightboxZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setLightboxZoom((z) => Math.min(3.0, z + 0.25))}
                className="p-1 hover:text-[#246BFD] transition-colors"
                title="Зблизити"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              {lightboxZoom !== 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxZoom(1)}
                  className="p-1 text-[#8491A5] hover:text-white transition-colors"
                  title="Скинути масштаб"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              onClick={() => {
                setIsFullscreen(false);
                setLightboxZoom(1);
              }}
              className="p-2 rounded-full hover:bg-white/10"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center overflow-hidden">
            <div
              style={{
                transform: `scale(${lightboxZoom})`,
                transition: 'transform 0.15s ease-out',
              }}
              className="max-h-full max-w-full flex items-center justify-center select-none"
            >
              <img
                src={photos[activePhotoIdx]}
                alt=""
                className="max-h-[82vh] max-w-full object-contain cursor-zoom-in"
                onClick={() => setLightboxZoom((z) => (z >= 2 ? 1 : z + 0.5))}
              />
            </div>

            {photos.length > 1 && (
              <>
                <button
                  onClick={() => {
                    setActivePhotoIdx((p) => (p > 0 ? p - 1 : photos.length - 1));
                    setLightboxZoom(1);
                  }}
                  className="absolute left-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white z-10"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  onClick={() => {
                    setActivePhotoIdx((p) => (p < photos.length - 1 ? p + 1 : 0));
                    setLightboxZoom(1);
                  }}
                  className="absolute right-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white z-10"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* REPORT MODAL (Section 48) */}
      {isReportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#151E2E] border border-white/10 rounded-3xl w-full max-w-md p-6 text-white shadow-2xl relative">
            <button onClick={() => setIsReportOpen(false)} className="absolute right-5 top-5 p-1 text-[#8491A5]">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold mb-4">Поскаржитися на оголошення</h3>

            {reportSuccess ? (
              <div className="text-center py-6 text-emerald-400 text-sm font-semibold">
                Дякуємо! Скаргу прийнято на розгляд адміністратора.
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#8491A5] mb-1">Причина скарги</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full bg-[#080D18] border border-white/10 rounded-xl p-2.5 text-xs text-white"
                  >
                    <option value="WRONG_INFO">Неправильна інформація</option>
                    <option value="SUSPICIOUS">Підозріле оголошення</option>
                    <option value="WRONG_PRICE">Невірна ціна</option>
                    <option value="WRONG_PHOTOS">Неправильні фотографії</option>
                    <option value="ALREADY_SOLD">Автомобіль вже проданий</option>
                    <option value="OTHER">Інше</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#8491A5] mb-1">Коментар</label>
                  <textarea
                    rows={3}
                    required
                    value={reportComment}
                    onChange={(e) => setReportComment(e.target.value)}
                    placeholder="Опишіть проблему детальніше..."
                    className="w-full bg-[#080D18] border border-white/10 rounded-xl p-2.5 text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition-all"
                >
                  Надіслати скаргу
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
