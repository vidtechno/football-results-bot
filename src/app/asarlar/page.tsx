import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Search, BookOpen } from 'lucide-react';
import { clsx } from 'clsx';
import { getPaginatedCatalogue, getActiveGenres } from '@/lib/db/queries';
import { WorkCard } from '@/components/work/WorkCard';
import { CataloguePagination } from '@/components/catalogue/CataloguePagination';

export const revalidate = 30;

export const metadata: Metadata = {
  title: 'Kitoblar — o‘zbek kitoblarini onlayn o‘qish',
  description:
    'O‘zbek tilidagi kitoblar, romanlar, hikoyalar va qissalar katalogi. Bepul kitoblarni onlayn o‘qing yoki yozuvchidan elektron kitob sotib oling.',
  keywords: ['o‘zbek kitoblari', 'kitoblar onlayn', 'bepul kitoblar', 'elektron kitob', 'roman o‘qish', 'hikoyalar', 'o‘zbekcha kitoblar'],
  alternates: {
    canonical: 'https://manbora.uz/asarlar',
  },
  openGraph: {
    type: 'website',
    title: 'O‘zbek kitoblari va hikoyalari katalogi',
    description:
      'O‘zbek adabiyotining sara kitoblari, davomli hikoyalari va qissalarini Manbora’da kashf eting.',
    url: '/asarlar',
    siteName: 'Manbora',
    locale: 'uz_UZ',
    images: ['/opengraph-image'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'O‘zbek kitoblari va hikoyalari katalogi',
    description: 'Manbora’dagi sara o‘zbek kitoblari, hikoyalari va qissalari.',
    images: ['/opengraph-image'],
  },
};

interface AsarlarPageProps {
  searchParams: Promise<{
    q?: string;
    genre?: string;
    type?: 'book' | 'serialized_story';
    access?: 'free' | 'paid_full_work' | 'paid_by_chapter';
    status?: 'ongoing' | 'completed';
    sort?: 'popular' | 'newest' | 'rating' | 'price_asc' | 'price_desc';
    collection?: string;
    page?: string;
  }>;
}

export default async function AsarlarPage({ searchParams: searchParamsPromise }: AsarlarPageProps) {
  const searchParams = await searchParamsPromise;
  const query = searchParams.q || '';
  const genreSlug = searchParams.genre;
  const typeFilter = searchParams.type;
  const accessFilter = searchParams.access;
  const statusFilter = searchParams.status;
  const collectionFilter = searchParams.collection;
  const sortBy = searchParams.sort || 'newest';
  const currentPage = Math.max(1, Number(searchParams.page) || 1);

  const [catalogue, genres] = await Promise.all([
    getPaginatedCatalogue({
      page: currentPage,
      pageSize: 20,
      query: query || undefined,
      genreSlug: genreSlug || undefined,
      type: typeFilter || undefined,
      accessType: accessFilter || undefined,
      completionStatus: statusFilter || undefined,
      sortBy: sortBy,
      collection: collectionFilter || undefined,
    }),
    getActiveGenres(),
  ]);

  const { works, totalCount, totalPages } = catalogue;

  const buildUrl = (overrides: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const state: Record<string, string | undefined> = {
      type: typeFilter,
      genre: genreSlug,
      access: accessFilter,
      sort: sortBy !== 'newest' ? sortBy : undefined,
      collection: collectionFilter,
      q: query || undefined,
      ...overrides,
    };
    for (const [key, val] of Object.entries(state)) {
      if (val !== undefined && val !== '') {
        params.set(key, val);
      }
    }
    const str = params.toString();
    return str ? `/asarlar?${str}` : '/asarlar';
  };

  const sortOptions = [
    { label: 'Yangi', value: 'newest' },
    { label: 'Ommabop', value: 'popular' },
    { label: 'Reyting', value: 'rating' },
  ];
  const priceOptions = [
    { label: 'Hammasi', value: undefined },
    { label: 'Bepul', value: 'free' },
    { label: 'Pullik', value: 'paid_full_work' },
  ];
  const hasFilters = Boolean(query || genreSlug || accessFilter || typeFilter || collectionFilter || sortBy !== 'newest');

  return (
    <div className="space-y-5 pb-16 sm:space-y-6">
      <div id="catalogue-results-top" />

      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">Kitoblar</h1>
          <p className="mt-1 text-sm text-stone-500">
            O‘zbek tilidagi romanlar, qissalar va hikoyalar — bepul va pullik kitoblar bir joyda
          </p>
        </div>
        <p className="text-sm font-semibold text-stone-500">{totalCount.toLocaleString('ru-RU')} ta kitob</p>
      </header>

      <section className="rounded-3xl border border-stone-200 bg-white p-3 shadow-sm sm:p-4">
        <form method="GET" action="/asarlar" className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Kitob nomi yoki yozuvchi…"
            className="w-full rounded-2xl border border-stone-200 bg-stone-50 py-3 pl-11 pr-28 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-emerald-700 focus:bg-white focus:ring-4 focus:ring-emerald-100"
          />
          {genreSlug && <input type="hidden" name="genre" value={genreSlug} />}
          {typeFilter && <input type="hidden" name="type" value={typeFilter} />}
          {accessFilter && <input type="hidden" name="access" value={accessFilter} />}
          {sortBy !== 'newest' && <input type="hidden" name="sort" value={sortBy} />}
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900"
          >
            Qidirish
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-stone-100 p-1">
            {priceOptions.map((o) => (
              <Link
                key={o.label}
                href={buildUrl({ access: o.value, page: undefined })}
                className={clsx(
                  'rounded-lg px-3.5 py-1.5 text-sm font-semibold transition',
                  accessFilter === o.value ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-900',
                )}
              >
                {o.label}
              </Link>
            ))}
          </div>
          <div className="inline-flex items-center gap-1 rounded-xl bg-stone-100 p-1">
            {sortOptions.map((o) => (
              <Link
                key={o.value}
                href={buildUrl({ sort: o.value, collection: undefined, page: undefined })}
                className={clsx(
                  'rounded-lg px-3.5 py-1.5 text-sm font-semibold transition',
                  sortBy === o.value && !collectionFilter ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-900',
                )}
              >
                {o.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="relative mt-3 border-t border-stone-100 pt-3">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pr-8">
            <Link
              href={buildUrl({ genre: undefined, page: undefined })}
              className={clsx(
                'shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition',
                !genreSlug ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-stone-200 text-stone-600 hover:border-stone-300 hover:text-stone-900',
              )}
            >
              Barcha janrlar
            </Link>
            {genres.map((g) => {
              const active = genreSlug === g.slug;
              return (
                <Link
                  key={g.id}
                  href={buildUrl({ genre: active ? undefined : g.slug, page: undefined })}
                  className={clsx(
                    'shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition',
                    active ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-stone-200 text-stone-600 hover:border-stone-300 hover:text-stone-900',
                  )}
                >
                  {g.name}
                </Link>
              );
            })}
          </div>
          <div className="pointer-events-none absolute bottom-0 right-0 top-3 w-10 bg-gradient-to-l from-white to-transparent" />
        </div>

        {hasFilters && (
          <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3 text-sm">
            <span className="text-stone-500">
              {query ? <>“<b className="text-stone-800">{query}</b>” bo‘yicha natijalar</> : 'Filtr qo‘llangan'}
            </span>
            <Link href="/asarlar" className="font-semibold text-emerald-800 hover:underline">
              Tozalash
            </Link>
          </div>
        )}
      </section>

      {/* Works Listing Grid */}
      {works.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-[#E4E4E7] shadow-xs space-y-3">
          <BookOpen className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="font-sans font-bold text-stone-800 text-base">Kitoblar topilmadi</h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            Qidiruv so‘rovi yoki tanlangan filtrlar bo‘yicha kitob topilmadi. Boshqa filtrlarni sinab
            ko‘ring.
          </p>
          <Link
            href="/asarlar"
            className="inline-block px-4 py-2 rounded-xl bg-stone-900 text-white font-bold text-xs hover:bg-stone-800 transition-colors"
          >
            Filtrlarni tozalash
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {works.map((work) => (
              <WorkCard key={work.id} work={work} context="catalogue" />
            ))}
          </div>

          {/* Catalogue Pagination: 20 per page */}
          <CataloguePagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalCount}
            pageSize={20}
            scrollTargetId="catalogue-results-top"
          />
        </>
      )}
    </div>
  );
}
