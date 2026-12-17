'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, Clock } from 'lucide-react';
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


  // Price & Access pill label
  const isFree = work.access_type === 'free';
  const isPaidFull = work.access_type === 'paid_full_work';
  const isStory = work.type === 'serialized_story';
  const priceLabel = isFree || !isPaidFull ? 'Bepul' : formatUZS(work.full_work_price || 0);


  return (
    <article className="group relative flex h-full flex-col">
      <Link
        href={`/asarlar/${work.slug || work.id}`}
        className="block rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-4"
        aria-label={`${work.title} — ${authorName}`}
      >
        <div className="book-cover relative aspect-[2/3] w-full overflow-hidden rounded-md bg-stone-200 transition duration-300 group-hover:-translate-y-1">
          {work.cover_url && !imageError ? (
            <Image
              src={work.cover_url}
              alt={`${work.title} — ${authorName} kitobi muqovasi`}
              fill
              sizes="(max-width: 640px) 42vw, (max-width: 1024px) 24vw, 180px"
              priority={priority}
              onError={() => setImageError(true)}
              onLoad={() => setIsLoaded(true)}
              className={clsx('object-cover transition-opacity duration-300', isLoaded ? 'opacity-100' : 'opacity-0')}
            />
          ) : (
            <div className="flex h-full w-full flex-col justify-between bg-stone-800 p-3 text-left">
              <span className="font-display text-sm font-bold leading-tight text-white line-clamp-4">{work.title}</span>
              <span className="text-[11px] text-stone-400 line-clamp-1">{authorName}</span>
            </div>
          )}

          {typeof progressPercent === 'number' && (
            <div className="absolute inset-x-0 bottom-0 z-10 h-1 bg-black/30">
              <div className="h-full bg-emerald-400" style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }} />
            </div>
          )}
        </div>

        <div className="pt-3">
          <h3 className="text-[15px] font-semibold leading-snug text-stone-900 line-clamp-2 group-hover:underline group-hover:decoration-stone-300 group-hover:underline-offset-2">
            {work.title}
          </h3>
          <p className="mt-0.5 truncate text-sm text-stone-500">{authorName}</p>
          <div className="mt-1.5 flex items-center gap-2 text-[13px]">
            <span className={clsx('font-semibold', isFree || !isPaidFull ? 'text-emerald-700' : 'text-stone-900')}>{priceLabel}</span>
            {rating && (
              <span className="inline-flex items-center gap-0.5 text-stone-500">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {rating}
              </span>
            )}
            {isStory && <span className="text-stone-400">Hikoya</span>}
          </div>
          {(typeof lastReadChapterNumber === 'number' || showReadingTime || typeof readingTimeMinutes === 'number') && (
            <p className="mt-1 flex items-center gap-2 text-xs text-stone-500">
              {typeof lastReadChapterNumber === 'number' && <span className="font-medium text-emerald-700">{lastReadChapterNumber}-bobda</span>}
              {(showReadingTime || typeof readingTimeMinutes === 'number') && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />~{readingTimeMinutes ?? Math.max(1, Math.ceil((work.total_words || 600) / 200))} daqiqa
                </span>
              )}
            </p>
          )}
        </div>
      </Link>
    </article>
  );
}

export function WorkCardSkeleton() {
  return (
    <div className="flex flex-col h-full animate-pulse space-y-2">
      <div className="w-full aspect-[2/3] rounded-md bg-stone-200" />
      <div className="h-4 bg-stone-200 rounded-md w-3/4" />
      <div className="h-3 bg-stone-200 rounded-md w-1/2" />
      <div className="h-3 bg-stone-200 rounded-md w-1/3" />
    </div>
  );
}
