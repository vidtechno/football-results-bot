import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireApprovedWriter, requireUser } from '@/lib/server/guard';
import {
  type WorkInput,
  loadOwnWork,
  validateContentFields,
  validateGenres,
  pricingFields,
  setWorkGenres,
  workHasSales,
  revalidateCatalogue,
  notifyAdmins,
  assertFreeWorkAllowed,
  getFreeWorkQuota,
} from '@/lib/studio/service';

type Ctx = { params: Promise<{ id: string }> };

/** Kitob + boblar + kutilayotgan tahrir (studiya tahrirlovchisi uchun). */
export const GET = handle(async (request: Request, { params }: Ctx) => {
  const profile = await requireUser(request);
  const { id } = await params;
  const work = await loadOwnWork(id, profile.id);
  const db = createAdminClient();
  const [{ data: chapters }, { data: genres }, { data: revision }, { data: chapterRevs }] = await Promise.all([
    db
      .from('chapters')
      .select('id, chapter_number, title, slug, status, is_free, rejection_reason, published_at, updated_at')
      .eq('work_id', id)
      .order('chapter_number', { ascending: true }),
    db.from('work_genres').select('genre_id').eq('work_id', id),
    db.from('work_revisions').select('*').eq('work_id', id).neq('status', 'approved').order('updated_at', { ascending: false }).limit(1).maybeSingle(),
    db.from('chapter_revisions').select('chapter_id, status, rejection_reason, updated_at').eq('work_id', id).neq('status', 'approved'),
  ]);
  const revByChapter = new Map((chapterRevs || []).map((r: any) => [r.chapter_id, r]));
  return ok({
    work: { ...work, genre_ids: (genres || []).map((g) => g.genre_id) },
    chapters: (chapters || []).map((c: any) => ({ ...c, revision: revByChapter.get(c.id) || null })),
    revision: revision || null,
    hasSales: await workHasSales(id),
    freeQuota: await getFreeWorkQuota(profile.id, id),
  });
});

/**
 * Kitobni yangilash.
 *  - Narx / bepul-pullik / 1-bob bepul / tugallanganlik — darhol.
 *  - Nom, tavsif, muqova, janr, tur, yosh: e’lon qilinmagan bo‘lsa darhol,
 *    e’lon qilingan bo‘lsa — admin tekshiruviga tahrir so‘rovi.
 */
export const PATCH = handle(async (request: Request, { params }: Ctx) => {
  const profile = await requireApprovedWriter(request);
  const { id } = await params;
  const work = await loadOwnWork(id, profile.id);
  const body = await readJson<WorkInput>(request);
  const db = createAdminClient();

  const direct: Record<string, unknown> = { ...pricingFields(body) };
  if (direct.access_type === 'free' && work.access_type !== 'free') await assertFreeWorkAllowed(profile.id, id);
  if (body.completion_status !== undefined) {
    direct.completion_status = body.completion_status === 'completed' ? 'completed' : 'ongoing';
  }
  const content = validateContentFields(body, false);
  const genres = validateGenres(body.genre_ids);
  const hasContentChange = Object.keys(content).length > 0 || genres !== undefined;

  let revisionCreated = false;
  if (hasContentChange && work.status === 'published') {
    const { data: currentGenres } = await db.from('work_genres').select('genre_id').eq('work_id', id);
    const revision = {
      work_id: id,
      author_id: profile.id,
      title: (content.title as string) ?? work.title,
      description: content.description !== undefined ? (content.description as string | null) : work.description,
      cover_url: content.cover_url !== undefined ? (content.cover_url as string | null) : work.cover_url,
      type: (content.type as string) ?? work.type,
      age_rating: (content.age_rating as string) ?? work.age_rating ?? '0+',
      access_type: (direct.access_type as string) ?? work.access_type,
      full_work_price: (direct.full_work_price as number) ?? work.full_work_price,
      completion_status: (direct.completion_status as string) ?? work.completion_status,
      genre_ids: genres ?? (currentGenres || []).map((g) => g.genre_id),
      status: 'pending_review',
      rejection_reason: null,
      updated_at: new Date().toISOString(),
    };
    // Bitta ochiq tahrir so‘rovi: mavjud bo‘lsa yangilaymiz.
    const { data: open } = await db.from('work_revisions').select('id').eq('work_id', id).in('status', ['pending_review', 'draft', 'rejected']).maybeSingle();
    const res = open
      ? await db.from('work_revisions').update(revision).eq('id', open.id)
      : await db.from('work_revisions').insert(revision);
    if (res.error) return fail('Tahrirni saqlab bo‘lmadi');
    revisionCreated = true;
    await notifyAdmins('Kitob tahriri tekshiruvga keldi', `«${work.title}» kitobiga o‘zgartirish kiritildi`, '/diyoration/moderatsiya');
  } else if (hasContentChange) {
    Object.assign(direct, content);
    if (genres) await setWorkGenres(id, genres);
    if (work.status === 'rejected') direct.status = 'draft';
  }

  if (Object.keys(direct).length > 0) {
    direct.updated_at = new Date().toISOString();
    const { error } = await db.from('works').update(direct).eq('id', id);
    if (error) return fail(error.message.includes('works_pricing_check') ? 'Narx noto‘g‘ri' : 'Saqlab bo‘lmadi');
  }

  if (work.status === 'published') revalidateCatalogue([`/asarlar/${work.slug}`]);
  return ok({ revisionCreated });
});

/** Kitobni butunlay o‘chirish (sotilmagan bo‘lsa). */
export const DELETE = handle(async (request: Request, { params }: Ctx) => {
  const profile = await requireApprovedWriter(request);
  const { id } = await params;
  const work = await loadOwnWork(id, profile.id);
  if (await workHasSales(id)) {
    return fail('Bu kitobni sotib olganlar bor, shuning uchun o‘chirib bo‘lmaydi. Uni arxivga olib qo‘yishingiz mumkin — kitob katalogdan yo‘qoladi, xaridorlar esa o‘qishda davom etadi.', 409);
  }
  const db = createAdminClient();
  const { error } = await db.from('works').delete().eq('id', id);
  if (error) return fail('Kitobni o‘chirib bo‘lmadi: ' + error.message, 400);
  if (work.status === 'published') revalidateCatalogue([`/asarlar/${work.slug}`]);
  return ok();
});
