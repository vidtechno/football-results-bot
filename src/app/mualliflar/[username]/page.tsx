import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import {
  BookOpen,
  ChevronRight,
  Settings,
  Globe,
  Send,
  Instagram,
  Youtube,
  PenTool,
  PlusCircle,
} from 'lucide-react';
import { getPublicAuthor, getPublicAuthorIdentity, getPublicAuthorPosts } from '@/lib/db/queries';
import { WorkCard } from '@/components/work/WorkCard';
import { sortByRank } from '@/lib/ranking';
import { ProfileShareButton } from '@/components/author/ProfileShareButton';
import { getCurrentProfile } from '@/lib/supabase/server';
import { seoDescription, serializeJsonLd, authorKeywords, SITE_URL } from '@/lib/seo/jsonLd';
import { getPublicAuthor as getPublicAuthorForMeta } from '@/lib/db/queries';

import {
  sanitizeTelegram,
  sanitizeInstagram,
  sanitizeYoutube,
  sanitizeWebsite,
} from '@/lib/utils/social';

// Viewer identity remains request-specific; only public query results are cached.
export const revalidate = 60;

interface AuthorPublicProfilePageProps {
  params: Promise<{
    username: string;
  }>;
}

function sanitizeSocialUrl(
  network: 'telegram' | 'instagram' | 'youtube' | 'website',
  value?: string | null,
): string | null {
  if (network === 'telegram') return sanitizeTelegram(value);
  if (network === 'instagram') return sanitizeInstagram(value);
  if (network === 'youtube') return sanitizeYoutube(value);
  if (network === 'website') return sanitizeWebsite(value);
  return null;
}

export async function generateMetadata({
  params: paramsPromise,
}: AuthorPublicProfilePageProps): Promise<Metadata> {
  const params = await paramsPromise;
  const author = await getPublicAuthorIdentity(params.username);
  if (!author) {
    // Metadata bosqichida 404 — javob kodi 200 bo'lib ketmasligi uchun (loading.tsx oqimi boshlanmasdan).
    notFound();
  }

  const profile = Array.isArray(author.profile) ? author.profile[0] : author.profile;
  const canonicalPath = `/mualliflar/${params.username}`;
  const full = await getPublicAuthorForMeta(params.username).catch(() => null);
  const works = (full?.works || []) as Array<{ title: string; work_genres?: Array<{ genre?: { name?: string } }> }>;
  const titles = works.map((w) => w.title);
  const genres = Array.from(new Set(works.flatMap((w) => (w.work_genres || []).map((g) => g.genre?.name).filter(Boolean) as string[])));
  const name = author.pen_name;
  const titlesPart = titles.length ? ` Kitoblari: ${titles.slice(0, 4).join(', ')}.` : '';
  const description = seoDescription(
    `${name} — o‘zbek yozuvchisi.${titlesPart} ${profile?.bio || author.biography || ''}`,
    `${name} — yozuvchi. Kitoblarini Manbora’da onlayn o‘qing.`,
  );

  return {
    title: titles.length ? `${name} — yozuvchi va kitoblari` : `${name} — yozuvchi`,
    description,
    keywords: authorKeywords({ name, username: params.username, genres, workTitles: titles }),
    authors: [{ name: author.pen_name, url: canonicalPath }],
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
      },
    },
    openGraph: {
      type: 'profile',
      title: `${author.pen_name} — Manbora muallifi`,
      description,
      url: canonicalPath,
      siteName: 'Manbora',
      locale: 'uz_UZ',
      images: profile?.avatar_url
        ? [{ url: profile.avatar_url, alt: `${author.pen_name} profil rasmi` }]
        : ['/opengraph-image'],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${author.pen_name} — Manbora muallifi`,
      description,
      images: profile?.avatar_url ? [profile.avatar_url] : ['/opengraph-image'],
    },
  };
}

export default async function AuthorPublicProfilePage({ params: paramsPromise }: AuthorPublicProfilePageProps) {
  const params = await paramsPromise;
  const resultPromise = getPublicAuthor(params.username);
  const viewerPromise = getCurrentProfile();
  const postsPromise = getPublicAuthorIdentity(params.username).then((author) =>
    author ? getPublicAuthorPosts(author.user_id) : [],
  );
  const [result, currentViewer] = await Promise.all([resultPromise, viewerPromise]);

  if (!result || !result.author) {
    notFound();
  }

  const { author, works, totalWorks, totalReads } = result;
  const profile = author.profile;
  const isOwnProfile = currentViewer?.id === author.user_id;
  const authorPosts = await postsPromise;

  // Parse and prepare social links whitelist
  const rawSocials = (profile?.social_links as any) || {};
  const socialsList: { key: string; label: string; url: string; icon: React.ReactNode }[] = [];

  const tgUrl = sanitizeSocialUrl('telegram', rawSocials.telegram);
  if (tgUrl) {
    socialsList.push({
      key: 'telegram',
      label: 'Telegram',
      url: tgUrl,
      icon: <Send className="w-3.5 h-3.5 text-sky-600" />,
    });
  }

  const instaUrl = sanitizeSocialUrl('instagram', rawSocials.instagram);
  if (instaUrl) {
    socialsList.push({
      key: 'instagram',
      label: 'Instagram',
      url: instaUrl,
      icon: <Instagram className="w-3.5 h-3.5 text-rose-600" />,
    });
  }

  const ytUrl = sanitizeSocialUrl('youtube', rawSocials.youtube);
  if (ytUrl) {
    socialsList.push({
      key: 'youtube',
      label: 'YouTube',
      url: ytUrl,
      icon: <Youtube className="w-3.5 h-3.5 text-red-600" />,
    });
  }

  const webUrl = sanitizeSocialUrl('website', rawSocials.website);
  if (webUrl) {
    socialsList.push({
      key: 'website',
      label: 'Veb-sayt',
      url: webUrl,
      icon: <Globe className="w-3.5 h-3.5 text-emerald-600" />,
    });
  }

  const sortedWorks = sortByRank(works as any[]);
  const genreNames = Array.from(
    new Set((works as any[]).flatMap((w) => (w.work_genres || []).map((g: any) => g.genre?.name).filter(Boolean))),
  ) as string[];
  const totalSales = (works as any[]).reduce((sum, w) => sum + Number(w.sales_count || 0), 0);
  const firstYear = (works as any[]).map((w) => w.published_at).filter(Boolean).sort()[0];
  const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const joinedRaw = firstYear || (author as any).created_at;
  const joinedDate = joinedRaw ? new Date(joinedRaw) : null;
  const joinedLabel = joinedDate && !Number.isNaN(joinedDate.getTime())
    ? `${joinedDate.getFullYear()}-yil ${UZ_MONTHS[joinedDate.getMonth()]}dan`
    : null;

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-16">
      <nav aria-label="Yo‘l" className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
        <Link href="/" className="hover:text-stone-900">Bosh sahifa</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/mualliflar" className="hover:text-stone-900">Yozuvchilar</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-stone-800">{author.pen_name}</span>
      </nav>

      <header className="flex flex-col gap-6 border-b border-stone-200 pb-8 sm:flex-row sm:items-start">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-stone-900 sm:h-24 sm:w-24">
          {profile?.avatar_url ? (
            <Image src={profile.avatar_url} alt={`${author.pen_name} — yozuvchi`} fill className="object-cover" sizes="96px" priority />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center font-display text-3xl font-bold text-white">
              {author.pen_name.slice(0, 1).toUpperCase()}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-display text-3xl font-extrabold leading-tight text-stone-900 sm:text-4xl">{author.pen_name}</h1>
              <p className="mt-1 text-sm text-stone-500">
                Yozuvchi{genreNames.length ? ` · ${genreNames.slice(0, 3).join(', ')}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {isOwnProfile && (
                <>
                  <Link href="/muallif" className="btn btn-primary btn-sm"><PenTool className="h-4 w-4" /> Studiya</Link>
                  <Link href="/muallif/asar/yangi" className="btn btn-accent btn-sm"><PlusCircle className="h-4 w-4" /> Yangi kitob</Link>
                  <Link href="/sozlamalar" className="btn btn-secondary btn-sm"><Settings className="h-4 w-4" /> Sozlamalar</Link>
                </>
              )}
              <ProfileShareButton authorName={author.pen_name} />
            </div>
          </div>

          {(profile?.bio || author.biography) && (
            <p className="mt-4 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-stone-700">{profile?.bio || author.biography}</p>
          )}

          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div>
              <dd className="text-lg font-bold text-stone-900">{totalWorks}</dd>
              <dt className="text-stone-500">kitob</dt>
            </div>
            {totalReads > 0 && (
              <div>
                <dd className="text-lg font-bold text-stone-900">{totalReads.toLocaleString('ru-RU')}</dd>
                <dt className="text-stone-500">marta o‘qilgan</dt>
              </div>
            )}
            {totalSales > 0 && (
              <div>
                <dd className="text-lg font-bold text-stone-900">{totalSales.toLocaleString('ru-RU')}</dd>
                <dt className="text-stone-500">sotuv</dt>
              </div>
            )}
            {joinedLabel && (
              <div>
                <dd className="text-lg font-bold text-stone-900">{joinedLabel}</dd>
                <dt className="text-stone-500">Manbora’da</dt>
              </div>
            )}
          </dl>

          {socialsList.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {socialsList.map((s) => (
                <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="chip chip-off gap-1.5">
                  {s.icon} {s.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </header>

      <section id="asarlar" aria-labelledby="kitoblari" className="scroll-mt-24 space-y-4">
        <h2 id="kitoblari" className="font-display text-2xl font-extrabold text-stone-900">Kitoblari <span className="text-base font-normal text-stone-400">{sortedWorks.length}</span></h2>
        {sortedWorks.length === 0 ? (
          <div className="card card-pad text-center text-sm text-stone-500">
            <BookOpen className="mx-auto mb-2 h-8 w-8 text-stone-300" />
            {isOwnProfile ? 'Hali e’lon qilingan kitobingiz yo‘q. Studiyada birinchi kitobingizni qo‘shing.' : 'Bu yozuvchining kitoblari tez orada chiqadi.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5">
            {sortedWorks.map((w: any, i: number) => (
              <WorkCard key={w.id} work={w} priority={i < 2} />
            ))}
          </div>
        )}
      </section>

      {authorPosts && authorPosts.length > 0 && (
        <section aria-labelledby="yangiliklar" className="space-y-3">
          <h2 id="yangiliklar" className="font-display text-2xl font-extrabold text-stone-900">Yangiliklar</h2>
          <div className="divide-y divide-stone-200 border-y border-stone-200">
            {authorPosts.slice(0, 10).map((post: any) => (
              <article key={post.id} className="py-5">
                <p className="max-w-3xl whitespace-pre-line text-[15px] leading-7 text-stone-700">{post.content}</p>
                <p className="mt-2 text-xs text-stone-400">{new Date(post.created_at).toLocaleDateString('uz-UZ')}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Structured Data (JSON-LD) for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'ProfilePage',
                '@id': `${SITE_URL}/mualliflar/${params.username}`,
                url: `${SITE_URL}/mualliflar/${params.username}`,
                name: `${author.pen_name} — yozuvchi`,
                inLanguage: 'uz',
                mainEntity: { '@id': `${SITE_URL}/mualliflar/${params.username}#person` },
              },
              {
                '@type': 'Person',
                '@id': `https://manbora.uz/mualliflar/${params.username}#person`,
                name: author.pen_name,
                jobTitle: 'Yozuvchi',
                knowsLanguage: 'uz',
                workExample: works.slice(0, 20).map((w: any) => ({
                  '@type': w.type === 'serialized_story' ? 'ShortStory' : 'Book',
                  name: w.title,
                  url: `${SITE_URL}/asarlar/${w.slug}`,
                  image: w.cover_url || undefined,
                })),
                url: `https://manbora.uz/mualliflar/${params.username}`,
                mainEntityOfPage: `https://manbora.uz/mualliflar/${params.username}`,
                description: profile?.bio || author.biography || undefined,
                image: profile?.avatar_url || undefined,
                sameAs: socialsList.map((social) => social.url),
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
                    name: 'Yozuvchilar',
                    item: 'https://manbora.uz/mualliflar',
                  },
                  {
                    '@type': 'ListItem',
                    position: 3,
                    name: author.pen_name,
                    item: `https://manbora.uz/mualliflar/${params.username}`,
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
