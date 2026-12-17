import type { Metadata } from 'next';
import Link from 'next/link';
import { VehicleCard } from '@/components/cards/VehicleCard';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { ContactButton } from '@/components/common/ContactButton';
import { getCarsInStock } from '@/lib/cars';
import { filterCars, sortCars } from '@/lib/catalog';

export const revalidate = 300;

const title = 'Авто зі США: вживані машини в Україні з описом пошкоджень';
const description =
  'Авто, пригнані зі США, які вже в Україні. В оголошенні вказано, чи було ДТП, що ремонтували й чи розмитнене авто. Що перевірити перед купівлею.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/usa-cars' },
  openGraph: { title, description, url: '/usa-cars', images: ['/og.png'] },
};

const CHECKS = [
  ['Фото з аукціону', 'За VIN їх часто можна знайти в пошуку. Видно, яким авто було до ремонту і чи чесно описане пошкодження.'],
  ['Звіт Carfax або AutoCheck', 'Показує пробіг за роками, кількість власників, страхові випадки та тип документа: Clean, Salvage або Rebuilt.'],
  ['Подушки й ремені', 'Чи спрацьовували, чим замінені та чи не заглушені помилки в блоці SRS. Це перевіряє діагност на СТО.'],
  ['Геометрія кузова', 'Після сильного удару важлива не фарба, а лонжерони й стійки. Потрібні підйомник і вимірювання.'],
  ['Світло та навігація', 'Американські фари й поворотники відрізняються від європейських. Запитайте, чи їх переробили та чи є українська мова в мультимедіа.'],
];

export default async function UsaCarsPage() {
  const cars = sortCars(filterCars(await getCarsInStock(), { origin: 'usa' }));

  return (
    <div className="page pb-16 pt-5">
      <Breadcrumbs items={[{ label: 'Авто зі США', href: '/usa-cars' }]} />
      <h1 className="h-page mt-4">Авто зі США, які вже в Україні</h1>
      <p className="mt-3 max-w-3xl text-lg leading-relaxed text-slate-700">
        Більшість американських авто потрапляє сюди після страхового випадку. Це не привід відмовлятися, якщо відомо, що
        саме було пошкоджено. Тому дивіться на рядок про ДТП в оголошенні.
      </p>

      {cars.length > 0 ? (
        <>
          <div className="mt-9 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {cars.slice(0, 12).map((car, i) => (
              <VehicleCard key={car.id} car={car} priority={i < 3} headingLevel="h2" />
            ))}
          </div>
          {cars.length > 12 && <Link href="/cars?origin=usa" className="btn-secondary mt-9">Показати всі {cars.length}</Link>}
        </>
      ) : (
        <p className="mt-8 rounded-3xl bg-godcar-ice p-6 text-lg">
          Зараз таких авто в наявності немає. <Link href="/cars" className="link">Подивіться весь каталог</Link>.
        </p>
      )}

      <div className="mt-16 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <section>
          <h2 className="h-section">Що перевірити в авто зі США</h2>
          <dl className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
            {CHECKS.map(([name, text]) => (
              <div key={name} className="grid gap-1 py-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
                <dt className="font-semibold">{name}</dt>
                <dd className="leading-relaxed text-slate-700">{text}</dd>
              </div>
            ))}
          </dl>
          <Link href="/vin-check" className="link mt-5 inline-block py-2">Розшифрувати VIN безкоштовно</Link>
        </section>

        <aside className="self-start rounded-3xl bg-godcar-ice p-6">
          <h2 className="text-xl font-bold">Не знайшли потрібного?</h2>
          <p className="mt-2 leading-relaxed text-slate-700">
            Напишіть модель, рік і бюджет. Менеджер підкаже, що є зараз і чи варто чекати на привезене авто.
          </p>
          <ContactButton message="Добрий день! Шукаю авто зі США. Модель, рік і бюджет: " className="btn-primary mt-5 w-full">Написати менеджеру</ContactButton>
        </aside>
      </div>
    </div>
  );
}
