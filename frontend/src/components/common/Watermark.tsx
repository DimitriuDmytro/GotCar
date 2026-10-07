'use client';

import React from 'react';
import Image from 'next/image';

interface WatermarkProps {
  size?: 'sm' | 'md' | 'lg';
  position?: 'bottom-right' | 'bottom-left' | 'top-left' | 'top-right' | 'center';
  showCenterWatermark?: boolean;
  className?: string;
}

export function Watermark({
  size = 'md',
  position = 'bottom-right',
  showCenterWatermark = false,
  className = '',
}: WatermarkProps) {
  const sizeStyles = {
    sm: {
      badge: 'px-2 py-1 gap-1.5 rounded-lg text-[10px]',
      logo: 14,
      title: 'text-[11px]',
      sub: 'hidden',
    },
    md: {
      badge: 'px-2.5 py-1.5 gap-2 rounded-xl text-xs',
      logo: 18,
      title: 'text-xs',
      sub: 'text-[9px]',
    },
    lg: {
      badge: 'px-4 py-2 gap-2.5 rounded-2xl text-sm',
      logo: 26,
      title: 'text-sm sm:text-base',
      sub: 'text-[10px] sm:text-xs',
    },
  }[size];

  const positionStyles = {
    'bottom-right': 'bottom-3 right-3',
    'bottom-left': 'bottom-3 left-3',
    'top-left': 'top-3 left-3',
    'top-right': 'top-3 right-3',
    'center': 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
  }[position];

  return (
    <div className={`pointer-events-none select-none ${className}`}>
      {/* Subtle Semi-transparent Center Diagonal Watermark for protection */}
      {showCenterWatermark && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden z-10">
          <div className="flex items-center gap-3 opacity-[0.16] transform -rotate-12 select-none">
            <div className="relative w-16 h-16 sm:w-24 sm:h-24">
              <Image
                src="/logo.png"
                alt="GotCar Watermark"
                width={96}
                height={96}
                unoptimized
                className="w-full h-full object-contain filter drop-shadow-[0_2px_12px_rgba(36,107,253,0.5)]"
              />
            </div>
            <div className="text-3xl sm:text-6xl font-black tracking-widest text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] font-sans">
              GOT<span className="text-[#246BFD]">CAR</span>
            </div>
          </div>
        </div>
      )}

      {/* Official GotCar Glassmorphic Watermark Badge */}
      <div
        className={`absolute ${positionStyles} z-10 flex items-center ${sizeStyles.badge} bg-[#080D18]/80 backdrop-blur-md border border-white/20 text-white shadow-xl shadow-black/40`}
      >
        <div className="relative shrink-0 flex items-center justify-center">
          <Image
            src="/logo.png"
            alt="GotCar"
            width={sizeStyles.logo}
            height={sizeStyles.logo}
            unoptimized
            className="object-contain filter drop-shadow-[0_1px_6px_rgba(36,107,253,0.6)]"
          />
        </div>
        <div className="flex flex-col leading-none">
          <span className={`font-black tracking-wider ${sizeStyles.title}`}>
            GOT<span className="text-[#246BFD]">CAR</span>
          </span>
          <span className={`text-[#8491A5] font-semibold tracking-wider mt-0.5 ${sizeStyles.sub}`}>
            gotcar.official
          </span>
        </div>
      </div>
    </div>
  );
}
