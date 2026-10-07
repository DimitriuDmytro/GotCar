'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { getDeviceType, getBrowserName, getOsName, trackEvent, getVisitorId } from '@/lib/analytics';

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTrackedPath = useRef<string>('');

  // 1. Page view tracking
  useEffect(() => {
    if (!pathname) return;

    const fullPath = searchParams && searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname;

    // Avoid duplicate calls for identical path in short burst
    if (lastTrackedPath.current === fullPath) return;
    lastTrackedPath.current = fullPath;

    // Small delay to allow document.title to update
    const timer = setTimeout(() => {
      api.trackPageView({
        visitorId: getVisitorId(),
        path: pathname,
        title: document.title || 'GotCar',
        referrer: document.referrer || '',
        device: getDeviceType(),
        browser: getBrowserName(),
        os: getOsName(),
      }).catch(() => {});
    }, 150);

    return () => clearTimeout(timer);
  }, [pathname, searchParams]);

  // 2. Global outbound conversion link listener
  useEffect(() => {
    function handleGlobalClick(e: MouseEvent) {
      const target = (e.target as HTMLElement)?.closest('a');
      if (!target || !target.href) return;

      const href = target.href;

      if (href.startsWith('tel:')) {
        trackEvent('CONTACT', 'PHONE_CLICK', href.replace('tel:', ''));
      } else if (href.includes('t.me') || href.includes('telegram')) {
        trackEvent('CONTACT', 'TELEGRAM_CLICK', href);
      } else if (href.includes('wa.me') || href.includes('whatsapp')) {
        trackEvent('CONTACT', 'WHATSAPP_CLICK', href);
      } else if (href.includes('viber')) {
        trackEvent('CONTACT', 'VIBER_CLICK', href);
      } else if (href.includes('instagram.com')) {
        trackEvent('CONTACT', 'INSTAGRAM_CLICK', href);
      } else if (href.includes('threads.net')) {
        trackEvent('CONTACT', 'THREADS_CLICK', href);
      }
    }

    document.addEventListener('click', handleGlobalClick, { passive: true });
    return () => {
      document.removeEventListener('click', handleGlobalClick);
    };
  }, []);

  return null;
}
