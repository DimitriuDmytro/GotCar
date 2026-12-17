import type { Metadata } from 'next';
import { MessageCircle, Phone, Send } from 'lucide-react';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { InstagramIcon, ThreadsIcon } from '@/components/common/Icons';
import { getContacts } from '@/lib/settings';
import { managerLink, telHref } from '@/lib/site';

export const revalidate = 300;

const title = 'Контакти: телефон, Telegram, Viber, WhatsApp';
const description = 'Зателефонуйте або напишіть менеджеру GotCar, щоб запитати про авто з каталогу або продати своє.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/contact' },
  openGraph: { title, description, url: '/contact', images: ['/og.png'] },
};

export default async function ContactPage() {
  const c = await getContacts();
  const messengers = [
    { label: 'Telegram', href: managerLink(), icon: Send, color: 'text-[#1B86BD]' },
    { label: 'Viber', href: c.viber, icon: MessageCircle, color: 'text-[#6D57D8]' },
    { label: 'WhatsApp', href: c.whatsapp, icon: MessageCircle, color: 'text-[#128C4B]' },
  ].filter((m) => m.href);
  const social = [
    { label: 'Telegram-канал', href: c.telegram, icon: Send },
    { label: 'Instagram', href: c.instagram, icon: InstagramIcon },
    { label: 'Threads', href: c.threads, icon: ThreadsIcon },
  ].filter((s) => s.href);

  return (
    <div className="page pb-16 pt-5">
      <Breadcrumbs items={[{ label: 'Контакти', href: '/contact' }]} />
      <h1 className="h-page mt-4">Контакти</h1>
      <div className="mt-8 grid gap-x-14 gap-y-12 lg:grid-cols-2">
        <section>
          <h2 className="text-xl font-bold">Подзвонити</h2>
          <a href={telHref(c.phone)} className="mt-2 inline-flex min-h-14 items-center gap-3 text-[1.75rem] font-bold tracking-tight text-godcar-blue hover:underline sm:text-4xl">
            <Phone className="h-7 w-7" aria-hidden />
            {c.phone}
          </a>
          <p className="text-lg text-slate-700">{c.workingHours}</p>

          <h2 className="mt-10 text-xl font-bold">Написати</h2>
          <div className="mt-4 grid max-w-md gap-2.5">
            {messengers.map(({ label, href, icon: Icon, color }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full justify-start">
                <Icon className={`h-5 w-5 ${color}`} aria-hidden />
                {label}
              </a>
            ))}
          </div>
        </section>

        <section className="space-y-8">
          {c.address && (
            <div>
              <h2 className="text-xl font-bold">Адреса</h2>
              <p className="mt-2 text-lg leading-relaxed text-slate-700">{c.address}</p>
            </div>
          )}
          {c.email && (
            <div>
              <h2 className="text-xl font-bold">Пошта</h2>
              <a href={`mailto:${c.email}`} className="link mt-1 inline-block py-2 text-lg">{c.email}</a>
            </div>
          )}
          <div>
            <h2 className="text-xl font-bold">Нові авто в соцмережах</h2>
            <ul className="mt-2">
              {social.map(({ label, href, icon: Icon }) => (
                <li key={label}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center gap-2.5 text-lg">
                    <Icon className="h-5 w-5" aria-hidden />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-xl font-bold">Авто в різних містах</h2>
            <p className="mt-2 max-w-prose text-lg leading-relaxed text-slate-700">
              Місто вказане в кожному оголошенні. Про огляд домовляйтеся з менеджером заздалегідь.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
