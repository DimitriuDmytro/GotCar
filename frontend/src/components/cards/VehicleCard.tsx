'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Heart,
  Scale,
  Gauge,
  Fuel,
  Cog,
  MapPin,
  Eye,
  CheckCircle2,
  Flame,
  Zap,
  Star,
  Sparkles,
  Lock,
  XCircle,
  Clock,
  TrendingDown,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useComparison } from '@/context/ComparisonContext';
import { formatVehicleTitle } from '@/components/common/VehicleTitle';

export interface VehicleCardProps {
  car: {
    id: string;
    slug?: string;
    title: string;
    brand: { name: string };
    model: { name: string };
    year: number;
    priceUsd: number;
    priceUah: number;
    mileage: number;
    bodyType: string;
    fuelType: string;
    engineVolume: string;
    gearbox: string;
    driveType: string;
    city: string;
    vinVerified?: boolean;
    photos?: { url: string; isMain: boolean }[];
    likesCount?: number | null;
    favoritesCount?: number | null;
    viewsCount?: number | null;
    isLiked?: boolean;
    isFavorite?: boolean;
    status?: string; // PUBLISHED, RESERVED, SOLD, HIDDEN, DRAFT
    isFeatured?: boolean;
    isHot?: boolean;
    badge?: string; // HOT_DEAL, TOP_PRICE, EXCLUSIVE, MINT_CONDITION, FRESH_IMPORT, URGENT
    oldPriceUsd?: number | null;
    discountUntil?: string | null;
    viewersNow?: number | null;
  };
}

export function VehicleCard({ car }: VehicleCardProps) {
  const { user, openAuthModal } = useAuth();
  const { toggleCompare, isInCompare } = useComparison();

  const [isLiked, setIsLiked] = useState(car.isLiked || false);
  const [likesCount, setLikesCount] = useState<number | null>(
    car.likesCount !== undefined ? car.likesCount : null
  );
  const [isFavorite, setIsFavorite] = useState(car.isFavorite || false);
  const [isLikeLoading, setIsLikeLoading] = useState(false);

  const displayTitle = formatVehicleTitle(car);

  const mainPhoto =
    car.photos?.find((p) => p.isMain)?.url ||
    car.photos?.[0]?.url ||
    'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800';

  const isSold = car.status === 'SOLD';
  const isReserved = car.status === 'RESERVED';
  const hasDiscount = Boolean(car.oldPriceUsd && car.oldPriceUsd > car.priceUsd);
  const discountUsd = hasDiscount && car.oldPriceUsd ? car.oldPriceUsd - car.priceUsd : 0;
  const discountPercent =
    hasDiscount && car.oldPriceUsd ? Math.round((discountUsd / car.oldPriceUsd) * 100) : 0;

  const handleLikeClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      openAuthModal();
      return;
    }

    if (isLikeLoading) return;
    setIsLikeLoading(true);

    try {
      const res = await api.toggleLike(car.id);
      if (res.success) {
        setIsLiked(res.isLiked);
        if (res.count !== undefined) setLikesCount(res.count);
        else if (res.likesCount !== undefined) setLikesCount(res.likesCount);
      }
    } catch (err) {
      console.error('Like toggle error', err);
    } finally {
      setIsLikeLoading(false);
    }
  };

  const handleFavoriteClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      openAuthModal();
      return;
    }

    try {
      const res = await api.toggleFavorite(car.id);
      if (res.success) {
        setIsFavorite(res.isFavorite);
      }
    } catch (err) {
      console.error('Favorite toggle error', err);
    }
  };

  const handleCompareClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleCompare(car);
  };

  const compared = isInCompare(car.id);

  // Render marketing badge helper
  const renderBadge = () => {
    if (isSold) {
      return (
        <span className="bg-rose-600/95 backdrop-blur-md text-white text-[11px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider shadow-lg shadow-rose-600/40 flex items-center gap-1 border border-rose-400/30">
          <XCircle className="w-3.5 h-3.5" />
          ПРОДАНО
        </span>
      );
    }

    if (isReserved) {
      return (
        <span className="bg-amber-500/95 backdrop-blur-md text-slate-950 text-[11px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider shadow-lg shadow-amber-500/40 flex items-center gap-1 border border-amber-300">
          <Lock className="w-3.5 h-3.5" />
          ЗАБРОНЬОВАНО
        </span>
      );
    }

    if (car.badge === 'HOT_DEAL' || car.isHot) {
      return (
        <span className="bg-gradient-to-r from-rose-600 to-amber-500 text-white text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wide shadow-md flex items-center gap-1">
          <Flame className="w-3 h-3 fill-current text-amber-200" />
          ГАРЯЧА ЦІНА
        </span>
      );
    }

    if (car.badge === 'TOP_PRICE') {
      return (
        <span className="bg-emerald-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wide shadow-md flex items-center gap-1">
          <Zap className="w-3 h-3 fill-current" />
          ТОП ЦІНА
        </span>
      );
    }

    if (car.badge === 'EXCLUSIVE') {
      return (
        <span className="bg-purple-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wide shadow-md flex items-center gap-1">
          <Star className="w-3 h-3 fill-current text-yellow-300" />
          ЕКСКЛЮЗИВ
        </span>
      );
    }

    if (car.badge === 'MINT_CONDITION') {
      return (
        <span className="bg-blue-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wide shadow-md flex items-center gap-1">
          <Sparkles className="w-3 h-3" />
          ІДЕАЛЬНИЙ СТАН
        </span>
      );
    }

    if (car.badge === 'FRESH_IMPORT') {
      return (
        <span className="bg-cyan-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wide shadow-md flex items-center gap-1">
          🚗 СВІЖОПРИГНАНЕ
        </span>
      );
    }

    if (car.badge === 'URGENT') {
      return (
        <span className="bg-rose-700 text-white text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wide shadow-md flex items-center gap-1">
          <TrendingDown className="w-3 h-3" />
          ТЕРМІНОВО
        </span>
      );
    }

    return null;
  };

  return (
    <div
      className={`group bg-white rounded-2xl overflow-hidden border transition-all duration-300 flex flex-col justify-between ${
        isSold
          ? 'border-slate-200 opacity-90 shadow-sm'
          : 'border-slate-200/80 hover:border-[#246BFD]/40 shadow-premium hover:shadow-premium-hover'
      }`}
    >
      {/* Top Image & Floating Badges */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-900">
        <Link href={`/cars/${car.id}`}>
          <img
            src={mainPhoto}
            alt={displayTitle}
            className={`w-full h-full object-cover object-center transition-transform duration-500 ${
              isSold ? 'grayscale-[40%] group-hover:scale-100' : 'group-hover:scale-105'
            }`}
            loading="lazy"
          />
        </Link>

        {/* Sold Overlay Ribbon */}
        {isSold && (
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
            <span className="border-2 border-rose-500/80 bg-rose-600/90 text-white font-black text-sm tracking-widest px-4 py-1.5 rounded-xl uppercase shadow-2xl transform -rotate-6">
              ПРОДАНО
            </span>
          </div>
        )}

        {/* Floating gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

        {/* Top Left Badges: Year, Status/Marketing, VIN */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 z-10">
          {renderBadge()}

          <span className="bg-[#080D18]/85 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-lg border border-white/10">
            {car.year}
          </span>

          {car.vinVerified && (
            <span className="bg-emerald-600/95 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm">
              <CheckCircle2 className="w-3 h-3" />
              VIN
            </span>
          )}
        </div>

        {/* Top Right Action Buttons: Compare & Favorite */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
          <button
            onClick={handleCompareClick}
            title={compared ? 'Видалити з порівняння' : 'Додати до порівняння'}
            className={`p-2 rounded-xl backdrop-blur-md border transition-all ${
              compared
                ? 'bg-[#246BFD] text-white border-[#246BFD] shadow-md shadow-[#246BFD]/40'
                : 'bg-[#080D18]/70 hover:bg-[#080D18] text-white border-white/10'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>

          <button
            onClick={handleFavoriteClick}
            title={isFavorite ? 'Видалити з обраного' : 'Додати в обране'}
            className={`p-2 rounded-xl backdrop-blur-md border transition-all ${
              isFavorite
                ? 'bg-rose-500 text-white border-rose-500 shadow-md shadow-rose-500/40'
                : 'bg-[#080D18]/70 hover:bg-[#080D18] text-white border-white/10'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bottom Left on Image: Watermark & Live Viewers */}
        <div className="absolute bottom-3 left-3 z-10 flex flex-col gap-1.5 items-start">
          {car.viewersNow ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold backdrop-blur-md bg-black/70 border border-white/10 text-white shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>{car.viewersNow} дивляться</span>
            </div>
          ) : null}

          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#080D18]/85 backdrop-blur-md border border-white/15 text-white shadow-lg pointer-events-none select-none">
            <Image
              src="/logo.png"
              alt="GotCar"
              width={13}
              height={13}
              className="object-contain filter drop-shadow-[0_1px_4px_rgba(36,107,253,0.5)]"
            />
            <span className="font-black text-[10px] tracking-wider leading-none">
              GOT<span className="text-[#246BFD]">CAR</span>
            </span>
          </div>
        </div>

        {/* Bottom Right on Image: Likes Count */}
        <div className="absolute bottom-3 right-3 z-10">
          <button
            onClick={handleLikeClick}
            title="Поставити вподобайку"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold backdrop-blur-md border transition-all ${
              isLiked
                ? 'bg-rose-500 text-white border-rose-500 shadow-md shadow-rose-500/30'
                : 'bg-[#080D18]/75 text-white hover:bg-[#080D18] border-white/10'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current text-white' : 'text-rose-400'}`} />
            {likesCount !== null && likesCount !== undefined && <span>{likesCount}</span>}
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Brand & Model Title */}
          <Link href={`/cars/${car.id}`} className="group-hover:text-[#246BFD] transition-colors">
            <h3 className="font-bold text-slate-900 text-base line-clamp-1 leading-snug">
              {displayTitle}
            </h3>
          </Link>

          {/* Pricing & Discount */}
          <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
            <span
              className={`text-xl font-black font-sans ${
                isSold ? 'text-slate-500 line-through' : 'text-[#080D18]'
              }`}
            >
              ${car.priceUsd.toLocaleString()}
            </span>

            {/* Strikethrough Old Price & Discount Badge */}
            {hasDiscount && !isSold && car.oldPriceUsd && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-400 line-through">
                  ${car.oldPriceUsd.toLocaleString()}
                </span>
                <span className="bg-rose-100 text-rose-700 text-[10px] font-black px-1.5 py-0.5 rounded-md">
                  -{discountPercent}%
                </span>
              </div>
            )}

            <span className="text-xs font-medium text-slate-500">
              ≈ {car.priceUah.toLocaleString()} грн
            </span>
          </div>

          {/* Specs grid */}
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 truncate">
              <Gauge className="w-3.5 h-3.5 text-[#246BFD] shrink-0" />
              <span className="truncate">
                {car.mileage >= 1000 ? `${Math.round(car.mileage / 1000)} тис. км` : `${car.mileage} км`}
              </span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <Fuel className="w-3.5 h-3.5 text-[#246BFD] shrink-0" />
              <span className="truncate">
                {car.engineVolume} {car.fuelType}
              </span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <Cog className="w-3.5 h-3.5 text-[#246BFD] shrink-0" />
              <span className="truncate">
                {car.gearbox}, {car.driveType}
              </span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#246BFD] shrink-0" />
              <span className="truncate">{car.city}</span>
            </div>
          </div>
        </div>

        {/* Card Footer: Status Label & Detail Link */}
        <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            {isSold ? (
              <span className="text-[11px] font-bold text-rose-600 flex items-center gap-1">
                <XCircle className="w-3 h-3" />
                Автомобіль продано
              </span>
            ) : isReserved ? (
              <span className="text-[11px] font-bold text-amber-600 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Внесено завдаток
              </span>
            ) : hasDiscount ? (
              <span className="text-[11px] font-bold text-rose-600 flex items-center gap-1">
                <TrendingDown className="w-3 h-3" />
                Вигода -${discountUsd.toLocaleString()}
              </span>
            ) : (
              <span className="text-[11px] font-medium text-slate-400">GotCar Verified</span>
            )}
          </div>

          <Link
            href={`/cars/${car.id}`}
            className={`flex items-center gap-1.5 text-xs font-bold py-1.5 px-3 rounded-xl transition-all ${
              isSold
                ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                : 'bg-blue-50 hover:bg-blue-100 text-[#246BFD]'
            }`}
          >
            <span>{isSold ? 'В архіві' : 'Детальніше'}</span>
            <Eye className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
