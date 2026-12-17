import Link from 'next/link';
import { JsonLd } from '@/lib/jsonLd';
import { SITE_URL } from '@/lib/site';

export interface Crumb {
  label: string;
  href: string;
}

/** Шлях до сторінки: для людей — посилання, для Google — BreadcrumbList. Останній пункт — сама сторінка. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all = [{ label: 'Головна', href: '/' }, ...items];
  return (
    <>
      <nav aria-label="Шлях до сторінки" className="overflow-x-auto whitespace-nowrap text-sm text-slate-600 [scrollbar-width:none]">
        <ol className="flex items-center gap-2">
          {all.map((item, i) => (
            <li key={item.href} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden className="text-slate-400">/</span>}
              {i === all.length - 1 ? (
                <span aria-current="page">{item.label}</span>
              ) : (
                <Link href={item.href} className="py-2 hover:text-godcar-blue hover:underline">{item.label}</Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: all.map((item, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: item.label,
            item: `${SITE_URL}${item.href === '/' ? '' : item.href}`,
          })),
        }}
      />
    </>
  );
}