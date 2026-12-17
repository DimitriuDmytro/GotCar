import { cityPlate } from '@/lib/catalog';

/** Місто у вигляді шматочка номерного знака: синьо-жовта смуга та код регіону. */
export function CityPlate({ city, className = '' }: { city: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-flex h-[1.375rem] shrink-0 items-center overflow-hidden rounded-sm border border-slate-400 bg-white text-[0.8125rem] font-bold leading-none tracking-wide text-godcar-midnight ${className}`}
    >
      <span className="h-full w-1.5 bg-[linear-gradient(#0057B7_50%,#FFD700_50%)]" />
      <span className="px-1.5">{cityPlate(city)}</span>
    </span>
  );
}