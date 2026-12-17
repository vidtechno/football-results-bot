import React from 'react';
import Link from 'next/link';
import { getPublicWorkAuthorName, getPublicWorkAuthorUsername } from '@/lib/utils/workAttribution';
import Image from 'next/image';
import type { Metadata } from 'next';
import { ArrowRight, Star, BookOpen } from 'lucide-react';
import { getPublishedWorks, getActiveGenres } from '@/lib/db/queries';
import { createCatalogueClient } from '@/lib/supabase/catalogue';
import { WorkCard } from '@/components/work/WorkCard';
import { ContinueReadingSection } from '@/components/home/ContinueReadingSection';
import { sortByRank, sortByNewest } from '@/lib/ranking';
import { serializeJsonLd, SITE_URL } from '@/lib/seo/jsonLd';
import type { Work } from '@/lib/types/platform';
import { formatUZS } from '@/lib/utils/currency';

export const revalidate = 60;

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

function SectionHead({ id, title, href, linkLabel = 'Hammasi' }: { id: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-5 flex items-baseline justify-between gap-4 border-b border-stone-200 pb-3">
      <h2 id={id} className="font-display text-xl font-extrabold text-stone-900 sm:text-2xl">{title}</h2>
      {href && (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900">
          {linkLabel} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

function Shelf({ id, title, href, works, priority = false }: { id: string; title: string; href: string; works: Work[]; priority?: boolean }) {
  if (works.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <SectionHead id={id} title={title} href={href} />
      <div className="scroll-x -mx-4 flex snap-x gap-4 px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-x-5 sm:gap-y-8 sm:px-0 lg:grid-cols-6">
        {works.map((work, i) => (
          <div key={work.id} className="w-[40vw] max-w-[170px] shrink-0 snap-start sm:w-auto sm:max-w-none">
            <WorkCard work={work} priority={priority && i < 4} />
          </div>
        ))}
      </div>
    </section>
  );
}

function plain(text?: string | null) {
  return (text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function priceText(w: Work) {
  return w.access_type === 'paid_full_work' && Number(w.full_work_price) > 0 ? formatUZS(w.full_work_price) : 'Bepul';
}

export default async function HomePage() {
  const supabase = createCatalogueClient();
  const [allWorks, genres, authorsRes] = await Promise.all([
    getPublishedWorks({ sortBy: 'newest', limit: 120 }),
    getActiveGenres(),
    supabase
      .from('author_profiles')
      .select('user_id, pen_name, full_name, profile:profiles(id, display_name, username, avatar_url)')
      .eq('status', 'approved')
      .limit(12),
  ]);

  const ranked = sortByRank(allWorks);
  const featured = ranked[0] || null;
  const topList = ranked.slice(0, 5);
  const newWorks = sortByNewest(allWorks).slice(0, 12);
  const freeWorks = ranked.filter((w) => w.access_type === 'free').slice(0, 12);
  const fewBooks = allWorks.length < 8; // kitob kam bo'lsa javonlar bir-birini takrorlamasin
  const authors = ((authorsRes.data || []) as any[]).filter((a) => a.profile?.username);
  // Count only books credited to the writer themself (matches the writer page).
  const booksByAuthor = allWorks.reduce<Record<string, number>>((acc, w) => {
    if (!getPublicWorkAuthorUsername(w as any)) return acc;
    acc[w.author_id] = (acc[w.author_id] || 0) + 1;
    return acc;
  }, {});

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Eng yaxshi o‘zbek kitoblari — Manbora',
    itemListElement: ranked.slice(0, 10).map((w, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}/asarlar/${w.slug}`,
      name: w.title,
    })),
  };

  const featuredAuthor = featured ? getPublicWorkAuthorName(featured as any) : '';
  const featuredGenre = featured ? (featured as any).work_genres?.[0]?.genre?.name : null;

  return (
    <div className="flex flex-col gap-12 pb-12 sm:gap-16">
      <h1 className="sr-only">Manbora — o‘zbek kitoblarini onlayn o‘qing</h1>

      {/* Tanlangan kitob + Top ro'yxat */}
      {featured && (
        <section aria-label="Tavsiya etilgan kitob" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
          <article className="grid gap-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
            <Link href={`/asarlar/${featured.slug}`} className="group mx-auto block w-44 sm:mx-0 sm:w-full">
              <div className="book-cover relative aspect-[2/3] overflow-hidden rounded-md bg-stone-200 transition duration-300 group-hover:-translate-y-1">
                {featured.cover_url ? (
                  <Image src={featured.cover_url} alt={`${featured.title} — kitob muqovasi`} fill sizes="240px" className="object-cover" priority />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center p-4 text-center font-display text-lg font-bold text-stone-500">{featured.title}</span>
                )}
              </div>
            </Link>
            <div className="flex flex-col justify-center">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Hafta kitobi</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-stone-900 sm:text-[42px]">
                <Link href={`/asarlar/${featured.slug}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">{featured.title}</Link>
              </h2>
              <p className="mt-2 text-base text-stone-600">
                {featuredAuthor}
                {featuredGenre ? <span className="text-stone-400"> · {featuredGenre}</span> : null}
              </p>
              {plain(featured.description) && (
                <p className="mt-4 line-clamp-4 max-w-xl text-[15px] leading-relaxed text-stone-600">{plain(featured.description)}</p>
              )}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href={`/asarlar/${featured.slug}`} className="btn btn-primary btn-lg">
                  <BookOpen className="h-5 w-5" /> {priceText(featured) === 'Bepul' ? 'Bepul o‘qish' : 'O‘qishni boshlash'}
                </Link>
                {priceText(featured) !== 'Bepul' && <span className="text-base font-bold text-stone-900">{priceText(featured)}</span>}
                {Number(featured.average_rating) > 0 && (
                  <span className="inline-flex items-center gap-1 text-sm text-stone-600">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {Number(featured.average_rating).toFixed(1)}
                  </span>
                )}
              </div>
            </div>
          </article>

          <aside aria-labelledby="top-kitoblar" className="lg:border-l lg:border-stone-200 lg:pl-10">
            <h2 id="top-kitoblar" className="font-display text-lg font-extrabold text-stone-900">Eng ko‘p o‘qilayotganlar</h2>
            <ol className="mt-4 divide-y divide-stone-200">
              {topList.map((w, i) => (
                <li key={w.id}>
                  <Link href={`/asarlar/${w.slug}`} className="group flex items-center gap-4 py-3">
                    <span className="w-7 shrink-0 font-display text-2xl font-extrabold tabular-nums text-stone-300 group-hover:text-emerald-600">{String(i + 1).padStart(2, '0')}</span>
                    <span className="relative h-14 w-10 shrink-0 overflow-hidden rounded-[3px] bg-stone-200 shadow-sm">
                      {w.cover_url && <Image src={w.cover_url} alt="" fill sizes="40px" className="object-cover" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-stone-900 group-hover:underline">{w.title}</span>
                      <span className="block truncate text-xs text-stone-500">{getPublicWorkAuthorName(w as any)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
            <Link href="/asarlar?sort=popular" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900">
              Reytingni ko‘rish <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </aside>
        </section>
      )}

      {/* Janrlar — oddiy matnli qator */}
      {genres.length > 0 && (
        <nav aria-label="Janrlar" className="-mx-4 border-y border-stone-200 px-4 py-3 sm:mx-0 sm:px-0">
          <div className="scroll-x flex items-center gap-x-6 text-sm">
            <span className="shrink-0 font-semibold text-stone-900">Janrlar:</span>
            {genres.slice(0, 16).map((g) => (
              <Link key={g.id} href={`/janrlar/${g.slug}`} className="shrink-0 text-stone-600 hover:text-stone-900">
                {g.name}
              </Link>
            ))}
            <Link href="/janrlar" className="shrink-0 font-semibold text-emerald-700 hover:text-emerald-800">Barchasi</Link>
          </div>
        </nav>
      )}

      {fewBooks ? (
        <Shelf id="kitoblar" title="Barcha kitoblar" href="/asarlar" works={newWorks} priority />
      ) : (
        <>
          <Shelf id="yangi-kitoblar" title="Yangi kitoblar" href="/asarlar?sort=newest" works={newWorks} priority />
          <ContinueReadingSection />
          {freeWorks.length >= 4 && <Shelf id="bepul-kitoblar" title="Bepul o‘qing" href="/asarlar?access=free" works={freeWorks} />}
          <Shelf id="ommabop" title="Ommabop" href="/asarlar?sort=popular" works={ranked.slice(0, 12)} />
        </>
      )}
      {fewBooks && <ContinueReadingSection />}

      {authors.length > 0 && (
        <section aria-labelledby="yozuvchilar">
          <SectionHead id="yozuvchilar" title="Yozuvchilar" href="/mualliflar" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {authors.slice(0, 8).map((a) => {
              const name = a.pen_name || a.full_name || a.profile.display_name;
              const count = booksByAuthor[a.user_id] || 0;
              return (
                <Link key={a.user_id} href={`/mualliflar/${a.profile.username}`} className="group flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 transition hover:border-stone-300">
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-stone-100">
                    {a.profile.avatar_url ? (
                      <Image src={a.profile.avatar_url} alt={name} fill sizes="48px" className="object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center font-display text-lg font-extrabold text-stone-500">{String(name).charAt(0)}</span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-stone-900 group-hover:underline">{name}</span>
                    <span className="block text-xs text-stone-500">{count} ta kitob</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Yozuvchilarga */}
      <section className="grid gap-6 border-t border-stone-900 pt-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-stone-500">Yozuvchilarga</p>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-stone-900 sm:text-3xl">Kitobingizni Manbora’da chiqaring</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-stone-600">
            Bepul yoki pullik — narxni o‘zingiz belgilaysiz. Har bir sotuvdan 70% sizga, pulni bank kartangizga yechib olasiz.
          </p>
        </div>
        <Link href="/yozuvchi-bolish" className="btn btn-accent btn-lg shrink-0">
          Ariza topshirish <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* Google uchun tavsif */}
      <section className="max-w-3xl space-y-3 text-sm leading-relaxed text-stone-500">
        <h2 className="font-display text-base font-bold text-stone-700">Manbora — o‘zbek tilidagi kitoblar platformasi</h2>
        <p>
          Manbora’da o‘zbek yozuvchilarining romanlari, qissalari, hikoyalari va boshqa kitoblarini telefon yoki kompyuterda onlayn o‘qishingiz mumkin. Ko‘plab kitoblar bepul,
          pullik kitoblarni esa bir marta sotib olib, umrbod o‘qiysiz. Balansni Payme, Paynet, Uzcard, Humo, Visa va Mastercard orqali to‘ldirish mumkin.
        </p>
        <p>
          Yozuvchilar uchun Manbora — kitob chiqarish va undan daromad qilishning oson yo‘li: kitobingizni yuklaysiz, narxini belgilaysiz, sotuvlar statistikasini kuzatasiz
          va daromadni bank kartangizga yechib olasiz.
        </p>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(itemList) }} />
    </div>
  );
}
