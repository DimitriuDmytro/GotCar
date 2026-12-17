import type { Metadata } from 'next';
import { Profile } from '@/components/account/Profile';

export const metadata: Metadata = { title: 'Мій кабінет', robots: { index: false, follow: false } };

export default function ProfilePage() {
  return (
    <div className="page pb-16 pt-8">
      <Profile />
    </div>
  );
}
