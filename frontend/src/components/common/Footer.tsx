import Link from 'next/link';
import type { ContactInfo } from '@/lib/site';
import { MANAGER_TELEGRAM, telHref } from '@/lib/site';
import { buildFacets, cityWhere } from '@/lib/catalog';
import { getCarsInStock } from '@/lib/cars';
import { Logo } from './Logo';

const linkClass = 'inline-block py-1.5 text-slate-300 hover:text-white hover:underline';

export async function Footer({ contacts }: { contacts: ContactInfo }) {
  const facets = buildFacets(await getCarsInStock().catch(() => []));
  const brands = facets.brands.slice(0, 8);
  const cities = facets.cities.slice(0, 6);

  return (
    <footer className="bg-godcar-midnight text-[0.9375rem] text-slate-300">
      <div className="page grid gap-x-8 gap-y-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs leading-relaxed">Вживані авто з чесним описом. Допомагаємо купити та продати.</p>
          <a href={telHref(contacts.phone)} className="mt-5 block text-xl font-semibold text-white hover:underline">
            {contacts.phone}
          </a>
          <p className="mt-1">{contacts.workingHours}</p>
          {contacts.address && <p className="mt-1">{contacts.address}</p>}
          <p className="mt-3 flex flex-wrap gap-x-4">
            <a href={MANAGER_TELEGRAM} target="_blank" rel="noopener noreferrer" className={linkClass}>Telegram</a>
            {contacts.instagram && <a href={contacts.instagram} target="_blank" rel="noopener noreferrer" className={linkClass}>Instagram</a>}
            {contacts.threads && <a href={contacts.threads} target="_blank" rel="noopener noreferrer" className={linkClass}>Threads</a>}
          </p>
        </div>

        <nav aria-label="Марки авто">
          <h2 className="mb-2 font-semibold text-white">Марки</h2>
          <ul>
            {brands.map((b) => (
              <li key={b.value}>
                <Link href={`/cars/brand/${b.value}`} className={linkClass}>{b.label}</Link>
              </li>
            ))}
            <li><Link href="/cars" className={linkClass}>Усі авто</Link></li>
          </ul>
        </nav>

        <nav aria-label="Авто за містами">
          <h2 className="mb-2 font-semibold text-white">Міста</h2>
          <ul>
            {cities.map((c) => (
              <li key={c.value}>
                <Link href={`/cars/city/${c.value}`} className={linkClass}>Авто {cityWhere(c.label)}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Послуги та довідка">
          <h2 className="mb-2 font-semibold text-white">GotCar</h2>
          <ul>
            <li><Link href="/sell" className={linkClass}>Продати авто</Link></li>
            <li><Link href="/usa-cars" className={linkClass}>Авто з США</Link></li>
            <li><Link href="/vin-check" className={linkClass}>Перевірка VIN</Link></li>
            <li><Link href="/faq" className={linkClass}>Часті запитання</Link></li>
            <li><Link href="/contact" className={linkClass}>Контакти</Link></li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="page flex flex-wrap items-center gap-x-6 gap-y-1 py-5 pb-24 text-sm lg:pb-5">
          <span className="mr-auto">© {new Date().getFullYear()} GotCar</span>
          <Link href="/privacy" className={linkClass}>Конфіденційність</Link>
          <Link href="/terms" className={linkClass}>Умови</Link>
          <Link href="/cookies" className={linkClass}>Cookies</Link>
        </div>
      </div>
    </footer>
  );
}