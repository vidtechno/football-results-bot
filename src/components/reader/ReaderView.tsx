'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Type,
  ArrowLeft,
  BookOpen,
  Sun,
  Moon,
  Coffee,
  ListFilter,
  X,
  Lock,
  Unlock,
  CheckCircle2,
  PenTool,
  Bookmark,
  AlertCircle,
  Loader2,
  Highlighter,
  StickyNote,
  Trash2,
  Smartphone,
} from 'lucide-react';
import { clsx } from 'clsx';
import type { Work, Chapter } from '@/lib/types/platform';
import type { ChapterAccessReason, ChapterAccessStatus } from '@/lib/security/access';
import { formatUZS } from '@/lib/utils/currency';
import { paginateChapterContent } from '@/lib/reader/pagination';
import { PaywallUnlockCard } from './PaywallUnlockCard';
import { LockedContinuation, ReaderWatermark } from './ReaderProtection';
import { ChapterReactionsBar } from './ChapterReactionsBar';
import { ChapterCommentsSection } from './ChapterCommentsSection';
import { trackAnalytics } from '@/lib/analytics/client';
import { CompletionCard } from './CompletionCard';
import { getPublicWorkAuthorName } from '@/lib/utils/workAttribution';
import { isWorkFullyFree } from '@/lib/utils/workAccess';
import { hasSelfNumberedTitles } from '@/lib/utils/chapterTitles';
import { findQuoteRange, supportsCssHighlights } from '@/lib/reader/highlightRange';
import { shareQuoteCard } from '@/lib/reader/quoteCard';
import {
  MARK_COLORS,
  MarksHint,
  MarksPanel,
  NoteSheet,
  SelectionToolbar,
  type MarkColor,
  type ReaderBookmarkItem,
  type ReaderMark,
} from './ReaderMarks';

interface ReaderViewProps {
  work: Work;
  currentChapter: Chapter;
  allChapters: Chapter[];
  hasAccess: boolean;
  accessReason?: ChapterAccessReason;
  userBalance?: number;
  isLoggedIn: boolean;
  chapterAccessMap?: Record<string, ChapterAccessStatus>;
  savedProgress?: {
    pageIndex: number;
    percentage: number;
    chapterId: string;
    lastReadAt?: string | null;
    last_read_at?: string | null;
    timestamp?: number;
  } | null;
  initialPage?: number;
  /** Pullik kitobning bepul namunasi (server kesib yuborgan). */
  preview?: { words: number; truncated: boolean } | null;
  /** Watermark uchun o'quvchi ma'lumoti. */
  viewer?: { username: string | null; id: string } | null;
}

/**
 * Resolves the freshest valid reading page according to platform precedence:
 * 1. Explicit URL ?page= always has highest priority
 * 2. Compare local timestamp and server progress timestamp if available
 * 3. If local progress is newer for the same chapter, use local progress
 * 4. Otherwise use server progress
 * 5. Never reset a valid local restored page to 1 immediately after mount
 * 6. Clamp restored page to paginated totalPages
 */
export function resolveReadingPage({
  initialPage,
  localProgress,
  savedProgress,
  chapterId,
  totalPages,
}: {
  initialPage?: number;
  localProgress?: { chapterId?: string; pageIndex?: number; timestamp?: number } | null;
  savedProgress?: {
    chapterId?: string;
    pageIndex?: number;
    timestamp?: number;
    lastReadAt?: string | null;
    last_read_at?: string | null;
  } | null;
  chapterId: string;
  totalPages: number;
}): number {
  const maxPage = Math.max(1, totalPages || 1);

  // 1. Explicit URL initialPage always has highest priority
  if (typeof initialPage === 'number' && !isNaN(initialPage) && initialPage >= 1) {
    return Math.min(Math.floor(initialPage), maxPage);
  }

  const localMatches =
    Boolean(localProgress) &&
    localProgress!.chapterId === chapterId &&
    typeof localProgress!.pageIndex === 'number' &&
    !isNaN(localProgress!.pageIndex!) &&
    localProgress!.pageIndex! >= 1;

  const serverMatches =
    Boolean(savedProgress) &&
    savedProgress!.chapterId === chapterId &&
    typeof savedProgress!.pageIndex === 'number' &&
    !isNaN(savedProgress!.pageIndex!) &&
    savedProgress!.pageIndex! >= 1;

  if (localMatches && serverMatches) {
    const localTime = Number(localProgress!.timestamp || 0);
    const serverTime = savedProgress!.timestamp
      ? Number(savedProgress!.timestamp)
      : (savedProgress!.lastReadAt || savedProgress!.last_read_at)
      ? new Date(savedProgress!.lastReadAt || savedProgress!.last_read_at!).getTime()
      : 0;

    if (localTime >= serverTime) {
      return Math.min(Math.floor(localProgress!.pageIndex!), maxPage);
    } else {
      return Math.min(Math.floor(savedProgress!.pageIndex!), maxPage);
    }
  }

  if (localMatches) {
    return Math.min(Math.floor(localProgress!.pageIndex!), maxPage);
  }

  if (serverMatches) {
    return Math.min(Math.floor(savedProgress!.pageIndex!), maxPage);
  }

  return 1;
}

function getStoredLocalProgress(workId: string): {
  chapterId?: string;
  pageIndex?: number;
  timestamp?: number;
  totalPages?: number;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`manbora:progress:${workId}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

type ReaderTheme = 'light' | 'sepia' | 'dark';
type FontFamily = 'inter' | 'system';
type LineHeight = 'normal' | 'relaxed' | 'loose';
type ContentWidth = 'narrow' | 'medium' | 'wide';

export function ReaderView({
  work,
  currentChapter,
  allChapters,
  hasAccess,
  accessReason = 'locked',
  userBalance = 0,
  isLoggedIn,
  chapterAccessMap = {},
  savedProgress = null,
  initialPage,
  preview = null,
  viewer = null,
}: ReaderViewProps) {
  const router = useRouter();

  // Reader Preferences (Persisted locally, default modern Sans-serif)
  const [theme, setTheme] = useState<ReaderTheme>('light');
  const [fontFamily, setFontFamily] = useState<FontFamily>('inter');
  const [fontSize, setFontSize] = useState<number>(18);
  const [lineHeight, setLineHeight] = useState<LineHeight>('relaxed');
  const [contentWidth, setContentWidth] = useState<ContentWidth>('medium');
  const [autoAdvance, setAutoAdvance] = useState(false);

  // UI Drawer & Settings state
  const [showSettings, setShowSettings] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [showSignupGate, setShowSignupGate] = useState(false);

  // Close TOC and Settings on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowToc(false);
        setShowSettings(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Chapter indices
  const currentIndex = allChapters.findIndex((c) => c.id === currentChapter.id);
  // Klassik kitoblarda bob nomining o‘zida raqam bo‘ladi ("1. RA’NONING EGASI"), so‘zboshi esa raqamsiz.
  // Bunday kitobda "N-bob" yorlig‘i chalg‘itadi, shuning uchun ko‘rsatilmaydi.
  const selfNumberedTitles = hasSelfNumberedTitles(allChapters);
  const prevChapter = currentIndex > 0 ? allChapters[currentIndex - 1] : null;
  const nextChapter =
    currentIndex >= 0 && currentIndex < allChapters.length - 1
      ? allChapters[currentIndex + 1]
      : null;

  // Next chapter lock status
  const nextChapterAccess = nextChapter ? chapterAccessMap[nextChapter.id] : undefined;
  const isNextLocked = nextChapter
    ? nextChapterAccess
      ? nextChapterAccess.isLocked
      : !nextChapter.is_free
    : false;

  const isPaidFullWork =
    (work.access_type as string) === 'paid_full_work' ||
    (work.access_type as string) === 'paid_book' ||
    ((work.access_type as string) !== 'paid_by_chapter' &&
      work.access_type !== 'free' &&
      Number(work.full_work_price || 0) > 0);

  // ~300-Word Deterministic Pagination Engine
  // Namuna rejimi: to'liq kirish yo'q, lekin server kitob boshidan ~5% matn yuborgan.
  const isPreviewMode = !hasAccess && Boolean(preview && currentChapter.content);
  const showText = hasAccess || isPreviewMode;
  const paginated = useMemo(() => {
    if (!showText || !currentChapter.content) {
      return { pages: [''], totalWords: 0, totalPages: 1 };
    }
    return paginateChapterContent(currentChapter.content, 300);
  }, [showText, currentChapter.content]);

  // Current page state (1-indexed) initialized using freshest progress
  const [currentPage, setCurrentPage] = useState<number>(() => {
    const local = getStoredLocalProgress(work.id);
    return resolveReadingPage({
      initialPage,
      localProgress: local,
      savedProgress,
      chapterId: currentChapter.id,
      totalPages: paginated.totalPages,
    });
  });

  const prevChapterIdRef = useRef(currentChapter.id);
  const prevInitialPageRef = useRef(initialPage);

  // Client-side hydration sync: restore freshest local storage progress on mount without wiping
  useEffect(() => {
    const local = getStoredLocalProgress(work.id);
    if (local && local.chapterId === currentChapter.id) {
      const resolved = resolveReadingPage({
        initialPage,
        localProgress: local,
        savedProgress,
        chapterId: currentChapter.id,
        totalPages: paginated.totalPages,
      });
      setCurrentPage((prev) => (prev !== resolved ? resolved : prev));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync current page when chapter, explicit URL initialPage, or totalPages changes
  useEffect(() => {
    const chapterChanged = currentChapter.id !== prevChapterIdRef.current;
    const initialPageChanged = initialPage !== prevInitialPageRef.current;
    prevChapterIdRef.current = currentChapter.id;
    prevInitialPageRef.current = initialPage;

    if (initialPageChanged && typeof initialPage === 'number' && initialPage >= 1) {
      setCurrentPage(Math.min(initialPage, paginated.totalPages));
      return;
    }

    if (chapterChanged) {
      const local = getStoredLocalProgress(work.id);
      const resolved = resolveReadingPage({
        initialPage,
        localProgress: local,
        savedProgress,
        chapterId: currentChapter.id,
        totalPages: paginated.totalPages,
      });
      setCurrentPage(resolved);
      return;
    }

    // Clamp restored page to paginated.totalPages without resetting valid page to 1
    setCurrentPage((prev) => Math.min(prev, Math.max(1, paginated.totalPages)));
  }, [currentChapter.id, initialPage, paginated.totalPages, work.id, savedProgress]);

  // Load saved preferences from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('manbora_reader_prefs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.theme) setTheme(parsed.theme);
        if (parsed.fontFamily === 'system') setFontFamily('system');
        else setFontFamily('inter');
        if (parsed.fontSize) setFontSize(Number(parsed.fontSize));
        if (parsed.lineHeight) setLineHeight(parsed.lineHeight);
        if (parsed.contentWidth) setContentWidth(parsed.contentWidth);
        if (typeof parsed.autoAdvance === 'boolean') setAutoAdvance(parsed.autoAdvance);
      }
    } catch {
      // ignore
    }
  }, []);

  // Save preferences on change
  const savePrefs = useCallback(
    (
      newPrefs: Partial<{
        theme: ReaderTheme;
        fontFamily: FontFamily;
        fontSize: number;
        lineHeight: LineHeight;
        contentWidth: ContentWidth;
        autoAdvance: boolean;
      }>,
    ) => {
      try {
        const current = {
          theme,
          fontFamily,
          fontSize,
          lineHeight,
          contentWidth,
          autoAdvance,
          ...newPrefs,
        };
        localStorage.setItem('manbora_reader_prefs', JSON.stringify(current));
      } catch {
        // ignore
      }
    },
    [theme, fontFamily, fontSize, lineHeight, contentWidth, autoAdvance],
  );

  // ===== Toast =====
  const [readerToast, setReaderToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  const showReaderToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setReaderToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setReaderToast(null);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const goLogin = useCallback(() => {
    router.push(`/kirish?returnUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  }, [router]);

  // ===== Ajratishlar (highlight) va qaydlar =====
  const [marks, setMarks] = useState<ReaderMark[]>([]);
  const [marksPanel, setMarksPanel] = useState<null | 'notes' | 'bookmarks'>(null);
  const [selectionUi, setSelectionUi] = useState<{ quote: string; x: number; y: number; below: boolean } | null>(null);
  const [noteSheet, setNoteSheet] = useState<
    null | { mode: 'new'; quote: string; color: MarkColor } | { mode: 'edit'; mark: ReaderMark }
  >(null);
  const [markSaving, setMarkSaving] = useState(false);
  const [showMarksHint, setShowMarksHint] = useState(false);
  const articleRef = useRef<HTMLElement | null>(null);
  const pageMarkRangesRef = useRef<{ mark: ReaderMark; range: Range }[]>([]);
  const isTextProtected = !(isWorkFullyFree(work) || currentChapter.is_free);
  const pageHtml = paginated.pages[currentPage - 1] || '';

  useEffect(() => {
    try {
      if (!localStorage.getItem('manbora_marks_hint')) setShowMarksHint(true);
    } catch {
      // ignore
    }
  }, []);
  const dismissMarksHint = () => {
    setShowMarksHint(false);
    try {
      localStorage.setItem('manbora_marks_hint', '1');
    } catch {
      // ignore
    }
  };

  const loadMarks = useCallback(() => {
    if (!isLoggedIn) return;
    fetch(`/api/reader/annotations?workId=${work.id}`)
      .then((r) => r.json())
      .then((j) => {
        if (Array.isArray(j.annotations)) setMarks(j.annotations);
      })
      .catch(() => {});
  }, [work.id, isLoggedIn]);
  useEffect(() => {
    loadMarks();
  }, [loadMarks]);

  const pageMarks = useMemo(
    () => marks.filter((m) => m.chapter_id === currentChapter.id && m.page_number === currentPage),
    [marks, currentChapter.id, currentPage],
  );

  // Ajratilgan jumlalarni matnning o'zida rang bilan ko'rsatish
  useEffect(() => {
    const root = articleRef.current;
    if (!root || !showText) return;
    const occupied = new Set<number>();
    const list: { mark: ReaderMark; range: Range }[] = [];
    for (const m of pageMarks) {
      const r = findQuoteRange(root, m.quote, occupied);
      if (r) list.push({ mark: m, range: r });
    }
    pageMarkRangesRef.current = list;
    if (!supportsCssHighlights()) return;
    const HighlightCtor = (window as any).Highlight;
    const registry = (CSS as any).highlights;
    for (const c of MARK_COLORS) {
      const ranges = list.filter((x) => x.mark.color === c.id).map((x) => x.range);
      if (ranges.length) registry.set(`mb-${c.id}`, new HighlightCtor(...ranges));
      else registry.delete(`mb-${c.id}`);
    }
    return () => {
      for (const c of MARK_COLORS) registry.delete(`mb-${c.id}`);
    };
  }, [pageMarks, pageHtml, showText]);

  // Matn belgilanganda yonida panel chiqarish
  const updateSelectionUi = useCallback(() => {
    const sel = window.getSelection();
    const root = articleRef.current;
    if (!sel || sel.isCollapsed || sel.rangeCount === 0 || !root) {
      setSelectionUi(null);
      return;
    }
    const range = sel.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) {
      setSelectionUi(null);
      return;
    }
    const quote = sel.toString().replace(/\s+/g, ' ').trim().slice(0, 2000);
    if (quote.length < 2) {
      setSelectionUi(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const below = touch || rect.top < 110;
    const half = Math.min(170, window.innerWidth / 2 - 8);
    const x = Math.min(window.innerWidth - half, Math.max(half, rect.left + rect.width / 2));
    const y = below ? Math.min(window.innerHeight - 70, rect.bottom + 14) : rect.top - 60;
    setSelectionUi({ quote, x, y, below });
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let frame = 0;
    const onChange = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(updateSelectionUi, 220);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updateSelectionUi);
    };
    document.addEventListener('selectionchange', onChange);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (timer) clearTimeout(timer);
      cancelAnimationFrame(frame);
      document.removeEventListener('selectionchange', onChange);
      window.removeEventListener('scroll', onScroll);
    };
  }, [updateSelectionUi]);

  // Pullik matnni nusxalab olishdan himoya (belgilash va ajratish ishlayveradi)
  useEffect(() => {
    if (!isTextProtected) return;
    const block = (e: Event) => {
      const sel = window.getSelection();
      const root = articleRef.current;
      if (!sel || sel.rangeCount === 0 || !root) return;
      if (sel.getRangeAt(0).intersectsNode(root)) {
        e.preventDefault();
        showReaderToast('Pullik kitob matnini nusxalab bo‘lmaydi', 'error');
      }
    };
    document.addEventListener('copy', block);
    document.addEventListener('cut', block);
    return () => {
      document.removeEventListener('copy', block);
      document.removeEventListener('cut', block);
    };
  }, [isTextProtected, showReaderToast]);

  const clearSelection = () => {
    window.getSelection()?.removeAllRanges();
    setSelectionUi(null);
  };

  const createMark = async (quote: string, color: MarkColor, note = '') => {
    if (!isLoggedIn) {
      goLogin();
      return;
    }
    if (markSaving) return;
    setMarkSaving(true);
    try {
      const res = await fetch('/api/reader/annotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workId: work.id, chapterId: currentChapter.id, pageNumber: currentPage, quote, note, color }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Saqlab bo‘lmadi');
      const created: ReaderMark = {
        ...json.annotation,
        chapter: { title: currentChapter.title, slug: currentChapter.slug, chapter_number: currentChapter.chapter_number },
      };
      setMarks((prev) => [created, ...prev]);
      clearSelection();
      setNoteSheet(null);
      showReaderToast(note.trim() ? 'Qayd saqlandi' : 'Ajratib qo‘yildi');
    } catch (error) {
      showReaderToast(error instanceof Error ? error.message : 'Saqlab bo‘lmadi', 'error');
    } finally {
      setMarkSaving(false);
    }
  };

  const updateMark = async (mark: ReaderMark, note: string, color: MarkColor) => {
    if (markSaving) return;
    setMarkSaving(true);
    try {
      const res = await fetch('/api/reader/annotations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mark.id, note, color }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Saqlab bo‘lmadi');
      setMarks((prev) => prev.map((m) => (m.id === mark.id ? { ...m, note: note.trim() || null, color } : m)));
      setNoteSheet(null);
      showReaderToast('Qayd yangilandi');
    } catch (error) {
      showReaderToast(error instanceof Error ? error.message : 'Saqlab bo‘lmadi', 'error');
    } finally {
      setMarkSaving(false);
    }
  };

  const deleteMark = async (mark: ReaderMark) => {
    const res = await fetch(`/api/reader/annotations?id=${mark.id}`, { method: 'DELETE' });
    if (res.ok) {
      setMarks((prev) => prev.filter((m) => m.id !== mark.id));
      setNoteSheet(null);
      showReaderToast('Qayd o‘chirildi');
    } else {
      showReaderToast('O‘chirib bo‘lmadi', 'error');
    }
  };

  // Ajratilgan jumla bosilsa — qaydni ochish
  const handleArticleClick = (e: React.MouseEvent) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return;
    const list = pageMarkRangesRef.current;
    if (!list.length) return;
    let node: Node | null = null;
    let offset = 0;
    const d = document as any;
    if (typeof d.caretPositionFromPoint === 'function') {
      const p = d.caretPositionFromPoint(e.clientX, e.clientY);
      if (p) {
        node = p.offsetNode;
        offset = p.offset;
      }
    } else if (typeof d.caretRangeFromPoint === 'function') {
      const r = d.caretRangeFromPoint(e.clientX, e.clientY);
      if (r) {
        node = r.startContainer;
        offset = r.startOffset;
      }
    }
    if (!node) return;
    const hit = list.find(({ range }) => {
      try {
        return range.isPointInRange(node as Node, offset);
      } catch {
        return false;
      }
    });
    if (hit) setNoteSheet({ mode: 'edit', mark: hit.mark });
  };

  // ===== Qurilmalararo sinxron (telefonda to'xtagan joy noutbukda ham) =====
  const [remoteSpot, setRemoteSpot] = useState<{ chapterId: string; pageIndex: number } | null>(null);
  const lastLocalActivityRef = useRef<number>(Date.now());
  useEffect(() => {
    lastLocalActivityRef.current = Date.now();
    setRemoteSpot(null);
  }, [currentChapter.id, currentPage]);

  useEffect(() => {
    if (!isLoggedIn) return;
    // Sahifa ochilganda: boshqa qurilmada boshqa bobda keyinroq o'qilgan bo'lsa, taklif qilamiz.
    if (
      initialPage === undefined &&
      savedProgress &&
      savedProgress.chapterId !== currentChapter.id &&
      allChapters.some((c) => c.id === savedProgress.chapterId)
    ) {
      const local = getStoredLocalProgress(work.id);
      const serverTime = savedProgress.lastReadAt ? new Date(savedProgress.lastReadAt).getTime() : 0;
      if (serverTime > Number(local?.timestamp || 0) + 5000) {
        setRemoteSpot({ chapterId: savedProgress.chapterId, pageIndex: savedProgress.pageIndex });
      }
    }
    // Ilovaga/oynaga qaytilganda: serverdagi joyni tekshiramiz (bir marta, yengil so'rov).
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      fetch(`/api/library/progress?workId=${work.id}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((j) => {
          const p = j?.progress;
          if (!p?.chapterId || !p.lastReadAt) return;
          const serverTime = new Date(p.lastReadAt).getTime();
          const samePlace = p.chapterId === currentChapterRef.current.id && p.pageIndex === currentPageRef.current;
          if (!samePlace && serverTime > lastLocalActivityRef.current + 5000 && allChaptersRef.current.some((c) => c.id === p.chapterId)) {
            setRemoteSpot({ chapterId: p.chapterId, pageIndex: p.pageIndex });
          }
        })
        .catch(() => {});
    };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, work.id]);

  const jumpToRemoteSpot = () => {
    if (!remoteSpot) return;
    const target = allChapters.find((c) => c.id === remoteSpot.chapterId);
    setRemoteSpot(null);
    if (!target) return;
    if (target.id === currentChapter.id) {
      setCurrentPage(Math.min(remoteSpot.pageIndex, paginated.totalPages));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      router.push(`/asarlar/${work.slug}/${target.slug}?page=${remoteSpot.pageIndex}`);
    }
  };

  // ===== Xatcho'plar (bir kitobda bir nechta, har sahifaga bittadan) =====
  const [bookmarks, setBookmarks] = useState<ReaderBookmarkItem[]>([]);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) return;
    let isMounted = true;
    const fetchBookmarks = () => {
      fetch(`/api/bookmarks?workId=${work.id}`)
        .then((res) => res.json())
        .then((data) => {
          if (isMounted && data.success && Array.isArray(data.bookmarks)) setBookmarks(data.bookmarks);
        })
        .catch(() => {});
    };
    const timer = setTimeout(fetchBookmarks, 300);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [isLoggedIn, work.id]);

  const currentBookmark =
    bookmarks.find((b) => b.chapter_id === currentChapter.id && b.page_number === currentPage) || null;
  const isCurrentPageBookmarked = currentBookmark !== null;

  const deleteBookmark = async (b: ReaderBookmarkItem) => {
    const res = await fetch(`/api/bookmarks?id=${b.id}`, { method: 'DELETE' });
    const json = await res.json().catch(() => ({}));
    if (json.success) {
      setBookmarks((prev) => prev.filter((x) => x.id !== b.id));
      showReaderToast('Xatcho‘p olib tashlandi');
    } else {
      showReaderToast(json.error || 'Xatcho‘pni o‘chirib bo‘lmadi', 'error');
    }
  };

  const handleToggleBookmark = async () => {
    if (!isLoggedIn) {
      goLogin();
      return;
    }
    if (bookmarkLoading) return;
    setBookmarkLoading(true);
    try {
      if (currentBookmark) {
        await deleteBookmark(currentBookmark);
      } else {
        const totalWorkChapters = Math.max(1, allChapters.length);
        const chapterFraction = paginated.totalPages > 0 ? currentPage / paginated.totalPages : 0;
        const percentage = Math.min(
          100,
          Math.max(0, Math.round(((currentIndex + chapterFraction) / totalWorkChapters) * 100)),
        );
        const textAnchor = (articleRef.current?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160);
        const res = await fetch('/api/bookmarks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workId: work.id,
            chapterId: currentChapter.id,
            pageNumber: currentPage,
            progressPercent: percentage,
            textAnchor,
          }),
        });
        const json = await res.json();
        if (json.success && json.bookmark) {
          const created: ReaderBookmarkItem = {
            ...json.bookmark,
            chapter: { title: currentChapter.title, slug: currentChapter.slug, chapter_number: currentChapter.chapter_number },
          };
          setBookmarks((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
          showReaderToast('Xatcho‘p qo‘yildi — «Kutubxonam»da ham ko‘rinadi');
        } else {
          showReaderToast(json.error || 'Xatcho‘pni saqlab bo‘lmadi. Qayta urinib ko‘ring.', 'error');
        }
      }
    } catch (err) {
      console.error('Bookmark toggle error:', err);
      showReaderToast('Xatcho‘pni saqlab bo‘lmadi. Qayta urinib ko‘ring.', 'error');
    } finally {
      setBookmarkLoading(false);
    }
  };

  const shareQuote = async (quote: string, color: MarkColor = 'yellow') => {
    try {
      const r = await shareQuoteCard({ quote, color, bookTitle: work.title, author: getPublicWorkAuthorName(work) });
      if (r === 'downloaded') showReaderToast('Iqtibos rasmi yuklab olindi — Story yoki Telegram’ga joylang');
    } catch {
      showReaderToast('Rasmni yaratib bo‘lmadi', 'error');
    }
  };

  const goToMark = (chapterSlug: string | undefined, chapterId: string, page: number) => {
    setMarksPanel(null);
    if (chapterId === currentChapter.id) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const slug = chapterSlug || allChapters.find((c) => c.id === chapterId)?.slug;
    if (slug) router.push(`/asarlar/${work.slug}/${slug}?page=${page}`);
  };

  // Refs to always keep freshest values for callbacks and event handlers without stale closures
  const currentPageRef = useRef<number>(currentPage);
  currentPageRef.current = currentPage;

  const currentChapterRef = useRef<Chapter>(currentChapter);
  currentChapterRef.current = currentChapter;

  const paginatedRef = useRef(paginated);
  paginatedRef.current = paginated;

  const allChaptersRef = useRef<Chapter[]>(allChapters);
  allChaptersRef.current = allChapters;

  const isLoggedInRef = useRef(isLoggedIn);
  isLoggedInRef.current = isLoggedIn;

  const hasAccessRef = useRef(hasAccess);
  hasAccessRef.current = hasAccess;

  const workRef = useRef(work);
  workRef.current = work;

  // Throttled & local-first progress persistence
  const lastSavedTimeRef = useRef<number>(0);
  const lastSavedPageRef = useRef<number>(currentPage);
  const lastSavedChapterRef = useRef<string>(currentChapter.id);
  const serverSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastForcedSaveRef = useRef<{ key: string; at: number } | null>(null);

  // Authoritative progress persistence to PostgreSQL server
  const saveProgressToServer = useCallback(
    (
      page: number,
      options?: {
        force?: boolean;
        chapter?: Chapter;
        totalPages?: number;
      },
    ) => {
      if (!isLoggedInRef.current || !hasAccessRef.current) return;
      const targetChapter = options?.chapter || currentChapterRef.current;
      const totalPages = options?.totalPages ?? paginatedRef.current.totalPages;
      const force = options?.force || false;
      const now = Date.now();
      const forcedSaveKey = `${targetChapter.id}:${page}:${totalPages}`;

      // visibilitychange, pagehide and unmount can fire together. One identical
      // final write is enough and preserves the same authoritative progress.
      if (force && lastForcedSaveRef.current?.key === forcedSaveKey && now - lastForcedSaveRef.current.at < 2000) {
        return;
      }
      if (force) lastForcedSaveRef.current = { key: forcedSaveKey, at: now };

      const timeSinceLast = now - lastSavedTimeRef.current;
      const pagesSinceLast = Math.abs(page - lastSavedPageRef.current);
      const chapterChanged = targetChapter.id !== lastSavedChapterRef.current;
      const pageAdvanced = pagesSinceLast > 0 || chapterChanged;

      // If not forced: throttle server writes to at most once per 45s or if >= 5 pages turned
      if (!force && !chapterChanged && timeSinceLast < 45000 && pagesSinceLast < 5) {
        if (!serverSaveTimerRef.current) {
          const delay = Math.max(1000, 45000 - timeSinceLast);
          serverSaveTimerRef.current = setTimeout(() => {
            serverSaveTimerRef.current = null;
            saveProgressToServer(currentPageRef.current, { force: true });
          }, delay);
        }
        return;
      }

      if (serverSaveTimerRef.current) {
        clearTimeout(serverSaveTimerRef.current);
        serverSaveTimerRef.current = null;
      }

      lastSavedTimeRef.current = now;
      lastSavedPageRef.current = page;
      lastSavedChapterRef.current = targetChapter.id;

      const chaptersList = allChaptersRef.current;
      const targetIndex = chaptersList.findIndex((c) => c.id === targetChapter.id);
      const totalWorkChapters = Math.max(1, chaptersList.length);
      const safeTotalPages = Math.max(1, totalPages);
      const chapterFraction = safeTotalPages > 0 ? page / safeTotalPages : 0;
      const safeIndex = targetIndex >= 0 ? targetIndex : 0;
      const percentage = Math.min(
        100,
        Math.max(0, Math.round(((safeIndex + chapterFraction) / totalWorkChapters) * 100)),
      );

      const payload = JSON.stringify({
        workId: workRef.current.id,
        chapterId: targetChapter.id,
        pageIndex: page,
        totalPages: safeTotalPages,
        percentage,
        chapterPercentage: Math.round(chapterFraction * 100),
        isCompleted: page >= safeTotalPages && safeIndex === chaptersList.length - 1,
        bookCompleted: page >= safeTotalPages && safeIndex === chaptersList.length - 1,
        pageAdvanced,
        activeSeconds: Math.min(90, Math.max(0, Math.round(timeSinceLast / 1000))),
        timestamp: now,
      });

      if (
        typeof navigator !== 'undefined' &&
        navigator.sendBeacon &&
        (force || document.visibilityState === 'hidden')
      ) {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon('/api/library/progress', blob);
      } else {
        fetch('/api/library/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    },
    [],
  );

  // 1. Immediate localStorage persistence on every page turn + schedule throttled server write
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(
          `manbora:progress:${work.id}`,
          JSON.stringify({
            workId: work.id,
            chapterId: currentChapter.id,
            pageIndex: currentPage,
            totalPages: paginated.totalPages,
            timestamp: Date.now(),
          }),
        );
      } catch {}
    }
    // Normal page turns do NOT force server writes (force: false)
    saveProgressToServer(currentPage, { force: false });
  }, [work.id, currentChapter.id, currentPage, paginated.totalPages, saveProgressToServer]);

  // 2. Immediate server flush when chapter changes while mounted
  const prevChapterFlushRef = useRef(currentChapter);
  const prevPageFlushRef = useRef(currentPage);
  const prevTotalPagesFlushRef = useRef(paginated.totalPages);

  useEffect(() => {
    if (prevChapterFlushRef.current.id !== currentChapter.id) {
      // Genuinely changing chapter while mounted: force flush progress for previous chapter using its own totalPages
      saveProgressToServer(prevPageFlushRef.current, {
        force: true,
        chapter: prevChapterFlushRef.current,
        totalPages: prevTotalPagesFlushRef.current,
      });
      prevChapterFlushRef.current = currentChapter;
    }
    prevPageFlushRef.current = currentPage;
    prevTotalPagesFlushRef.current = paginated.totalPages;
  }, [currentChapter, currentPage, paginated.totalPages, saveProgressToServer]);

  // 3. Lifecycle listeners: tab hidden, pagehide, beforeunload, and genuine unmount
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        saveProgressToServer(currentPageRef.current, { force: true });
      }
    };

    const handleBeforeUnload = () => {
      saveProgressToServer(currentPageRef.current, { force: true });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
      // Genuinely unmounting the reader component: force final flush
      saveProgressToServer(currentPageRef.current, { force: true });
    };
  }, [saveProgressToServer]);

  const contentTopRef = useRef<HTMLDivElement | null>(null);
  const isInitialMount = useRef(true);

  // Synchronize currentPage with URL query parameter ?page=X without full reload
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const currentPageInUrl = parseInt(url.searchParams.get('page') || '1', 10);
    if (currentPageInUrl !== currentPage) {
      if (currentPage === 1) {
        url.searchParams.delete('page');
      } else {
        url.searchParams.set('page', String(currentPage));
      }
      window.history.pushState({ page: currentPage }, '', url.toString());
    }
  }, [currentPage]);

  // Listen to popstate for browser Back/Forward navigation
  useEffect(() => {
    function handlePopState() {
      if (typeof window === 'undefined') return;
      const url = new URL(window.location.href);
      const p = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
      setCurrentPage(Math.min(p, paginated.totalPages));
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [paginated.totalPages]);

  // Scroll to content start on page turn (accounting for sticky header - precise/instant scroll)
  const scrollToContentStart = useCallback(() => {
    if (typeof window === 'undefined') return;
    const el = contentTopRef.current;
    if (!el) return;

    const stickyHeaderOffset = 72; // Header height + spacing offset
    const elementPosition = el.getBoundingClientRect().top;
    const offsetPosition = elementPosition + window.pageYOffset - stickyHeaderOffset;

    window.scrollTo({
      top: Math.max(0, offsetPosition),
      behavior: 'auto', // Precise/instant scroll, not smooth, ensuring no lag or offset issues
    });

    // Move accessible focus without intrusive focus ring
    el.focus({ preventScroll: true });
  }, []);

  // Trigger scroll when logical page changes (skip initial mount)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    scrollToContentStart();
  }, [currentPage, scrollToContentStart]);

  // Page turn handlers
  const goToPrevPage = useCallback(() => {
    if (currentPage > 1) {
      setCurrentPage((p) => p - 1);
    } else if (prevChapter) {
      router.push(`/asarlar/${work.slug}/${prevChapter.slug}`);
    }
  }, [currentPage, prevChapter, router, work.slug]);

  const goToNextPage = useCallback(() => {
    if (currentPage < paginated.totalPages) {
      setCurrentPage((p) => p + 1);
    } else if (nextChapter) {
      if (!isLoggedIn) {
        setShowSignupGate(true);
        trackAnalytics('signup_gate', { workId: work.id, chapterId: nextChapter.id });
        return;
      }
      router.push(`/asarlar/${work.slug}/${nextChapter.slug}`);
    }
  }, [currentPage, paginated.totalPages, nextChapter, router, work.id, work.slug, isLoggedIn]);

  // Bottom chapter navigation must never inherit the current page number.
  // It intentionally bypasses within-chapter pagination and opens page 1.
  const goToNextChapter = useCallback(() => {
    if (!nextChapter) return;
    if (!isLoggedIn) {
      setShowSignupGate(true);
      trackAnalytics('signup_gate', { workId: work.id, chapterId: nextChapter.id });
      return;
    }
    router.push(`/asarlar/${work.slug}/${nextChapter.slug}`);
  }, [isLoggedIn, nextChapter, router, work.id, work.slug]);

  // Mobile swipe navigation between pages (horizontal swipe only, ignores text selection)
  const touchStartRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  }, []);
  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start) return;
      const sel = typeof window !== 'undefined' ? window.getSelection()?.toString() : '';
      if (sel) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (Date.now() - start.t > 700 || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
      if (dx < 0) goToNextPage();
      else goToPrevPage();
    },
    [goToNextPage, goToPrevPage],
  );

  // Keyboard navigation
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        goToPrevPage();
      } else if (e.key === 'ArrowRight') {
        goToNextPage();
      } else if (e.key === 'Escape') {
        setShowSettings(false);
        setShowToc(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToPrevPage, goToNextPage]);

  // Reading progress percentage across current chapter
  const chapterProgressPercent = Math.min(
    100,
    Math.max(0, Math.round((currentPage / paginated.totalPages) * 100)),
  );

  useEffect(() => {
    if (nextChapter && !isNextLocked && chapterProgressPercent >= 70) {
      router.prefetch(`/asarlar/${work.slug}/${nextChapter.slug}`);
    }
  }, [chapterProgressPercent, isNextLocked, nextChapter, router, work.slug]);

  useEffect(() => {
    if (!autoAdvance || currentPage < paginated.totalPages || !nextChapter || isNextLocked) return;
    const timer = setTimeout(() => router.push(`/asarlar/${work.slug}/${nextChapter.slug}`), 5000);
    return () => clearTimeout(timer);
  }, [autoAdvance, currentPage, paginated.totalPages, nextChapter, isNextLocked, router, work.slug]);

  // Width container classes
  const widthClasses = {
    narrow: 'max-w-xl',
    medium: 'max-w-2xl',
    wide: 'max-w-4xl',
  }[contentWidth];

  const themeClass = `reader-theme-${theme}`;


  const paywallCard = (
    <PaywallUnlockCard
      workId={work.id}
      chapterId={null}
      chapterTitle={currentChapter.title}
      price={Number(work.full_work_price || 0)}
      userBalance={userBalance}
      isLoggedIn={isLoggedIn}
      isFullWork
      workTitle={work.title}
      currentPath={`/asarlar/${work.slug}/${currentChapter.slug}`}
    />
  );
  return (
    <div
      className={clsx(
        'min-h-screen transition-colors duration-200 antialiased selection:bg-amber-200 selection:text-amber-950 pb-32',
        themeClass,
        theme === 'dark' && 'dark',
      )}
    >
      {/* Top Page Progress Indicator Bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-black/5">
        <div
          className="h-full bg-amber-600 transition-all duration-200"
          style={{ width: `${chapterProgressPercent}%` }}
        />
      </div>

      {/* Sticky Reader Header Toolbar */}
      <header className="sticky top-0 z-40 reader-bar glass-header border-b px-4 py-2.5 transition-colors duration-200 xl:pr-[280px]">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          {/* Back to Work Detail */}
          <Link
            href={`/asarlar/${work.slug}`}
            className="flex items-center gap-1.5 text-xs font-bold opacity-80 hover:opacity-100 transition-opacity truncate"
          >
            <ArrowLeft className="w-4 h-4 flex-shrink-0" />
            <span className="truncate max-w-[180px] sm:max-w-xs">{work.title}</span>
          </Link>

          {/* Reader Controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => (isLoggedIn ? setMarksPanel('notes') : goLogin())}
              className="relative p-2 rounded-xl text-xs font-bold flex items-center gap-1.5 opacity-85 hover:opacity-100 hover:text-amber-700"
              title="Mening qayd va xatcho‘plarim"
              aria-label="Qaydlar va xatcho‘plar"
            >
              <Highlighter className="w-4 h-4" />
              <span className="hidden sm:inline">Qaydlarim</span>
              {marks.length + bookmarks.length > 0 && (
                <span className="min-w-[1.1rem] rounded-full bg-amber-500 px-1 text-[10px] leading-4 text-white">
                  {marks.length + bookmarks.length}
                </span>
              )}
            </button>
            {/* Bookmark Button */}
            <button
              type="button"
              onClick={handleToggleBookmark}
              disabled={bookmarkLoading}
              aria-pressed={isCurrentPageBookmarked}
              aria-label={
                isCurrentPageBookmarked
                  ? 'Xatcho‘pni o‘chirish'
                  : 'Ushbu sahifaga xatcho‘p qo‘yish'
              }
              className={clsx(
                'p-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all',
                isCurrentPageBookmarked
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 ring-1 ring-amber-500/50'
                  : 'opacity-85 hover:opacity-100 hover:text-amber-600',
                bookmarkLoading && 'opacity-50 cursor-not-allowed',
              )}
              title={
                isCurrentPageBookmarked
                  ? 'Xatcho‘p saqlangan (bosilsa o‘chiriladi)'
                  : 'Ushbu sahifaga xatcho‘p qo‘yish'
              }
            >
              <Bookmark
                className={clsx(
                  'w-4 h-4 transition-transform',
                  isCurrentPageBookmarked && 'fill-amber-600 text-amber-600 dark:fill-amber-400 dark:text-amber-400 scale-110',
                )}
              />
              <span className="hidden sm:inline">
                {isCurrentPageBookmarked ? 'Xatcho‘p saqlangan' : 'Xatcho‘p'}
              </span>
            </button>

            {/* Table of Contents Button */}
            <button
              type="button"
              onClick={() => {
                setShowToc(true);
                setShowSettings(false);
              }}
              className="p-2 rounded-xl text-xs font-bold flex items-center gap-1.5 opacity-85 hover:opacity-100 transition-opacity"
              title="Mundarija"
              aria-label="Mundarija"
            >
              <ListFilter className="w-4 h-4" />
              <span className="hidden sm:inline">Mundarija</span>
            </button>

            {/* Typography & Theme Preferences Button */}
            <button
              type="button"
              onClick={() => {
                setShowSettings(!showSettings);
                setShowToc(false);
              }}
              className="p-2 rounded-xl text-xs font-bold flex items-center gap-1.5 opacity-85 hover:opacity-100 transition-opacity"
              title="Shrift va ko‘rinish"
              aria-label="Shrift va ko‘rinish"
            >
              <Type className="w-4 h-4" />
              <span className="hidden sm:inline">Shrift</span>
            </button>
          </div>
        </div>

      </header>

        {/* Preferences Drawer Panel */}
      {showSettings && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reader-settings-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSettings(false);
          }}
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] sm:p-4 animate-in fade-in duration-150"
        >
        <div className="w-full sm:max-w-md max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-5 animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 text-stone-800 dark:text-stone-200">
          <div className="mx-auto -mt-1 mb-1 h-1.5 w-10 rounded-full bg-stone-200 dark:bg-stone-700 sm:hidden" />
          <div className="flex items-center justify-between">
            <h2 id="reader-settings-title" className="text-base font-black">Mutolaa sozlamalari</h2>
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="rounded-xl p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
              aria-label="Yopish"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {/* Theme picker */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-2">
              Mavzu
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setTheme('light');
                  savePrefs({ theme: 'light' });
                }}
                className={clsx(
                  'py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all',
                  theme === 'light'
                    ? 'bg-white border-amber-600 text-stone-900 shadow-xs ring-1 ring-amber-600 dark:bg-stone-800 dark:text-stone-100'
                    : 'bg-stone-100 border-transparent text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700',
                )}
              >
                <Sun className="w-3.5 h-3.5 text-amber-600" />
                <span>Yorug‘</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTheme('sepia');
                  savePrefs({ theme: 'sepia' });
                }}
                className={clsx(
                  'py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all',
                  theme === 'sepia'
                    ? 'bg-[#F4ECD8] border-amber-800 text-[#3C3226] shadow-xs ring-1 ring-amber-800'
                    : 'bg-stone-100 border-transparent text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700',
                )}
              >
                <Coffee className="w-3.5 h-3.5 text-amber-800" />
                <span>Sepiya</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTheme('dark');
                  savePrefs({ theme: 'dark' });
                }}
                className={clsx(
                  'py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all',
                  theme === 'dark'
                    ? 'bg-stone-950 border-amber-500 text-stone-100 shadow-xs ring-1 ring-amber-500'
                    : 'bg-stone-100 border-transparent text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700',
                )}
              >
                <Moon className="w-3.5 h-3.5 text-amber-400" />
                <span>Tungi</span>
              </button>
            </div>
          </div>

          {/* Font Family */}
          <label className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 dark:border-stone-700 p-3 text-xs font-bold">
            <span>Bob tugaganda avtomatik davom etish</span>
            <input type="checkbox" checked={autoAdvance} onChange={(e) => { setAutoAdvance(e.target.checked); savePrefs({ autoAdvance: e.target.checked }); }} className="accent-amber-600" />
          </label>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-2">
              Shrift turi
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setFontFamily('inter');
                  savePrefs({ fontFamily: 'inter' });
                }}
                className={clsx(
                  'py-2 px-3 rounded-xl border text-xs font-sans font-bold transition-all',
                  fontFamily === 'inter'
                    ? 'bg-amber-100/80 border-amber-400 text-stone-900 shadow-xs dark:bg-amber-950/60 dark:border-amber-600 dark:text-amber-200'
                    : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400',
                )}
              >
                Inter
              </button>
              <button
                type="button"
                onClick={() => {
                  setFontFamily('system');
                  savePrefs({ fontFamily: 'system' });
                }}
                className={clsx(
                  'py-2 px-3 rounded-xl border text-xs font-sans font-bold transition-all',
                  fontFamily === 'system'
                    ? 'bg-amber-100/80 border-amber-400 text-stone-900 shadow-xs dark:bg-amber-950/60 dark:border-amber-600 dark:text-amber-200'
                    : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400',
                )}
              >
                Tizim shrifti
              </button>
            </div>
          </div>

          {/* Font Size */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                Hajm
              </label>
              <span className="text-xs font-mono font-bold text-amber-600">{fontSize}px</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-stone-400">A-</span>
              <input
                type="range"
                min={14}
                max={28}
                step={1}
                value={fontSize}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFontSize(val);
                  savePrefs({ fontSize: val });
                }}
                className="w-full accent-amber-600"
              />
              <span className="text-sm font-bold text-stone-700 dark:text-stone-300">A+</span>
            </div>
          </div>

          {/* Line Height */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-2">
              Qatorlar oralig‘i
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['normal', 'relaxed', 'loose'] as LineHeight[]).map((lh) => (
                <button
                  key={lh}
                  type="button"
                  onClick={() => {
                    setLineHeight(lh);
                    savePrefs({ lineHeight: lh });
                  }}
                  className={clsx(
                    'py-1.5 px-2 rounded-xl border text-xs font-medium transition-all capitalize',
                    lineHeight === lh
                      ? 'bg-amber-100/80 border-amber-400 text-stone-900 font-bold dark:bg-amber-950/60 dark:border-amber-600 dark:text-amber-200'
                      : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-500',
                  )}
                >
                  {lh === 'normal' ? 'Ixcham' : lh === 'relaxed' ? 'Qulay' : 'Keng'}
                </button>
              ))}
            </div>
          </div>

          {/* Content Width */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block mb-2">
              Matn kengligi
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['narrow', 'medium', 'wide'] as ContentWidth[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    setContentWidth(w);
                    savePrefs({ contentWidth: w });
                  }}
                  className={clsx(
                    'py-1.5 px-2 rounded-xl border text-xs font-medium transition-all capitalize',
                    contentWidth === w
                      ? 'bg-amber-100/80 border-amber-400 text-stone-900 font-bold dark:bg-amber-950/60 dark:border-amber-600 dark:text-amber-200'
                      : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-500',
                  )}
                >
                  {w === 'narrow' ? 'Tor' : w === 'medium' ? 'O‘rta' : 'Keng'}
                </button>
              ))}
            </div>
          </div>
        </div>
        </div>
      )}

      {/* Persistent desktop reading tools */}
      <aside className="fixed right-5 top-20 bottom-5 z-30 hidden w-60 xl:flex flex-col rounded-3xl border border-stone-200/80 dark:border-stone-800 bg-white/90 dark:bg-stone-900/90 p-4 shadow-lg backdrop-blur-md">
        <div className="mb-3 flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
          <ListFilter className="h-4 w-4 text-amber-700 dark:text-amber-400" />
          <div className="min-w-0">
            <h2 className="text-sm font-black">Mundarija</h2>
            <p className="text-[10px] opacity-55">{allChapters.length} ta bob</p>
          </div>
        </div>
        <nav className="mb-4 max-h-52 space-y-1 overflow-y-auto border-b border-stone-200 dark:border-stone-800 pb-3 pr-1" aria-label="Doimiy mundarija">
          {allChapters.map((chap) => {
            const isCurrent = chap.id === currentChapter.id;
            const access = chapterAccessMap[chap.id];
            const isLocked = access ? access.isLocked : !chap.is_free;
            return (
              <Link
                key={chap.id}
                href={`/asarlar/${work.slug}/${chap.slug}`}
                prefetch={!isLocked}
                className={clsx(
                  'flex items-start gap-2 rounded-xl px-2.5 py-2 text-[11px] leading-snug transition-colors',
                  isCurrent
                    ? 'bg-amber-100 text-amber-950 ring-1 ring-amber-400/60 dark:bg-amber-950/60 dark:text-amber-200'
                    : 'hover:bg-stone-100 dark:hover:bg-stone-800',
                )}
              >
                {!selfNumberedTitles && <span className="w-5 shrink-0 font-mono opacity-50">{chap.chapter_number}.</span>}
                <span className="line-clamp-2 flex-1 font-semibold">{chap.title}</span>
                {isLocked && <Lock className="h-3 w-3 shrink-0 text-amber-700" />}
              </Link>
            );
          })}
        </nav>

        <div className="mb-3 flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
          <Type className="h-4 w-4 text-amber-700 dark:text-amber-400" />
          <h2 className="text-sm font-black">Mutolaa sozlamalari</h2>
        </div>

        <button
          type="button"
          onClick={handleToggleBookmark}
          disabled={bookmarkLoading}
          aria-pressed={isCurrentPageBookmarked}
          className={clsx(
            'mb-4 flex w-full items-center justify-center gap-2 rounded-2xl px-3 py-3 text-xs font-black shadow-sm transition-all disabled:opacity-60',
            isCurrentPageBookmarked
              ? 'bg-amber-100 text-amber-950 ring-1 ring-amber-500 dark:bg-amber-950/70 dark:text-amber-200'
              : 'bg-amber-600 text-stone-950 hover:bg-amber-500',
          )}
        >
          {bookmarkLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Bookmark className={clsx('h-4 w-4', isCurrentPageBookmarked && 'fill-current')} />
          )}
          <span>{isCurrentPageBookmarked ? 'Xatcho‘p saqlangan' : 'Xatcho‘pga saqlash'}</span>
        </button>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider opacity-50">Ko‘rinish</p>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                ['light', Sun, 'Yorug‘'],
                ['sepia', Coffee, 'Sepiya'],
                ['dark', Moon, 'Tungi'],
              ] as const).map(([value, Icon, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setTheme(value);
                    savePrefs({ theme: value });
                  }}
                  title={label}
                  className={clsx(
                    'flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-[9px] font-bold',
                    theme === value
                      ? 'border-amber-500 bg-amber-100 text-amber-950 dark:bg-amber-950/70 dark:text-amber-200'
                      : 'border-stone-200 dark:border-stone-700',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider opacity-50">Shrift</p>
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400">{fontSize}px</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const value = Math.max(14, fontSize - 1);
                  setFontSize(value);
                  savePrefs({ fontSize: value });
                }}
                className="rounded-xl border border-stone-200 dark:border-stone-700 py-2 text-xs font-black"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() => {
                  const value = Math.min(28, fontSize + 1);
                  setFontSize(value);
                  savePrefs({ fontSize: value });
                }}
                className="rounded-xl border border-stone-200 dark:border-stone-700 py-2 text-sm font-black"
              >
                A+
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="w-full rounded-xl bg-stone-100 dark:bg-stone-800 py-2 text-[11px] font-bold hover:bg-stone-200 dark:hover:bg-stone-700"
          >
            Barcha sozlamalar
          </button>
        </div>
      </aside>

      {/* Table of Contents Drawer Modal */}
      {showToc && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowToc(false);
          }}
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="w-full max-w-sm h-full bg-white dark:bg-stone-900 border-l border-stone-200 dark:border-stone-800 p-5 overflow-y-auto flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-stone-100 dark:border-stone-800 mb-4">
                <div>
                  <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">
                    Mundarija
                  </h3>
                  <span className="text-xs text-stone-400">{allChapters.length} ta bob</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowToc(false)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-1">
                {allChapters.map((chap) => {
                  const isCurrent = chap.id === currentChapter.id;
                  const access = chapterAccessMap[chap.id];
                  const isChapPurchased = access?.isPurchased;
                  const isChapLocked = access ? access.isLocked : !chap.is_free;

                  return (
                    <Link
                      key={chap.id}
                      href={`/asarlar/${work.slug}/${chap.slug}`}
                      prefetch={!isChapLocked}
                      onClick={() => setShowToc(false)}
                      className={clsx(
                        'flex items-center justify-between p-2.5 rounded-xl text-xs transition-colors',
                        isCurrent
                          ? 'bg-amber-100/90 dark:bg-amber-950/60 font-bold text-amber-950 dark:text-amber-200 ring-1 ring-amber-500/40'
                          : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800',
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {!selfNumberedTitles && (
                          <span className="w-5 font-mono text-stone-400 text-[11px]">
                            {chap.chapter_number}.
                          </span>
                        )}
                        <span className="truncate">{chap.title}</span>
                      </div>
                      <div className="flex-shrink-0 ml-2">
                        {access?.accessReason === 'author' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md">
                            <PenTool className="w-3 h-3" />
                            <span>Muallif</span>
                          </span>
                        ) : access?.accessReason === 'admin' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-md">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Admin</span>
                          </span>
                        ) : isChapPurchased || access?.accessReason === 'purchased' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 rounded-md">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Sotib olingan</span>
                          </span>
                        ) : isWorkFullyFree(work) || access?.isFree || chap.is_free ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                            <Unlock className="w-3 h-3" />
                            <span>Bepul</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-md">
                            <Lock className="w-3 h-3" />
                            <span>Pullik</span>
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-stone-100 dark:border-stone-800 mt-6">
              <Link
                href={`/asarlar/${work.slug}`}
                className="w-full py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-bold text-xs flex items-center justify-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                <span>Kitob sahifasiga qaytish</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Reading Content Container with Desktop Right Tools Gutter */}
      <div className="w-full xl:pr-[280px] min-w-0">
        <main className={clsx('mx-auto px-4 sm:px-8 py-8 sm:py-14', widthClasses)}>
        <div ref={contentTopRef} tabIndex={-1} className="focus:outline-hidden" aria-hidden="true" />
        {/* Author Preview Banner */}
        {accessReason === 'author' && (
          <div className="mb-8 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200 text-xs font-semibold flex items-center gap-3 shadow-xs">
            <PenTool className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <div>
              <span className="font-bold">Muallif ko‘rigi rejimi:</span> Siz ushbu kitobning
              muallifisiz. Bob matni mualliflik huquqingiz asosida ko‘rsatilmoqda.
            </div>
          </div>
        )}

        {/* Chapter Header */}
        <header className="text-center max-w-2xl mx-auto space-y-3 pb-8 border-b border-stone-200/60 dark:border-stone-800">
          {!selfNumberedTitles && (
            <span className="text-xs font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400 mb-2 block">
              {currentChapter.chapter_number}-bob
            </span>
          )}
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-snug">
            {currentChapter.title}
          </h1>

          {/* Sub-header with pagination info if multi-page */}
          {showText && paginated.totalPages > 1 && (
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-800/80 text-[11px] font-mono text-stone-500 dark:text-stone-400">
              <span>
                Sahifa: {currentPage} / {paginated.totalPages}
              </span>
              <span>•</span>
              <span>{paginated.totalWords} ta so‘z</span>
            </div>
          )}
        </header>

        {/* Chapter Body (Paginated ~300 words) or Paywall Unlock Card */}
        {showText ? (
          <div className="space-y-8">
            <div className="relative">
              {isTextProtected && viewer && <ReaderWatermark username={viewer.username} id={viewer.id} dark={theme === 'dark'} />}
              {isCurrentPageBookmarked && (
                <button
                  type="button"
                  onClick={handleToggleBookmark}
                  title="Bu sahifada xatcho‘p bor (bosilsa olib tashlanadi)"
                  aria-label="Xatcho‘pni olib tashlash"
                  className="absolute -top-6 right-0 z-10 flex h-11 w-7 items-start justify-center rounded-b-md bg-amber-500 pt-1.5 text-white shadow-md transition hover:bg-amber-600 sm:-right-2"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)' }}
                >
                  <Bookmark className="h-3.5 w-3.5 fill-current" />
                </button>
              )}
              <article
                ref={articleRef}
                onClick={handleArticleClick}
                onDragStart={isTextProtected ? (e) => e.preventDefault() : undefined}
                onTouchEnd={handleTouchEnd}
                style={{
                  fontSize: `${fontSize}px`,
                  lineHeight:
                    lineHeight === 'normal' ? 1.55 : lineHeight === 'relaxed' ? 1.85 : 2.15,
                  fontFamily:
                    fontFamily === 'inter'
                      ? 'var(--font-sans-family)'
                      : 'Arial, Helvetica, system-ui, sans-serif',
                }}
                onTouchStart={handleTouchStart}
                className={clsx(
                  'reader-article selection:bg-amber-200 selection:text-amber-950 font-normal leading-relaxed min-h-[300px]',
                  isTextProtected && 'reader-protected',
                )}
                dangerouslySetInnerHTML={{ __html: pageHtml }}
              />
            </div>

            {isLoggedIn && hasAccess && showMarksHint && <MarksHint onClose={dismissMarksHint} />}
            {isPreviewMode && currentPage >= paginated.totalPages && (
              <LockedContinuation>{paywallCard}</LockedContinuation>
            )}
            {hasAccess && !nextChapter && currentPage >= paginated.totalPages && (
              <CompletionCard workTitle={work.title} authorName={getPublicWorkAuthorName(work)} coverUrl={work.cover_url} />
            )}

            {/* Within-Chapter Pagination Controls (~300 words per page) */}
            {paginated.totalPages > 1 && (
              <div className="pt-6 border-t border-stone-200/60 dark:border-stone-800 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={goToPrevPage}
                  disabled={currentPage <= 1 && !prevChapter}
                  className="px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 font-bold text-xs sm:text-sm shadow-xs hover:border-amber-600 disabled:opacity-35 disabled:hover:border-stone-200 transition-all flex items-center gap-1.5"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{currentPage > 1 ? 'Oldingi sahifa' : 'Oldingi bob'}</span>
                </button>

                <div className="flex items-center gap-1 font-mono text-xs font-bold text-stone-600 dark:text-stone-400">
                  <span className="text-amber-700 dark:text-amber-400">{currentPage}</span>
                  <span>/</span>
                  <span>{paginated.totalPages}</span>
                </div>

                <button
                  type="button"
                  onClick={goToNextPage}
                  className="px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs sm:text-sm shadow-sm active:scale-95 transition-all flex items-center gap-1.5"
                >
                  <span>
                    {currentPage < paginated.totalPages ? 'Keyingi sahifa' : 'Keyingi bob'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <LockedContinuation>{paywallCard}</LockedContinuation>
        )}

        {/* Bottom Navigation Buttons between chapters */}
        <nav
          className="mt-14 pt-8 border-t border-stone-200/60 dark:border-stone-800 flex items-center justify-between gap-3"
          aria-label="Boblar bo‘ylab harakatlanish"
        >
          {prevChapter ? (
            <Link
              href={`/asarlar/${work.slug}/${prevChapter.slug}`}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 font-bold text-xs sm:text-sm shadow-xs hover:border-amber-600 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Oldingi bob</span>
              <span className="sm:hidden">Oldingi</span>
            </Link>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => setShowToc(true)}
            className="flex items-center gap-1.5 text-xs font-bold opacity-75 hover:opacity-100 hover:text-amber-700 transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden sm:inline">Mundarija</span>
          </button>

          {nextChapter ? (
            isNextLocked ? (
              <button type="button" onClick={goToNextChapter}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200 font-bold text-xs sm:text-sm shadow-xs hover:bg-amber-200 dark:hover:bg-amber-900/60 transition-all active:scale-95"
              >
                <Lock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span className="hidden sm:inline">
                  Keyingi bob — kitobni sotib olish
                </span>
                <span className="sm:hidden">Kitob qulflangan</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" onClick={goToNextChapter}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs sm:text-sm shadow-md active:scale-95 transition-all"
              >
                <span className="hidden sm:inline">Keyingi bob</span>
                <span className="sm:hidden">Keyingi</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )
          ) : (
            <div />
          )}
        </nav>

        {/* Chapter Reactions & Feedback */}
        {hasAccess && (
          <div className="mt-8 space-y-8">
            <ChapterReactionsBar
              chapterId={currentChapter.id}
              workId={work.id}
              canonicalUrl={`/asarlar/${work.slug}/${currentChapter.slug}`}
            />

            <ChapterCommentsSection
              chapterId={currentChapter.id}
              workId={work.id}
              chapterTitle={currentChapter.title}
              authorUserId={work.author_id}
              canonicalUrl={`/asarlar/${work.slug}/${currentChapter.slug}`}
            />
          </div>
        )}

        {showSignupGate && nextChapter && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-labelledby="signup-gate-title">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 text-stone-900 shadow-2xl">
              <button type="button" onClick={() => setShowSignupGate(false)} className="float-right rounded-full p-2 hover:bg-stone-100" aria-label="Yopish"><X className="h-5 w-5" /></button>
              <BookOpen className="mb-4 h-10 w-10 text-emerald-700" />
              <h2 id="signup-gate-title" className="text-xl font-black">Mutolaani davom ettiring</h2>
              <p className="mt-2 text-sm text-stone-600">Birinchi bobdan keyingi boblarni o‘qish uchun bepul ro‘yxatdan o‘ting yoki akkauntingizga kiring. O‘qish joyingiz saqlanadi.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Link href={`/royxatdan-otish?returnUrl=${encodeURIComponent(`/asarlar/${work.slug}/${nextChapter.slug}`)}`} className="rounded-xl bg-emerald-700 px-4 py-3 text-center text-sm font-bold text-white hover:bg-emerald-800">Ro‘yxatdan o‘tish</Link>
                <Link href={`/kirish?returnUrl=${encodeURIComponent(`/asarlar/${work.slug}/${nextChapter.slug}`)}`} className="rounded-xl border border-stone-300 px-4 py-3 text-center text-sm font-bold hover:bg-stone-50">Kirish</Link>
              </div>
            </div>
          </div>
        )}
      </main>
      </div>

      {/* Visual Toast Feedback */}
      {selectionUi && showText && !noteSheet && (
        <SelectionToolbar
          x={selectionUi.x}
          y={selectionUi.y}
          below={selectionUi.below}
          onColor={(c) => createMark(selectionUi.quote, c)}
          onNote={() => {
            if (!isLoggedIn) {
              goLogin();
              return;
            }
            setNoteSheet({ mode: 'new', quote: selectionUi.quote, color: 'yellow' });
            setSelectionUi(null);
          }}
          onShare={() => shareQuote(selectionUi.quote)}
          onClose={clearSelection}
        />
      )}

      <NoteSheet
        open={noteSheet !== null}
        mode={noteSheet?.mode ?? 'new'}
        quote={noteSheet ? (noteSheet.mode === 'new' ? noteSheet.quote : noteSheet.mark.quote) : ''}
        initialNote={noteSheet?.mode === 'edit' ? noteSheet.mark.note : ''}
        initialColor={noteSheet ? (noteSheet.mode === 'new' ? noteSheet.color : noteSheet.mark.color) : 'yellow'}
        saving={markSaving}
        onSave={(note, color) => {
          if (!noteSheet) return;
          if (noteSheet.mode === 'new') createMark(noteSheet.quote, color, note);
          else updateMark(noteSheet.mark, note, color);
        }}
        onDelete={noteSheet?.mode === 'edit' ? () => deleteMark(noteSheet.mark) : undefined}
        onShare={(color) => noteSheet && shareQuote(noteSheet.mode === 'new' ? noteSheet.quote : noteSheet.mark.quote, color)}
        onClose={() => setNoteSheet(null)}
      />

      <MarksPanel
        open={marksPanel !== null}
        initialTab={marksPanel ?? 'notes'}
        marks={marks}
        bookmarks={bookmarks}
        currentChapterId={currentChapter.id}
        currentPage={currentPage}
        showChapterNumbers={!selfNumberedTitles}
        onGo={goToMark}
        onOpenMark={(m) => {
          setMarksPanel(null);
          setNoteSheet({ mode: 'edit', mark: m });
        }}
        onDeleteBookmark={deleteBookmark}
        onShareMark={(m) => shareQuote(m.quote, m.color)}
        onClose={() => setMarksPanel(null)}
      />

      {remoteSpot && (
        <div className="fixed inset-x-3 bottom-20 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-stone-900 p-3 pl-4 text-white shadow-2xl ring-1 ring-white/10 sm:bottom-6">
          <Smartphone className="h-5 w-5 shrink-0 text-amber-400" />
          <p className="min-w-0 flex-1 text-[13px] leading-snug">
            Boshqa qurilmada{' '}
            <b>{allChapters.find((c) => c.id === remoteSpot.chapterId)?.title || 'boshqa bob'}</b>, {remoteSpot.pageIndex}-sahifagacha o‘qigansiz
          </p>
          <button type="button" onClick={jumpToRemoteSpot} className="shrink-0 rounded-xl bg-amber-500 px-3 py-2 text-xs font-black text-stone-950 hover:bg-amber-400">
            O‘tish
          </button>
          <button type="button" onClick={() => setRemoteSpot(null)} aria-label="Yopish" className="shrink-0 rounded-lg p-1 text-white/60 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {readerToast && (
        <div
          role="status"
          aria-live="polite"
          className={clsx(
            'fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl shadow-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all duration-300 pointer-events-none animate-in fade-in slide-in-from-bottom-3',
            readerToast.type === 'success'
              ? 'bg-[#1C1917] text-white border border-amber-500/30'
              : 'bg-red-900 text-white border border-red-700',
          )}
        >
          {readerToast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{readerToast.message}</span>
        </div>
      )}
    </div>
  );
}
