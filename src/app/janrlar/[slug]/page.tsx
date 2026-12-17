import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { BookOpen, ChevronLeft } from 'lucide-react';
import { getActiveGenreBySlug, getPaginatedCatalogue } from '@/lib/db/queries';
import { WorkCard } from '@/components/work/WorkCard';
import { CataloguePagination } from '@/components/catalogue/CataloguePagination';
import { seoDescription, serializeJsonLd } from '@/lib/seo/jsonLd';

export const revalidate = 30;

interface GenreDetailPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    page?: string;
    sort?: 'popular' | 'newest' | 'rating' | 'price_asc' | 'price_desc';
    access?: 'free' | 'paid_full_work' | 'paid_by_chapter';
    type?: 'book' | 'serialized_story';
  }>;
}

export async function generateMetadata({ params: paramsPromise }: GenreDetailPageProps): Promise<Metadata> {
  const params = await paramsPromise;
  const genre = await getActiveGenreBySlug(params.slug);

  if (!genre) {
    // Metadata bosqichida 404 — javob kodi 200 bo'lib ketmasligi uchun (loading.tsx oqimi boshlanmasdan).
    notFound();
  }

  const canonicalPath = `/janrlar/${params.slug}`;
  // Janr tavsifi odatda bir qisqa jumla — Google uchun uni umumiy matn bilan to'ldiramiz.
  const genreIntro = (genre.description || '').trim().replace(/[.!]?$/, genre.description ? '.' : '');
  const description = seoDescription(
    `${genreIntro ? `${genreIntro} ` : ''}${genre.name} janridagi o‘zbek tilidagi kitoblar, romanlar va hikoyalarni Manbora’da onlayn o‘qing — bepul va pullik kitoblar.`,
    `${genre.name} janridagi kitoblarni Manbora’da onlayn o‘qing.`,
  );
  return {
    title: `${genre.name} kitoblari — onlayn o‘qish`,
    keywords: [`${genre.name} kitoblari`, `${genre.name.toLowerCase()} o‘qish`, `o‘zbekcha ${genre.name.toLowerCase()}`, 'o‘zbek kitoblari'],
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'website',
      title: `${genre.name} janridagi kitoblar va hikoyalar`,
      description,
      url: canonicalPath,
      siteName: 'Manbora',
      locale: 'uz_UZ',
      images: ['/opengraph-image'],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${genre.name} janridagi kitoblar va hikoyalar`,
      description,
      images: ['/opengraph-image'],
    },
  };
}

export default async function GenreDetailPage({ params: paramsPromise, searchParams: searchParamsPromise }: GenreDetailPageProps) {
  const params = await paramsPromise;
  const searchParams = await searchParamsPromise;
  const genre = await getActiveGenreBySlug(params.slug);

  if (!genre) {
    notFound();
  }

  const currentPage = Math.max(1, Number(searchParams.page) || 1);
  const sortBy = searchParams.sort || 'newest';
  const accessFilter = searchParams.access;
  const typeFilter = searchParams.type;

  const catalogue = await getPaginatedCatalogue({
    page: currentPage,
    pageSize: 20,
    genreSlug: genre.slug,
    sortBy,
    accessType: accessFilter,
    type: typeFilter,
  });

  const { works, totalCount, totalPages } = catalogue;

  return (
    <div className="space-y-6 sm:space-y-8 pb-16">
      <div id="genre-works-top" />

      {/* Breadcrumb & Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
          <Link href="/janrlar" className="hover:text-stone-900 flex items-center gap-1">
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Janrlar katalogi</span>
          </Link>
          <span>/</span>
          <span className="text-stone-900">{genre.name}</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-200 pb-6">
          <div>
            <h1 className="page-title">{genre.name}</h1>
            {genre.description && (
              <p className="mt-2 max-w-2xl text-[15px] text-stone-500">{genre.description}</p>
            )}
          </div>
          <span className="text-sm text-stone-500">{totalCount} ta kitob</span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={`/janrlar/${genre.slug}`}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              !accessFilter && !typeFilter
                ? 'bg-stone-900 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Barchasi
          </Link>
          <Link
            href={`/janrlar/${genre.slug}?type=book${accessFilter ? `&access=${accessFilter}` : ''}`}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              typeFilter === 'book'
                ? 'bg-stone-900 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Kitoblar
          </Link>
          <Link
            href={`/janrlar/${genre.slug}?type=serialized_story${accessFilter ? `&access=${accessFilter}` : ''}`}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              typeFilter === 'serialized_story'
                ? 'bg-stone-900 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Hikoyalar
          </Link>
          <Link
            href={`/janrlar/${genre.slug}?access=free${typeFilter ? `&type=${typeFilter}` : ''}`}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
              accessFilter === 'free'
                ? 'bg-stone-900 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Bepul
          </Link>
        </div>

        <div className="flex items-center gap-1">
          <span className="text-xs text-stone-400 mr-1">Tartiblash:</span>
          {[
            { label: 'Yangi', value: 'newest' },
            { label: 'Ommabop', value: 'popular' },
            { label: 'Reyting', value: 'rating' },
          ].map((s) => (
            <Link
              key={s.value}
              href={`/janrlar/${genre.slug}?sort=${s.value}${typeFilter ? `&type=${typeFilter}` : ''}${accessFilter ? `&access=${accessFilter}` : ''}`}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                sortBy === s.value
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-500 hover:text-stone-900 hover:bg-stone-100'
              }`}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Works Listing */}
      {works.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-[#E4E4E7] shadow-xs space-y-3">
          <BookOpen className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="font-sans font-bold text-stone-800 text-base">
            Bu janrda kitoblar topilmadi
          </h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            Ushbu janr bo‘yicha hozircha chop etilgan kitoblar mavjud emas yoki filtrlarga mos
            kelmadi.
          </p>
          <Link
            href={`/janrlar/${genre.slug}`}
            className="inline-block px-4 py-2 rounded-xl bg-stone-900 text-white font-bold text-xs hover:bg-stone-800 transition-colors"
          >
            Filtrlarni tozalash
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
            scrollTargetId="genre-works-top"
          />
        </>
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'CollectionPage',
                '@id': `https://manbora.uz/janrlar/${genre.slug}#collection`,
                name: `${genre.name} janridagi kitoblar`,
                description: genre.description || undefined,
                url: `https://manbora.uz/janrlar/${genre.slug}`,
                inLanguage: 'uz',
                mainEntity: {
                  '@type': 'ItemList',
                  numberOfItems: totalCount,
                  itemListElement: works.map((work, index) => ({
                    '@type': 'ListItem',
                    position: (currentPage - 1) * 20 + index + 1,
                    name: work.title,
                    url: `https://manbora.uz/asarlar/${work.slug}`,
                  })),
                },
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  {
                    '@type': 'ListItem',
                    position: 1,
                    name: 'Bosh sahifa',
                    item: 'https://manbora.uz',
                  },
                  {
                    '@type': 'ListItem',
                    position: 2,
                    name: 'Janrlar',
                    item: 'https://manbora.uz/janrlar',
                  },
                  {
                    '@type': 'ListItem',
                    position: 3,
                    name: genre.name,
                    item: `https://manbora.uz/janrlar/${genre.slug}`,
                  },
                ],
              },
            ],
          }),
        }}
      />
    </div>
  );
}
