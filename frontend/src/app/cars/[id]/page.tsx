import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CompareButton, FavoriteButton } from '@/components/cards/CarActions';
import { VehicleCard } from '@/components/cards/VehicleCard';
import { CarContact, TrackView } from '@/components/car/CarContact';
import { AdminTools, ReportButton, ShareButton } from '@/components/car/CarExtras';
import { CarGallery } from '@/components/car/CarGallery';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { CityPlate } from '@/components/common/CityPlate';
import { CAR_FEATURE_CATEGORIES } from '@/lib/carOptions';
import { type CarDetails, getCar, getSimilarCars } from '@/lib/cars';
import {
  type CarCard,
  bodyLabel,
  carHref,
  engineLabel,
  formatKm,
  formatMileage,
  formatUah,
  formatUsd,
  isElectric,
} from '@/lib/catalog';
import { JsonLd } from '@/lib/jsonLd';
import { SITE_URL } from '@/lib/site';

export const revalidate = 300;
export const generateStaticParams = async () => [];

type Props = { params: { id: string } };

const nameOf = (car: CarCard) => `${car.title}, ${car.year}`;

/** Короткий опис для Google, зібраний з фактів оголошення. */
function factLine(car: CarCard): string {
  return [
    `${nameOf(car)}: ${formatUsd(car.priceUsd)}`,
    `пробіг ${formatMileage(car.mileage)}`,
    engineLabel(car),
    car.gearbox.toLowerCase(),
    car.city,
    car.hasAccident ? 'було ДТП, подробиці в описі' : '',
  ]
    .filter(Boolean)
    .join(', ')
    .replace(/\u00A0/g, ' ');
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const details = await getCar(decodeURIComponent(params.id));
  if (!details) return { title: 'Оголошення не знайдено', robots: { index: false } };
  const { card, photos } = details;
  const sold = card.status === 'SOLD';
  const title = sold
    ? `${card.title} ${card.year}: продано`
    : `Купити ${card.title} ${card.year} за ${formatUsd(card.priceUsd).replace(/\u00A0/g, ' ')}${card.city ? `, ${card.city}` : ''}`;
  const description = `${factLine(card)}. ${photos.length} фото на GotCar.`;
  return {
    title,
    description,
    alternates: { canonical: carHref(card) },
    openGraph: { title, description, url: carHref(card), images: photos.length ? photos.slice(0, 4) : ['/og.png'] },
  };
}

export default async function CarPage({ params }: Props) {
  const id = decodeURIComponent(params.id);
  const details = await getCar(id);
  if (!details) notFound();
  // Редиректу тут немає навмисно: ця сторінка кешується, а закешований редирект втрачає адресу.
  // Старі посилання за id перехоплює /car-link (див. next.config.mjs), решту зводить canonical.

  const { card: car, photos, videos, raw } = details;
  const similar = await getSimilarCars(car);
  const sold = car.status === 'SOLD';
  const message = `Вітаю! Цікавить ${nameOf(car)} за ${formatUsd(car.priceUsd)}. ${SITE_URL}${carHref(car)}`;

  return (
    <div className="page pb-28 pt-2 lg:pb-16">
      <JsonLd data={carSchema(details)} />
      <TrackView carId={car.id} />
      <Breadcrumbs
        items={[
          { label: 'Каталог', href: '/cars' },
          ...(car.brandSlug ? [{ label: car.brand, href: `/cars/brand/${car.brandSlug}` }] : []),
          { label: `${car.title} ${car.year}`, href: carHref(car) },
        ]}
      />

      <div className="mt-2 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <CarGallery photos={photos} alt={nameOf(car)} />
        </div>

        <aside className="lg:row-span-2">
          <div className="lg:sticky lg:top-20">
            <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-[1.75rem]">{nameOf(car)}</h1>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
              <span className="text-[2rem] font-bold leading-tight tracking-tight">{formatUsd(car.priceUsd)}</span>
              {car.oldPriceUsd && <s className="text-lg text-slate-500">{formatUsd(car.oldPriceUsd)}</s>}
              {car.priceUah > 0 && <span className="text-lg text-slate-600">{formatUah(car.priceUah)}</span>}
            </p>
            {raw.isPriceNegotiable && !sold && <p className="text-slate-700">Можливий торг</p>}
            {car.city && (
              <p className="mt-3 flex items-center gap-2">
                <CityPlate city={car.city} /> {car.city}
              </p>
            )}

            <div className="mt-5">
              {sold ? (
                <div className="rounded-3xl bg-godcar-ice p-5">
                  <p className="text-lg font-bold">Це авто вже продано</p>
                  <p className="mt-1 text-slate-700">Схожі варіанти, які є зараз, дивіться нижче або в каталозі.</p>
                  <Link href={`/cars/brand/${car.brandSlug}`} className="btn-primary mt-4 w-full">Усі {car.brand} у продажу</Link>
                </div>
              ) : (
                <>
                  {car.status === 'RESERVED' && (
                    <p className="mb-4 rounded-2xl bg-amber-50 p-4 text-amber-950">
                      <strong>Авто заброньоване.</strong> Уточніть у менеджера, чи може воно звільнитися.
                    </p>
                  )}
                  <CarContact carId={car.id} message={message} />
                </>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              <FavoriteButton car={car} withLabel />
              <CompareButton car={car} withLabel />
            </div>
            <div className="mt-2 flex">
              <ShareButton carId={car.id} title={nameOf(car)} />
            </div>
            <AdminTools car={car} />
          </div>
        </aside>

        <div className="min-w-0 space-y-12">
          <KeyFacts details={details} />

          {raw.description && (
            <section>
              <h2 className="h-section">Опис</h2>
              <p className="mt-3 max-w-[68ch] whitespace-pre-line text-[1.0625rem] leading-relaxed text-slate-800">
                {String(raw.description).trim()}
              </p>
            </section>
          )}

          {videos.length > 0 && (
            <section>
              <h2 className="h-section">Відео</h2>
              <div className="mt-4 space-y-4">
                {videos.map((url) => <CarVideo key={url} url={url} title={nameOf(car)} />)}
              </div>
            </section>
          )}

          <Specs details={details} />
          <Features keys={details.features} />
          <ReportButton carId={car.id} />
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="h-section">Схожі авто</h2>
          <div className="mt-6 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((c) => <VehicleCard key={c.id} car={c} />)}
          </div>
        </section>
      )}
    </div>
  );
}

/** Головне, про що питає покупець. ДТП показуємо завжди, і хороше, і погане. */
function KeyFacts({ details: { card: car, raw } }: { details: CarDetails }) {
  const facts: { label: string; value: string; note?: string; warn?: boolean }[] = [
    { label: 'Пробіг', value: formatMileage(car.mileage) },
    car.hasAccident
      ? { label: 'ДТП', value: 'Було', note: raw.accidentDescription || 'Подробиці уточніть у менеджера.', warn: true }
      : { label: 'ДТП', value: 'Продавець не заявляв' },
    car.isCustomsCleared
      ? { label: 'Розмитнення', value: 'Авто розмитнене' }
      : { label: 'Розмитнення', value: 'Не розмитнене', note: 'Вартість розмитнення не входить у ціну, уточніть її в менеджера.', warn: true },
    ...(raw.ownersCount > 1 ? [{ label: 'Власників', value: String(raw.ownersCount) }] : []),
    ...(car.fromUsa ? [{ label: 'Звідки', value: 'Пригнане зі США' }] : []),
  ];

  return (
    <section>
      <h2 className="h-section">Головне про авто</h2>
      <dl className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
        {facts.map((f) => (
          <div key={f.label} className="grid gap-x-6 gap-y-0.5 py-3.5 sm:grid-cols-[11rem_1fr]">
            <dt className="text-slate-600">{f.label}</dt>
            <dd>
              <span className={`font-semibold ${f.warn ? 'text-amber-800' : ''}`}>{f.value}</span>
              {f.note && <p className="mt-1 max-w-[68ch] leading-relaxed text-slate-800">{f.note}</p>}
            </dd>
          </div>
        ))}
        {raw.vin && (
          <div className="grid gap-x-6 gap-y-0.5 py-3.5 sm:grid-cols-[11rem_1fr]">
            <dt className="text-slate-600">VIN-код</dt>
            <dd className="flex flex-wrap items-center gap-x-4">
              <span className="font-semibold tracking-wide">{raw.vin}</span>
              <Link href={`/vin-check?vin=${encodeURIComponent(raw.vin)}`} className="link">Розшифрувати VIN</Link>
            </dd>
          </div>
        )}
      </dl>
      <p className="mt-3 text-[0.9375rem] text-slate-600">
        Дані вказані зі слів продавця. Перед купівлею радимо оглянути авто на незалежній СТО.
      </p>
    </section>
  );
}

function Specs({ details: { card: car, raw } }: { details: CarDetails }) {
  const electric = isElectric(car.fuelType);
  const power = [car.enginePower && `${car.enginePower} к. с.`, raw.enginePowerKw && `${raw.enginePowerKw} кВт`].filter(Boolean).join(' / ');
  const perHundred = (v: unknown) => (v ? `${v} ${electric ? 'кВт·год' : 'л'} / 100 км` : null);
  const rows: [string, unknown][] = [
    ['Рік випуску', car.year],
    ['Пробіг', formatKm(car.mileage)],
    ['Кузов', bodyLabel(car.bodyType)],
    ['Двигун', engineLabel(car)],
    ['Потужність', power],
    ['Наддув', !electric && raw.aspiration],
    ['Гібрид', raw.hybridType !== 'Не гібрид' && raw.hybridType],
    ['Коробка передач', [car.gearbox, raw.gearsCount && `${raw.gearsCount} ст.`].filter(Boolean).join(', ')],
    ['Привід', car.driveType],
    ['Витрата в місті', perHundred(raw.fuelConsumptionCity)],
    ['Витрата на трасі', perHundred(raw.fuelConsumptionHighway)],
    ['Витрата середня', perHundred(raw.fuelConsumptionCombined)],
    ['Колір', car.color],
    ['Дверей', raw.doorsCount],
    ['Місць', raw.seatsCount],
  ];

  return (
    <section>
      <h2 className="h-section">Характеристики</h2>
      <dl className="mt-4 grid gap-x-10 sm:grid-cols-2">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 border-b border-slate-200 py-2.5">
              <dt className="text-slate-600">{label}</dt>
              <dd className="text-right font-medium">{String(value)}</dd>
            </div>
          ))}
      </dl>
    </section>
  );
}

function Features({ keys }: { keys: string[] }) {
  const groups = CAR_FEATURE_CATEGORIES.map((group) => ({
    title: group.title,
    items: group.items.filter((item) => keys.includes(item.key)),
  })).filter((group) => group.items.length);
  if (!groups.length) return null;

  return (
    <section>
      <h2 className="h-section">Комплектація</h2>
      <div className="mt-4 grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {groups.map((group) => (
          <div key={group.title}>
            <h3 className="font-semibold">{group.title}</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-800 marker:text-slate-400">
              {group.items.map((item) => <li key={item.key}>{item.label}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function CarVideo({ url, title }: { url: string; title: string }) {
  const youtube = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|shorts\/|v\/|watch\?(?:.*&)?v=))([\w-]{11})/);
  if (youtube) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${youtube[1]}`}
        title={`Відео: ${title}`}
        loading="lazy"
        allowFullScreen
        className="aspect-video w-full rounded-3xl"
      />
    );
  }
  if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(url) || url.includes('.supabase.co/')) {
    return <video src={url} controls preload="metadata" playsInline className="max-h-[70vh] w-full rounded-3xl bg-black" />;
  }
  return <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="link">Дивитися відео</a>;
}

function carSchema({ card: car, photos, raw }: CarDetails) {
  const url = `${SITE_URL}${carHref(car)}`;
  const volume = parseFloat(car.engineVolume);
  return {
    '@context': 'https://schema.org',
    '@type': ['Product', 'Car'],
    '@id': `${url}#car`,
    name: `${car.title} ${car.year}`,
    url,
    sku: car.id,
    image: photos.slice(0, 10),
    description: String(raw.description || factLine(car)).slice(0, 1500),
    brand: { '@type': 'Brand', name: car.brand },
    model: car.model,
    vehicleModelDate: String(car.year),
    ...(raw.vin ? { vehicleIdentificationNumber: raw.vin } : {}),
    mileageFromOdometer: { '@type': 'QuantitativeValue', value: car.mileage, unitCode: 'KMT' },
    bodyType: bodyLabel(car.bodyType),
    fuelType: car.fuelType,
    vehicleTransmission: car.gearbox,
    driveWheelConfiguration: car.driveType,
    color: car.color || undefined,
    ...(volume
      ? {
          vehicleEngine: {
            '@type': 'EngineSpecification',
            fuelType: car.fuelType,
            engineDisplacement: { '@type': 'QuantitativeValue', value: volume, unitCode: 'LTR' },
          },
        }
      : {}),
    itemCondition: 'https://schema.org/UsedCondition',
    offers: {
      '@type': 'Offer',
      url,
      price: car.priceUsd,
      priceCurrency: 'USD',
      itemCondition: 'https://schema.org/UsedCondition',
      availability: `https://schema.org/${car.status === 'SOLD' ? 'SoldOut' : car.status === 'RESERVED' ? 'LimitedAvailability' : 'InStock'}`,
      seller: { '@id': `${SITE_URL}/#organization` },
    },
  };
}