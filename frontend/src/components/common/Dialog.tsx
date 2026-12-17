'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** Кнопки, що завжди видно внизу. */
  footer?: React.ReactNode;
  /** `sheet` — на весь екран телефона, `auto` — за висотою вмісту. */
  size?: 'auto' | 'sheet';
}

/** Вікно на базі нативного <dialog>: фокус, Esc і блокування сторінки робить сам браузер. */
export function Dialog({ open, onClose, title, children, footer, size = 'auto' }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    document.documentElement.style.overflow = open ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-0 mt-auto w-full max-w-none rounded-t-3xl bg-white p-0 text-godcar-midnight backdrop:bg-black/60 sm:m-auto sm:max-w-md sm:rounded-3xl ${
        size === 'sheet' ? 'h-[92dvh] max-h-none sm:h-auto sm:max-h-[90dvh]' : 'max-h-[92dvh]'
      }`}
    >
      {open && (
        <div className="flex h-full max-h-[inherit] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 py-2 pl-5 pr-2">
            <h2 className="text-lg font-bold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрити"
              className="flex h-12 w-12 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
          {footer && (
            <div className="border-t border-slate-200 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>
          )}
        </div>
      )}
    </dialog>
  );
}