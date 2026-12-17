import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronRight } from 'lucide-react';
import { getGenresWithCounts } from '@/lib/db/queries';
import { GENRE_GROUPS } from '@/lib/config/genreGroups';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Kitob janrlari — roman, qissa, detektiv va boshqalar',
  description:
    'O‘zbek adabiyoti va jahon kitoblari janrlar bo‘yicha: Roman, Qissa, Detektiv, Fantastika, Tarixiy, Biznes va boshqalar.',
  alternates: {
    canonical: '/janrlar',
  },
  openGraph: {
    type: 'website',
    title: 'Kitob va hikoyalar janrlari',
    description:
      'Romantika, drama, detektiv, fantastika, biznes, IT, psixologiya va boshqa janrlardagi o‘zbekcha kitoblar.',
    url: '/janrlar',
    siteName: 'Manbora',
    locale: 'uz_UZ',
    images: ['/opengraph-image'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kitob va hikoyalar janrlari',
    description: 'Manbora’dagi kitoblarni janr bo‘yicha toping.',
    images: ['/opengraph-image'],
  },
};

export default async function JanrlarPage() {
  const genres = await getGenresWithCounts();
  const genreBySlug = new Map(genres.map((genre) => [genre.slug, genre]));

  return (
    <div className="pb-16">
      <header className="border-b border-stone-200 pb-6">
        <h1 className="page-title">Janrlar</h1>
        <p className="mt-2 max-w-2xl text-[15px] text-stone-500">
          Badiiy kitoblardan biznes va texnologiyagacha — o‘zingizga mos yo‘nalishni tanlang.
        </p>
      </header>

      <div className="mt-8 space-y-12">
        {GENRE_GROUPS.map((group) => {
          const groupGenres = group.slugs.map((slug) => genreBySlug.get(slug)).filter(Boolean);
          if (groupGenres.length === 0) return null;
          return (
            <section key={group.id} aria-labelledby={`group-${group.id}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id={`group-${group.id}`} className="font-display text-xl font-extrabold text-stone-900 sm:text-2xl">
                  {group.title}
                </h2>
                <p className="text-sm text-stone-500">{group.description}</p>
              </div>
              <ul className="mt-4 grid border-t border-stone-200 sm:grid-cols-2 lg:grid-cols-3 sm:gap-x-8">
                {groupGenres.map(
                  (genre) =>
                    genre && (
                      <li key={genre.id} className="border-b border-stone-200">
                        <Link href={`/janrlar/${genre.slug}`} className="group flex items-center gap-3 py-4">
                          <span className="min-w-0 flex-1">
                            <span className="block text-base font-semibold text-stone-900 group-hover:text-emerald-700">
                              {genre.name}
                            </span>
                            {genre.description && (
                              <span className="mt-0.5 block truncate text-sm text-stone-500">{genre.description}</span>
                            )}
                          </span>
                          <span className="shrink-0 text-sm tabular-nums text-stone-400">{genre.works_count}</span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-stone-300 transition-transform group-hover:translate-x-0.5 group-hover:text-stone-500" />
                        </Link>
                      </li>
                    ),
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
