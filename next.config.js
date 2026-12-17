/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.manbora.uz' }],
        destination: 'https://manbora.uz/:path*',
        permanent: true,
      },
      {
        source: '/kitoblar',
        destination: '/asarlar?type=book',
        permanent: true,
      },
      {
        source: '/hikoyalar',
        destination: '/asarlar?type=serialized_story',
        permanent: true,
      },
      { source: '/muallif-boling', destination: '/yozuvchi-bolish', permanent: true },
      { source: '/tiklash', destination: '/kirish', permanent: false },
      { source: '/plus', destination: '/', permanent: true },
      { source: '/tarjima-asarlar', destination: '/asarlar', permanent: true },
      { source: '/asarlar/24-soatda-qanday-yashash-kerak', destination: '/asarlar', permanent: true },
      { source: '/mualliflar/manbora', destination: '/mualliflar', permanent: true },
      { source: '/muallif/analitika', destination: '/muallif?tab=stats', permanent: false },
      // Kitob manzili tozalandi (2026-12): eski havolalar va Google indeksi yangisiga o'tadi.
      { source: '/asarlar/otkan-kunlar-e0ht/:path*', destination: '/asarlar/otkan-kunlar/:path*', permanent: true },
    ];
  },
};

module.exports = nextConfig;
