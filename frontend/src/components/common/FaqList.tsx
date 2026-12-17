import { ChevronDown } from 'lucide-react';
import type { FaqItem } from '@/lib/faq';

/** Запитання на нативних <details>: працює без JavaScript, а текст одразу бачить пошуковик. */
export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="divide-y divide-slate-200 border-y border-slate-200">
      {items.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold hover:text-godcar-blue [&::-webkit-details-marker]:hidden">
            {item.q}
            <ChevronDown className="h-5 w-5 shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="max-w-[68ch] pb-5 leading-relaxed text-slate-700">{item.a}</p>
        </details>
      ))}
    </div>
  );
}