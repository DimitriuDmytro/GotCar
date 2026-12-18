import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/common/LegalPage';

const title = 'Cookies та дані у браузері';
const description = 'Що сайт GotCar зберігає у вашому браузері, навіщо це потрібно і як це видалити.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/cookies' },
  openGraph: { title, description, url: '/cookies', images: ['/og.png'] },
};

export default function CookiesPage() {
  return (
    <LegalPage title={title} path="/cookies" updated="грудень 2026">
      <section>
        <h2>Коротко</h2>
        <p>
          GotCar не ставить рекламних cookies і не підключає сторонні лічильники. Щоб сайт працював, ми зберігаємо кілька
          записів у памʼяті вашого браузера.
        </p>
      </section>

      <section>
        <h2>Що саме зберігається</h2>
        <ul>
          <li><strong>Вхід у кабінет.</strong> Ключ сесії, щоб не вводити пароль на кожній сторінці. Діє 7 днів.</li>
          <li><strong>Обране та порівняння.</strong> Поки ви не увійшли в кабінет, списки лежать тільки у браузері.</li>
          <li><strong>Номер відвідувача.</strong> Випадковий набір символів, щоб рахувати перегляди без повторів.</li>
        </ul>
      </section>

      <section>
        <h2>Як це видалити</h2>
        <p>
          Очистіть дані сайту в налаштуваннях браузера. Після цього ви вийдете з кабінету, а обране, збережене без входу,
          зникне.
        </p>
        <p>
          Про решту даних читайте в <Link href="/privacy" className="link">політиці конфіденційності</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
