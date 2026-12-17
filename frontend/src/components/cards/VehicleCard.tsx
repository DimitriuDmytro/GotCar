import Link from 'next/link';
import { CarImage } from '@/components/common/CarImage';
import { CityPlate } from '@/components/common/CityPlate';
import { CompareButton, FavoriteButton } from './CarActions';
import {
  type CarCard,
  carHref,
  engineLabel,
  formatMileage,
  formatUah,
  formatUsd,
  toCarCard,
} from '@/lib/catalog';

interface Props {
  /** Готова картка або оголошення у форматі API. */
  car: CarCard | any;
  /** Перші фото на екрані вантажимо одразу. */
  priority?: boolean;
  headingLevel?: 'h2' | 'h3';
}

export function VehicleCard({ car: source, priority = false, headingLevel: Heading = 'h3' }: Props) {
  const car: CarCard = toCarCard(source);
  const sold = car.status === 'SOLD';
  const label = sold ? 'Продано' : car.status === 'RESERVED' ? 'Заброньовано' : car.badge;

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-slate-100">
        <CarImage
          src={car.photos[0]}
          alt={`${car.title}, ${car.year} рік`}
          fill
          priority={priority}
          sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw"
          className={`object-cover transition-transform duration-300 group-hover:scale-[1.03] ${sold ? 'opacity-70 grayscale' : ''}`}
        />
        {label && (
          <span
            className={`absolute left-3 top-3 rounded-lg px-2.5 py-1 text-sm font-semibold text-white ${
              sold ? 'bg-slate-700' : car.status === 'RESERVED' ? 'bg-amber-700' : 'bg-godcar-midnight'
            }`}
          >
            {label}
          </span>
        )}
        {car.photosCount > 1 && (
          <span className="absolute bottom-3 left-3 rounded-lg bg-black/65 px-2 py-0.5 text-sm text-white">
            {car.photosCount} фото
          </span>
        )}
      </div>

      {/* Кнопки лежать поверх посилання, щоб натискання на них не відкривало авто. */}
      <div className="absolute right-3 top-3 z-10 flex gap-2">
        <CompareButton car={car} />
        <FavoriteButton car={car} />
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <Heading className="text-lg font-semibold leading-snug text-godcar-midnight">
          <Link href={carHref(car)} className="after:absolute after:inset-0 group-hover:text-godcar-blue">
            {car.title}, {car.year}
          </Link>
        </Heading>

        <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[1.375rem] font-bold tracking-tight text-godcar-midnight">{formatUsd(car.priceUsd)}</span>
          {car.oldPriceUsd && (
            <span className="text-base text-slate-500 line-through">{formatUsd(car.oldPriceUsd)}</span>
          )}
          {car.priceUah > 0 && <span className="text-[0.9375rem] text-slate-600">{formatUah(car.priceUah)}</span>}
        </p>

        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-slate-700">
          {[formatMileage(car.mileage), car.gearbox, engineLabel(car)].filter(Boolean).join(' · ')}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9375rem] text-slate-700">
          {car.city && (
            <span className="inline-flex items-center gap-1.5">
              <CityPlate city={car.city} />
              {car.city}
            </span>
          )}
          {car.hasAccident && <span className="font-medium text-amber-800">Було ДТП</span>}
          {!car.isCustomsCleared && <span className="font-medium text-amber-800">Не розмитнене</span>}
          {car.fromUsa && <span>Зі США</span>}
        </div>
      </div>
    </article>
  );
}