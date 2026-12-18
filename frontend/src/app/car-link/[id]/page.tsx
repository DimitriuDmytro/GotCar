import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getCar } from '@/lib/cars';
import { carHref } from '@/lib/catalog';

/**
 * Старі посилання виду /cars/lst_... (вони стоять у постах Telegram і в пошуку) потрапляють сюди
 * через rewrite у next.config.mjs і отримують справжній 308 на нову адресу оголошення.
 * Сторінка завжди динамічна: закешований редирект Next віддає без заголовка Location.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { robots: { index: false, follow: true } };

export default async function CarLink({ params }: { params: { id: string } }) {
  const details = await getCar(decodeURIComponent(params.id));
  if (!details) notFound();
  permanentRedirect(carHref(details.card));
}
