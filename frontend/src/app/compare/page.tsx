import type { Metadata } from 'next';
import { CompareTable } from '@/components/account/CompareTable';

export const metadata: Metadata = { title: 'Порівняння авто', robots: { index: false, follow: true } };

export default function ComparePage() {
  return (
    <div className="page pb-16 pt-8">
      <h1 className="h-page">Порівняння авто</h1>
      <CompareTable />
    </div>
  );
}
