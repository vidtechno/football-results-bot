// Pullik kitobning bepul namunasi: kitob boshidan taxminan 5% matn.
// Namuna faqat serverda kesiladi — qolgan matn brauzerga umuman yuborilmaydi.

export const PREVIEW_PERCENT = 5;
/** Juda qisqa kitoblarda ham o'quvchi tasavvur qilishi uchun eng kam so'z (lekin kitobning 10% idan oshmaydi). */
export const PREVIEW_MIN_WORDS = 200;

/** Kitob bo'yicha bepul namuna hajmi (so'zlarda). */
export function previewBudget(totalWords: number): number {
  const total = Math.max(0, Math.floor(totalWords || 0));
  if (total === 0) return 0;
  const byPercent = Math.round((total * PREVIEW_PERCENT) / 100);
  const floor = Math.min(PREVIEW_MIN_WORDS, Math.round(total * 0.1));
  return Math.max(byPercent, floor);
}

/**
 * Berilgan bob uchun namunadan qancha so'z ochiq bo'lishini hisoblaydi.
 * Namuna kitobning boshidan boshlanadi: 1-bob yetmasa, 2-bobdan davom etadi.
 */
export function chapterPreviewWords(
  chapters: Array<{ id: string; word_count?: number | null }>,
  chapterId: string,
): number {
  const total = chapters.reduce((s, c) => s + Math.max(0, Number(c.word_count || 0)), 0);
  const budget = previewBudget(total);
  let before = 0;
  for (const c of chapters) {
    const words = Math.max(0, Number(c.word_count || 0));
    if (c.id === chapterId) return Math.max(0, Math.min(words, budget - before));
    before += words;
  }
  return 0;
}

const VOID_TAGS = new Set(['br', 'hr', 'img', 'wbr', 'source', 'input']);

/**
 * HTML ni birinchi `maxWords` so'zgacha kesadi va ochiq qolgan teglarni yopadi.
 * Kesilgan joyga "…" qo'yiladi. maxWords <= 0 bo'lsa bo'sh satr qaytaradi.
 */
export function truncateHtmlWords(html: string, maxWords: number): { html: string; truncated: boolean } {
  if (!html || maxWords <= 0) return { html: '', truncated: Boolean(html) };
  const tokens = html.match(/<[^>]*>|[^<]+/g) || [];
  const stack: string[] = [];
  let out = '';
  let count = 0;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.startsWith('<')) {
      const m = /^<\s*(\/)?\s*([a-zA-Z0-9]+)/.exec(tok);
      if (m) {
        const name = m[2].toLowerCase();
        if (m[1]) {
          const idx = stack.lastIndexOf(name);
          if (idx >= 0) stack.splice(idx);
        } else if (!VOID_TAGS.has(name) && !tok.endsWith('/>')) {
          stack.push(name);
        }
      }
      out += tok;
      continue;
    }
    // Matn bo'lagi: so'zlarni sanaymiz (bo'shliqlarni saqlagan holda)
    const parts = tok.split(/(\s+)/);
    let piece = '';
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        piece += part;
        continue;
      }
      if (count >= maxWords) {
        out += piece.replace(/\s+$/, '') + '…';
        for (let j = stack.length - 1; j >= 0; j--) out += `</${stack[j]}>`;
        return { html: out, truncated: true };
      }
      piece += part;
      count += 1;
    }
    out += piece;
  }
  return { html: out, truncated: false };
}

/** HTML dagi so'zlar soni (teglarsiz). */
export function countHtmlWords(html: string): number {
  const text = String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .trim();
  return text ? text.split(/\s+/u).length : 0;
}
