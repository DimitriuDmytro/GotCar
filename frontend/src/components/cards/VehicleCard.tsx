'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Heart,
  Scale,
  Gauge,
  Fuel,
  Cog,
  MapPin,
  ArrowUpRight,
  CheckCircle2,
  Flame,
  Zap,
  Star,
  Lock,
  XCircle,
  TrendingDown,
} from 'lucide-react';
import { useComparison } from '@/context/ComparisonContext';
import { useFavorites } from '@/context/FavoritesContext';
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
    status?: string;
    isFeatured?: boolean;
    isHot?: boolean;
    badge?: string;
    oldPriceUsd?: number | null;
    discountUntil?: string | null;
    viewersNow?: number | null;
  };
}

export function VehicleCard({ car }: VehicleCardProps) {
  const { toggleCompare, isInCompare } = useComparison();
  const { isFavorite: checkFavorite, toggleFavorite } = useFavorites();

  const isFavorite = checkFavorite(car.id);
  const displayTitle = formatVehicleTitle(car);

  const mainPhoto =
    car.photos?.find((p: any) => p && typeof p === 'object' && p.isMain)?.url ||
    (typeof car.photos?.[0] === 'string' ? car.photos[0] : car.photos?.[0]?.url) ||
    'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800';

  const isSold = car.status === 'SOLD';
  const isReserved = car.status === 'RESERVED';
  const hasDiscount = Boolean(car.oldPriceUsd && car.priceUsd && car.oldPriceUsd > car.priceUsd);
  const discountUsd = hasDiscount && car.oldPriceUsd && car.priceUsd ? car.oldPriceUsd - car.priceUsd : 0;
  const discountPercent =
    hasDiscount && car.oldPriceUsd ? Math.round((discountUsd / car.oldPriceUsd) * 100) : 0;

  const handleFavoriteClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleFavorite(car);
  };

  const handleCompareClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleCompare(car);
  };

  const compared = isInCompare(car.id);

  const renderBadge = () => {
    if (isSold) {
      return (
        <span className="bg-red-600 text-white text-[11px] font-black italic px-2.5 py-0.5 rounded uppercase tracking-widest border border-white/30 shadow-md">
          ПРОДАНО
        </span>
      );
    }

    if (isReserved) {
      return (
        <span className="bg-amber-500 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
          <Lock className="w-3 h-3" />
          ЗАБРОНЬОВАНО
        </span>
      );
    }

    if (car.badge === 'HOT_DEAL' || car.isHot) {
      return (
        <span className="bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
          <Flame className="w-3 h-3 fill-current" />
          ГАРЯЧА ЦІНА
        </span>
      );
    }

    if (car.badge === 'TOP_PRICE') {
      return (
        <span className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
          <Zap className="w-3 h-3 fill-current" />
          ТОП ЦІНА
        </span>
      );
    }

    if (car.badge === 'EXCLUSIVE') {
      return (
        <span className="bg-slate-900 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1 border border-white/20">
          <Star className="w-3 h-3 fill-current text-amber-400" />
          ЕКСКЛЮЗИВ
        </span>
      );
    }

    if (car.badge === 'MINT_CONDITION') {
      return (
        <span className="bg-[#246BFD] text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
          ІДЕАЛЬНИЙ СТАН
        </span>
      );
    }

    if (car.badge === 'FRESH_IMPORT') {
      return (
        <span className="bg-slate-800 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
          СВІЖОПРИГНАНЕ
        </span>
      );
    }

    if (car.badge === 'URGENT') {
      return (
        <span className="bg-rose-700 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
          <TrendingDown className="w-3 h-3" />
          ТЕРМІНОВО
        </span>
      );
    }

    return null;
  };

  return (
    <div
      className={`group bg-white rounded-lg overflow-hidden border transition-all duration-200 flex flex-col justify-between ${
        isSold
          ? 'border-red-300 shadow-premium'
          : 'border-slate-200/90 hover:border-slate-400 shadow-premium hover:shadow-premium-hover'
      }`}
    >
      {/* Top Image & Badges */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-900 border-b border-slate-100">
        <Link href={`/cars/${car.id}`}>
          <img
            src={mainPhoto}
            alt={displayTitle}
            className={`w-full h-full object-cover object-center transition-transform duration-300 ${
              isSold ? 'grayscale-[25%] brightness-90' : 'group-hover:scale-[1.02]'
            }`}
            loading="lazy"
          />
        </Link>

        {isSold && (
          <div className="absolute inset-0 bg-red-950/35 flex items-center justify-center pointer-events-none z-20 overflow-hidden">
            <div className="w-[120%] bg-red-600/95 border-y-2 border-white/80 py-2.5 flex items-center justify-center shadow-[0_8px_30px_rgba(220,38,38,0.75)] transform -rotate-6">
              <span className="text-white font-black italic text-xl sm:text-2xl tracking-[0.22em] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
                ПРОДАНО
              </span>
            </div>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15 pointer-events-none" />

        {/* Top Left Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1 z-10">
          {renderBadge()}

          <span className="bg-[#080D18]/90 text-white text-[11px] font-bold px-2 py-0.5 rounded border border-white/15 tabular-nums">
            {car.year}
          </span>

          {car.vinVerified && (
            <span className="bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              VIN
            </span>
          )}
        </div>

        {/* Top Right Action Buttons */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 z-10">
          <button
            onClick={handleCompareClick}
            title={compared ? 'Видалити з порівняння' : 'Додати до порівняння'}
            className={`p-1.5 rounded border transition-colors ${
              compared
                ? 'bg-[#246BFD] text-white border-[#246BFD]'
                : 'bg-[#080D18]/80 hover:bg-[#080D18] text-white border-white/15'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleFavoriteClick}
            title={isFavorite ? 'Видалити з обраного' : 'Додати в обране'}
            className={`p-1.5 rounded border transition-colors ${
              isFavorite
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-[#080D18]/80 hover:bg-[#080D18] text-white border-white/15'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bottom Left Watermark */}
        <div className="absolute bottom-2.5 left-2.5 z-10 flex flex-col gap-1 items-start">
          {car.viewersNow ? (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-black/80 border border-white/15 text-white">
              <span className="inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400"></span>
              <span>{car.viewersNow} дивляться</span>
            </div>
          ) : null}

          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#080D18]/85 border border-white/15 text-white pointer-events-none select-none">
            <Image
              src="/logo.png"
              alt="GotCar"
              width={12}
              height={12}
              className="object-contain"
            />
            <span className="font-black text-[9px] tracking-wider leading-none">
              GOT<span className="text-[#246BFD]">CAR</span>
            </span>
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <Link href={`/cars/${car.id}`} className="group-hover:text-[#246BFD] transition-colors">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base line-clamp-1 leading-snug">
              {displayTitle}
            </h3>
          </Link>

          {/* Pricing */}
          <div className="mt-2 flex items-baseline gap-2 flex-wrap tabular-nums">
            <span
              className={`text-lg sm:text-xl font-black font-sans ${
                isSold ? 'text-slate-400 line-through' : 'text-[#080D18]'
              }`}
            >
              ${car.priceUsd ? car.priceUsd.toLocaleString() : 0}
            </span>

            {hasDiscount && !isSold && car.oldPriceUsd && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-400 line-through">
                  ${car.oldPriceUsd ? car.oldPriceUsd.toLocaleString() : ''}
                </span>
                <span className="bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold px-1.5 py-0.5 rounded">
                  -{discountPercent}%
                </span>
              </div>
            )}

            <span className="text-xs font-medium text-slate-500">
              ≈ {car.priceUah ? car.priceUah.toLocaleString() : 0} грн
            </span>
          </div>

          {/* Technical Specs Grid */}
          <div className="mt-3.5 grid grid-cols-2 gap-y-2 gap-x-3 text-xs text-slate-700 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 truncate">
              <Gauge className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-medium">
                {car.mileage ? (car.mileage >= 1000 ? `${Math.round(car.mileage / 1000)} тис. км` : `${car.mileage} км`) : '0 км'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <Fuel className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-medium">
                {car.engineVolume} {car.fuelType}
              </span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <Cog className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-medium">
                {car.gearbox}, {car.driveType}
              </span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-medium">{car.city}</span>
            </div>
          </div>
        </div>

        {/* Card Footer */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            {isSold ? (
              <span className="inline-flex items-center px-3 py-1 rounded bg-red-600 text-white text-xs font-black italic uppercase tracking-wider shadow-sm">
                ПРОДАНО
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
              <span className="text-[11px] font-semibold text-slate-500">Перевірено GotCar</span>
            )}
          </div>

          <Link
            href={`/cars/${car.id}`}
            className={`flex items-center gap-1 text-xs font-bold py-1.5 px-3 rounded border transition-colors ${
              isSold
                ? 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                : 'bg-slate-900 hover:bg-[#246BFD] border-slate-900 hover:border-[#246BFD] text-white'
            }`}
          >
            <span>{isSold ? 'Переглянути' : 'Детальніше'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
