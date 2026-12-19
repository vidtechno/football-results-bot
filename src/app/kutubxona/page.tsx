import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import {
  Bookmark,
  BookOpen,
  Clock,
  Heart,
  CheckCircle2,
  Compass,
  Lock,
  ArrowRight,
  Sparkles,
  Highlighter,
} from 'lucide-react';
import { getCurrentProfile, createServerClient, createAdminClient } from '@/lib/supabase/server';
import { WorkCard } from '@/components/work/WorkCard';
import { CataloguePagination } from '@/components/catalogue/CataloguePagination';
import { BookmarkItemCard } from '@/components/library/BookmarkItemCard';
import { NoteItemCard } from '@/components/library/NoteItemCard';
import type { Work } from '@/lib/types/platform';

export const revalidate = 0; // Dynamic personal data

export const metadata: Metadata = {
  title: 'Mening kutubxonam',
  description: 'Shaxsiy mutolaa jurnali: o‘qilayotgan, sotib olingan, saqlangan, sevimli kitoblar va kuzatilayotgan mualliflar.',
  robots: {
    index: false,
    follow: false,
  },
};

type LibraryTab =
  | 'reading'
  | 'bookmarks'
  | 'notes'
  | 'purchased'
  | 'read_later'
  | 'favorite'
  | 'completed'
  | 'followed_works';

interface KutubxonaPageProps {
  searchParams: Promise<{
    tab?: LibraryTab;
    page?: string;
  }>;
}

const TABS: Array<{ id: LibraryTab; label: string; icon: any }> = [
  { id: 'purchased', label: 'Sotib olingan kitoblar', icon: Lock },
  { id: 'reading', label: 'Mutolaada', icon: Clock },
  { id: 'bookmarks', label: 'Xatcho‘plar', icon: Bookmark },
  { id: 'notes', label: 'Qaydlar', icon: Highlighter },
  { id: 'read_later', label: 'Keyinroq o‘qish', icon: BookOpen },
  { id: 'favorite', label: 'Sevimlilar', icon: Heart },
  { id: 'completed', label: 'Tugallangan', icon: CheckCircle2 },
  { id: 'followed_works', label: 'Kuzatuvdagi kitoblar', icon: Sparkles },
];

export default async function KutubxonaPage({ searchParams: searchParamsPromise }: KutubxonaPageProps) {
  const searchParams = await searchParamsPromise;
  const profile = await getCurrentProfile();

  if (!profile) {
    return (
      <div className="py-16 sm:py-24 max-w-lg mx-auto text-center space-y-6">
        <div className="space-y-2">
          <h1 className="page-title">
            Kutubxonangiz
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            Mutolaa davomiyligi, saqlangan kitoblar, sotib olingan kitoblar va sevimli mualliflaringizni ko‘rish uchun hisobingizga kiring.
          </p>
        </div>
        <Link
          href="/kirish?redirect=/kutubxona"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs sm:text-sm transition-colors shadow-xs"
        >
          <span>Tizimga kirish</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const activeTab: LibraryTab = searchParams.tab || 'purchased';
  const currentPage = Math.max(1, Number(searchParams.page) || 1);
  const pageSize = 20;
  const offset = (currentPage - 1) * pageSize;

  const admin = createAdminClient();

  let items: any[] = [];
  let totalCount = 0;

  if (activeTab === 'reading') {
    // Reading progress items
    const [countRes, dataRes] = await Promise.all([
      admin.from('reading_progress').select('id', { count: 'exact', head: true }).eq('user_id', profile.id),
      admin
        .from('reading_progress')
        .select(`
          id, page_index, total_pages, percentage, is_completed, last_read_at,
          work:works (
            *,
            author:author_profiles (pen_name)
          ),
          chapter:chapters (id, chapter_number, title, slug)
        `)
        .eq('user_id', profile.id)
        .order('last_read_at', { ascending: false })
        .range(offset, offset + pageSize - 1),
    ]);
    totalCount = countRes.count || 0;
    items = (dataRes.data || []).filter((i: any) => i.work);
  } else if (activeTab === 'bookmarks') {
    try {
      const [countRes, dataRes] = await Promise.all([
        admin.from('reading_bookmarks').select('id', { count: 'exact', head: true }).eq('user_id', profile.id),
        admin
          .from('reading_bookmarks')
          .select(`
            id, page_number, progress_percent, text_anchor, updated_at,
            work:works (
              *,
              author:author_profiles (pen_name)
            ),
            chapter:chapters (id, chapter_number, title, slug)
          `)
          .eq('user_id', profile.id)
          .order('updated_at', { ascending: false })
          .range(offset, offset + pageSize - 1),
      ]);
      totalCount = countRes.count || 0;
      items = (dataRes.data || []).filter((i: any) => i.work);
    } catch {
      items = [];
      totalCount = 0;
    }
  } else if (activeTab === 'notes') {
    const [countRes, dataRes] = await Promise.all([
      admin.from('reading_annotations').select('id', { count: 'exact', head: true }).eq('user_id', profile.id),
      admin
        .from('reading_annotations')
        .select(`
          id, quote, note, color, page_number, updated_at,
          work:works (title, slug, original_author_name, credited_author_name, author:author_profiles (pen_name)),
          chapter:chapters (title, slug, chapter_number)
        `)
        .eq('user_id', profile.id)
        .order('updated_at', { ascending: false })
        .range(offset, offset + pageSize - 1),
    ]);
    totalCount = countRes.count || 0;
    items = (dataRes.data || []).filter((i: any) => i.work);
  } else if (activeTab === 'purchased') {
    const [countRes, dataRes] = await Promise.all([
      admin.from('purchases').select('id', { count: 'exact', head: true }).eq('buyer_id', profile.id).in('status', ['active', 'completed', 'paid']),
      admin
        .from('purchases')
        .select(`
          *,
          work:works (
            *,
            author:author_profiles (pen_name)
          ),
          chapter:chapters (id, chapter_number, title, slug)
        `)
        .eq('buyer_id', profile.id)
        .in('status', ['active', 'completed', 'paid'])
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1),
    ]);
    totalCount = countRes.count || 0;
    items = dataRes.data || [];
  } else if (['read_later', 'favorite', 'completed'].includes(activeTab)) {
    const [countRes, dataRes] = await Promise.all([
      admin
        .from('library_items')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('saved_state', activeTab),
      admin
        .from('library_items')
        .select(`
          *,
          work:works (
            *,
            author:author_profiles (pen_name)
          )
        `)
        .eq('user_id', profile.id)
        .eq('saved_state', activeTab)
        .order('updated_at', { ascending: false })
        .range(offset, offset + pageSize - 1),
    ]);
    totalCount = countRes.count || 0;
    items = (dataRes.data || []).map((i: any) => i.work).filter(Boolean);
  } else if (activeTab === 'followed_works') {
    try {
      const [countRes, dataRes] = await Promise.all([
        admin.from('work_follows').select('id', { count: 'exact', head: true }).eq('user_id', profile.id),
        admin
          .from('work_follows')
          .select(`
            id, created_at,
            work:works (
              *,
              author:author_profiles (pen_name)
            )
          `)
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false })
          .range(offset, offset + pageSize - 1),
      ]);
      totalCount = countRes.count || 0;
      items = (dataRes.data || []).map((i: any) => i.work).filter(Boolean);
    } catch {
      items = [];
      totalCount = 0;
    }
  }

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="space-y-6 sm:space-y-8 pb-16">
      <div id="library-results-top" />

      {/* Header */}
      <div className="space-y-1">
        <h1 className="page-title">Kutubxonam</h1>
        <p className="text-[15px] text-stone-500">
          Shaxsiy mutolaa progressi, to‘plamlar va obunalaringiz
        </p>
      </div>

      {/* 7 Tabs Bar */}
      <div className="flex items-center gap-5 overflow-x-auto no-scrollbar border-b border-stone-200 text-sm">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <Link
              key={tab.id}
              href={`/kutubxona?tab=${tab.id}`}
              className={`-mb-px flex items-center gap-1.5 border-b-2 py-3 whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'border-stone-900 font-semibold text-stone-900'
                  : 'border-transparent text-stone-500 hover:text-stone-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Collection Content */}
      {items.length === 0 ? (
        (() => {
          const emptyStates: Record<
            LibraryTab,
            { icon: any; title: string; description: string; ctaText: string; ctaLink: string }
          > = {
            reading: {
              icon: Clock,
              title: "Hozircha hech qanday kitob o‘qilmayapti",
              description: "Katalogdan qiziqarli kitobni tanlab, mutolaani boshlang. O‘qish jarayoni shu yerda saqlanib boradi.",
              ctaText: "Kitoblar katalogi",
              ctaLink: "/asarlar",
            },
            bookmarks: {
              icon: Bookmark,
              title: "Xatcho‘plar mavjud emas",
              description: "O‘qiyotganda yuqoridagi xatcho‘p belgisini bosing — sahifa shu yerga saqlanadi va keyin aynan o‘sha joydan davom etasiz.",
              ctaText: "Mutolaani boshlash",
              ctaLink: "/asarlar",
            },
            notes: {
              icon: Highlighter,
              title: "Hali qayd yo‘q",
              description: "Kitob o‘qiyotganda istalgan jumlani barmoq yoki sichqoncha bilan belgilang — rang tanlang yoki o‘z fikringizni yozing. Barchasi shu yerda jamlanadi.",
              ctaText: "Mutolaani boshlash",
              ctaLink: "/asarlar",
            },
            purchased: {
              icon: Lock,
              title: "Sotib olingan kitoblar yo‘q",
              description: "Pullik kitob yoki boblarni sotib olganingizda, ular cheksiz mutolaa uchun bu yerda saqlanadi.",
              ctaText: "Pullik kitoblar",
              ctaLink: "/asarlar?access=paid",
            },
            read_later: {
              icon: BookOpen,
              title: "Keyinroq o‘qish ro‘yxati bo‘sh",
              description: "Vaqtingiz bo‘lmaganda kitoblarni 'Keyinroq o‘qish' ro‘yxatiga saqlab qo‘yishingiz mumkin.",
              ctaText: "Kitoblarni ko‘rish",
              ctaLink: "/asarlar",
            },
            favorite: {
              icon: Heart,
              title: "Sevimli kitoblar belgilanmagan",
              description: "Sizga yoqqan kitoblarni yurakcha belgisi orqali sevimlilar qatoriga qo‘shing.",
              ctaText: "Eng sara kitoblar",
              ctaLink: "/asarlar?sort=rating",
            },
            completed: {
              icon: CheckCircle2,
              title: "Tugallangan mutolaalar yo‘q",
              description: "Boshidan oxirigacha to‘liq o‘qib chiqqan kitoblaringiz ushbu bo‘limda ko‘rinadi.",
              ctaText: "Katalogga o‘tish",
              ctaLink: "/asarlar",
            },
            followed_works: {
              icon: Sparkles,
              title: "Kuzatilayotgan kitoblar mavjud emas",
              description: "Davom etayotgan kitoblarni kuzating — yangi bob chiqqanda sizga darhol bildirishnoma yuboriladi.",
              ctaText: "Yangi kitoblar",
              ctaLink: "/asarlar?sort=newest",
            },
          };

          const state = emptyStates[activeTab] || emptyStates.reading;
          const EmptyIcon = state.icon;

          return (
            <div className="p-10 sm:p-14 text-center bg-white rounded-3xl border border-[#E4E4E7] shadow-xs space-y-4 max-w-lg mx-auto my-6">
              <div className="w-14 h-14 rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center mx-auto">
                <EmptyIcon className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-sans font-bold text-stone-900 text-base sm:text-lg">{state.title}</h3>
                <p className="text-xs sm:text-sm text-stone-600 max-w-sm mx-auto leading-relaxed">
                  {state.description}
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href={state.ctaLink}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs sm:text-sm transition-colors shadow-2xs"
                >
                  <span>{state.ctaText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })()
      ) : activeTab === 'reading' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item: any) => {
              const w = item.work;
              const ch = item.chapter;
              const progress = Math.min(100, Math.max(0, Math.round(Number(item.percentage ?? item.progressPercent ?? 0))));
              const pageNum = Math.max(1, Math.floor(Number(item.page_index ?? item.pageNumber ?? 1)));
              const searchParams = new URLSearchParams();
              searchParams.set('page', String(pageNum));
              const readUrl = ch && w
                ? `/asarlar/${encodeURIComponent(w.slug)}/${encodeURIComponent(ch.slug)}?${searchParams.toString()}`
                : w
                ? `/asarlar/${encodeURIComponent(w.slug)}`
                : '/asarlar';
              const authorName = (item.authorName || w?.author?.pen_name || 'Muallif').trim();
              const chapterNum = Number(ch?.chapter_number ?? item.chapterNumber ?? 1);
              const chapterTitle = ch?.title || item.chapterTitle;

              return (
                <div
                  key={item.id}
                  className="bg-white p-4 rounded-3xl border border-[#E4E4E7] flex items-center gap-4 shadow-xs hover:border-stone-300 transition-colors"
                >
                  <div className="relative w-16 h-24 rounded-2xl bg-stone-100 overflow-hidden shrink-0 shadow-2xs border border-stone-200">
                    {w?.cover_url ? (
                      <Image src={w.cover_url} alt={w.title} fill className="object-cover" sizes="64px" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-400">
                        <BookOpen className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <h3 className="font-sans font-bold text-stone-900 text-sm truncate">{w?.title}</h3>
                    <p className="text-xs text-stone-500 truncate">{authorName}</p>
                    {chapterTitle && (
                      <p className="text-[11px] text-emerald-700 font-semibold truncate">
                        {chapterNum}-bob: {chapterTitle}
                      </p>
                    )}

                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between text-[10px] text-stone-400 font-bold">
                        <span>Mutolaa ({pageNum}-sahifa)</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="w-full bg-stone-100 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-emerald-600 h-full rounded-full transition-all" style={{ width: `${Math.max(5, progress)}%` }} />
                      </div>
                    </div>

                    <Link
                      href={readUrl}
                      className="inline-block mt-2 px-3 py-1 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-[11px] transition-colors"
                    >
                      Davom ettirish
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <CataloguePagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalCount}
            pageSize={pageSize}
            scrollTargetId="library-results-top"
          />
        </div>
      ) : activeTab === 'bookmarks' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item: any) => (
              <BookmarkItemCard key={item.id} bookmark={item} />
            ))}
          </div>

          <CataloguePagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalCount}
            pageSize={pageSize}
            scrollTargetId="library-results-top"
          />
        </div>
      ) : activeTab === 'notes' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {items.map((item: any) => (
              <NoteItemCard key={item.id} note={item} />
            ))}
          </div>

          <CataloguePagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalCount}
            pageSize={pageSize}
            scrollTargetId="library-results-top"
          />
        </div>
      ) : activeTab === 'purchased' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((p: any) => {
              const w = p.work;
              const ch = p.chapter;
              const readUrl = ch ? `/asarlar/${w?.slug}/${ch.slug}` : `/asarlar/${w?.slug}`;

              return (
                <div
                  key={p.id}
                  className="bg-white p-4 rounded-3xl border border-[#E4E4E7] flex items-center gap-4 shadow-xs"
                >
                  <div className="relative w-14 h-20 rounded-2xl bg-stone-100 overflow-hidden shrink-0 border border-stone-200">
                    {w?.cover_url ? (
                      <Image src={w.cover_url} alt={w.title || ''} fill className="object-cover" sizes="56px" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-400">
                        <BookOpen className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-black uppercase">
                      Cheksiz kirish
                    </span>
                    <h3 className="font-sans font-bold text-stone-900 text-sm truncate">{w?.title}</h3>
                    {ch ? (
                      <p className="text-xs text-stone-500 truncate">{ch.chapter_number}-bob: {ch.title}</p>
                    ) : (
                      <p className="text-xs text-stone-500">
                        To‘liq kitob · {w?.author?.pen_name || ''}
                        {w?.is_archived ? ' · muallif arxivlagan, siz o‘qiy olasiz' : ''}
                      </p>
                    )}
                    <Link
                      href={readUrl}
                      className="inline-block mt-1 px-3 py-1 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-[11px] transition-colors"
                    >
                      O‘qish
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <CataloguePagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalCount}
            pageSize={pageSize}
            scrollTargetId="library-results-top"
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4.5">
            {items.map((work: Work) => (
              <WorkCard key={work.id} work={work} context="catalogue" />
            ))}
          </div>

          <CataloguePagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalCount}
            pageSize={pageSize}
            scrollTargetId="library-results-top"
          />
        </div>
      )}
    </div>
  );
}
