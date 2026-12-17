import Link from 'next/link';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="GotCar, на головну">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-icon.svg" alt="" width={29} height={34} className="h-[2.125rem] w-auto" />
      <span className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-godcar-midnight'}`}>
        Got<span className={light ? 'text-[#7DA6FF]' : 'text-godcar-blue'}>Car</span>
      </span>
    </Link>
  );
}