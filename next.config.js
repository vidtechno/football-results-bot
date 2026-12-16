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
      { source: '/muallif/analitika', destination: '/muallif?tab=stats', permanent: false },
    ];
  },
};

module.exports = nextConfig;
