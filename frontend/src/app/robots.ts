import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/**
 * Закриваємо лише те, що нема сенсу обходити. Кабінет, обране й порівняння мають власний noindex,
 * а сторінки фільтрів каталогу закриті метатегом, тому тут їх не згадуємо: інакше Google його не побачить.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
