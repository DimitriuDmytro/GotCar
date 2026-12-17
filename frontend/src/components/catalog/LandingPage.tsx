import { notFound } from 'next/navigation';
import { type LandingKey, getLanding } from '@/lib/landing';
import { CatalogView } from './CatalogView';

export async function LandingPage({ landing: key }: { landing: LandingKey }) {
  const landing = await getLanding(key);
  if (!landing) notFound();
  return (
    <CatalogView
      title={landing.h1}
      intro={landing.intro}
      filters={landing.filters}
      crumbs={landing.crumbs}
      related={landing.related}
    />
  );
}