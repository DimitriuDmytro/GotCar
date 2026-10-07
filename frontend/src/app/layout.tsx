import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Suspense } from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { ComparisonProvider } from '@/context/ComparisonContext';
import { FavoritesProvider } from '@/context/FavoritesContext';
import { Header } from '@/components/common/Header';
import { Footer } from '@/components/common/Footer';
import { MobileBottomNav } from '@/components/common/MobileBottomNav';
import { AuthModal } from '@/components/common/AuthModal';
import AnalyticsTracker from '@/components/analytics/AnalyticsTracker';

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://gotcar.com.ua';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'GotCar — Преміальна автомобільна онлайн-платформа України',
    template: '%s | GotCar',
  },
  description:
    'Купівля, продаж та перевірка перевірених автомобілів в Україні. 100% перевірка історії за VIN, чесний технічний стан, прозорі ціни та повний юридичний супровід від експертів GotCar.',
  keywords: [
    'автобазар Україна',
    'купити авто Київ',
    'перевірені автомобілі',
    'GotCar',
    'продаж авто',
    'перевірка авто за vin',
    'авто з пробігом',
    'автохаб Київ',
    'електромобілі Україна',
    'позашляховики',
  ],
  authors: [{ name: 'GotCar Team', url: SITE_URL }],
  creator: 'GotCar Automotive Platform',
  publisher: 'GotCar',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: 'website',
    locale: 'uk_UA',
    url: SITE_URL,
    siteName: 'GotCar',
    title: 'GotCar — Автомобілі, яким можна довіряти',
    description:
      'Сучасна автомобільна онлайн-платформа України. Ми перевіряємо, фотографуємо та супроводжуємо кожен автомобіль від першого огляду до передачі ключів.',
    images: [
      {
        url: '/logo.png',
        width: 1200,
        height: 630,
        alt: 'GotCar — Преміальна автомобільна онлайн-платформа України',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GotCar — Преміальна автомобільна онлайн-платформа України',
    description:
      'Купівля, продаж та перевірка перевірених автомобілів в Україні. 100% перевірка історії за VIN та юридичний супровід.',
    images: ['/logo.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};

const autoDealerSchema = {
  '@context': 'https://schema.org',
  '@type': 'AutoDealer',
  '@id': `${SITE_URL}#autodealer`,
  name: 'GotCar',
  alternateName: 'Автохаб GotCar',
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  image: `${SITE_URL}/logo.png`,
  description:
    'Преміальна автомобільна онлайн-платформа України. Продаж та підбір перевірених автомобілів з повною історією.',
  telephone: '+380994914288',
  email: 'gotcarofficial@gmail.com',
  priceRange: '$$$',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Київ',
    addressCountry: 'UA',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 50.4501,
    longitude: 30.5234,
  },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '09:00',
      closes: '20:00',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Sunday'],
      opens: '10:00',
      closes: '18:00',
    },
  ],
  sameAs: [
    'https://www.threads.net/@gotcar.official',
    'https://www.instagram.com/gotcar.official',
    'https://t.me/gotcarofficial',
  ],
};

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}#website`,
  url: SITE_URL,
  name: 'GotCar',
  description: 'Преміальна автомобільна онлайн-платформа України',
  inLanguage: 'uk-UA',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/cars?search={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uk" className={inter.variable}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(autoDealerSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#EAF0F8] text-[#080D18] antialiased selection:bg-[#246BFD] selection:text-white">
        <Suspense fallback={null}>
          <AnalyticsTracker />
        </Suspense>
        <AuthProvider>
          <FavoritesProvider>
            <ComparisonProvider>
              <Header />
              <main className="flex-1">{children}</main>
              <Footer />
              <MobileBottomNav />
              <AuthModal />
            </ComparisonProvider>
          </FavoritesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
