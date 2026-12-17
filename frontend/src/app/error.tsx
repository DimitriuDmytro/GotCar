'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ContactButton } from '@/components/common/ContactButton';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="page py-16 sm:py-24">
      <h1 className="h-page">Сторінка не завантажилась</h1>
      <p className="mt-3 max-w-xl text-lg leading-relaxed text-slate-700">
        Збій на нашому боці. Спробуйте ще раз, а якщо поспішаєте, зателефонуйте: менеджер підкаже, що є в наявності.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="btn-primary">Спробувати ще раз</button>
        <ContactButton className="btn-secondary">Звʼязатися з менеджером</ContactButton>
        <Link href="/" className="link inline-flex min-h-12 items-center px-3">На головну</Link>
      </div>
    </div>
  );
}
