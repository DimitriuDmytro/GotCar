/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    // Мало розмірів і довгий кеш: фото не змінюються, а кожен варіант витрачає ліміт Vercel.
    formats: ['image/webp'],
    deviceSizes: [640, 1080, 1920],
    imageSizes: [128, 384],
    minimumCacheTTL: 60 * 60 * 24 * 31,
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co' }],
  },
  async headers() {
    // Адмінку й службові відповіді не повинні показувати в пошуку, навіть якщо на них хтось послався.
    const hidden = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];
    return [
      { source: '/admin/:path*', headers: hidden },
      { source: '/api/:path*', headers: hidden },
    ];
  },
  async redirects() {
    return [
      { source: '/contacts', destination: '/contact', permanent: true },
      { source: '/admin/chat', destination: '/admin/messages', permanent: false },
    ];
  },
  async rewrites() {
    return {
      // Старі адреси оголошень за id: окрема динамічна сторінка відповідає редиректом на нову адресу.
      beforeFiles: [{ source: '/cars/:id(lst_[a-z0-9]+)', destination: '/car-link/:id' }],
    };
  },
};

export default nextConfig;