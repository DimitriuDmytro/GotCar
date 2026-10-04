import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ComparisonProvider } from '@/context/ComparisonContext';
import { Header } from '@/components/common/Header';
import { Footer } from '@/components/common/Footer';
import { MobileBottomNav } from '@/components/common/MobileBottomNav';
import { AuthModal } from '@/components/common/AuthModal';

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GotCar — Преміальна автомобільна онлайн-платформа України',
  description:
    'Знайди своє авто. Перевірені пропозиції від команди GotCar з повною перевіркою історії, VIN та технічного стану.',
  keywords: ['автобазар', 'автомобілі Україна', 'купити авто Київ', 'перевірені авто', 'GotCar'],
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uk" className={inter.variable}>
      <body className="min-h-screen flex flex-col bg-[#EAF0F8] text-[#080D18] antialiased selection:bg-[#246BFD] selection:text-white">
        <AuthProvider>
          <ComparisonProvider>
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
            <MobileBottomNav />
            <AuthModal />
          </ComparisonProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
