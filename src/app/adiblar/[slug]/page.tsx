import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { getClassicAuthor } from '@/lib/db/classicAuthors';
import { WorkCard } from '@/components/work/WorkCard';
import { serializeJsonLd, seoDescription, SITE_URL } from '@/lib/seo/jsonLd';

export const revalidate = 300;

interface ClassicAuthorPageProps {
  params: Promise<{ slug: string }>;
}

function titlesList(titles: string[]): string {
  if (titles.length <= 1) return titles.join('');
  return `${titles.slice(0, -1).join(', ')} va ${titles[titles.length - 1]}`;
}

export async function generateMetadata({ params: paramsPromise }: ClassicAuthorPageProps): Promise<Metadata> {
  const { slug } = await paramsPromise;
  const author = await getClassicAuthor(slug);
  // Metadata bosqichida 404 — javob kodi 200 bo'lib ketmasligi uchun.
  if (!author) notFound();

  const titles = author.works.map((w) => w.title);
  const allFree = author.works.every((w) => w.access_type === 'free');
  const canonical = `/adiblar/${author.slug}`;
  const title = `${author.name} kitoblari — onlayn ${allFree ? 'bepul ' : ''}o‘qish`;
  const description = seoDescription(
    `${author.name} kitoblari: ${titlesList(titles.map((t) => `«${t}»`))}. Manbora’da onlayn ${allFree ? 'bepul ' : ''}o‘qing — telefon yoki kompyuterda.`,
    `${author.name} kitoblarini Manbora’da onlayn o‘qing.`,
  );
  return {
    title,
    description,
    keywords: [
      `${author.name} kitoblari`,
      `${author.name} asarlari`,
      `${author.name} o‘qish`,
      ...titles.map((t) => `${t} ${author.name}`),
      ...titles.map((t) => `${t} o‘qish`),
    ],
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'Manbora',
      locale: 'uz_UZ',
      type: 'profile',
      images: author.works[0]?.cover_url ? [{ url: author.works[0].cover_url, alt: author.works[0].title }] : ['/opengraph-image'],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function ClassicAuthorPage({ params: paramsPromise }: ClassicAuthorPageProps) {
  const { slug } = await paramsPromise;
  const author = await getClassicAuthor(slug);
  if (!author) notFound();

  const url = `${SITE_URL}/adiblar/${author.slug}`;
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url,
      name: `${author.name} kitoblari`,
      mainEntity: {
        '@type': 'Person',
        name: author.name,
        url,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${author.name} kitoblari`,
      itemListElement: author.works.map((w, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Book',
          name: w.title,
          url: `${SITE_URL}/asarlar/${w.slug}`,
          image: w.cover_url || undefined,
          inLanguage: 'uz',
          author: { '@type': 'Person', name: author.name, url },
        },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Bosh sahifa', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Yozuvchilar', item: `${SITE_URL}/mualliflar` },
        { '@type': 'ListItem', position: 3, name: author.name, item: url },
      ],
    },
  ];

  return (
    <div className="space-y-6 pb-16 sm:space-y-8">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
          <Link href="/mualliflar" className="flex items-center gap-1 hover:text-stone-900">
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Yozuvchilar</span>
          </Link>
          <span>/</span>
          <span className="text-stone-900">{author.name}</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-200 pb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-stone-500">Mumtoz adib</p>
            <h1 className="page-title mt-1">{author.name}</h1>
            <p className="mt-2 max-w-2xl text-[15px] text-stone-500">
              {author.name} kitoblari Manbora’da: {titlesList(author.works.map((w) => `«${w.title}»`))}.
            </p>
          </div>
          <span className="text-sm text-stone-500">{author.works.length} ta kitob</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-5 lg:grid-cols-6">
        {author.works.map((work, i) => (
          <WorkCard key={work.id} work={work} priority={i < 4} />
        ))}
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
    </div>
  );
}
