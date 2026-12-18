import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Chat } from '@/components/account/Chat';

export const metadata: Metadata = { title: 'Повідомлення', robots: { index: false, follow: false } };

export default function MessagesPage() {
  return (
    <div className="page pb-6 pt-8">
      <Suspense fallback={null}>
        <Chat />
      </Suspense>
    </div>
  );
}
