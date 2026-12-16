import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/mualliflar',
          '/mualliflar/',
          '/asarlar',
          '/asarlar/',
          '/janrlar',
          '/janrlar/',
          '/yozuvchi-bolish',
          '/yordam',
        ],
        disallow: [
          '/diyoration',
          '/diyoration/',
          '/api',
          '/api/',
          '/kabinet',
          '/kabinet/',
          '/kutubxona',
          '/kutubxona/',
          '/bildirishnomalar',
          '/bildirishnomalar/',
          '/muallif$',
          '/muallif/',
          '/kirish',
          '/royxatdan-otish',
          '/tiklash',
          '/hisob/',
          '/sozlamalar',
          '/qaydlar',
          '/mutolaa',
          '/qidiruv?',
        ],
      },
    ],
    sitemap: ['https://manbora.uz/sitemap.xml', 'https://manbora.uz/sitemap-images.xml'],
    host: 'https://manbora.uz',
  };
}
