'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, Scale, Gauge, Fuel, Cog, MapPin, Eye, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useComparison } from '@/context/ComparisonContext';

interface VehicleCardProps {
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
    likesCount?: number;
    favoritesCount?: number;
    isLiked?: boolean;
    isFavorite?: boolean;
  };
}

export function VehicleCard({ car }: VehicleCardProps) {
  const { user, openAuthModal } = useAuth();
  const { toggleCompare, isInCompare } = useComparison();

  const [isLiked, setIsLiked] = useState(car.isLiked || false);
  const [likesCount, setLikesCount] = useState(car.likesCount || 0);
  const [isFavorite, setIsFavorite] = useState(car.isFavorite || false);
  const [isLikeLoading, setIsLikeLoading] = useState(false);

  const mainPhoto =
    car.photos?.find((p) => p.isMain)?.url ||
    car.photos?.[0]?.url ||
    'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800';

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
        setLikesCount(res.count);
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

  return (
    <div className="group bg-white rounded-2xl overflow-hidden border border-slate-200/80 hover:border-[#246BFD]/40 shadow-premium hover:shadow-premium-hover transition-all duration-300 flex flex-col justify-between">
      {/* Top Image & Floating Badges */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-900">
        <Link href={`/cars/${car.id}`}>
          <img
            src={mainPhoto}
            alt={car.title}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        </Link>

        {/* Floating gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="bg-[#080D18]/80 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-white/10">
            {car.year}
          </span>
          {car.vinVerified && (
            <span className="bg-emerald-600/90 backdrop-blur-md text-white text-[10px] font-semibold px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm">
              <CheckCircle2 className="w-3 h-3" />
              VIN перевірено
            </span>
          )}
        </div>

        {/* Action Buttons Top Right: Favorite & Compare */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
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

        {/* Like Button Bottom Right on Image */}
        <div className="absolute bottom-3 right-3">
          <button
            onClick={handleLikeClick}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold backdrop-blur-md border transition-all ${
              isLiked
                ? 'bg-rose-500 text-white border-rose-500'
                : 'bg-[#080D18]/70 text-white hover:bg-[#080D18] border-white/10'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current text-white' : 'text-rose-400'}`} />
            <span>{likesCount}</span>
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Brand & Model Title */}
          <Link href={`/cars/${car.id}`} className="group-hover:text-[#246BFD] transition-colors">
            <h3 className="font-bold text-slate-900 text-base line-clamp-1 leading-snug">
              {car.title}
            </h3>
          </Link>

          {/* Pricing */}
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-xl font-extrabold text-[#080D18] font-sans">
              ${car.priceUsd.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-slate-500">
              ≈ {car.priceUah.toLocaleString()} грн
            </span>
          </div>

          {/* Specs grid */}
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 truncate">
              <Gauge className="w-3.5 h-3.5 text-[#246BFD] shrink-0" />
              <span className="truncate">{car.mileage.toLocaleString()} тис. км</span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <Fuel className="w-3.5 h-3.5 text-[#246BFD] shrink-0" />
              <span className="truncate">{car.engineVolume} {car.fuelType}</span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <Cog className="w-3.5 h-3.5 text-[#246BFD] shrink-0" />
              <span className="truncate">{car.gearbox}, {car.driveType}</span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#246BFD] shrink-0" />
              <span className="truncate">{car.city}</span>
            </div>
          </div>
        </div>

        {/* View Button */}
        <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-400">
            GodCar Verified
          </span>
          <Link
            href={`/cars/${car.id}`}
            className="flex items-center gap-1.5 text-xs font-bold text-[#246BFD] hover:text-[#1D58D8] py-1 px-3 rounded-lg hover:bg-blue-50 transition-colors"
          >
            <span>Детальніше</span>
            <Eye className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
