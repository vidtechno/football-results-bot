'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ImageDown, Loader2, StickyNote, Trash2 } from 'lucide-react';
import { shareQuoteCard } from '@/lib/reader/quoteCard';
import { getPublicWorkAuthorName } from '@/lib/utils/workAttribution';
import { clsx } from 'clsx';

const COLORS: Record<string, string> = {
  yellow: 'border-yellow-400 bg-yellow-50/70',
  green: 'border-emerald-400 bg-emerald-50/70',
  blue: 'border-sky-400 bg-sky-50/70',
  pink: 'border-pink-400 bg-pink-50/70',
};

interface NoteItemCardProps {
  note: {
    id: string;
    quote: string;
    note?: string | null;
    color: string;
    page_number: number;
    updated_at: string;
    work?: { title: string; slug: string; original_author_name?: string | null; credited_author_name?: string | null; author?: { pen_name?: string } | null } | null;
    chapter?: { title: string; slug: string; chapter_number: number } | null;
  };
}

export function NoteItemCard({ note }: NoteItemCardProps) {
  const [removed, setRemoved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (removed) return null;

  const readUrl =
    note.work && note.chapter
      ? `/asarlar/${note.work.slug}/${note.chapter.slug}?page=${note.page_number}`
      : note.work
        ? `/asarlar/${note.work.slug}`
        : '/asarlar';

  const handleDelete = async () => {
    if (deleting || !window.confirm('Bu qayd o‘chirilsinmi?')) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/reader/annotations?id=${note.id}`, { method: 'DELETE' });
      if (res.ok) setRemoved(true);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article className={clsx('flex flex-col gap-3 rounded-3xl border-l-4 p-5 text-stone-900 shadow-xs', COLORS[note.color] || COLORS.yellow)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{note.work?.title || 'Kitob'}</p>
          <p className="text-[11px] text-stone-500">
            {note.chapter ? `${note.chapter.title} · ` : ''}
            {note.page_number}-sahifa
          </p>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          title="Qaydni o‘chirish"
          aria-label="Qaydni o‘chirish"
          className="rounded-lg p-1 text-stone-400 transition-colors hover:text-rose-600"
        >
          {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </button>
      </div>

      <blockquote className="line-clamp-5 text-[15px] italic leading-relaxed">“{note.quote}”</blockquote>

      {note.note && (
        <p className="flex gap-2 rounded-2xl bg-white/80 p-3 text-sm text-stone-700">
          <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span className="whitespace-pre-line">{note.note}</span>
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <Link href={readUrl} className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 hover:text-amber-950">
          <span>O‘qishga qaytish</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <button
          type="button"
          onClick={() =>
            shareQuoteCard({
              quote: note.quote,
              color: note.color,
              bookTitle: note.work?.title || 'Manbora',
              author: note.work ? getPublicWorkAuthorName(note.work as any) : null,
            }).catch(() => undefined)
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-1.5 text-xs font-bold text-stone-800 shadow-xs hover:bg-white"
          title="Instagram Story yoki Telegram uchun rasm"
        >
          <ImageDown className="h-3.5 w-3.5" /> Rasm qilib ulashish
        </button>
      </div>
    </article>
  );
}
