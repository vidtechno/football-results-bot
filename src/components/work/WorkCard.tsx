'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, BookOpen, Clock } from 'lucide-react';
import { clsx } from 'clsx';
import { formatUZS } from '@/lib/utils/currency';
import type { Work } from '@/lib/types/platform';
import { getPublicWorkAuthorName } from '@/lib/utils/workAttribution';

interface WorkCardProps {
  work: Work | any;
  progressPercent?: number;
  lastReadChapterNumber?: number;
  priority?: boolean;
  context?: 'catalogue' | 'library' | 'carousel';
  showReadingTime?: boolean;
  readingTimeMinutes?: number;
}

export function WorkCard({
  work,
  progressPercent,
  lastReadChapterNumber,
  priority = false,
  context = 'catalogue',
  showReadingTime = false,
  readingTimeMinutes,
}: WorkCardProps) {
  const [imageError, setImageError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Derive rating (from work rating or default standard)
  const rating = work.rating
    ? Number(work.rating).toFixed(1)
    : work.average_rating
      ? Number(work.average_rating).toFixed(1)
      : null;

  const authorName = getPublicWorkAuthorName({
    ...work,
    author: work.author_profile || work.author,
  });

  const genreName =
    work.genre?.name ||
    (Array.isArray(work.work_genres) && work.work_genres[0]?.genre?.name) ||
    (Array.isArray(work.genres) && work.genres[0]?.name) ||
    null;

  // Price & Access pill label
  const isFree = work.access_type === 'free';
  const isPaidFull = work.access_type === 'paid_full_work';
  const isStory = work.type === 'serialized_story';
  const priceLabel = isFree || !isPaidFull ? 'Bepul' : formatUZS(work.full_work_price || 0);

  // Chapters count
  const chaptersCount =
    work.chapters_count ?? (Array.isArray(work.chapters) ? work.chapters.length : null);

  return (
    <article className="work-card group relative flex flex-col h-full select-none">
      <Link
        href={`/asarlar/${work.slug || work.id}`}
        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-2xl transition-transform duration-300"
        aria-label={`${work.title} - ${authorName}`}
      >
        {/* Cover Container - Strict 2:3 Aspect Ratio */}
        <div className="work-cover relative w-full aspect-[2/3] rounded-2xl overflow-hidden bg-[#ECE6DD] border border-[#E3DDD3] shadow-xs group-hover:shadow-xl group-hover:border-emerald-600/40 transition-all duration-500">
          {work.cover_url && !imageError ? (
            <Image
              src={work.cover_url}
              alt={`${work.title} — ${authorName} kitobi muqovasi`}
              fill
              sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 20vw"
              priority={priority}
              onError={() => setImageError(true)}
              onLoad={() => setIsLoaded(true)}
              className={clsx(
                'object-cover transition-transform duration-500 group-hover:scale-104',
                !isLoaded && 'blur-xs scale-102',
              )}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-gradient-to-br from-[#ECE6DD] via-[#F4EFEB] to-[#DDD5C9] text-stone-600">
              <BookOpen className="w-8 h-8 text-emerald-800/40 mb-1.5" />
              <span className="font-bold text-xs line-clamp-3 text-stone-800 leading-tight">
                {work.title}
              </span>
            </div>
          )}

          <div
            className="work-cover-shine absolute inset-0 z-[2] pointer-events-none"
            aria-hidden="true"
          />

          {/* Narx: muqovaning pastki chap burchagida bitta yorliq */}
          <span
            className={clsx(
              'absolute bottom-2 left-2 z-10 rounded-lg px-2 py-0.5 text-[11px] font-bold shadow-sm',
              isFree ? 'bg-emerald-700 text-white' : 'bg-white/95 text-stone-900',
              typeof progressPercent === 'number' && 'bottom-3.5',
            )}
          >
            {priceLabel}
          </span>

          {/* Reading Progress Bar (Library / Continue Reading Contexts) */}
          {typeof progressPercent === 'number' && (
            <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/40 backdrop-blur-xs">
              <div
                className="h-full bg-emerald-500 rounded-r-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
              />
            </div>
          )}
        </div>

        {/* Work Metadata Below Cover */}
        <div className="pt-2.5 flex flex-col flex-1">
          {/* Work Title (Clamped to 2 lines) */}
          <h3 className="font-semibold text-sm text-stone-900 leading-snug line-clamp-2 group-hover:text-emerald-900 transition-colors tracking-tight">
            {work.title}
          </h3>

          {/* Author Pen Name */}
          <p className="mt-0.5 truncate text-xs text-stone-500">{authorName}</p>


          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-stone-500">
            {isStory && <span className="font-semibold text-amber-700">Hikoya</span>}
            {isStory && (rating || genreName) && <span aria-hidden>·</span>}
            {rating && (
              <span className="inline-flex items-center gap-0.5 font-semibold text-stone-700">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {rating}
              </span>
            )}
            {rating && genreName && <span aria-hidden>·</span>}
            {genreName && <span className="truncate">{genreName}</span>}
            {typeof chaptersCount === 'number' && chaptersCount > 0 && (
              <>
                {(rating || genreName) && <span aria-hidden>·</span>}
                <span>{chaptersCount} bob</span>
              </>
            )}
            {typeof lastReadChapterNumber === 'number' && (
              <span className="font-semibold text-emerald-800">{lastReadChapterNumber}-bobda</span>
            )}
            {(showReadingTime || typeof readingTimeMinutes === 'number') && (
              <span className="inline-flex items-center gap-0.5">
                <Clock className="h-3 w-3" />~{readingTimeMinutes ?? Math.max(1, Math.ceil((work.total_words || 600) / 200))} daqiqa
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}

export function WorkCardSkeleton() {
  return (
    <div className="flex flex-col h-full animate-pulse space-y-2">
      <div className="w-full aspect-[2/3] rounded-2xl bg-stone-200" />
      <div className="h-4 bg-stone-200 rounded-md w-3/4" />
      <div className="h-3 bg-stone-200 rounded-md w-1/2" />
      <div className="h-3 bg-stone-200 rounded-md w-1/3" />
    </div>
  );
}
