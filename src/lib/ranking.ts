/**
 * Catalogue ranking used by the homepage "Eng yaxshi kitoblar" row, the
 * catalogue's default "Tavsiya" sort and search ordering.
 *
 * The score blends four signals, each on a log scale so one viral book cannot
 * drown the rest, plus a gentle freshness boost so good new books surface:
 *  - quality:   Bayesian-smoothed rating (a 5★ book with 1 vote does not beat
 *               a 4.7★ book with 200 votes)
 *  - demand:    sales (paid) — the strongest intent signal
 *  - reach:     unique readers and views
 *  - freshness: decays over ~60 days after publication
 */
export interface RankableWork {
  average_rating?: number | null;
  rating_count?: number | null;
  sales_count?: number | null;
  unique_readers_count?: number | null;
  view_count?: number | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  is_featured?: boolean | null;
}

const PRIOR_RATING = 4.0;
const PRIOR_VOTES = 5;

export function bayesianRating(avg: number, count: number): number {
  return (PRIOR_RATING * PRIOR_VOTES + avg * count) / (PRIOR_VOTES + count);
}

export function rankScore(work: RankableWork, now: number = Date.now()): number {
  const ratingCount = Math.max(0, Number(work.rating_count || 0));
  const rating = bayesianRating(Number(work.average_rating || 0) || PRIOR_RATING, ratingCount);
  const quality = (rating - 3) * 1.6; // 3★ → 0, 5★ → 3.2

  const sales = Math.log10(1 + Math.max(0, Number(work.sales_count || 0)));
  const readers = Math.log10(1 + Math.max(0, Number(work.unique_readers_count || 0)));
  const views = Math.log10(1 + Math.max(0, Number(work.view_count || 0)));

  const published = new Date(work.published_at || work.created_at || 0).getTime() || now;
  const ageDays = Math.max(0, (now - published) / 86_400_000);
  const freshness = 1.5 * Math.exp(-ageDays / 60);

  const featured = work.is_featured ? 0.75 : 0;

  return quality + sales * 2.2 + readers * 1.4 + views * 0.6 + freshness + featured;
}

export function sortByRank<T extends RankableWork>(works: T[], now: number = Date.now()): T[] {
  return [...works].sort((a, b) => rankScore(b, now) - rankScore(a, now));
}

/**
 * "Eng ko‘p o‘qilayotganlar" / "Ommabop": faqat haqiqiy mutolaa bo‘yicha —
 * o‘quvchilar soni, so‘ng ko‘rishlar, sotuvlar; teng bo‘lsa yangisi oldinda.
 * Bu yerda yangilik bonusi yo‘q, shuning uchun hech kim o‘qimagan kitob tepaga chiqmaydi.
 */
export function sortByReaders<T extends RankableWork>(works: T[]): T[] {
  const n = (v: number | null | undefined) => Math.max(0, Number(v || 0));
  const t = (w: RankableWork) => new Date(w.published_at || w.created_at || 0).getTime() || 0;
  return [...works].sort(
    (a, b) =>
      n(b.unique_readers_count) - n(a.unique_readers_count) ||
      n(b.view_count) - n(a.view_count) ||
      n(b.sales_count) - n(a.sales_count) ||
      t(b) - t(a),
  );
}

export function sortByNewest<T extends RankableWork>(works: T[]): T[] {
  const t = (w: RankableWork) => new Date(w.published_at || w.created_at || 0).getTime();
  return [...works].sort((a, b) => t(b) - t(a));
}

/** Normalises Uzbek text for search: lower-case, unify apostrophes and o‘/g‘. */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’ʻʼ`´']/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** Relevance for in-memory re-ranking of search hits (title > author > genre > description). */
export function searchRelevance(
  query: string,
  fields: { title?: string | null; author?: string | null; genres?: string[]; description?: string | null },
): number {
  const q = normalizeSearch(query);
  if (!q) return 0;
  const title = normalizeSearch(fields.title || '');
  const author = normalizeSearch(fields.author || '');
  const desc = normalizeSearch(fields.description || '');
  const genres = (fields.genres || []).map(normalizeSearch);
  let score = 0;
  if (title === q) score += 100;
  else if (title.startsWith(q)) score += 60;
  else if (title.includes(q)) score += 40;
  if (author === q) score += 50;
  else if (author.includes(q)) score += 30;
  if (genres.some((g) => g.includes(q))) score += 15;
  if (desc.includes(q)) score += 8;
  for (const word of q.split(' ').filter((w) => w.length > 2)) {
    if (title.includes(word)) score += 6;
    if (author.includes(word)) score += 4;
  }
  return score;
}
