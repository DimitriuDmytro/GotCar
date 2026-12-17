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
  async redirects() {
    return [{ source: '/contacts', destination: '/contact', permanent: true }];
  },
};

export default nextConfig;