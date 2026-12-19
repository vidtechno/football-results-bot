'use client';

import React, { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Bookmark, Highlighter, ImageDown, Loader2, PenLine, StickyNote, Trash2, X } from 'lucide-react';

export type MarkColor = 'yellow' | 'green' | 'blue' | 'pink';

export type ReaderMark = {
  id: string;
  chapter_id: string;
  page_number: number;
  quote: string;
  note?: string | null;
  color: MarkColor;
  chapter?: { title?: string; slug?: string; chapter_number?: number } | null;
};

export type ReaderBookmarkItem = {
  id: string;
  chapter_id: string;
  page_number: number;
  text_anchor?: string | null;
  chapter?: { title?: string; slug?: string; chapter_number?: number } | null;
};

export const MARK_COLORS: { id: MarkColor; label: string; dot: string; border: string; soft: string }[] = [
  { id: 'yellow', label: 'Sariq', dot: 'bg-yellow-300', border: 'border-yellow-400', soft: 'bg-yellow-50 dark:bg-yellow-500/10' },
  { id: 'green', label: 'Yashil', dot: 'bg-emerald-300', border: 'border-emerald-400', soft: 'bg-emerald-50 dark:bg-emerald-500/10' },
  { id: 'blue', label: 'Ko‘k', dot: 'bg-sky-300', border: 'border-sky-400', soft: 'bg-sky-50 dark:bg-sky-500/10' },
  { id: 'pink', label: 'Pushti', dot: 'bg-pink-300', border: 'border-pink-400', soft: 'bg-pink-50 dark:bg-pink-500/10' },
];

export const markColor = (c: string) => MARK_COLORS.find((x) => x.id === c) || MARK_COLORS[0];

/** Matn belgilanganda uning yonida chiqadigan kichik panel. */
export function SelectionToolbar({
  x,
  y,
  below,
  onColor,
  onNote,
  onShare,
  onClose,
}: {
  x: number;
  y: number;
  below: boolean;
  onColor: (c: MarkColor) => void;
  onNote: () => void;
  onShare?: () => void;
  onClose: () => void;
}) {
  return (
    <div
      role="toolbar"
      aria-label="Belgilangan matn"
      onMouseDown={(e) => e.preventDefault()}
      className="fixed z-[70] -translate-x-1/2 animate-in fade-in zoom-in-95"
      style={{ left: x, top: y }}
    >
      <div className="relative flex items-center gap-1 rounded-2xl bg-stone-900 p-1.5 text-white shadow-2xl ring-1 ring-white/10">
        <span className="hidden px-1.5 text-[11px] font-semibold text-white/60 sm:inline">Ajratish:</span>
        {MARK_COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onColor(c.id)}
            aria-label={`${c.label} rang bilan ajratish`}
            title={`${c.label} rang bilan ajratish`}
            className="grid h-9 w-9 place-items-center rounded-xl hover:bg-white/10"
          >
            <span className={clsx('h-5 w-5 rounded-full ring-2 ring-white/30', c.dot)} />
          </button>
        ))}
        <span className="mx-0.5 h-6 w-px bg-white/15" />
        <button
          type="button"
          onClick={onNote}
          className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold hover:bg-white/10"
        >
          <PenLine className="h-4 w-4" /> Qayd yozish
        </button>
        {onShare && (
          <button
            type="button"
            onClick={onShare}
            title="Iqtibosni rasm qilib ulashish (Story, Telegram)"
            aria-label="Iqtibosni rasm qilib ulashish"
            className="grid h-9 w-9 place-items-center rounded-xl hover:bg-white/10"
          >
            <ImageDown className="h-4 w-4" />
          </button>
        )}
        <button type="button" onClick={onClose} aria-label="Yopish" className="grid h-9 w-8 place-items-center rounded-xl text-white/60 hover:bg-white/10">
          <X className="h-4 w-4" />
        </button>
        <span
          className={clsx(
            'absolute left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-stone-900',
            below ? '-top-1.5' : '-bottom-1.5',
          )}
        />
      </div>
    </div>
  );
}

/** Qayd yozish / tahrirlash oynasi (telefonda pastdan chiqadi). */
export function NoteSheet({
  open,
  mode,
  quote,
  initialNote,
  initialColor,
  saving,
  onSave,
  onDelete,
  onShare,
  onClose,
}: {
  open: boolean;
  onShare?: (color: MarkColor) => void;
  mode: 'new' | 'edit';
  quote: string;
  initialNote?: string | null;
  initialColor: MarkColor;
  saving: boolean;
  onSave: (note: string, color: MarkColor) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [note, setNote] = useState(initialNote || '');
  const [color, setColor] = useState<MarkColor>(initialColor);
  useEffect(() => {
    if (open) {
      setNote(initialNote || '');
      setColor(initialColor);
    }
  }, [open, initialNote, initialColor]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 sm:items-center sm:p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-3xl bg-white p-5 text-stone-900 shadow-2xl dark:bg-stone-900 dark:text-stone-100 sm:rounded-3xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-black">
            <StickyNote className="h-5 w-5 text-amber-600" /> {mode === 'new' ? 'Yangi qayd' : 'Qayd'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Yopish" className="rounded-full p-1.5 hover:bg-stone-100 dark:hover:bg-stone-800">
            <X className="h-5 w-5" />
          </button>
        </div>
        <blockquote className={clsx('max-h-32 overflow-y-auto rounded-xl border-l-4 p-3 text-sm italic leading-relaxed', markColor(color).border, markColor(color).soft)}>
          “{quote}”
        </blockquote>
        <div className="mt-4 flex items-center gap-2">
          <span className="text-xs font-semibold text-stone-500">Rang:</span>
          {MARK_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setColor(c.id)}
              aria-label={c.label}
              className={clsx('h-8 w-8 rounded-full border-2 transition', c.dot, color === c.id ? 'scale-110 border-stone-900 dark:border-white' : 'border-transparent')}
            />
          ))}
        </div>
        <textarea
          autoFocus={mode === 'new'}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={4000}
          placeholder="Fikringizni yozing (ixtiyoriy)…"
          className="mt-4 min-h-28 w-full rounded-2xl border border-stone-200 bg-stone-50 p-3 text-sm outline-none focus:border-amber-500 dark:border-stone-700 dark:bg-stone-950"
        />
        <div className="mt-4 flex items-center justify-between gap-3">
          {onDelete ? (
            <button type="button" onClick={onDelete} className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10">
              <Trash2 className="h-4 w-4" /> O‘chirish
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
          {onShare && (
            <button
              type="button"
              onClick={() => onShare(color)}
              className="flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              title="Story yoki Telegram uchun rasm"
            >
              <ImageDown className="h-4 w-4" /> Rasm
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave(note, color)}
            className="flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-black text-stone-950 hover:bg-amber-500 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Saqlash
          </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Shu kitobdagi barcha qaydlar va xatcho'plar paneli. */
export function MarksPanel({
  open,
  initialTab,
  marks,
  bookmarks,
  currentChapterId,
  currentPage,
  showChapterNumbers,
  onGo,
  onOpenMark,
  onDeleteBookmark,
  onShareMark,
  onClose,
}: {
  open: boolean;
  onShareMark?: (m: ReaderMark) => void;
  initialTab: 'notes' | 'bookmarks';
  marks: ReaderMark[];
  bookmarks: ReaderBookmarkItem[];
  currentChapterId: string;
  currentPage: number;
  showChapterNumbers: boolean;
  onGo: (chapterSlug: string | undefined, chapterId: string, page: number) => void;
  onOpenMark: (m: ReaderMark) => void;
  onDeleteBookmark: (b: ReaderBookmarkItem) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState(initialTab);
  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);
  if (!open) return null;

  const where = (ch: ReaderMark['chapter'], page: number) => {
    const chapter = ch?.title ? (showChapterNumbers && ch.chapter_number ? `${ch.chapter_number}-bob: ${ch.title}` : ch.title) : 'Bob';
    return `${chapter} · ${page}-sahifa`;
  };

  return (
    <div className="fixed inset-0 z-[75] flex justify-end bg-black/40" onClick={onClose}>
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col bg-white text-stone-900 shadow-2xl dark:bg-stone-900 dark:text-stone-100"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-stone-800">
          <h2 className="text-base font-black">Qaydlar va xatcho‘plar</h2>
          <button type="button" onClick={onClose} aria-label="Yopish" className="rounded-full p-1.5 hover:bg-stone-100 dark:hover:bg-stone-800">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1 p-3">
          {([
            ['notes', Highlighter, `Qaydlar (${marks.length})`],
            ['bookmarks', Bookmark, `Xatcho‘plar (${bookmarks.length})`],
          ] as const).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={clsx(
                'flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold',
                tab === id ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300' : 'text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800',
              )}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-6">
          {tab === 'notes' &&
            (marks.length === 0 ? (
              <Empty
                icon={Highlighter}
                title="Hali qayd yo‘q"
                text="Kitobdagi istalgan jumlani barmoq yoki sichqoncha bilan belgilang — rang tanlab ajratib qo‘yishingiz yoki qayd yozishingiz mumkin."
              />
            ) : (
              marks.map((m) => {
                const here = m.chapter_id === currentChapterId && m.page_number === currentPage;
                return (
                  <div key={m.id} className={clsx('rounded-2xl border-l-4 p-3.5', markColor(m.color).border, markColor(m.color).soft)}>
                    <p className="line-clamp-4 text-sm italic leading-relaxed">“{m.quote}”</p>
                    {m.note && <p className="mt-2 flex gap-1.5 text-[13px] text-stone-700 dark:text-stone-300"><StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0" />{m.note}</p>}
                    <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-stone-500">{where(m.chapter, m.page_number)}</span>
                      <div className="flex shrink-0 gap-1">
                        {onShareMark && <button type="button" onClick={() => onShareMark(m)} title="Rasm qilib ulashish" aria-label="Rasm qilib ulashish" className="rounded-lg px-2 py-1 font-bold text-stone-600 hover:bg-white/70 dark:text-stone-300 dark:hover:bg-white/10"><ImageDown className="h-3.5 w-3.5" /></button>}
                        <button type="button" onClick={() => onOpenMark(m)} className="rounded-lg px-2 py-1 font-bold text-stone-600 hover:bg-white/70 dark:text-stone-300 dark:hover:bg-white/10">Tahrirlash</button>
                        {!here && (
                          <button type="button" onClick={() => onGo(m.chapter?.slug, m.chapter_id, m.page_number)} className="rounded-lg bg-stone-900 px-2.5 py-1 font-bold text-white dark:bg-white dark:text-stone-900">O‘tish</button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ))}
          {tab === 'bookmarks' &&
            (bookmarks.length === 0 ? (
              <Empty
                icon={Bookmark}
                title="Hali xatcho‘p yo‘q"
                text="Muhim sahifaga yuqoridagi xatcho‘p belgisini bosing. Xatcho‘plar kutubxonangizda ham saqlanadi."
              />
            ) : (
              bookmarks.map((b) => {
                const here = b.chapter_id === currentChapterId && b.page_number === currentPage;
                return (
                  <div key={b.id} className="rounded-2xl border border-stone-200 p-3.5 dark:border-stone-700">
                    <div className="flex items-start gap-2.5">
                      <Bookmark className="mt-0.5 h-4 w-4 shrink-0 fill-amber-500 text-amber-500" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{where(b.chapter, b.page_number)}</p>
                        {b.text_anchor && <p className="mt-1 line-clamp-2 text-[13px] text-stone-500">{b.text_anchor}…</p>}
                      </div>
                    </div>
                    <div className="mt-3 flex justify-end gap-1 text-xs">
                      <button type="button" onClick={() => onDeleteBookmark(b)} className="rounded-lg px-2 py-1 font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10">O‘chirish</button>
                      {here ? (
                        <span className="rounded-lg px-2.5 py-1 font-bold text-amber-700">Shu sahifa</span>
                      ) : (
                        <button type="button" onClick={() => onGo(b.chapter?.slug, b.chapter_id, b.page_number)} className="rounded-lg bg-stone-900 px-2.5 py-1 font-bold text-white dark:bg-white dark:text-stone-900">O‘tish</button>
                      )}
                    </div>
                  </div>
                );
              })
            ))}
        </div>
      </aside>
    </div>
  );
}

function Empty({ icon: Icon, title, text }: { icon: typeof Bookmark; title: string; text: string }) {
  return (
    <div className="px-4 py-12 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-500/10">
        <Icon className="h-6 w-6" />
      </div>
      <p className="mt-3 font-bold">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-stone-500">{text}</p>
    </div>
  );
}

/** Birinchi marta o'qiyotganlar uchun qisqa yo'riqnoma. */
export function MarksHint({ onClose }: { onClose: () => void }) {
  return (
    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
      <Highlighter className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
      <div className="flex-1 space-y-1 leading-relaxed">
        <p><b>Ajratish va qayd:</b> yoqqan jumlani barmoq yoki sichqoncha bilan belgilang — chiqqan paneldan rang tanlang yoki «Qayd yozish»ni bosing.</p>
        <p><b>Xatcho‘p:</b> yuqoridagi <Bookmark className="inline h-3.5 w-3.5" /> belgisini bossangiz, shu sahifa saqlanadi.</p>
        <p className="text-amber-800/80 dark:text-amber-200/70">Hammasi «Kutubxonam» bo‘limida ham turadi.</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Tushunarli" className="rounded-full p-1 hover:bg-amber-100 dark:hover:bg-amber-500/20">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
