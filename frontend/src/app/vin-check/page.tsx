import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { VinDecoder } from '@/components/vin/VinDecoder';

const title = 'Перевірити авто за VIN-кодом: безкоштовна розшифровка';
const description =
  'Введіть 17 символів VIN і дізнайтеся марку, модель, рік, двигун і країну виробництва. Порівняйте з оголошенням і техпаспортом перед купівлею.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/vin-check' },
  openGraph: { title, description, url: '/vin-check', images: ['/og.png'] },
};

export default function VinCheckPage() {
  return (
    <div className="page pb-16 pt-5">
      <Breadcrumbs items={[{ label: 'Перевірка VIN', href: '/vin-check' }]} />
      <div className="mt-4 max-w-3xl">
        <h1 className="h-page">Перевірка авто за VIN-кодом</h1>
        <p className="mt-3 text-lg leading-relaxed text-slate-700">
          Розшифруємо, що завод записав у номер: марку, модель, рік, двигун. Якщо це не збігається з оголошенням або
          техпаспортом, є про що запитати продавця.
        </p>
        <Suspense fallback={null}>
          <VinDecoder />
        </Suspense>

        <section className="mt-14">
          <h2 className="h-section">Чого VIN не скаже</h2>
          <p className="mt-3 leading-relaxed text-slate-700">
            У самому коді немає ДТП, пробігу, арештів і розшуку. Це перевіряють окремо, до того як віддавати завдаток:
          </p>
          <dl className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
            {[
              ['Розшук', 'Безкоштовний пошук за VIN або номером кузова на сайті МВС України. Остаточно це перевіряють у сервісному центрі МВС під час переоформлення.'],
              ['Арешт і застава', 'Витяг із Державного реєстру обтяжень рухомого майна. Його робить нотаріус або ви самі через онлайн-сервіси Мінʼюсту.'],
              ['ДТП і пробіг', 'Платні звіти на кшталт carVertical або AUTO.RIA, для авто зі США — Carfax і AutoCheck. Звіт показує лише те, що десь зафіксували.'],
              ['Стан зараз', 'Огляд на незалежній СТО: товщина фарби, діагностика блоків, підвіска. Жоден звіт його не замінить.'],
            ].map(([name, text]) => (
              <div key={name} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6">
                <dt className="font-semibold">{name}</dt>
                <dd className="leading-relaxed text-slate-700">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-12">
          <h2 className="h-section">Де шукати VIN</h2>
          <p className="mt-3 leading-relaxed text-slate-700">
            У техпаспорті, під лобовим склом з боку водія, на стійці водійських дверей і на кузові під капотом. Номер
            усюди має бути однаковий. Якщо десь відрізняється або має сліди переробки, від купівлі краще відмовитися.
          </p>
        </section>
      </div>
    </div>
  );
}
