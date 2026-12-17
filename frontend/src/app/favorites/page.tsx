import type { Metadata } from 'next';
import { FavoritesList } from '@/components/account/FavoritesList';

export const metadata: Metadata = { title: 'Обране', robots: { index: false, follow: true } };

export default function FavoritesPage() {
  return (
    <div className="page pb-16 pt-8">
      <h1 className="h-page">Обране</h1>
      <FavoritesList />
    </div>
  );
}
