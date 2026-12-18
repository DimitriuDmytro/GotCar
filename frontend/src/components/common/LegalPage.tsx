import { Breadcrumbs } from '@/components/common/Breadcrumbs';

interface Props {
  title: string;
  path: string;
  /** Коли текст востаннє змінювали, словами: «грудень 2026». */
  updated: string;
  children: React.ReactNode;
}

/** Спільне оформлення юридичних сторінок: вузька колонка, великий текст, прості заголовки. */
export function LegalPage({ title, path, updated, children }: Props) {
  return (
    <div className="page pb-16 pt-5">
      <Breadcrumbs items={[{ label: title, href: path }]} />
      <article className="max-w-3xl">
        <h1 className="h-page mt-4">{title}</h1>
        <p className="mt-2 text-slate-600">Оновлено: {updated}</p>
        <div className="mt-8 space-y-8 text-lg leading-relaxed text-slate-800 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-godcar-midnight [&_li]:pl-1 [&_p+p]:mt-3 [&_p+ul]:mt-3 [&_ul+p]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6">
          {children}
        </div>
      </article>
    </div>
  );
}
