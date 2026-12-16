import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { ArrowRight, Flame, Sparkles, Search, PenTool, Users, BookOpen, ChevronRight } from 'lucide-react';
import { getPublishedWorks, getActiveGenres } from '@/lib/db/queries';
import { createCatalogueClient } from '@/lib/supabase/catalogue';
import { WorkCard } from '@/components/work/WorkCard';
import { ContinueReadingSection } from '@/components/home/ContinueReadingSection';
import { sortByRank, sortByNewest } from '@/lib/ranking';
import { serializeJsonLd, SITE_URL } from '@/lib/seo/jsonLd';
import type { Work } from '@/lib/types/platform';

export const revalidate = 60;

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

function Row({
  id,
  title,
  subtitle,
  icon,
  href,
  works,
  priority = false,
}: {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  href: string;
  works: Work[];
  priority?: boolean;
}) {
  if (works.length === 0) return null;
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">{icon}</span>
          <div>
            <h2 id={id} className="section-title">{title}</h2>
            <p className="text-sm text-stone-500">{subtitle}</p>
          </div>
        </div>
        <Link href={href} className="btn btn-ghost btn-sm shrink-0">
          Barchasi <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="scroll-x -mx-4 flex snap-x gap-3 px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-4 sm:px-0 lg:grid-cols-6">
        {works.map((work, i) => (
          <div key={work.id} className="w-[38vw] max-w-[170px] shrink-0 snap-start sm:w-auto sm:max-w-none">
            <WorkCard work={work} priority={priority && i < 3} />
          </div>
        ))}
      </div>
    </section>
  );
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

  const topWorks = sortByRank(allWorks).slice(0, 12);
  const newWorks = sortByNewest(allWorks).slice(0, 12);
  const freeWorks = sortByRank(allWorks.filter((w) => w.access_type === 'free')).slice(0, 12);
  const authors = ((authorsRes.data || []) as any[]).filter((a) => a.profile?.username);

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Eng yaxshi o‘zbek kitoblari — Manbora',
    itemListElement: topWorks.slice(0, 10).map((w, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}/asarlar/${w.slug}`,
      name: w.title,
    })),
  };

  return (
    <div className="flex flex-col gap-10 pb-10 sm:gap-14">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-950 to-stone-950 px-5 py-10 text-white sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" aria-hidden />
        <div className="relative max-w-2xl">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-200">
            <BookOpen className="h-3.5 w-3.5" /> O‘zbek kitoblari bir joyda
          </p>
          <h1 className="font-display text-3xl font-bold leading-tight sm:text-5xl">
            O‘zbek kitoblarini onlayn o‘qing
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-emerald-50/80 sm:text-base">
            Romanlar, qissalar, hikoyalar va yangi kitoblar — to‘g‘ridan-to‘g‘ri yozuvchilardan. Bepul kitoblarni o‘qing yoki sevimli yozuvchingizni qo‘llab-quvvatlang.
          </p>
          <form action="/qidiruv" method="get" role="search" className="mt-6 flex gap-2">
            <label htmlFor="home-search" className="sr-only">Kitob yoki yozuvchini qidirish</label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
              <input
                id="home-search"
                name="q"
                type="search"
                placeholder="Kitob nomi yoki yozuvchi…"
                className="h-12 w-full rounded-2xl border-0 bg-white pl-12 pr-4 text-sm text-stone-900 shadow-lg outline-none ring-amber-400 focus:ring-2"
              />
            </div>
            <button type="submit" className="btn btn-accent h-12 px-5">Qidirish</button>
          </form>
          <div className="mt-5 flex flex-wrap gap-2 text-xs">
            <Link href="/asarlar" className="rounded-full bg-white/10 px-3 py-1.5 font-semibold hover:bg-white/20">Barcha kitoblar</Link>
            <Link href="/asarlar?access=free" className="rounded-full bg-white/10 px-3 py-1.5 font-semibold hover:bg-white/20">Bepul kitoblar</Link>
            <Link href="/yozuvchi-bolish" className="rounded-full bg-amber-400/90 px-3 py-1.5 font-bold text-stone-950 hover:bg-amber-300">Yozuvchi bo‘lish</Link>
          </div>
        </div>
      </section>

      <Row
        id="top-kitoblar"
        title="Eng yaxshi kitoblar"
        subtitle="Kitobxonlar eng ko‘p o‘qigan va yuqori baholagan kitoblar"
        icon={<Flame className="h-5 w-5" />}
        href="/asarlar?sort=popular"
        works={topWorks}
        priority
      />

      <Row
        id="yangi-kitoblar"
        title="Yangi kitoblar"
        subtitle="Yaqinda chiqqan kitoblar — eng yangisi birinchi"
        icon={<Sparkles className="h-5 w-5" />}
        href="/asarlar?sort=newest"
        works={newWorks}
      />

      <ContinueReadingSection />

      {freeWorks.length >= 3 && (
        <Row
          id="bepul-kitoblar"
          title="Bepul o‘qish mumkin"
          subtitle="To‘liq bepul kitoblar"
          icon={<BookOpen className="h-5 w-5" />}
          href="/asarlar?access=free"
          works={freeWorks}
        />
      )}

      {genres.length > 0 && (
        <section aria-labelledby="janrlar" className="space-y-4">
          <div className="flex items-end justify-between">
            <h2 id="janrlar" className="section-title">Janrlar</h2>
            <Link href="/janrlar" className="btn btn-ghost btn-sm">Barchasi <ChevronRight className="h-4 w-4" /></Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {genres.slice(0, 18).map((g) => (
              <Link key={g.id} href={`/janrlar/${g.slug}`} className="chip chip-off">
                {g.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {authors.length > 0 && (
        <section aria-labelledby="yozuvchilar" className="space-y-4">
          <div className="flex items-end justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-800"><Users className="h-5 w-5" /></span>
              <h2 id="yozuvchilar" className="section-title">Yozuvchilar</h2>
            </div>
            <Link href="/mualliflar" className="btn btn-ghost btn-sm">Barchasi <ChevronRight className="h-4 w-4" /></Link>
          </div>
          <div className="scroll-x -mx-4 flex gap-4 px-4 sm:mx-0 sm:px-0">
            {authors.map((a) => {
              const name = a.full_name || a.pen_name || a.profile.display_name;
              return (
                <Link key={a.user_id} href={`/mualliflar/${a.profile.username}`} className="group flex w-24 shrink-0 flex-col items-center text-center">
                  <span className="relative h-20 w-20 overflow-hidden rounded-full bg-gradient-to-br from-amber-200 to-emerald-200 ring-2 ring-white shadow transition group-hover:ring-amber-400">
                    {a.profile.avatar_url ? (
                      <Image src={a.profile.avatar_url} alt={name} fill sizes="80px" className="object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center font-display text-2xl font-bold text-emerald-900">{String(name).charAt(0)}</span>
                    )}
                  </span>
                  <span className="mt-2 line-clamp-2 text-xs font-semibold text-stone-800">{name}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Writer CTA */}
      <section className="flex flex-col items-start gap-5 rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-6 sm:flex-row sm:items-center sm:justify-between sm:p-10">
        <div className="max-w-xl">
          <h2 className="font-display text-2xl font-bold text-stone-900 sm:text-3xl">Kitob yozasizmi? Manbora’da chiqaring</h2>
          <p className="mt-2 text-sm text-stone-600">
            Kitobingizni bepul yoki pullik qilib chiqaring, narxni o‘zingiz belgilang. Har bir sotuvdan 70% sizga — pulni kartangizga yechib olasiz.
          </p>
        </div>
        <Link href="/yozuvchi-bolish" className="btn btn-primary btn-lg shrink-0">
          <PenTool className="h-5 w-5" /> Yozuvchi bo‘lish <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* Crawlable intro text: helps Google understand what the site is about. */}
      <section className="space-y-3 text-sm leading-relaxed text-stone-600">
        <h2 className="font-display text-lg font-bold text-stone-800">Manbora — o‘zbek tilidagi kitoblar platformasi</h2>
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
