import type { Metadata } from 'next';
import { Phone } from 'lucide-react';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { ContactButton } from '@/components/common/ContactButton';
import { FaqList } from '@/components/common/FaqList';
import { SellForm } from '@/components/sell/SellForm';
import { SELLER_FAQ } from '@/lib/faq';
import { getContacts, getMarkupUsd } from '@/lib/settings';
import { telHref } from '@/lib/site';

export const revalidate = 300;

const title = 'Продати авто: заявка за кілька хвилин';
const description =
  'Залиште телефон, марку, пробіг і ціну. Менеджер GotCar допоможе з фото та описом, опублікує оголошення й відповідатиме покупцям замість вас.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/sell' },
  openGraph: { title, description, url: '/sell', images: ['/og.png'] },
};

const STEPS = [
  ['Ви залишаєте заявку', 'Вистачить основного: авто, пробіг, ціна й телефон.'],
  ['Менеджер звʼязується з вами', 'Уточнює стан авто, допомагає з фото та описом.'],
  ['Публікуємо оголошення', 'Відповідаємо на запитання покупців замість вас.'],
];

export default async function SellPage() {
  const [contacts, markupUsd] = await Promise.all([getContacts(), getMarkupUsd()]);

  return (
    <div className="page pb-16 pt-5">
      <Breadcrumbs items={[{ label: 'Продати авто', href: '/sell' }]} />
      <div className="mt-4 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div>
          <h1 className="h-page">Продати авто через GotCar</h1>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-700">
            Розкажіть про машину, а оголошенням, фото й дзвінками займемося ми.
          </p>
          <div className="mt-8 max-w-2xl">
            <SellForm markupUsd={markupUsd} />
          </div>
        </div>

        <aside className="lg:pt-2">
          <div className="lg:sticky lg:top-24">
            <h2 className="text-xl font-bold">Що буде далі</h2>
            <ol className="mt-5 space-y-5">
              {STEPS.map(([name, text], i) => (
                <li key={name} className="flex gap-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-godcar-ice font-semibold text-godcar-blue">{i + 1}</span>
                  <span>
                    <span className="font-semibold">{name}</span>
                    <span className="mt-0.5 block text-slate-700">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-8 border-t border-slate-200 pt-6">
              <p className="font-semibold">Простіше сказати голосом?</p>
              <a href={telHref(contacts.phone)} className="mt-2 inline-flex min-h-11 items-center gap-2 text-lg font-semibold text-godcar-blue hover:underline">
                <Phone className="h-5 w-5" aria-hidden />
                {contacts.phone}
              </a>
              <p className="text-[0.9375rem] text-slate-600">{contacts.workingHours}</p>
              <ContactButton message="Добрий день! Хочу продати авто через GotCar." className="link mt-2 min-h-11">Написати в месенджер</ContactButton>
            </div>
          </div>
        </aside>
      </div>

      <section className="mt-16 max-w-3xl">
        <h2 className="h-section mb-6">Запитання продавців</h2>
        <FaqList items={SELLER_FAQ} />
      </section>
    </div>
  );
}
