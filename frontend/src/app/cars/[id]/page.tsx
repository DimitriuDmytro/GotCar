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
  Flame,
  Zap,
  Star,
  Sparkles,
  Lock,
  XCircle,
  Clock,
  TrendingDown,
  Eye,
  BadgeCheck,
  Trash2,
  Edit,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useComparison } from '@/context/ComparisonContext';
import { useFavorites } from '@/context/FavoritesContext';
import { VehicleCard } from '@/components/cards/VehicleCard';
import { formatVehicleTitle } from '@/components/common/VehicleTitle';
import { CAR_FEATURE_CATEGORIES } from '@/lib/carOptions';
import { InstagramIcon } from '@/components/common/Icons';
import { Watermark } from '@/components/common/Watermark';
import { MarketPriceWidget } from '@/components/admin/MarketPriceWidget';

function formatViewsText(n: number | string | undefined | null) {
  const num = Number(n) || 0;
  const mod10 = num % 10;
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 19) return `${num} переглядів`;
  if (mod10 === 1) return `${num} перегляд`;
  if (mod10 >= 2 && mod10 <= 4) return `${num} перегляди`;
  return `${num} переглядів`;
}

export default function CarDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = (params?.id as string) || '';
  const { user, openAuthModal } = useAuth();
  const { toggleCompare, isInCompare } = useComparison();
  const { isFavorite: checkFavorite, toggleFavorite } = useFavorites();

  const [car, setCar] = useState<any>(null);
  const [contacts, setContacts] = useState<any>({
    phone: '+380 99 491 42 88',
    whatsapp: 'https://wa.me/380994914288',
    viber: 'viber://chat?number=%2B380994914288',
    telegram: 'https://t.me/gotcarmanager',
    instagram: 'https://www.instagram.com/gotcar.official',
    threads: 'https://www.threads.net/@gotcar.official',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isVerifyingVin, setIsVerifyingVin] = useState(false);

  // Gallery
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const rawPhotosCount = car?.photos?.length || 1;

  const goPrevPhoto = React.useCallback(() => {
    setActivePhotoIdx((prev) => (prev > 0 ? prev - 1 : Math.max(0, rawPhotosCount - 1)));
    setLightboxZoom(1);
  }, [rawPhotosCount]);

  const goNextPhoto = React.useCallback(() => {
    setActivePhotoIdx((prev) => (prev < rawPhotosCount - 1 ? prev + 1 : 0));
    setLightboxZoom(1);
  }, [rawPhotosCount]);

  // Keyboard navigation (ArrowLeft / ArrowRight / Escape) & body scroll lock in fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrevPhoto();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNextPhoto();
      } else if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        setIsFullscreen(false);
        setLightboxZoom(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goPrevPhoto, goNextPhoto, isFullscreen]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (lightboxZoom > 1) return;
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null || lightboxZoom > 1) return;
    const diffX = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(diffX) > 40) {
      if (diffX < 0) {
        goNextPhoto();
      } else {
        goPrevPhoto();
      }
    }
    setTouchStartX(null);
  };

  const isFavorite = id ? checkFavorite(car?.id || id) : false;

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

  // Flash sale countdown timer state
  const [countdown, setCountdown] = useState({
    days: 2,
    hours: 14,
    minutes: 42,
    seconds: 29,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        if (prev.days > 0) return { ...prev, days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 };
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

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
          if (typeof document !== 'undefined') {
            document.title = `${formatVehicleTitle(carRes.listing, { includeYear: true })} — $${carRes.listing.priceUsd?.toLocaleString() || ''} | GotCar`;
          }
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
        <p className="text-sm text-slate-500">
          Можливо, автомобіль уже продано або оголошення було приховано.
        </p>
        <Link
          href="/cars"
          className="inline-block px-6 py-3 bg-[#246BFD] text-white rounded-xl text-sm font-bold"
        >
          Перейти до каталогу
        </Link>
      </div>
    );
  }

  const isSold = car.status === 'SOLD';
  const isReserved = car.status === 'RESERVED';
  const isHidden = car.status === 'HIDDEN';
  const hasDiscount = Boolean(car.oldPriceUsd && car.oldPriceUsd > car.priceUsd);
  const discountUsd = hasDiscount && car.oldPriceUsd ? car.oldPriceUsd - car.priceUsd : 0;
  const discountPercent =
    hasDiscount && car.oldPriceUsd ? Math.round((discountUsd / car.oldPriceUsd) * 100) : 0;

  const photos: string[] = car.photos?.length
    ? car.photos.map((p: any) => (typeof p === 'string' ? p : p?.url)).filter((u: any): u is string => Boolean(u))
    : [];
  if (photos.length === 0) {
    photos.push('https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1200');
  }
  const currentPhoto = photos[activePhotoIdx] || photos[0] || 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1200';

  const handleFavorite = async () => {
    if (car) {
      await toggleFavorite(car);
    }
  };

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleCheckVin = async () => {
    if (!car?.vin) return;
    setVinLoading(true);
    try {
      const res = await api.checkVin(car.vin, {
        brand: car.brand?.name,
        model: car.model?.name,
        year: car.year,
      });
      if (res.success) {
        setVinResult(res);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setVinLoading(false);
    }
  };

  const handleContactClick = (channel: string) => {
    api.trackContactClick(car.id).catch(() => {});
  };

  const handleStartChat = async () => {
    if (!user) {
      openAuthModal();
      return;
    }
    try {
      const conv = await api.createConversation({ listingId: car.id });
      if (conv.success && conv.conversation) {
        if (user.role === 'ADMIN') {
          router.push(`/admin/messages?convId=${conv.conversation.id}`);
        } else {
          router.push(`/messages?convId=${conv.conversation.id}`);
        }
      } else {
        router.push(user.role === 'ADMIN' ? '/admin/messages' : '/messages');
      }
    } catch (e) {
      router.push(user.role === 'ADMIN' ? '/admin/messages' : '/messages');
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

  const handleToggleVinVerify = async () => {
    if (!car) return;
    const targetStatus = !car.vinVerified;
    try {
      setIsVerifyingVin(true);
      const res = await api.adminUpdateListing(car.id, { vinVerified: targetStatus });
      if (res.success) {
        setCar((prev: any) => prev ? { ...prev, vinVerified: targetStatus } : prev);
      } else {
        alert(res.message || 'Не вдалося змінити статус верифікації VIN.');
      }
    } catch (e: any) {
      alert(e.message || 'Помилка оновлення верифікації VIN');
    } finally {
      setIsVerifyingVin(false);
    }
  };

  const handleDeleteListing = async () => {
    if (!car) return;
    const confirmed = window.confirm(
      `Ви впевнені, що хочете повністю та остаточно видалити це оголошення "${formatVehicleTitle(car)}"?\n\nЦю дію неможливо скасувати.`
    );
    if (!confirmed) return;

    try {
      setIsDeleting(true);
      const res = await api.adminDeleteListing(car.id);
      if (res.success) {
        alert('Оголошення успішно видалено.');
        router.push('/cars');
      } else {
        alert(res.message || 'Помилка видалення оголошення');
      }
    } catch (e: any) {
      alert(e.message || 'Помилка видалення оголошення');
    } finally {
      setIsDeleting(false);
    }
  };

  const compared = car?.id ? isInCompare(car.id) : false;

  // Render badge helper
  const renderMarketingBadge = () => {
    if (car.badge === 'HOT_DEAL' || car.isHot) {
      return (
        <span className="bg-gradient-to-r from-rose-600 to-amber-500 text-white text-xs font-black px-3 py-1 rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 fill-current text-amber-200" />
          Гаряча пропозиція
        </span>
      );
    }
    if (car.badge === 'TOP_PRICE') {
      return (
        <span className="bg-emerald-600 text-white text-xs font-black px-3 py-1 rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 fill-current" />
          Найкраща ціна на ринку
        </span>
      );
    }
    if (car.badge === 'EXCLUSIVE') {
      return (
        <span className="bg-purple-600 text-white text-xs font-black px-3 py-1 rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5 fill-current text-yellow-300" />
          Ексклюзивний автомобіль
        </span>
      );
    }
    if (car.badge === 'MINT_CONDITION') {
      return (
        <span className="bg-blue-600 text-white text-xs font-black px-3 py-1 rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          Ідеальний стан
        </span>
      );
    }
    if (car.badge === 'FRESH_IMPORT') {
      return (
        <span className="bg-cyan-600 text-white text-xs font-black px-3 py-1 rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1.5">
          🚗 Свіжопригнане з Європи/США
        </span>
      );
    }
    if (car.badge === 'URGENT') {
      return (
        <span className="bg-rose-700 text-white text-xs font-black px-3 py-1 rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1.5">
          <TrendingDown className="w-3.5 h-3.5" />
          Терміновий продаж
        </span>
      );
    }
    return null;
  };

  const brandStr = car ? (typeof car.brand === 'object' && car.brand?.name ? car.brand.name : String(car.brand || '')) : '';
  const modelStr = car ? (typeof car.model === 'object' && car.model?.name ? car.model.name : String(car.model || '')) : '';

  const vehicleSchema = car
    ? {
        '@context': 'https://schema.org',
        '@type': 'Car',
        name: formatVehicleTitle(car, { includeYear: true }),
        brand: {
          '@type': 'Brand',
          name: brandStr,
        },
        model: modelStr,
        vehicleModelDate: String(car.year || ''),
        mileageFromOdometer: {
          '@type': 'QuantitativeValue',
          value: car.mileage || 0,
          unitCode: 'KMT',
        },
        fuelType: car.fuelType || '',
        vehicleTransmission: car.gearbox || '',
        driveWheelConfiguration: car.driveType || '',
        bodyType: car.bodyType || '',
        color: car.color || '',
        itemCondition: 'https://schema.org/UsedCondition',
        offers: {
          '@type': 'Offer',
          price: car.priceUsd || 0,
          priceCurrency: 'USD',
          availability:
            car.status === 'PUBLISHED'
              ? 'https://schema.org/InStock'
              : 'https://schema.org/SoldOut',
          url: `https://gotcar.com.ua/cars/${car.id}`,
        },
        image: car.photos?.map((p: any) => (typeof p === 'string' ? p : p?.url)).filter((u: any): u is string => Boolean(u)) || [],
        description:
          car.description ||
          `${formatVehicleTitle(car, { includeYear: true })} в наявності на GotCar. Повна перевірка історії, підтверджений пробіг.`,
      }
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-28 sm:py-8 space-y-8">
      {vehicleSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(vehicleSchema) }}
        />
      )}

      {/* Admin Action Bar (if logged in as ADMIN) */}
      {user?.role === 'ADMIN' && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            <span className="text-xs font-bold text-amber-900">Режим адміністратора GotCar</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleToggleVinVerify}
              disabled={isVerifyingVin}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm disabled:opacity-50 ${
                car.vinVerified
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                  : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/30'
              }`}
              title={
                car.vinVerified
                  ? 'VIN-код вже офіційно підтверджено (натисніть, щоб скасувати)'
                  : 'Офіційно підтвердити та верифікувати VIN-код цього автомобіля'
              }
            >
              {car.vinVerified ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isVerifyingVin ? 'Оновлюємо...' : 'VIN підтверджено ✓'}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{isVerifyingVin ? 'Підтверджуємо...' : 'Підтвердити VIN код'}</span>
                </>
              )}
            </button>
            <Link
              href={`/admin/listings/${car.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-sm"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Редагувати в адмінці</span>
            </Link>
            <button
              onClick={handleDeleteListing}
              disabled={isDeleting}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-sm shadow-rose-600/20 disabled:opacity-50"
              title="Повністю та безповоротно видалити оголошення"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isDeleting ? 'Видаляємо...' : 'Повністю видалити оголошення'}</span>
            </button>
          </div>
        </div>
      )}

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
            <span>{isFavorite ? 'В обраному' : 'В обране'}</span>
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

      {/* STATUS SPECIAL BANNERS */}
      {/* 1. Sold Banner */}
      {isSold && (
        <div className="p-5 rounded-3xl bg-rose-50 border-2 border-rose-200 text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center font-black text-xl shadow-md shadow-rose-600/30 shrink-0">
              <XCircle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-rose-600 text-white font-black text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-md">
                  В архіві GotCar
                </span>
                <h3 className="font-black text-base text-rose-950">
                  Цей автомобіль уже успішно продано!
                </h3>
              </div>
              <p className="text-xs text-rose-700 mt-1">
                Оголошення збережено для перегляду характеристик. Наші менеджери можуть знайти та доставити ідентичне авто спеціально для вас!
              </p>
            </div>
          </div>
          <a
            href={contacts?.phone ? `tel:${String(contacts.phone).replace(/\s+/g, '')}` : '#'}
            className="px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shrink-0 text-center shadow-lg shadow-rose-600/20 transition-all"
          >
            Замовити підбір схожого авто
          </a>
        </div>
      )}

      {/* 2. Reserved Banner */}
      {isReserved && (
        <div className="p-5 rounded-3xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-xl shadow-md shadow-amber-500/30 shrink-0">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-amber-500 text-slate-950 font-black text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-md">
                  Завдаток внесено
                </span>
                <h3 className="font-black text-base text-amber-950">
                  Автомобіль заброньовано покупцем!
                </h3>
              </div>
              <p className="text-xs text-amber-800 mt-1">
                Угода на стадії оформлення. Якщо ви зацікавлені, залиште заявку в резервну чергу або зв'яжіться для термінового підбору схожого авто.
              </p>
            </div>
          </div>
          <a
            href={contacts?.phone ? `tel:${String(contacts.phone).replace(/\s+/g, '')}` : '#'}
            className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shrink-0 text-center shadow-lg shadow-amber-500/20 transition-all"
          >
            Стати в чергу / Підбір
          </a>
        </div>
      )}

      {/* 3. Hidden Banner (for Admin) */}
      {isHidden && (
        <div className="p-4 rounded-2xl bg-[#080D18] text-amber-300 border border-amber-500/30 flex items-center gap-3 text-xs font-bold">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            РЕЖИМ АДМІНІСТРАТОРА: Це оголошення має статус <strong>HIDDEN (Приховано)</strong> і не відображається публічним відвідувачам каталогу.
          </span>
        </div>
      )}

      {/* 4. Flash Sale / Discount Countdown Banner */}
      {hasDiscount && !isSold && (
        <div className="p-5 rounded-3xl bg-gradient-to-r from-rose-600 via-rose-500 to-amber-500 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl shadow-rose-500/20">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/20 shadow-inner">
              <Flame className="w-7 h-7 text-yellow-300 animate-pulse" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-white text-rose-600 text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-lg shadow-sm">
                  Знижка прямо зараз: -${(discountUsd || 0).toLocaleString()} (-{discountPercent}%)
                </span>
                <span className="text-xs font-bold text-yellow-200">Гаряча ціна на авто</span>
              </div>
              <p className="text-xs text-white/90 mt-1 font-medium">
                Фіксуйте акційну вартість! Пропозиція діє обмежений час або до першого внесеного завдатку.
              </p>
            </div>
          </div>

          {/* Live Countdown Display */}
          <div className="flex items-center gap-3 bg-black/35 backdrop-blur-md px-5 py-2.5 rounded-2xl border border-white/20 font-mono text-center shrink-0">
            <Clock className="w-4 h-4 text-yellow-300 shrink-0" />
            <div className="text-left font-sans mr-2">
              <div className="text-[10px] text-white/70 uppercase">До кінця акції</div>
              <div className="text-xs font-bold text-white">Встигніть забронювати</div>
            </div>
            <div className="flex items-center gap-1.5 text-yellow-300 font-bold text-sm">
              <span className="bg-black/40 px-2 py-1 rounded-md">{String(countdown.days).padStart(2, '0')}д</span>
              <span>:</span>
              <span className="bg-black/40 px-2 py-1 rounded-md">{String(countdown.hours).padStart(2, '0')}г</span>
              <span>:</span>
              <span className="bg-black/40 px-2 py-1 rounded-md">{String(countdown.minutes).padStart(2, '0')}хв</span>
              <span>:</span>
              <span className="bg-black/40 px-2 py-1 rounded-md text-amber-200">{String(countdown.seconds).padStart(2, '0')}с</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Details Grid: Left 2 cols (Gallery + Specs), Right 1 col (Sticky Contact Hub) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* LEFT COLUMN: Gallery & Specs */}
        <div className="lg:col-span-2 space-y-8">
          {/* Header Card with Pricing, Badges, and Live Viewers */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
            {/* Top Row Badges */}
            <div className="flex flex-wrap items-center gap-2">
              {renderMarketingBadge()}

              {isSold && (
                <span className="bg-red-600 text-white text-xs font-black italic px-3.5 py-1 rounded uppercase tracking-widest border border-white/30 shadow-md">
                  ПРОДАНО
                </span>
              )}

              {isReserved && (
                <span className="bg-amber-500 text-slate-950 text-xs font-black px-3 py-1 rounded-lg uppercase tracking-wider flex items-center gap-1 shadow-sm">
                  <Lock className="w-3.5 h-3.5" />
                  ЗАБРОНЬОВАНО
                </span>
              )}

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

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#080D18] leading-tight">
              {formatVehicleTitle(car)}
            </h1>

            {/* Price & Discount Display */}
            <div className="flex flex-wrap items-baseline gap-4 pt-1">
              <span
                className={`text-3xl sm:text-4xl font-black ${
                  isSold ? 'text-slate-400 line-through' : 'text-[#246BFD]'
                }`}
              >
                ${car.priceUsd ? car.priceUsd.toLocaleString() : 0}
              </span>

              {hasDiscount && !isSold && car.oldPriceUsd && (
                <div className="flex items-center gap-2">
                  <span className="text-xl sm:text-2xl font-bold text-slate-400 line-through">
                    ${car.oldPriceUsd ? car.oldPriceUsd.toLocaleString() : ''}
                  </span>
                  <span className="bg-rose-100 text-rose-700 font-black text-xs px-2.5 py-1 rounded-lg">
                    Економія -${discountUsd ? discountUsd.toLocaleString() : 0} (-{discountPercent}%)
                  </span>
                </div>
              )}

              <span className="text-base font-semibold text-slate-500">
                ≈ {car.priceUah ? car.priceUah.toLocaleString() : 0} грн
              </span>
            </div>

            {/* Admin-Only Market Price Analysis (AUTO.RIA) */}
            {user?.role === 'ADMIN' && (
              <div className="pt-2">
                <MarketPriceWidget
                  brand={brandStr}
                  model={modelStr}
                  year={car.year}
                  priceUsd={car.priceUsd}
                  fuelType={car.fuelType}
                  theme="light"
                />
              </div>
            )}

            {/* SOCIAL PROOF & LIVE VIEWERS BAR */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                {/* Live Viewers Indicator (only if booster is enabled and has viewers) */}
                {car.viewersNow ? (
                  <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-xl border border-emerald-200">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                    <span>
                      Зараз на сайті переглядають:{' '}
                      <strong className="font-black text-emerald-950">{car.viewersNow} людей</strong>
                    </span>
                  </div>
                ) : null}

                {car.viewsCount !== null && car.viewsCount !== undefined && (
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                    <Eye className="w-4 h-4 text-[#246BFD]" />
                    <span>{formatViewsText(car.viewsCount)}</span>
                  </div>
                )}
              </div>

              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <BadgeCheck className="w-3.5 h-3.5 text-[#246BFD]" />
                Офіційно перевірено GotCar
              </span>
            </div>
          </div>

          {/* Photo Gallery with Lightbox */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-premium space-y-3">
            <div
              className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-slate-950 group select-none"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <img
                src={currentPhoto}
                alt={formatVehicleTitle(car)}
                className={`w-full h-full object-cover cursor-pointer ${
                  isSold ? 'grayscale-[35%]' : ''
                }`}
                onClick={() => setIsFullscreen(true)}
              />

              {/* Photo Counter Badge (Top-Left) */}
              <div className="absolute left-3 top-3 z-20 px-3 py-1.5 rounded-xl bg-[#080D18]/80 backdrop-blur-md border border-white/15 text-white text-xs font-bold tabular-nums pointer-events-none">
                Фото {activePhotoIdx + 1} з {photos.length}
              </div>

              {/* GotCar Watermark */}
              <Watermark size="md" position="bottom-left" showCenterWatermark={true} />

              {/* Sold Big Watermark Overlay */}
              {isSold && (
                <div className="absolute inset-0 bg-red-950/35 flex items-center justify-center pointer-events-none z-20 overflow-hidden">
                  <div className="w-[120%] bg-red-600/95 border-y-2 border-white/80 py-4 flex items-center justify-center shadow-[0_8px_35px_rgba(220,38,38,0.8)] transform -rotate-6">
                    <span className="text-white font-black italic text-3xl sm:text-5xl tracking-[0.22em] uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                      ПРОДАНО
                    </span>
                  </div>
                </div>
              )}

              {/* Prev / Next controls */}
              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      goPrevPhoto();
                    }}
                    title="Попереднє фото"
                    aria-label="Попереднє фото"
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#080D18]/80 hover:bg-[#246BFD] border border-white/25 text-white flex items-center justify-center shadow-xl backdrop-blur-md transition-all active:scale-95"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      goNextPhoto();
                    }}
                    title="Наступне фото"
                    aria-label="Наступне фото"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#080D18]/80 hover:bg-[#246BFD] border border-white/25 text-white flex items-center justify-center shadow-xl backdrop-blur-md transition-all active:scale-95"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              )}

              {/* Fullscreen Button */}
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="absolute right-3 bottom-3 z-20 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#080D18]/80 hover:bg-[#246BFD] border border-white/20 text-white text-xs font-bold backdrop-blur-md transition-all shadow-lg"
                title="Відкрити на весь екран"
              >
                <Maximize2 className="w-4 h-4" />
                <span className="hidden sm:inline">На весь екран</span>
              </button>
            </div>

            {/* Explicit Prev / Next Bar + Thumbnail Navigation */}
            {photos.length > 1 && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={goPrevPhoto}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#246BFD] text-slate-800 hover:text-white text-xs font-bold transition-colors border border-slate-200 hover:border-[#246BFD]"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Попереднє фото</span>
                  </button>

                  <span className="text-xs font-bold text-slate-500 tabular-nums">
                    {activePhotoIdx + 1} / {photos.length}
                  </span>

                  <button
                    type="button"
                    onClick={goNextPhoto}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#246BFD] text-slate-800 hover:text-white text-xs font-bold transition-colors border border-slate-200 hover:border-[#246BFD]"
                  >
                    <span>Наступне фото</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1 pt-0.5">
                  {photos.map((url: string, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`relative w-20 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                        idx === activePhotoIdx
                          ? 'border-[#246BFD] ring-2 ring-[#246BFD]/30 opacity-100'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Comprehensive Technical Specifications Table */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-[#080D18]">Повні технічні характеристики</h2>
              <span className="text-xs text-slate-500 font-semibold">
                GotCar Verified Spec Sheet
              </span>
            </div>

            {/* Category 1: Основні параметри */}
            <div className="space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                1. Основні параметри
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Марка та модель</span>
                  <span className="font-bold text-[#080D18]">{formatVehicleTitle(car)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Рік випуску</span>
                  <span className="font-bold text-[#080D18]">{car.year}</span>
                </div>
                {car.generation?.name && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Покоління</span>
                    <span className="font-bold text-[#080D18]">{car.generation.name}</span>
                  </div>
                )}
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Тип кузова</span>
                  <span className="font-bold text-[#080D18]">{car.bodyType}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Пробіг</span>
                  <span className="font-bold text-[#080D18]">{(car.mileage ?? 0).toLocaleString()} км</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Стан автомобіля</span>
                  <span className="font-bold text-[#080D18]">{car.condition || 'Відмінний'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Місто</span>
                  <span className="font-bold text-[#080D18]">{car.city || 'Київ'}{car.region ? `, ${car.region}` : ''}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Статус</span>
                  {isSold ? (
                    <span className="font-bold text-rose-600 flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5" /> Продано
                    </span>
                  ) : isReserved ? (
                    <span className="font-bold text-amber-600 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Заброньовано
                    </span>
                  ) : isHidden ? (
                    <span className="font-bold text-slate-500">Приховано</span>
                  ) : (
                    <span className="font-bold text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> В наявності
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Category 2: Двигун та силова установка */}
            <div className="space-y-3 pt-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                2. Двигун та силова установка
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Тип пального / Двигун</span>
                  <span className="font-bold text-[#080D18]">{car.fuelType}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Робочий об'єм</span>
                  <span className="font-bold text-[#080D18]">{car.engineVolume ? `${car.engineVolume} л` : 'Не визначено'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Потужність (к.с.)</span>
                  <span className="font-bold text-[#080D18]">{car.enginePower ? `${car.enginePower} к.с.` : 'Не визначено'}</span>
                </div>
                {car.enginePowerKw && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Потужність (кВт)</span>
                    <span className="font-bold text-[#080D18]">{car.enginePowerKw} кВт</span>
                  </div>
                )}
                {car.cylindersCount && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Кількість циліндрів</span>
                    <span className="font-bold text-[#080D18]">{car.cylindersCount}</span>
                  </div>
                )}
                {car.aspiration && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Тип наддуву (аспірація)</span>
                    <span className="font-bold text-[#080D18]">{car.aspiration}</span>
                  </div>
                )}
                {car.hybridType && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Гібридна система</span>
                    <span className="font-bold text-[#246BFD]">{car.hybridType}</span>
                  </div>
                )}
                {car.ecoStandard && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Екологічний стандарт</span>
                    <span className="font-bold text-[#080D18]">{car.ecoStandard}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Category 3: Витрата пального (if any) */}
            {(car.fuelConsumptionCity || car.fuelConsumptionHighway || car.fuelConsumptionCombined) && (
              <div className="space-y-3 pt-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  3. Витрата пального (л / 100 км)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  {car.fuelConsumptionCity && (
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                      <div className="text-xs text-slate-500">Місто</div>
                      <div className="text-base font-black text-[#080D18] mt-0.5">{car.fuelConsumptionCity} л</div>
                    </div>
                  )}
                  {car.fuelConsumptionHighway && (
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                      <div className="text-xs text-slate-500">Траса</div>
                      <div className="text-base font-black text-[#080D18] mt-0.5">{car.fuelConsumptionHighway} л</div>
                    </div>
                  )}
                  {car.fuelConsumptionCombined && (
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                      <div className="text-xs text-slate-500">Змішаний цикл</div>
                      <div className="text-base font-black text-[#080D18] mt-0.5">{car.fuelConsumptionCombined} л</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Category 4: Трансмісія та ходова */}
            <div className="space-y-3 pt-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                4. Трансмісія та ходова
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Коробка передач</span>
                  <span className="font-bold text-[#080D18]">{car.gearbox}</span>
                </div>
                {car.gearsCount && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Кількість передач</span>
                    <span className="font-bold text-[#080D18]">{car.gearsCount}</span>
                  </div>
                )}
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Привід</span>
                  <span className="font-bold text-[#080D18]">{car.driveType}</span>
                </div>
              </div>
            </div>

            {/* Category 5: Кузов та салон */}
            <div className="space-y-3 pt-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                5. Кузов та салон
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Колір</span>
                  <span className="font-bold text-[#080D18]">{car.color}</span>
                </div>
                {car.doorsCount && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Кількість дверей</span>
                    <span className="font-bold text-[#080D18]">{car.doorsCount}</span>
                  </div>
                )}
                {car.seatsCount && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Кількість місць</span>
                    <span className="font-bold text-[#080D18]">{car.seatsCount}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Category 6: Історія та юридична перевірка */}
            <div className="space-y-3 pt-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                6. Історія та юридичний статус
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8 text-sm">
                {car.originCountry && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Країна походження</span>
                    <span className="font-bold text-[#080D18]">{car.originCountry}</span>
                  </div>
                )}
                {car.firstRegistrationCountry && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Перша реєстрація</span>
                    <span className="font-bold text-[#080D18]">{car.firstRegistrationCountry}</span>
                  </div>
                )}
                {car.ownersCount && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Кількість власників</span>
                    <span className="font-bold text-[#080D18]">{car.ownersCount}</span>
                  </div>
                )}
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Митний статус</span>
                  <span className="font-bold text-emerald-600">
                    {car.isCustomsCleared ? '100% Розмитнено' : 'Не розмитнено'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Сервісна книжка</span>
                  <span className="font-bold text-[#080D18]">
                    {car.hasServiceBook ? 'В наявності' : 'Не вказано'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Участь у ДТП</span>
                  <span className={`font-bold ${car.hasAccident ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {car.hasAccident
                      ? (car.accidentDescription ? `Були пошкодження: ${car.accidentDescription}` : 'Були пошкодження')
                      : 'Без ДТП та пошкоджень'}
                  </span>
                </div>
              </div>
            </div>

            {/* Category 7: Комплектація та опції */}
            {(() => {
              let parsedFeatures: string[] = [];
              if (Array.isArray(car.features)) {
                parsedFeatures = car.features;
              } else if (typeof car.features === 'string') {
                try {
                  parsedFeatures = JSON.parse(car.features);
                } catch {
                  parsedFeatures = [];
                }
              }

              if (!parsedFeatures || parsedFeatures.length === 0) return null;

              // Map of feature keys to labels
              const featureLabelMap: Record<string, string> = {};
              CAR_FEATURE_CATEGORIES.forEach((cat) => {
                cat.items.forEach((feat) => {
                  featureLabelMap[feat.key] = feat.label;
                });
              });

              return (
                <div className="space-y-4 pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                    7. Комплектація та обладнання ({parsedFeatures.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {parsedFeatures.map((fId: string) => {
                      const label = featureLabelMap[fId] || fId;
                      return (
                        <span
                          key={fId}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-medium rounded-xl transition-colors"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{label}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* VIN Check Block */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-premium space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#080D18] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#246BFD]" />
                  <span>Перевірка VIN-коду (ISO-3779)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Офіційний 17-значний ідентифікаційний номер транспортного засобу
                </p>
              </div>

              {car.vinVerified && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Верифіковано GotCar</span>
                </span>
              )}
            </div>

            {car.vinVerified && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Офіційно верифікований автомобіль</span>
                </div>
                <p className="text-emerald-700 leading-relaxed">
                  VIN-номер перевірено адміністратором GotCar через офіційні реєстри NHTSA та WMI. Відсутні обтяження, розшук чи невідповідності технічних параметрів.
                </p>
              </div>
            )}

            <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="font-mono font-bold text-base tracking-widest text-[#080D18]">
                {car.vin || 'VIN не вказано'}
              </span>
              <button
                onClick={handleCheckVin}
                disabled={vinLoading || !car.vin}
                className="px-4 py-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold rounded-xl shadow-md transition-all disabled:opacity-50"
              >
                {vinLoading ? 'Перевіряємо бази...' : 'Повторно перевірити VIN'}
              </button>
            </div>

            {vinResult && (
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 space-y-3 text-xs">
                <div className="font-bold text-[#246BFD] flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Результати перевірки з офіційних реєстрів</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Джерело: {vinResult.source || 'NHTSA / WMI'}
                  </span>
                </div>

                {vinResult.discrepancies && vinResult.discrepancies.length > 0 && (
                  <div className="p-3 bg-amber-100 border border-amber-300 rounded-xl text-amber-900 space-y-1">
                    <div className="font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                      <span>Увага: виявлено розбіжності з реєстром</span>
                    </div>
                    <ul className="list-disc pl-4 text-[11px]">
                      {vinResult.discrepancies.map((d: string, idx: number) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-700 bg-white p-3 rounded-xl border border-blue-100">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Марка</span>
                    <strong>{vinResult.specs?.make || 'Не визначено'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Модель</span>
                    <strong>{vinResult.specs?.model || 'Не визначено'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Рік випуску</span>
                    <strong>{vinResult.specs?.modelYear || 'Не визначено'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Країна заводу</span>
                    <strong>{vinResult.specs?.plantCountry || vinResult.specs?.manufacturer || 'Не визначено'}</strong>
                  </div>
                  {vinResult.specs?.fuelType && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Паливо</span>
                      <strong>{vinResult.specs.fuelType}</strong>
                    </div>
                  )}
                  {vinResult.specs?.displacementL && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Об'єм двигуна</span>
                      <strong>{vinResult.specs.displacementL} л</strong>
                    </div>
                  )}
                  {vinResult.specs?.engineHp && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Потужність</span>
                      <strong>{vinResult.specs.engineHp} к.с.</strong>
                    </div>
                  )}
                  {vinResult.specs?.bodyClass && (
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Кузов</span>
                      <strong>{vinResult.specs.bodyClass}</strong>
                    </div>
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
                  const vUrl = typeof vid === 'string' ? vid : vid?.url;
                  if (!vUrl || typeof vUrl !== 'string') return null;
                  const ytMatch = vUrl.match(
                    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
                  );
                  const vimeoMatch = vUrl.match(
                    /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|)(\d+)(?:$|\/|\?)/
                  );

                  if (ytMatch && ytMatch[1]) {
                    return (
                      <div
                        key={vIdx}
                        className="relative aspect-video rounded-2xl overflow-hidden bg-black shadow-md"
                      >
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
                      <div
                        key={vIdx}
                        className="relative aspect-video rounded-2xl overflow-hidden bg-black shadow-md"
                      >
                        <iframe
                          src={`https://player.vimeo.com/video/${vimeoId}`}
                          title="Відеоогляд авто"
                          allowFullScreen
                          className="w-full h-full border-0"
                        />
                      </div>
                    );
                  }

                  const fullUrl = vUrl;

                  return (
                    <div
                      key={vIdx}
                      className="relative rounded-2xl overflow-hidden bg-black shadow-md"
                    >
                      <video src={fullUrl} controls className="w-full rounded-2xl max-h-[500px]" />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Sticky Contact Hub */}
        <aside className="lg:col-span-1 bg-[#080D18] text-white p-6 sm:p-8 rounded-3xl border border-white/10 shadow-2xl sticky top-28 space-y-6">
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-[#246BFD] uppercase tracking-wider">
              {isSold ? 'Підбір авто від GotCar' : 'Менеджер GotCar на звʼязку'}
            </span>
            <h3 className="text-xl font-bold">
              {isSold ? 'Шукаєте такий автомобіль?' : isReserved ? 'Цікавить це або схоже авто?' : 'Зацікавив автомобіль?'}
            </h3>
            <p className="text-xs text-[#8491A5] leading-relaxed">
              {isSold
                ? 'Цей екземпляр продано. Залиште заявку — ми знайдемо для вас аналогічне авто в ідеальному стані!'
                : 'Звʼяжіться з нашою командою для запису на тест-драйв, огляду на СТО або швидкого бронювання.'}
            </p>
          </div>

          {/* Direct Contact Buttons */}
          <div className="space-y-2.5">
            {/* Phone */}
            <a
              href={contacts?.phone ? `tel:${String(contacts.phone).replace(/\s+/g, '')}` : '#'}
              onClick={() => handleContactClick('phone')}
              className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white font-semibold text-sm transition-all"
            >
              <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="truncate">
                <div className="text-[10px] text-[#8491A5]">Подзвонити напряму</div>
                <div className="text-xs">{contacts?.phone || '+380 99 491 42 88'}</div>
              </div>
            </a>

            {/* Telegram */}
            <a
              href={contacts?.telegram || 'https://t.me/gotcarmanager'}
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
                <div className="text-xs">Telegram (@gotcarmanager)</div>
              </div>
            </a>

            {/* WhatsApp */}
            <a
              href={contacts?.whatsapp || 'https://wa.me/380994914288'}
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
              href={contacts?.viber || 'viber://chat?number=%2B380994914288'}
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

            {/* Instagram */}
            <a
              href={contacts?.instagram || 'https://www.instagram.com/gotcar.official'}
              target="_blank"
              rel="noreferrer"
              onClick={() => handleContactClick('instagram')}
              className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-[#151E2E] hover:bg-[#1E2A3F] border border-white/10 text-white font-semibold text-sm transition-all"
            >
              <div className="w-8 h-8 rounded-xl bg-pink-500/20 text-pink-400 flex items-center justify-center shrink-0">
                <InstagramIcon className="w-4 h-4" />
              </div>
              <div className="truncate">
                <div className="text-[10px] text-[#8491A5]">Офіційний Instagram</div>
                <div className="text-xs truncate">@gotcar.official</div>
              </div>
            </a>
          </div>

          {/* Action CTA Buttons */}
          <div className="pt-2 space-y-2.5">
            {/* Direct Telegram to Manager Button */}
            <a
              href={
                isSold
                  ? `https://t.me/gotcarmanager?text=${encodeURIComponent(
                      `Доброго дня! Побачив на GotCar авто ${car?.brand?.name || ''} ${car?.model?.name || ''} (${car?.year || ''}), яке вже продано. Чи можете підібрати схожий варіант? Посилання: https://gotcar.com.ua/cars/${car?.id}`
                    )}`
                  : `https://t.me/gotcarmanager?text=${encodeURIComponent(
                      `Доброго дня! Мене цікавить автомобіль ${car?.brand?.name || ''} ${car?.model?.name || ''} (${car?.year || ''}) за $${car?.price?.toLocaleString('uk-UA') || ''}. Посилання: https://gotcar.com.ua/cars/${car?.id}`
                    )}`
              }
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleContactClick('telegram_manager')}
              className="w-full flex items-center justify-center gap-2.5 bg-[#229ED9] hover:bg-[#1E8EC4] text-white py-3.5 px-4 rounded-2xl font-bold text-sm shadow-lg shadow-[#229ED9]/30 transition-all transform hover:-translate-y-0.5 group cursor-pointer"
            >
              <Send className="w-4 h-4 text-white group-hover:translate-x-0.5 transition-transform" />
              <span>{isSold ? 'Замовити підбір в Telegram' : 'Написати в особисті в Telegram'}</span>
            </a>

            {/* Internal Live Chat Button */}
            <button
              onClick={handleStartChat}
              className="w-full flex items-center justify-center gap-2 bg-[#246BFD] hover:bg-[#1D58D8] text-white py-3.5 px-4 rounded-2xl font-bold text-sm shadow-lg shadow-[#246BFD]/30 transition-all transform hover:-translate-y-0.5 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{isSold ? 'Замовити підбір у чаті' : 'Написати в чаті GotCar'}</span>
            </button>
          </div>

          {/* Trust Guarantees */}
          <div className="pt-4 border-t border-white/10 space-y-2.5 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>100% юридична перевірка документів</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Діагностика на партнерських СТО</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Безпечний завдаток та супровід</span>
            </div>
          </div>
        </aside>
      </div>

      {/* SIMILAR CARS SECTION */}
      {car.similarCars && Array.isArray(car.similarCars) && car.similarCars.length > 0 && (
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
            {car.similarCars.filter(Boolean).map((s: any) => (
              <VehicleCard key={s.id || Math.random()} car={s} />
            ))}
          </div>
        </section>
      )}

      {/* FULLSCREEN LIGHTBOX */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-3 sm:p-6 animate-in fade-in duration-200 select-none"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between text-white pb-3 z-30">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
              <span className="text-sm sm:text-base font-bold truncate max-w-[200px] sm:max-w-md">
                {formatVehicleTitle(car)}
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#246BFD] text-white text-xs font-black tabular-nums w-fit">
                Фото {activePhotoIdx + 1} з {photos.length}
              </span>
            </div>

            {/* Zoom Controls Bar */}
            <div className="hidden sm:flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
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
                  className="p-1 hover:text-[#246BFD] transition-colors"
                  title="Скинути зум"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setIsFullscreen(false);
                setLightboxZoom(1);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-rose-600 border border-white/20 transition-all text-white text-xs font-bold"
              title="Закрити (Esc)"
            >
              <span>Закрити</span>
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Center Image Area with Big Left / Right Arrows */}
          <div
            className="relative flex-1 flex items-center justify-center overflow-hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsFullscreen(false);
                setLightboxZoom(1);
              }
            }}
          >
            {photos.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrevPhoto();
                }}
                title="Попереднє фото (←)"
                aria-label="Попереднє фото"
                className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-30 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#080D18]/85 hover:bg-[#246BFD] border-2 border-white/30 text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-all active:scale-95"
              >
                <ChevronLeft className="w-7 h-7 sm:w-8 sm:h-8" />
              </button>
            )}

            <img
              src={currentPhoto}
              alt={formatVehicleTitle(car)}
              style={{ transform: `scale(${lightboxZoom})` }}
              className="max-h-[72vh] sm:max-h-[76vh] max-w-[92vw] sm:max-w-[82vw] object-contain transition-transform duration-150 select-none"
            />

            {photos.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNextPhoto();
                }}
                title="Наступне фото (→)"
                aria-label="Наступне фото"
                className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-30 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#080D18]/85 hover:bg-[#246BFD] border-2 border-white/30 text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-all active:scale-95"
              >
                <ChevronRight className="w-7 h-7 sm:w-8 sm:h-8" />
              </button>
            )}

            {/* GotCar High-Resolution Watermark */}
            <Watermark size="lg" position="bottom-right" showCenterWatermark={true} />
          </div>

          {/* Bottom Controls: Explicit Prev/Next Buttons + Thumbnail Strip */}
          <div className="pt-3 space-y-3 z-30">
            {photos.length > 1 && (
              <div className="flex items-center justify-center gap-3 sm:gap-6">
                <button
                  type="button"
                  onClick={goPrevPhoto}
                  className="flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-white/15 hover:bg-[#246BFD] border border-white/20 text-white text-xs sm:text-sm font-bold transition-all active:scale-95 shadow-lg"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Попереднє фото</span>
                </button>

                <span className="text-xs sm:text-sm font-black text-white/90 tabular-nums">
                  {activePhotoIdx + 1} / {photos.length}
                </span>

                <button
                  type="button"
                  onClick={goNextPhoto}
                  className="flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-[#246BFD] hover:bg-blue-500 border border-blue-400/40 text-white text-xs sm:text-sm font-bold transition-all active:scale-95 shadow-lg"
                >
                  <span>Наступне фото</span>
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            )}

            <div className="flex justify-start sm:justify-center gap-2.5 overflow-x-auto pb-1">
              {photos.map((u: string, idx: number) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActivePhotoIdx(idx);
                    setLightboxZoom(1);
                  }}
                  className={`w-16 h-12 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                    idx === activePhotoIdx
                      ? 'border-[#246BFD] scale-105 opacity-100'
                      : 'border-transparent opacity-50 hover:opacity-90'
                  }`}
                >
                  <img src={u} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* REPORT MODAL */}
      {isReportOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Flag className="w-5 h-5 text-rose-500" />
                <span>Поскаржитися на оголошення</span>
              </h3>
              <button
                onClick={() => setIsReportOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reportSuccess ? (
              <div className="p-4 bg-emerald-50 text-emerald-700 rounded-2xl text-xs font-semibold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Дякуємо! Скаргу надіслано модераторам GotCar.</span>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Причина скарги</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#246BFD]"
                  >
                    <option value="WRONG_INFO">Недостовірна інформація або опис</option>
                    <option value="ALREADY_SOLD">Автомобіль уже продано</option>
                    <option value="FRAUD">Підозра на шахрайство</option>
                    <option value="WRONG_PRICE">Ціна не відповідає реальній</option>
                    <option value="INCORRECT_VIN">Невірний VIN-код</option>
                    <option value="OTHER">Інше</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Коментар (деталі)</label>
                  <textarea
                    rows={3}
                    value={reportComment}
                    onChange={(e) => setReportComment(e.target.value)}
                    placeholder="Опишіть проблему..."
                    className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#246BFD]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsReportOpen(false)}
                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-md"
                  >
                    Надіслати скаргу
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
