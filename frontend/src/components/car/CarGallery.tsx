'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CarImage } from '@/components/common/CarImage';

const arrow =
  'absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-godcar-midnight shadow-premium-hover hover:text-godcar-blue sm:flex';

/**
 * Фото авто. Гортання — звичайна прокрутка з прилипанням, тому на телефоні працює рідний жест,
 * а на повному екрані — рідне збільшення двома пальцями.
 */
export function CarGallery({ photos, alt }: { photos: string[]; alt: string }) {
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const total = photos.length;

  if (!total) {
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl sm:aspect-[3/2]">
        <CarImage src={null} alt={alt} />
      </div>
    );
  }

  return (
    <div>
      <div className="relative -mx-4 sm:mx-0">
        <Strip photos={photos} alt={alt} index={index} onIndex={setIndex} onOpen={() => setFull(true)} />
        <span className="pointer-events-none absolute bottom-3 right-3 rounded-lg bg-black/65 px-2.5 py-1 text-sm text-white">
          {index + 1} / {total}
        </span>
      </div>

      {total > 1 && (
        <div className="mt-2 hidden gap-2 sm:grid sm:grid-cols-5">
          {photos.slice(0, 5).map((src, i) => {
            const more = i === 4 && total > 5;
            return (
              <button
                key={src}
                type="button"
                onClick={() => (more ? setFull(true) : setIndex(i))}
                aria-label={more ? `Показати всі ${total} фото` : `Фото ${i + 1}`}
                aria-current={!more && i === index ? 'true' : undefined}
                className={`relative aspect-[4/3] overflow-hidden rounded-2xl ${
                  !more && i === index ? 'ring-2 ring-godcar-blue ring-offset-2' : ''
                }`}
              >
                <CarImage src={src} alt="" fill sizes="170px" className="object-cover" />
                {more && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/60 font-semibold text-white">
                    Усі {total} фото
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {full && <Lightbox photos={photos} alt={alt} index={index} onIndex={setIndex} onClose={() => setFull(false)} />}
    </div>
  );
}

interface StripProps {
  photos: string[];
  alt: string;
  index: number;
  onIndex: (i: number) => void;
  onOpen?: () => void;
  fullscreen?: boolean;
}

function Strip({ photos, alt, index, onIndex, onOpen, fullscreen = false }: StripProps) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useRef(fullscreen ? -1 : 0);

  // Зовнішня зміна індексу (стрілка, мініатюра) прокручує стрічку.
  useEffect(() => {
    const strip = ref.current;
    if (!strip || shown.current === index) return;
    strip.scrollTo({ left: strip.clientWidth * index, behavior: shown.current < 0 ? 'instant' : 'smooth' });
    shown.current = index;
  }, [index]);

  const onScroll = () => {
    const strip = ref.current;
    if (!strip) return;
    const position = strip.scrollLeft / strip.clientWidth;
    const next = Math.round(position);
    // Реагуємо, лише коли фото стало на місце, щоб не сперечатися з плавною прокруткою.
    if (Math.abs(position - next) < 0.02 && next !== index) {
      shown.current = next;
      onIndex(next);
    }
  };

  return (
    <div className={fullscreen ? 'h-full' : ''}>
      <div
        ref={ref}
        onScroll={onScroll}
        className={`flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          fullscreen ? 'h-full' : 'bg-slate-100 sm:rounded-3xl'
        }`}
      >
        {photos.map((src, i) => {
          const near = Math.abs(i - index) <= 1;
          const image = (
            <CarImage
              src={src}
              alt={`${alt}, фото ${i + 1}`}
              fill
              priority={!fullscreen && i === 0}
              sizes={fullscreen ? '100vw' : '(min-width: 1024px) 860px, 100vw'}
              className={fullscreen ? 'object-contain' : 'object-cover'}
            />
          );
          return fullscreen ? (
            <div key={src} className="relative h-full w-full shrink-0 snap-center">{near && image}</div>
          ) : (
            <button
              key={src}
              type="button"
              tabIndex={i === index ? 0 : -1}
              onClick={onOpen}
              aria-label={`Відкрити фото ${i + 1} на весь екран`}
              className="relative aspect-[4/3] w-full shrink-0 snap-center sm:aspect-[3/2]"
            >
              {near && image}
            </button>
          );
        })}
      </div>
      {index > 0 && (
        <button type="button" onClick={() => onIndex(index - 1)} aria-label="Попереднє фото" className={`${arrow} left-3`}>
          <ChevronLeft className="h-6 w-6" aria-hidden />
        </button>
      )}
      {index < photos.length - 1 && (
        <button type="button" onClick={() => onIndex(index + 1)} aria-label="Наступне фото" className={`${arrow} right-3`}>
          <ChevronRight className="h-6 w-6" aria-hidden />
        </button>
      )}
    </div>
  );
}

function Lightbox({ photos, alt, index, onIndex, onClose }: StripProps & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, []);

  const onKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1);
      else if (e.key === 'ArrowRight' && index < photos.length - 1) onIndex(index + 1);
      else return;
      e.preventDefault();
    },
    [index, photos.length, onIndex]
  );

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onKeyDown={onKey}
      aria-label={`Фото: ${alt}`}
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-black p-0 text-white"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between pl-4 pr-1">
          <span>{index + 1} / {photos.length}</span>
          <button type="button" onClick={onClose} aria-label="Закрити фото" className="flex h-12 w-12 items-center justify-center">
            <X className="h-6 w-6" aria-hidden />
          </button>
        </div>
        <div className="relative min-h-0 flex-1 pb-[env(safe-area-inset-bottom)]">
          <Strip photos={photos} alt={alt} index={index} onIndex={onIndex} fullscreen />
        </div>
      </div>
    </dialog>
  );
}