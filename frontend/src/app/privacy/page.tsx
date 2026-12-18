import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/common/LegalPage';
import { getContacts } from '@/lib/settings';

export const revalidate = 3600;

const title = 'Політика конфіденційності';
const description = 'Які дані збирає сайт GotCar, навіщо вони потрібні, хто має до них доступ і як попросити їх видалити.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/privacy' },
  openGraph: { title, description, url: '/privacy', images: ['/og.png'] },
};

export default async function PrivacyPage() {
  const { email } = await getContacts();
  const contact = email ? <a href={`mailto:${email}`} className="link">{email}</a> : null;

  return (
    <LegalPage title={title} path="/privacy" updated="грудень 2026">
      <section>
        <h2>Хто обробляє ваші дані</h2>
        <p>
          Сайт gotcar.com.ua веде команда GotCar. Із питаннями про ваші дані пишіть{contact && <> на {contact} або</>} будь-яким
          способом зі сторінки <Link href="/contact" className="link">«Контакти»</Link>.
        </p>
      </section>

      <section>
        <h2>Які дані ми отримуємо</h2>
        <ul>
          <li><strong>Заявка на продаж авто:</strong> імʼя, телефон, місто, дані про авто та фото, які ви додали.</li>
          <li><strong>Кабінет:</strong> імʼя, електронна пошта, а також телефон і місто, якщо ви їх вказали. Пароль зберігаємо лише у вигляді хешу, тому прочитати його не можемо.</li>
          <li><strong>Обране, порівняння та збережені пошуки.</strong> Поки ви не увійшли, вони лежать тільки у вашому браузері.</li>
          <li><strong>Чат на сайті:</strong> повідомлення, які ви пишете менеджеру.</li>
          <li><strong>Статистика відвідувань:</strong> які сторінки ви відкривали, звідки прийшли, тип пристрою та браузер, IP-адреса і випадковий номер відвідувача, збережений у вашому браузері.</li>
          <li><strong>Перевірка VIN:</strong> код, який ви ввели.</li>
        </ul>
      </section>

      <section>
        <h2>Навіщо вони потрібні</h2>
        <ul>
          <li>Щоб звʼязатися з вами щодо заявки або запитання.</li>
          <li>Щоб кабінет працював на телефоні й компʼютері однаково.</li>
          <li>Щоб розуміти, які сторінки корисні, і покращувати сайт.</li>
        </ul>
        <p>На сайті немає сторонніх рекламних і аналітичних лічильників, тому рекламним мережам ваші дані не потрапляють.</p>
      </section>

      <section>
        <h2>Хто ще має до них доступ</h2>
        <p>Ми користуємося сервісами, без яких сайт не працює:</p>
        <ul>
          <li>Vercel розміщує сайт, Supabase зберігає базу даних і фото.</li>
          <li>Telegram: нова заявка на продаж разом з імʼям і телефоном надходить менеджерам GotCar у Telegram.</li>
          <li>NHTSA та Opendatabot отримують лише VIN-код, коли ви перевіряєте авто.</li>
        </ul>
      </section>

      <section>
        <h2>Скільки ми їх зберігаємо</h2>
        <p>Доки вони потрібні для роботи з вашою заявкою чи кабінетом. Щоб видалити кабінет або заявку раніше, напишіть нам.</p>
      </section>

      <section>
        <h2>Ваші права</h2>
        <p>
          За Законом України «Про захист персональних даних» ви можете дізнатися, які ваші дані ми маємо, виправити їх,
          попросити видалити або відкликати згоду на обробку. Для цього напишіть нам{contact && <> на {contact}</>}.
        </p>
      </section>
    </LegalPage>
  );
}
