import { revalidatePath, revalidateTag } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/server';
import { HttpError } from '@/lib/server/guard';
import { normalizePricing, PLATFORM_RULES } from '@/lib/config/platform';
import { slugify } from '@/lib/utils/formatters';
import { sanitizeRichText, getRichTextStats } from '@/lib/utils/sanitizer';

/**
 * Yozuvchi studiyasi qoidalari (server tomoni):
 *  - Yangi kitob/bob: qoralama → "Tekshiruvga yuborish" → admin tasdiqlaydi.
 *  - E’lon qilingan kitob/bobni tahrirlash: o‘zgarish tahrir so‘rovi (revision) sifatida
 *    adminga boradi, sahifada eski matn qoladi.
 *  - Narx, bepul/pullik, 1-bob bepul, tugallanganlik holati — darhol, admin tasdig‘isiz.
 *  - Kitobni arxivlash/qaytarish va o‘chirish, bobni o‘chirish — admin tasdig‘isiz.
 *    Sotib olingan kitobni o‘chirib bo‘lmaydi (xaridorlar huquqi) — arxivlash taklif qilinadi.
 */

export const WORK_LIMITS = {
  titleMin: 2,
  titleMax: 160,
  descriptionMax: 3000,
  chapterTitleMax: 200,
  chapterMinWords: 30,
  maxGenres: 5,
};

export type WorkInput = {
  title?: string;
  description?: string | null;
  cover_url?: string | null;
  type?: 'book' | 'serialized_story';
  age_rating?: string | null;
  genre_ids?: string[];
  completion_status?: 'ongoing' | 'completed';
  accessType?: 'free' | 'paid';
  price?: number | null;
  firstChapterFree?: boolean;
};

const AGE_RATINGS = ['0+', '6+', '12+', '16+', '18+'];

export function revalidateCatalogue(paths: string[] = []) {
  try {
    revalidateTag('public-catalogue');
    revalidatePath('/');
    revalidatePath('/asarlar');
    for (const p of paths) revalidatePath(p);
  } catch {
    // revalidation is best-effort
  }
}

export async function loadOwnWork(workId: string, authorId: string) {
  const db = createAdminClient();
  const { data: work } = await db.from('works').select('*').eq('id', workId).maybeSingle();
  if (!work) throw new HttpError(404, 'Kitob topilmadi');
  if (work.author_id !== authorId) throw new HttpError(403, 'Bu kitob sizga tegishli emas');
  return work;
}

export async function loadOwnChapter(chapterId: string, authorId: string) {
  const db = createAdminClient();
  const { data: chapter } = await db
    .from('chapters')
    .select('*, work:works!inner(id, author_id, status, slug, title, access_type, first_chapter_free)')
    .eq('id', chapterId)
    .maybeSingle();
  if (!chapter) throw new HttpError(404, 'Bob topilmadi');
  const work = Array.isArray(chapter.work) ? chapter.work[0] : chapter.work;
  if (work.author_id !== authorId) throw new HttpError(403, 'Bu bob sizga tegishli emas');
  return { chapter, work };
}

/** Matnli maydonlarni tekshiradi. Faqat berilgan maydonlarni qaytaradi. */
export function validateContentFields(input: WorkInput, requireTitle: boolean) {
  const out: Record<string, unknown> = {};
  if (input.title !== undefined || requireTitle) {
    const title = String(input.title || '').replace(/\s+/g, ' ').trim();
    if (title.length < WORK_LIMITS.titleMin) throw new HttpError(400, 'Kitob nomini kiriting');
    if (title.length > WORK_LIMITS.titleMax) throw new HttpError(400, `Kitob nomi ${WORK_LIMITS.titleMax} belgidan oshmasin`);
    out.title = title;
  }
  if (input.description !== undefined) {
    const d = String(input.description || '').trim();
    if (d.length > WORK_LIMITS.descriptionMax) throw new HttpError(400, `Tavsif ${WORK_LIMITS.descriptionMax} belgidan oshmasin`);
    out.description = d || null;
  }
  if (input.cover_url !== undefined) {
    const url = input.cover_url ? String(input.cover_url) : null;
    if (url && !/^https:\/\//.test(url)) throw new HttpError(400, 'Muqova manzili noto‘g‘ri');
    out.cover_url = url;
  }
  if (input.type !== undefined) {
    if (!['book', 'serialized_story'].includes(input.type)) throw new HttpError(400, 'Kitob turi noto‘g‘ri');
    out.type = input.type;
  }
  if (input.age_rating !== undefined) {
    const a = input.age_rating || '0+';
    if (!AGE_RATINGS.includes(a)) throw new HttpError(400, 'Yosh chegarasi noto‘g‘ri');
    out.age_rating = a;
  }
  return out;
}

export function validateGenres(ids: unknown): string[] | undefined {
  if (ids === undefined) return undefined;
  if (!Array.isArray(ids)) throw new HttpError(400, 'Janrlar ro‘yxati noto‘g‘ri');
  const clean = Array.from(new Set(ids.map(String).filter((x) => /^[0-9a-f-]{36}$/i.test(x))));
  if (clean.length === 0) throw new HttpError(400, 'Kamida bitta janr tanlang');
  if (clean.length > WORK_LIMITS.maxGenres) throw new HttpError(400, `Ko‘pi bilan ${WORK_LIMITS.maxGenres} ta janr tanlang`);
  return clean;
}

/** Narx va bepul/pullik maydonlari — admin tasdig‘isiz qo‘llanadi. */
export function pricingFields(input: WorkInput) {
  if (input.accessType === undefined) return {};
  const p = normalizePricing({ accessType: input.accessType, price: input.price, firstChapterFree: input.firstChapterFree });
  if (!p.ok) throw new HttpError(400, p.error);
  return { access_type: p.access_type, full_work_price: p.full_work_price, first_chapter_free: p.first_chapter_free };
}

export async function uniqueWorkSlug(title: string): Promise<string> {
  const db = createAdminClient();
  const base = slugify(title).slice(0, 80) || 'kitob';
  for (let i = 0; i < 20; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    const { data } = await db.from('works').select('id').eq('slug', candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function setWorkGenres(workId: string, genreIds: string[]) {
  const db = createAdminClient();
  await db.from('work_genres').delete().eq('work_id', workId);
  if (genreIds.length) {
    const { error } = await db.from('work_genres').insert(genreIds.map((genre_id) => ({ work_id: workId, genre_id })));
    if (error) throw new HttpError(400, 'Janrlarni saqlab bo‘lmadi');
  }
}

export function cleanChapterContent(html: unknown) {
  const content = sanitizeRichText(String(html || ''));
  const stats = getRichTextStats(content);
  return { content, words: stats.wordCount };
}

export async function refreshWorkWordCount(workId: string) {
  const db = createAdminClient();
  const { data: chapters } = await db.from('chapters').select('id').eq('work_id', workId).eq('status', 'published');
  const ids = (chapters || []).map((c) => c.id);
  if (!ids.length) return;
  const { data: contents } = await db.from('chapter_contents').select('content').in('chapter_id', ids);
  const total = (contents || []).reduce((sum, c) => sum + getRichTextStats(c.content).wordCount, 0);
  await db.from('works').update({ total_words: total }).eq('id', workId);
}

export async function uniqueChapterSlug(workId: string, title: string, chapterNumber: number) {
  const db = createAdminClient();
  const base = `${chapterNumber}-${slugify(title).slice(0, 60) || 'bob'}`.replace(/-+$/, '');
  for (let i = 0; i < 20; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    const { data } = await db.from('chapters').select('id').eq('work_id', workId).eq('slug', candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function workHasSales(workId: string): Promise<boolean> {
  const db = createAdminClient();
  const { count } = await db.from('purchases').select('id', { count: 'exact', head: true }).eq('work_id', workId);
  return (count || 0) > 0;
}

export async function notifyAdmins(title: string, body: string, linkUrl: string) {
  // Adminlar panelda navbatni ko‘radi; bildirishnoma — qo‘shimcha.
  try {
    const { createInSiteNotification } = await import('@/lib/notifications/inSite');
    const db = createAdminClient();
    const { data: admins } = await db.from('profiles').select('id').eq('is_admin', true);
    for (const a of admins || []) {
      await createInSiteNotification({ userId: a.id, type: 'moderation', title, body, linkUrl, sourceType: 'moderation', sourceId: `${linkUrl}:${Date.now()}` });
    }
  } catch {
    // best-effort
  }
}

/**
 * Bepul kitoblar cheklovi: bitta yozuvchi ko‘pi bilan PLATFORM_RULES.maxFreeWorks ta bepul kitob joylaydi.
 * Arxivdagi kitoblar hisoblanmaydi. Administrator (platformaning mumtoz kitoblari) cheklanmaydi.
 */
export async function getFreeWorkQuota(authorId: string, excludeWorkId?: string) {
  const db = createAdminClient();
  const { data: prof } = await db.from('profiles').select('is_admin').eq('id', authorId).maybeSingle();
  const limit = PLATFORM_RULES.maxFreeWorks;
  if (prof?.is_admin) return { used: 0, limit, exempt: true, canAddFree: true };
  let q = db
    .from('works')
    .select('id', { count: 'exact', head: true })
    .eq('author_id', authorId)
    .eq('access_type', 'free')
    .neq('status', 'archived');
  if (excludeWorkId) q = q.neq('id', excludeWorkId);
  const { count } = await q;
  const used = count || 0;
  return { used, limit, exempt: false, canAddFree: used < limit };
}

export async function assertFreeWorkAllowed(authorId: string, excludeWorkId?: string) {
  const quota = await getFreeWorkQuota(authorId, excludeWorkId);
  if (!quota.canAddFree) {
    throw new HttpError(
      400,
      `Bepul kitoblar soni ${quota.limit} tadan oshmasligi kerak. Sizda allaqachon ${quota.used} ta bepul kitob bor — bu kitobga narx qo‘ying (kamida ${PLATFORM_RULES.priceMin.toLocaleString('ru-RU').replace(/\s/g, ' ')} so‘m).`,
    );
  }
}
