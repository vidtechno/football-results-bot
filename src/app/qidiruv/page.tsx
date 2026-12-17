import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Search } from 'lucide-react';
import { getPaginatedCatalogue, getActiveGenres } from '@/lib/db/queries';
import { WorkCard } from '@/components/work/WorkCard';
import { CataloguePagination } from '@/components/catalogue/CataloguePagination';

export const revalidate = 15;

export const metadata: Metadata = {
  title: 'Kitoblarni qidirish',
  description: 'Kitoblar, serial hikoyalar, qissalar va sevimli mualliflaringizni nomi, janri yoki kalit so‘zlar bo‘yicha tez qidiring.',
  alternates: {
    canonical: '/qidiruv',
  },
  robots: {
    index: false,
    follow: true,
  },
};

const TRENDING_SEARCHES = [
  'Tarixiy',
  'Detektiv',
  'Fantastika',
  'Roman',
  'Biznes',
  'Psixologiya',
  'Sarguzasht',
  'Dramatik',
];

interface QidiruvPageProps {
  searchParams: Promise<{
    q?: string;
    genre?: string;
    type?: 'book' | 'serialized_story';
    access?: 'free' | 'paid_full_work' | 'paid_by_chapter';
    sort?: 'popular' | 'newest' | 'rating';
    page?: string;
  }>;
}

export default async function QidiruvPage({ searchParams: searchParamsPromise }: QidiruvPageProps) {
  const searchParams = await searchParamsPromise;
  const query = searchParams.q || '';
  const genreSlug = searchParams.genre;
  const typeFilter = searchParams.type;
  const accessFilter = searchParams.access;
  const sortBy = searchParams.sort || 'popular';
  const currentPage = Math.max(1, Number(searchParams.page) || 1);

  const [catalogue, genres] = await Promise.all([
    getPaginatedCatalogue({
      page: currentPage,
      pageSize: 20,
      query: query || undefined,
      genreSlug: genreSlug || undefined,
      type: typeFilter || undefined,
      accessType: accessFilter || undefined,
      sortBy: sortBy,
    }),
    getActiveGenres(),
  ]);

  const { works, totalCount, totalPages } = catalogue;

  return (
    <div className="space-y-6 sm:space-y-8 pb-16">
      <div id="search-results-top" />

      {/* Header */}
      <header>
        <h1 className="page-title">Qidiruv</h1>
        <p className="mt-2 text-[15px] text-stone-500">Kitob nomi, yozuvchi yoki janr bo‘yicha qidiring.</p>
      </header>

      {/* Search Box */}
      <div className="max-w-3xl space-y-3">
        <form method="GET" action="/qidiruv" className="relative">
          <Search className="w-5 h-5 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            name="q"
            defaultValue={query}
            autoFocus
            placeholder="Kitob nomi, muallif ismi, janr yoki mavzu..."
            className="w-full pl-12 pr-28 py-3.5 rounded-xl bg-white border border-stone-300 focus:border-stone-900 focus:ring-4 focus:ring-stone-900/5 outline-hidden text-base text-stone-900 placeholder-stone-400 transition-all"
          />
          {genreSlug && <input type="hidden" name="genre" value={genreSlug} />}
          {typeFilter && <input type="hidden" name="type" value={typeFilter} />}
          {accessFilter && <input type="hidden" name="access" value={accessFilter} />}

          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-5 py-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold text-sm transition-colors"
          >
            Qidirish
          </button>
        </form>

        {/* Trending Searches Tags */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-500">
          <span className="text-stone-400">Ko‘p qidiriladi:</span>
          {TRENDING_SEARCHES.map((term) => (
            <Link
              key={term}
              href={`/qidiruv?q=${encodeURIComponent(term)}`}
              className="text-stone-700 underline-offset-4 hover:text-stone-900 hover:underline"
            >
              {term}
            </Link>
          ))}
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="space-y-3 border-y border-stone-200 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          {/* Type filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={`/qidiruv${query ? `?q=${query}` : ''}`}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                !typeFilter && !accessFilter && !genreSlug
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              Barchasi
            </Link>
            <Link
              href={`/qidiruv?type=book${query ? `&q=${query}` : ''}${accessFilter ? `&access=${accessFilter}` : ''}`}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                typeFilter === 'book'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              Kitoblar
            </Link>
            <Link
              href={`/qidiruv?type=serialized_story${query ? `&q=${query}` : ''}${accessFilter ? `&access=${accessFilter}` : ''}`}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                typeFilter === 'serialized_story'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              Hikoyalar
            </Link>
            <Link
              href={`/qidiruv?access=free${query ? `&q=${query}` : ''}${typeFilter ? `&type=${typeFilter}` : ''}`}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                accessFilter === 'free'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              Bepul
            </Link>
          </div>

          {/* Results count indicator */}
          <div className="text-stone-500 text-sm">
            {totalCount > 0 ? (
              <span>Topildi: <strong className="text-stone-900">{totalCount}</strong> ta kitob</span>
            ) : (
              <span>Natijalar</span>
            )}
          </div>
        </div>

        {/* Quick Genre Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-sm">
          <Link
            href={`/qidiruv${query ? `?q=${query}` : ''}`}
            className={`px-3 py-1 rounded-full whitespace-nowrap shrink-0 transition-colors ${
              !genreSlug
                ? 'bg-stone-900 text-white border border-stone-900'
                : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-300'
            }`}
          >
            Barcha janrlar
          </Link>
          {genres.map((g) => {
            const isSelected = genreSlug === g.slug;
            return (
              <Link
                key={g.id}
                href={`/qidiruv?genre=${g.slug}${query ? `&q=${query}` : ''}${typeFilter ? `&type=${typeFilter}` : ''}`}
                className={`px-3 py-1 rounded-full whitespace-nowrap shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-stone-900 text-white border border-stone-900'
                    : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-300'
                }`}
              >
                {g.name}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Results or Empty State */}
      {works.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <Search className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="font-sans font-bold text-stone-800 text-base">Hech qanday kitob topilmadi</h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            {query
              ? `"${query}" so‘rovi bo‘yicha kitob topilmadi. So‘zni to‘g‘ri yozganingizni tekshiring yoki janrlar bo‘yicha qidiring.`
              : 'Qidirish uchun yuqoridagi maydonga kitob yoki muallif nomini kiriting.'}
          </p>
          <Link
            href="/asarlar"
            className="inline-block px-4 py-2 rounded-xl bg-stone-900 text-white font-bold text-xs hover:bg-stone-800 transition-colors"
          >
            Barcha kitoblarni ko‘rish
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4.5">
            {works.map((work) => (
              <WorkCard key={work.id} work={work} context="catalogue" />
            ))}
          </div>

          <CataloguePagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalCount}
            pageSize={20}
            scrollTargetId="search-results-top"
          />
        </>
      )}
    </div>
  );
}
