import { api } from './api';

export function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const ua = navigator.userAgent;
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    return 'tablet';
  }
  if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

export function getBrowserName(): string {
  if (typeof window === 'undefined') return 'Other';
  const ua = navigator.userAgent;
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('Chrome/') && !ua.includes('Edg/')) return 'Chrome';
  if (ua.includes('Safari/') && !ua.includes('Chrome/')) return 'Safari';
  if (ua.includes('Firefox/')) return 'Firefox';
  if (ua.includes('OPR/') || ua.includes('Opera/')) return 'Opera';
  return 'Other';
}

export function getOsName(): string {
  if (typeof window === 'undefined') return 'Other';
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/Win/i.test(ua)) return 'Windows';
  if (/Mac/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Other';
}

export function getVisitorId(): string {
  if (typeof window === 'undefined') return 'vid_server';
  try {
    let vid = localStorage.getItem('gotcar_vid');
    if (!vid) {
      vid = 'v_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
      localStorage.setItem('gotcar_vid', vid);
    }
    return vid;
  } catch {
    return 'v_' + Math.random().toString(36).substring(2, 10);
  }
}

export async function trackEvent(
  category: 'ENGAGEMENT' | 'CONVERSION' | 'CONTACT' | 'SEARCH' | 'VIN' | 'NAVIGATION',
  action: string,
  label?: string,
  metadata?: any
) {
  try {
    const path = typeof window !== 'undefined' ? window.location.pathname : undefined;
    await api.trackEvent({
      visitorId: getVisitorId(),
      category,
      action,
      label,
      metadata,
      path,
    });
  } catch (err) {
    // Fail silently so user is never interrupted
  }
}
