import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { VehicleCard } from '@/components/cards/VehicleCard';
import { BrandLogo } from '@/components/common/BrandLogo';
import { CarImage } from '@/components/common/CarImage';
import { CityPlate } from '@/components/common/CityPlate';
import { FaqList } from '@/components/common/FaqList';
import { HomeSearch } from '@/components/home/HomeSearch';
import { getCar, getCarsInStock } from '@/lib/cars';
import { type CarCard, BODY_TYPES, buildFacets, carHref, formatUsd, priceSlug, sortCars } from '@/lib/catalog';
import { BUYER_FAQ, SELLER_FAQ } from '@/lib/faq';

export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: 'GotCar: купити вживане авто в Україні з чесним описом' },
  alternates: { canonical: '/' },
  openGraph: { url: '/', title: 'GotCar: вживані авто з чесним описом', images: ['/og.png'] },
};

/** Реальне авто з каталогу, де ДТП описане докладно: показує наш підхід краще за обіцянки. */
async function findHonestExample(cars: CarCard[]) {
  for (const car of cars.filter((c) => c.hasAccident && c.status === 'AVAILABLE').slice(0, 6)) {
    const details = await getCar(car.id);
    const note = String(details?.raw.accidentDescription || '').trim();
    if (note.length > 120 && note.length < 420) return { car, note };
  }
  return null;
}

export default async function HomePage() {
  const cars = sortCars(await getCarsInStock());
  const facets = buildFacets(cars);
  const hero = cars.find((c) => c.photosCount >= 5 && c.status === 'AVAILABLE');
  const example = await findHonestExample(cars);
  const bodies = facets.bodyTypes.filter((b) => BODY_TYPES[b.value] && b.count > 1).slice(0, 3);

  return (
    <>
      <section className="page grid items-center gap-x-12 gap-y-8 pb-12 pt-7 lg:grid-cols-2 lg:pb-16 lg:pt-12">
        <div>
          <h1 className="text-[2.125rem] font-bold leading-[1.1] tracking-tight [text-wrap:balance] sm:text-5xl">
            Вживані авто з&nbsp;чесним описом
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-700">
            Пробіг, ДТП і розмитнення вказані в кожному оголошенні. Про пошкодження ви дізнаєтесь до огляду, а не після.
          </p>
          <div className="mt-7">
            <HomeSearch brands={facets.brands} models={facets.models} />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {[5000, 10000].map((n) => (
              <Link key={n} href={`/cars/price/${priceSlug(n)}`} className="chip">До {formatUsd(n)}</Link>
            ))}
            {bodies.map((b) => (
              <Link key={b.value} href={`/cars/body/${BODY_TYPES[b.value].slug}`} className="chip">
                {b.value === 'SUV' ? 'Кросовери' : BODY_TYPES[b.value].many}
              </Link>
            ))}
          </div>
        </div>

        {hero && (
          <Link href={carHref(hero)} className="group relative hidden aspect-[4/3] overflow-hidden rounded-3xl bg-slate-100 lg:block">
            <CarImage
              src={hero.photos[0]}
              alt={`${hero.title}, ${hero.year} рік`}
              fill
              priority
              sizes="(min-width: 1024px) 600px, 0px"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-5 pb-4 pt-16 text-white">
              <span className="block text-lg font-semibold">{hero.title}, {hero.year}</span>
              <span className="text-slate-200">{formatUsd(hero.priceUsd)}, {hero.city}. Нове в каталозі</span>
            </span>
          </Link>
        )}
      </section>

      {cars.length > 0 && (
        <section className="page pb-16">
          <div className="flex items-end justify-between gap-4">
            <h2 className="h-section">Щойно додали</h2>
            <Link href="/cars" className="link hidden items-center gap-1.5 py-2 sm:flex">
              Усі {cars.length} авто <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <div className="mt-6 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {cars
              .filter((c) => c.id !== hero?.id)
              .slice(0, 8)
              .map((car, i) => (
                <div key={car.id} className={i > 3 ? 'max-sm:hidden' : ''}>
                  <VehicleCard car={car} />
                </div>
              ))}
          </div>
          <Link href="/cars" className="btn-secondary mt-8 w-full sm:hidden">Показати всі {cars.length} авто</Link>
        </section>
      )}

      {example && (
        <section className="bg-godcar-ice">
          <div className="page grid items-center gap-x-12 gap-y-8 py-14 lg:grid-cols-2 lg:py-20">
            <div>
              <h2 className="h-page">Якщо авто було бите, пишемо прямо</h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-700">
                Авто після ДТП продаються всюди, але про це часто мовчать. У нас є окремий рядок: що було пошкоджено і що
                вже зроблено. Ось приклад із каталогу.
              </p>
              <dl className="mt-6 border-l-4 border-amber-500 pl-5">
                <dt className="font-semibold">{example.car.title}, {example.car.year}. ДТП: було</dt>
                <dd className="mt-1.5 leading-relaxed text-slate-800">{example.note}</dd>
              </dl>
              <Link href={carHref(example.car)} className="btn-secondary mt-7">Відкрити це оголошення</Link>
            </div>
            <Link href={carHref(example.car)} tabIndex={-1} aria-hidden className="relative order-first block aspect-[4/3] overflow-hidden rounded-3xl bg-slate-200 lg:order-last">
              <CarImage src={example.car.photos[0]} alt="" fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
            </Link>
          </div>
        </section>
      )}

      {facets.cities.length > 1 && (
        <section className="page py-14 lg:py-20">
          <h2 className="h-section">Авто поруч із вами</h2>
          <ul className="mt-6 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
            {facets.cities.slice(0, 12).map((c) => (
              <li key={c.value} className="border-b border-slate-200">
                <Link href={`/cars/city/${c.value}`} className="flex min-h-14 items-center gap-3 font-medium hover:text-godcar-blue">
                  <CityPlate city={c.label} />
                  {c.label}
                  <span className="ml-auto text-slate-600">{c.count}</span>
                </Link>
              </li>
            ))}
          </ul>

          <h2 className="h-section mt-14">Марки</h2>
          <ul className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {facets.brands.slice(0, 16).map((b, i) => (
              <li key={b.value} className={i > 8 ? 'max-sm:hidden' : ''}>
                <Link href={`/cars/brand/${b.value}`} className="flex h-full flex-col items-center gap-2 rounded-3xl border border-slate-200 px-2 py-4 text-center text-[0.9375rem] font-medium transition-colors hover:border-godcar-blue hover:text-godcar-blue">
                  <span aria-hidden className="flex h-10 w-10 items-center justify-center">
                    <BrandLogo slug={b.value} name={b.label} className="h-full w-full object-contain" />
                  </span>
                  {b.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="bg-godcar-midnight text-white">
        <div className="page grid gap-x-12 gap-y-8 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <h2 className="h-page !text-white">Продаєте авто?</h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-slate-300">
              Залиште телефон і кілька слів про машину. Оголошення, фото й дзвінки покупців беремо на себе.
            </p>
            <Link href="/sell" className="btn-primary mt-7">Продати авто</Link>
          </div>
          <ol className="space-y-5 text-lg">
            {[
              ['Ви залишаєте заявку', 'Марка, рік, пробіг, ціна і номер телефону.'],
              ['Менеджер звʼязується з вами', 'Уточнює деталі та допомагає з фото.'],
              ['Публікуємо оголошення', 'Відповідаємо на запитання покупців замість вас.'],
            ].map(([title, text], i) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-500 text-base font-semibold">{i + 1}</span>
                <span>
                  <span className="font-semibold">{title}</span>
                  <span className="mt-0.5 block text-base text-slate-300">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="page grid gap-x-12 gap-y-6 py-14 lg:grid-cols-[1fr_2fr] lg:py-20">
        <div>
          <h2 className="h-section">Часті запитання</h2>
          <Link href="/faq" className="link mt-3 inline-block py-2">Усі запитання</Link>
        </div>
        <FaqList items={[BUYER_FAQ[0], BUYER_FAQ[1], BUYER_FAQ[2], SELLER_FAQ[0]]} />
      </section>
    </>
  );
}