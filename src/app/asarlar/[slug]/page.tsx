import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { BookOpen, Lock, ChevronRight, ChevronDown } from 'lucide-react';
import { getWorkBySlug, getWorkMetadataBySlug } from '@/lib/db/queries';
import { getCurrentProfile, createServerClient, createAdminClient } from '@/lib/supabase/server';
import { formatUZS } from '@/lib/utils/currency';
import { WorkSocialToolbar } from '@/components/social/WorkSocialToolbar';
import { WorkReviewsSection } from '@/components/reviews/WorkReviewsSection';
import { getPublicWorkAuthorName, getPublicWorkAuthorHref, classicAuthorSlug } from '@/lib/utils/workAttribution';
import { WorkAnalyticsTracker } from '@/components/analytics/WorkAnalyticsTracker';
import { getWorkChaptersAccessMap } from '@/lib/security/access';
import { hasSelfNumberedTitles } from '@/lib/utils/chapterTitles';
import { seoDescription, serializeJsonLd, workKeywords, SITE_URL } from '@/lib/seo/jsonLd';

export const revalidate = 30;

interface WorkDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params: paramsPromise }: WorkDetailPageProps): Promise<Metadata> {
  const params = await paramsPromise;
  const { work } = await getWorkMetadataBySlug(params.slug);
  if (!work || work.status === 'archived') {
    return { title: 'Kitob topilmadi' };
  }

  const authorName = work.authorName;
  const canonicalPath = `/asarlar/${work.slug}`;
  const kind = work.type === 'serialized_story' ? 'hikoya' : 'kitob';
  const priceNote = work.access_type === 'free' ? 'bepul' : 'onlayn';
  // Tavsif o'zi kitob nomi bilan boshlansa, "«Nom» — Muallif kitobi." qo'shimchasini takrorlamaymiz.
  const plainDescription = (work.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const normTitle = (v: string) => v.toLowerCase().replace(/[«»"“”„‘’'`ʻʼ]/g, '');
  const descriptionStartsWithTitle = normTitle(plainDescription.slice(0, work.title.length + 4)).includes(normTitle(work.title));
  const description = seoDescription(
    descriptionStartsWithTitle ? plainDescription : `«${work.title}» — ${authorName} ${kind}i. ${plainDescription}`,
    `«${work.title}» — ${authorName}. ${kind[0].toUpperCase()}${kind.slice(1)}ni Manbora’da ${priceNote} o‘qing.`,
  );
  const fullTitle = `${work.title} — ${authorName} | ${priceNote === 'bepul' ? 'Bepul o‘qish' : 'Onlayn o‘qish'}`;
  const shortTitle = `${work.title} — ${authorName}`;
  const title = fullTitle.length <= 65 ? fullTitle : shortTitle.length <= 65 ? shortTitle : work.title;
  const image = work.cover_url
    ? [{ url: work.cover_url, alt: `${work.title} — ${authorName} kitob muqovasi` }]
    : [];

  return {
    title,
    description,
    authors: [
      {
        name: authorName,
        url: work.credited_author_name?.trim()
          ? /manbora/i.test(work.credited_author_name)
            ? undefined
            : `/adiblar/${classicAuthorSlug(work.credited_author_name)}`
          : work.authorUsername
            ? `/mualliflar/${work.authorUsername}`
            : undefined,
      },
    ],
    category: work.genres[0]?.name,
    keywords: workKeywords({
      title: work.title,
      authorName,
      genres: work.genres.map((g: { name: string }) => g.name),
      isFree: work.access_type === 'free',
      kind,
    }),
    alternates: {
      canonical: canonicalPath,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    openGraph: {
      type: 'article',
      title,
      description,
      url: canonicalPath,
      siteName: 'Manbora',
      locale: 'uz_UZ',
      publishedTime: work.published_at || work.created_at,
      modifiedTime: work.updated_at,
      authors: [authorName],
      images: image,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: work.cover_url ? [work.cover_url] : ['/opengraph-image'],
    },
  };
}

export default async function WorkDetailPage({ params: paramsPromise }: WorkDetailPageProps) {
  const params = await paramsPromise;
  // Public book data and viewer identity are independent; start both together.
  const profilePromise = getCurrentProfile();
  const publicWorkPromise = getWorkBySlug(params.slug, null);
  const [profile, publicWork] = await Promise.all([profilePromise, publicWorkPromise]);
  const supabase = await createServerClient();
  const { work, chapters } = publicWork;

  if (!work || work.status === 'archived') {
    notFound();
  }

  const accessPromise = profile
    ? getWorkChaptersAccessMap(profile.id, work.id, chapters, {
        authorId: work.author_id,
        workAccessType: work.access_type,
        fullWorkPrice: Number(work.full_work_price || 0),
        isAdmin: Boolean(profile.is_admin),
      })
    : Promise.resolve(publicWork.chapterAccessMap);

  const isFree = work.access_type === 'free';
  const isPaidFullWork = !isFree;

  const authorName = getPublicWorkAuthorName(work);
  const authorHref = getPublicWorkAuthorHref(work);
  const firstChapter = chapters.length > 0 ? chapters[0] : null;

  // Fetch social follower count and follow state server-side
  const followPromise = work.id
    ? Promise.all([
        supabase
          .from('work_follows')
          .select('id', { count: 'exact', head: true })
          .eq('work_id', work.id),
        profile?.id
          ? supabase
              .from('work_follows')
              .select('id')
              .eq('work_id', work.id)
              .eq('user_id', profile.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ])
    : Promise.resolve([{ count: 0 }, { data: null }] as any);
  // Qurilmalararo sinxron: o'quvchi qayerda to'xtagan bo'lsa, shu joydan davom etadi.
  const progressPromise = profile
    ? createAdminClient()
        .from('reading_progress')
        .select('chapter_id, page_index, percentage')
        .eq('user_id', profile.id)
        .eq('work_id', work.id)
        .maybeSingle()
        .then((r) => r) // so'rovni darhol boshlaydi (Supabase builder o'zi kechiktiriladi)
    : Promise.resolve({ data: null as null | { chapter_id: string; page_index: number; percentage: number } });
  const [chapterAccessMap, [{ count }, followCheck]] = await Promise.all([
    accessPromise,
    followPromise,
  ]);
  // progressPromise yuqorida boshlangan — boshqa so'rovlar bilan parallel ishlaydi.
  const { data: progressRow } = await progressPromise;
  const resumeChapter = progressRow ? chapters.find((c) => c.id === progressRow.chapter_id) || null : null;
  const resumePage = Math.max(1, Number(progressRow?.page_index || 1));
  const canResume = Boolean(resumeChapter) && !(resumeChapter === firstChapter && resumePage <= 1);
  if (work.is_archived) {
    const canSeeArchived =
      Boolean(profile) &&
      (profile!.id === work.author_id ||
        Boolean(profile!.is_admin) ||
        Object.values(chapterAccessMap).some((entry) => entry?.isPurchased));
    if (!canSeeArchived) notFound();
  }
  const followerCount = count || 0;
  const initialIsFollowing = Boolean(followCheck.data);
  // Kitob ochiq: sotib olingan, muallif yoki admin.
  const isWorkUnlocked = chapters.some((ch) => {
    const access = chapterAccessMap[ch.id];
    return Boolean(access && !access.isLocked && access.accessReason !== 'free');
  });
  const workUrl = `https://manbora.uz/asarlar/${work.slug}`;
  const authorUrl = authorHref ? `https://manbora.uz${authorHref}` : undefined;
  const workSchemaType = work.type === 'serialized_story' ? 'ShortStory' : 'Book';
  const genreNames = (work.genres || []).map((genre) => genre.name).filter(Boolean);
  const paidOffer =
    !isFree && Number(work.full_work_price || 0) > 0
      ? {
          '@type': 'Offer',
          url: workUrl,
          price: Number(work.full_work_price || 0),
          priceCurrency: 'UZS',
          availability: 'https://schema.org/InStock',
        }
      : undefined;
  const workStructuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': workSchemaType,
        '@id': `${workUrl}#work`,
        name: work.title,
        headline: work.title,
        url: workUrl,
        mainEntityOfPage: { '@type': 'WebPage', '@id': workUrl },
        description: work.description || undefined,
        image: work.cover_url
          ? { '@type': 'ImageObject', url: work.cover_url, caption: `${work.title} muqovasi` }
          : undefined,
        datePublished: work.published_at || work.created_at || undefined,
        dateModified: work.updated_at || undefined,
        genre: genreNames.length > 0 ? genreNames : undefined,
        author: {
          '@type': 'Person',
          name: authorName,
          url: authorUrl,
          ...(authorUrl ? { '@id': `${authorUrl}#person` } : {}),
        },
        keywords: genreNames.join(', ') || undefined,
        bookFormat: work.type === 'serialized_story' ? undefined : 'https://schema.org/EBook',
        publisher: {
          '@type': 'Organization',
          '@id': 'https://manbora.uz/#organization',
          name: 'Manbora',
          url: 'https://manbora.uz',
        },
        inLanguage: work.language || 'uz',
        isAccessibleForFree: isFree,
        wordCount: Number(work.total_words || 0) || undefined,
        offers: paidOffer,
        aggregateRating:
          Number(work.rating_count || 0) > 0
            ? {
                '@type': 'AggregateRating',
                ratingValue: Number(work.average_rating || 5),
                reviewCount: Number(work.rating_count || 1),
                bestRating: 5,
                worstRating: 1,
              }
            : undefined,
        hasPart: chapters.map((chapter) => ({
          '@type': 'Chapter',
          name: chapter.title,
          position: chapter.chapter_number,
          url: `${workUrl}/${chapter.slug}`,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${workUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Bosh sahifa', item: 'https://manbora.uz' },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Kitoblar',
            item: `${SITE_URL}/asarlar`,
          },
          { '@type': 'ListItem', position: 3, name: work.title, item: workUrl },
        ],
      },
    ],
  };

  const readMinutes = Math.max(1, Math.round(Number(work.total_words || 0) / 200));
  const ratingCount = Number(work.rating_count || 0);
  const ratingValue = Number(work.average_rating || 0);
  const viewCount = Number(work.view_count || 0);
  const priceLabel = isFree ? 'Bepul' : formatUZS(work.full_work_price || 0);
  const needsPurchase = isPaidFullWork && !isWorkUnlocked;
  const metaItems = [
    ratingCount > 0 ? `★ ${ratingValue.toFixed(1)} (${ratingCount})` : null,
    `${chapters.length} ta bob`,
    Number(work.total_words || 0) > 0 ? `~${readMinutes} daqiqa` : null,
    viewCount > 0 ? `${viewCount.toLocaleString('ru-RU')} marta ko‘rilgan` : null,
    work.completion_status === 'completed' ? 'Tugallangan' : 'Davom etmoqda',
  ].filter(Boolean) as string[];

  const VISIBLE_CHAPTERS = 12;
  const selfNumberedTitles = hasSelfNumberedTitles(chapters);
  const renderChapter = (ch: (typeof chapters)[number]) => {
    const access = chapterAccessMap[ch.id];
    const isLocked = access ? access.isLocked : !ch.is_free || isPaidFullWork;
    const reason = access?.accessReason;
    const status =
      reason === 'author'
        ? { text: 'Muallif', tone: 'text-violet-700' }
        : reason === 'admin'
          ? { text: 'Admin', tone: 'text-sky-700' }
          : reason === 'purchased' || reason === 'entitled'
            ? { text: 'Sotib olingan', tone: 'text-emerald-700' }
            : !isLocked && !isFree
              ? { text: 'Bepul', tone: 'text-emerald-700' }
              : null;
    return (
      <li key={ch.id}>
        <Link
          href={`/asarlar/${work.slug}/${ch.slug}`}
          prefetch={!isLocked}
          className="group flex items-center gap-4 py-3.5 transition-colors hover:bg-stone-50 sm:px-2"
        >
          {!selfNumberedTitles && (
            <span className="w-7 shrink-0 text-sm tabular-nums text-stone-400">
              {String(ch.chapter_number).padStart(2, '0')}
            </span>
          )}
          <span className="min-w-0 flex-1 truncate text-[15px] text-stone-900 group-hover:text-emerald-700">
            {ch.title}
          </span>
          {status ? (
            <span className={`shrink-0 text-xs font-semibold ${status.tone}`}>{status.text}</span>
          ) : isLocked ? (
            <Lock className="h-4 w-4 shrink-0 text-stone-400" aria-label="Yopiq" />
          ) : null}
          <ChevronRight className="h-4 w-4 shrink-0 text-stone-300 group-hover:text-stone-500" />
        </Link>
      </li>
    );
  };

  return (
    <div className="pb-24 md:pb-16">
      <WorkAnalyticsTracker workId={work.id} />

      <nav aria-label="Yo‘l" className="flex items-center gap-1.5 text-[13px] text-stone-500 min-w-0">
        <Link href="/" className="hover:text-stone-900 transition-colors shrink-0">Bosh sahifa</Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-300 shrink-0" />
        <Link href="/asarlar" className="hover:text-stone-900 transition-colors shrink-0">Kitoblar</Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-300 shrink-0" />
        <span className="text-stone-700 truncate">{work.title}</span>
      </nav>

      <article className="mt-6 grid gap-8 md:grid-cols-[240px_1fr] lg:grid-cols-[280px_1fr] md:gap-12">
        <div className="mx-auto w-44 sm:w-56 md:w-full">
          <div className="book-cover relative aspect-[2/3] w-full overflow-hidden rounded-md bg-stone-200">
            {work.cover_url ? (
              <Image
                src={work.cover_url}
                alt={`${work.title} — ${authorName} kitobi muqovasi`}
                fill
                priority
                sizes="(max-width: 768px) 224px, 280px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col justify-between bg-stone-900 p-5 text-white">
                <BookOpen className="h-6 w-6 text-emerald-400" />
                <div>
                  <p className="font-display text-xl font-bold leading-tight">{work.title}</p>
                  <p className="mt-2 text-xs text-stone-400">{authorName}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0">
          {work.genres && work.genres.length > 0 && (
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-medium text-emerald-700">
              {work.genres.map((g) => (
                <Link key={g.id} href={`/asarlar?genre=${g.slug}`} className="hover:underline underline-offset-4">
                  {g.name}
                </Link>
              ))}
              {work.type === 'serialized_story' && <span className="text-amber-700">Hikoya</span>}
            </p>
          )}

          <h1 className="mt-2 font-display text-3xl font-extrabold leading-[1.1] text-stone-900 sm:text-[42px]">
            {work.title}
          </h1>

          <p className="mt-3 text-base text-stone-600">
            {authorHref ? (
              <Link href={authorHref} className="font-semibold text-stone-900 hover:underline underline-offset-4">
                {authorName}
              </Link>
            ) : (
              <span className="font-semibold text-stone-900">{authorName}</span>
            )}
          </p>

          <ul className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-stone-500">
            {metaItems.map((item, index) => (
              <li key={item} className="flex items-center gap-2">
                {index > 0 && <span aria-hidden className="h-1 w-1 rounded-full bg-stone-300" />}
                <span className={item.startsWith('★') ? 'font-semibold text-stone-800' : undefined}>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-stone-500">{isFree ? 'Narxi' : needsPurchase ? 'To‘liq kitob narxi' : 'Holati'}</p>
                <p className={`mt-0.5 text-2xl font-bold ${isFree ? 'text-emerald-700' : 'text-stone-900'}`}>
                  {isFree || needsPurchase ? priceLabel : 'Sizda ochiq'}
                </p>
              </div>
              {firstChapter ? (
                <div className="flex flex-wrap gap-2">
                  {needsPurchase && (
                    <Link href={`/asarlar/${work.slug}/${firstChapter.slug}`} className="btn btn-secondary">
                      Boshidan bepul o‘qib ko‘rish
                    </Link>
                  )}
                  {canResume && resumeChapter && !needsPurchase ? (
                    <Link href={`/asarlar/${work.slug}/${resumeChapter.slug}?page=${resumePage}`} className="btn btn-primary px-6">
                      <BookOpen className="h-4 w-4" />
                      Davom ettirish
                      <span className="font-normal opacity-80">· {resumePage}-sahifa</span>
                    </Link>
                  ) : (
                    <Link href={`/asarlar/${work.slug}/${firstChapter.slug}`} className="btn btn-primary px-6">
                      {needsPurchase ? <Lock className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                      {needsPurchase ? 'Sotib olish' : 'O‘qishni boshlash'}
                    </Link>
                  )}
                </div>
              ) : (
                <p className="text-sm text-stone-500">Boblar hali e’lon qilinmagan</p>
              )}
            </div>
            {needsPurchase && (
              <p className="mt-3 border-t border-stone-100 pt-3 text-xs text-stone-500">
                Sotib olishdan oldin kitob boshidan kichik qismini bepul o‘qib ko‘rishingiz mumkin. Bir marta to‘laysiz — kitob kutubxonangizda doim qoladi.
              </p>
            )}
          </div>

          <div className="mt-4">
            <WorkSocialToolbar
              workId={work.id}
              workTitle={work.title}
              authorName={authorName}
              initialIsFollowing={initialIsFollowing}
              initialFollowerCount={followerCount}
            />
          </div>

          <section className="mt-10">
            <h2 className="text-lg font-bold text-stone-900">Kitob haqida</h2>
            <p className="mt-3 max-w-2xl whitespace-pre-line text-[15px] leading-7 text-stone-700">
              {work.description || 'Ushbu kitobga hali tavsif kiritilmagan.'}
            </p>
          </section>
        </div>
      </article>

      <section className="mt-14 border-t border-stone-200 pt-8">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-extrabold text-stone-900">Mundarija</h2>
          <span className="text-sm text-stone-500">{chapters.length} ta bob</span>
        </div>

        {chapters.length === 0 ? (
          <p className="mt-6 text-sm text-stone-500">Tez orada birinchi boblar e’lon qilinadi.</p>
        ) : (
          <>
            <ol className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
              {chapters.slice(0, VISIBLE_CHAPTERS).map(renderChapter)}
            </ol>
            {chapters.length > VISIBLE_CHAPTERS && (
              <details className="group/toc">
                <summary className="flex cursor-pointer list-none items-center justify-center gap-1 py-4 text-sm font-semibold text-stone-700 hover:text-stone-900 [&::-webkit-details-marker]:hidden">
                  <span className="group-open/toc:hidden">Barcha boblar ({chapters.length})</span>
                  <span className="hidden group-open/toc:inline">Yig‘ish</span>
                  <ChevronDown className="h-4 w-4 transition-transform group-open/toc:rotate-180" />
                </summary>
                <ol className="divide-y divide-stone-200 border-b border-stone-200">
                  {chapters.slice(VISIBLE_CHAPTERS).map(renderChapter)}
                </ol>
              </details>
            )}
          </>
        )}
      </section>

      <div className="mt-14">
        <WorkReviewsSection
          workId={work.id}
          workSlug={work.slug}
          workTitle={work.title}
          initialAverageRating={Number(work.average_rating || 0)}
          initialRatingCount={Number(work.rating_count || 0)}
        />
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(workStructuredData),
        }}
      />

      {firstChapter && (
        <div className="md:hidden fixed bottom-[68px] left-0 right-0 z-30 flex items-center justify-between gap-3 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-stone-900">{work.title}</p>
            <p className={`text-xs ${isFree ? 'text-emerald-700' : 'text-stone-500'}`}>{priceLabel}</p>
          </div>
          <Link href={`/asarlar/${work.slug}/${firstChapter.slug}`} className="btn btn-primary btn-sm shrink-0 px-4">
            {needsPurchase ? 'Sotib olish' : 'O‘qish'}
          </Link>
        </div>
      )}
    </div>
  );
}
