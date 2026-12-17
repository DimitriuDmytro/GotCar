import type { Metadata, Viewport } from 'next';
import { Onest } from 'next/font/google';
import { Suspense } from 'react';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ComparisonProvider } from '@/context/ComparisonContext';
import { ContactsProvider } from '@/context/ContactsContext';
import { FavoritesProvider } from '@/context/FavoritesContext';
import { AuthModal } from '@/components/common/AuthModal';
import { Footer } from '@/components/common/Footer';
import { Header } from '@/components/common/Header';
import { HideOnAdmin } from '@/components/common/HideOnAdmin';
import { MobileBottomNav } from '@/components/common/MobileBottomNav';
import AnalyticsTracker from '@/components/analytics/AnalyticsTracker';
import { JsonLd } from '@/lib/jsonLd';
import { getContacts } from '@/lib/settings';
import { SITE_NAME, SITE_URL } from '@/lib/site';

const onest = Onest({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-sans',
  display: 'swap',
});

const DESCRIPTION =
  'Вживані авто в Україні з чесним описом: пробіг, ДТП, розмитнення та стан вказані в кожному оголошенні. Купити або продати авто з GotCar.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'GotCar: купити вживане авто в Україні з чесним описом',
    template: '%s | GotCar',
  },
  description: DESCRIPTION,
  formatDetection: { email: false, address: false, telephone: false },
  openGraph: {
    type: 'website',
    locale: 'uk_UA',
    siteName: SITE_NAME,
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'GotCar, вживані авто з чесним описом' }],
  },
  twitter: { card: 'summary_large_image' },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico?v=2', sizes: '48x48' },
      { url: '/favicon.svg?v=2', type: 'image/svg+xml' },
    ],
    apple: '/apple-touch-icon.png?v=2',
  },
};

export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const contacts = await getContacts();

  return (
    <html lang="uk" className={onest.variable}>
      <body className="flex min-h-screen flex-col bg-white font-sans text-godcar-midnight selection:bg-godcar-blue selection:text-white">
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Organization',
                '@id': `${SITE_URL}/#organization`,
                name: SITE_NAME,
                url: SITE_URL,
                logo: `${SITE_URL}/icon-512.png`,
                telephone: contacts.phone,
                email: contacts.email,
                areaServed: 'UA',
                sameAs: [contacts.instagram, contacts.telegram, contacts.threads].filter(Boolean),
              },
              {
                '@type': 'WebSite',
                '@id': `${SITE_URL}/#website`,
                url: SITE_URL,
                name: SITE_NAME,
                inLanguage: 'uk',
                publisher: { '@id': `${SITE_URL}/#organization` },
              },
            ],
          }}
        />
        <Suspense fallback={null}>
          <AnalyticsTracker />
        </Suspense>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-3"
        >
          Перейти до вмісту
        </a>
        <AuthProvider>
          <FavoritesProvider>
            <ComparisonProvider>
              <ContactsProvider contacts={contacts}>
                <Header />
                <main id="main" className="flex-1">
                  {children}
                </main>
                <HideOnAdmin>
                  <Footer contacts={contacts} />
                </HideOnAdmin>
                <MobileBottomNav />
                <AuthModal />
              </ContactsProvider>
            </ComparisonProvider>
          </FavoritesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}