import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { PublicAppShell } from '@/components/layout/PublicAppShell';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { NotificationProvider } from '@/components/providers/NotificationProvider';
import { AnalyticsTracker } from '@/components/analytics/AnalyticsTracker';
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics';
import { ServiceWorkerRegistration } from '@/components/providers/ServiceWorkerRegistration';
import { SITE_KEYWORDS, ORGANIZATION_JSON_LD, SITE_URL, serializeJsonLd } from '@/lib/seo/jsonLd';

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-inter',
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-display',
  display: 'swap',
  weight: ['500', '600', '700', '800'],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://manbora.uz'),
  title: {
    default: 'Manbora — o‘zbek kitoblarini onlayn o‘qing | Kitoblar, romanlar, hikoyalar',
    template: '%s | Manbora',
  },
  description:
    'O‘zbek tilidagi kitoblar, romanlar, qissa va hikoyalarni onlayn o‘qing. Bepul va pullik kitoblar, yangi kitoblar, o‘zbek yozuvchilari — barchasi Manbora’da. O‘z kitobingizni chiqarib daromad qiling.',
  keywords: SITE_KEYWORDS,
  applicationName: 'Manbora',
  category: 'books',
  authors: [{ name: 'Manbora Jamoasi', url: 'https://manbora.uz' }],
  creator: 'Manbora',
  publisher: 'Manbora',
  formatDetection: {
    telephone: false,
    address: false,
    email: false,
  },
  alternates: {
    canonical: '/',
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    yandex: process.env.YANDEX_SITE_VERIFICATION,
  },
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph: {
    type: 'website',
    locale: 'uz_UZ',
    url: 'https://manbora.uz',
    siteName: 'Manbora',
    title: 'Manbora — o‘zbek kitoblarini onlayn o‘qing',
    description:
      'Kitoblarni onlayn o‘qing, sevimli mualliflaringizni qo‘llab-quvvatlang va o‘z kitoblaringizdan daromad toping.',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Manbora — o‘zbek kitoblari va hikoyalari platformasi',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Manbora — o‘zbek kitoblarini onlayn o‘qing',
    description:
      'Kitoblarni onlayn o‘qing, sevimli mualliflaringizni qo‘llab-quvvatlang va o‘z kitoblaringizdan daromad toping.',
    images: ['/opengraph-image'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  manifest: '/manifest.webmanifest',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" className={`${inter.variable} ${jakarta.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd({
              '@context': 'https://schema.org',
              '@graph': [
                ORGANIZATION_JSON_LD,
                {
                  '@type': 'WebSite',
                  '@id': `${SITE_URL}/#website`,
                  name: 'Manbora',
                  alternateName: ['Manbora.uz', 'Manbora kitoblar'],
                  url: SITE_URL,
                  inLanguage: 'uz',
                  publisher: { '@id': `${SITE_URL}/#organization` },
                  potentialAction: {
                    '@type': 'SearchAction',
                    target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/qidiruv?q={search_term_string}` },
                    'query-input': 'required name=search_term_string',
                  },
                },
              ],
            }),
          }}
        />
      </head>
      <body className="bg-background text-stone-900 min-h-screen flex flex-col antialiased selection:bg-amber-100 selection:text-amber-950">
        <AuthProvider>
          <NotificationProvider>
            <AnalyticsTracker />
            <ServiceWorkerRegistration />
            <PublicAppShell>{children}</PublicAppShell>
          </NotificationProvider>
        </AuthProvider>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
