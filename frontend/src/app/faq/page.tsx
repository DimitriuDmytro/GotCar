import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { ContactButton } from '@/components/common/ContactButton';
import { FaqList } from '@/components/common/FaqList';
import { BUYER_FAQ, SELLER_FAQ } from '@/lib/faq';

const title = 'Часті запитання про купівлю та продаж авто';
const description = 'Як купити авто на GotCar, звідки дані про пробіг і ДТП, що показує VIN, як подати заявку на продаж.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/faq' },
  openGraph: { title, description, url: '/faq', images: ['/og.png'] },
};

export default function FaqPage() {
  return (
    <div className="page pb-16 pt-5">
      <Breadcrumbs items={[{ label: 'Часті запитання', href: '/faq' }]} />
      <div className="mt-4 max-w-3xl">
        <h1 className="h-page">Часті запитання</h1>
        <section className="mt-9">
          <h2 className="mb-4 text-xl font-bold">Купую авто</h2>
          <FaqList items={BUYER_FAQ} />
        </section>
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold">Продаю авто</h2>
          <FaqList items={SELLER_FAQ} />
        </section>
        <div className="mt-12 flex flex-col items-start gap-4 rounded-3xl bg-godcar-ice p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-lg font-semibold">Не знайшли відповіді?</p>
          <ContactButton>Запитати менеджера</ContactButton>
        </div>
      </div>
    </div>
  );
}
