import { LandingPage } from '@/components/catalog/LandingPage';
import { type LandingKey, landingMetadata } from '@/lib/landing';

export const revalidate = 300;
export const generateStaticParams = async () => [];

type Props = { params: { brand: string; model: string } };
const key = (params: Props['params']): LandingKey => ({ kind: 'brand', brand: params.brand, model: params.model });

export const generateMetadata = ({ params }: Props) => landingMetadata(key(params));

export default function Page({ params }: Props) {
  return <LandingPage landing={key(params)} />;
}
