'use client';

import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';
import { Car } from 'lucide-react';

type Props = Omit<ImageProps, 'src' | 'alt'> & { src?: string | null; alt: string };

/**
 * Фото авто зі стисненням. Якщо сервіс стиснення не відповів (наприклад, вичерпано ліміт),
 * показуємо оригінал, а якщо немає й оригіналу — нейтральну заглушку, а не чужу машину.
 */
export function CarImage({ src, alt, className = '', ...props }: Props) {
  const [stage, setStage] = useState<{ src?: string | null; step: 0 | 1 | 2 }>({ src, step: 0 });
  const step = stage.src === src ? stage.step : 0;

  if (!src || step === 2) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500">
        <Car className="h-8 w-8" aria-hidden />
        <span className="text-sm">Фото ще немає</span>
      </div>
    );
  }

  return (
    <Image
      key={`${src}-${step}`}
      src={src}
      alt={alt}
      unoptimized={step === 1 || !/^https:\/\/[^/]+\.supabase\.co\//.test(src)}
      onError={() => setStage({ src, step: step === 0 ? 1 : 2 })}
      className={className}
      {...props}
    />
  );
}