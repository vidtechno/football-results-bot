import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin, audit } from '@/lib/server/guard';
import { setWorkGenres, revalidateCatalogue } from '@/lib/studio/service';
import { normalizePricing } from '@/lib/config/platform';
import { notifyUser } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

/** Admin: bitta kitob haqida hamma narsa — ma'lumotlar, boblar, statistika. */
export const GET = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const db = createAdminClient();
  const { data: work } = await db
    .from('works')
    .select(
      'id, title, slug, description, cover_url, author_id, type, status, rejection_reason, access_type, full_work_price, age_rating, completion_status, is_archived, is_featured, view_count, unique_readers_count, sales_count, average_rating, rating_count, total_words, credited_author_name, published_at, created_at, updated_at',
    )
    .eq('id', id)
    .maybeSingle();
  if (!work) return fail('Kitob topilmadi', 404);

  const [chapters, genres, author, sales, reviews, completions, pendingRev] = await Promise.all([
    db.from('chapters').select('id, chapter_number, title, slug, status, word_count, published_at, updated_at, rejection_reason').eq('work_id', id).order('chapter_number'),
    db.from('work_genres').select('genre_id').eq('work_id', id),
    db.from('profiles').select('id, display_name, username, avatar_url').eq('id', work.author_id).maybeSingle(),
    db.from('purchases').select('gross_amount, author_net_amount').eq('work_id', id).eq('status', 'active').limit(20000),
    db.from('work_reviews').select('id', { count: 'exact', head: true }).eq('work_id', id),
    db.from('work_read_completions').select('id', { count: 'exact', head: true }).eq('work_id', id),
    db.from('chapter_revisions').select('chapter_id').eq('work_id', id).eq('status', 'pending_review'),
  ]);

  const gross = (sales.data || []).reduce((s: number, p: any) => s + Number(p.gross_amount || 0), 0);
  const net = (sales.data || []).reduce((s: number, p: any) => s + Number(p.author_net_amount || 0), 0);
  const revisionChapters = new Set((pendingRev.data || []).map((r: any) => r.chapter_id));

  return ok({
    work: { ...work, genre_ids: (genres.data || []).map((g: any) => g.genre_id) },
    author: author.data || null,
    chapters: (chapters.data || []).map((c: any) => ({ ...c, has_pending_revision: revisionChapters.has(c.id) })),
    stats: {
      sales: (sales.data || []).length,
      gross,
      authorNet: net,
      platform: gross - net,
      readers: work.unique_readers_count || 0,
      views: work.view_count || 0,
      reviews: reviews.count || 0,
      completions: completions.count || 0,
    },
  });
});

type Body = {
  genre_ids?: string[];
  is_featured?: boolean;
  archived?: boolean;
  title?: string;
  description?: string;
  age_rating?: string;
  completion_status?: 'ongoing' | 'completed';
  access_type?: 'free' | 'paid_full_work';
  full_work_price?: number;
};

const AGE_RATINGS = ['0+', '6+', '12+', '16+', '18+'];

/** Admin: istalgan kitobning ma'lumotlari, narxi, janrlari, tavsiya belgisi va arxiv holatini o'zgartiradi. */
export const PATCH = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin(request);
  const { id } = await ctx.params;
  const body = await readJson<Body>(request);
  const db = createAdminClient();
  const { data: work } = await db.from('works').select('id, slug, title, author_id, access_type, full_work_price').eq('id', id).maybeSingle();
  if (!work) return fail('Kitob topilmadi', 404);

  if (body.genre_ids !== undefined) {
    const ids = Array.isArray(body.genre_ids) ? Array.from(new Set(body.genre_ids.filter((g) => typeof g === 'string'))) : [];
    if (ids.length < 1 || ids.length > 5) return fail('1 tadan 5 tagacha janr tanlang');
    await setWorkGenres(id, ids);
  }

  const patch: Record<string, unknown> = {};
  if (typeof body.is_featured === 'boolean') patch.is_featured = body.is_featured;
  if (typeof body.archived === 'boolean') patch.is_archived = body.archived;
  if (body.title !== undefined) {
    const title = String(body.title).trim().replace(/\s+/g, ' ');
    if (title.length < 2 || title.length > 200) return fail('Kitob nomi 2–200 belgi bo‘lsin');
    patch.title = title;
  }
  if (body.description !== undefined) {
    const d = String(body.description).trim();
    if (d.length > 5000) return fail('Tavsif juda uzun (5000 belgigacha)');
    patch.description = d;
  }
  if (body.age_rating !== undefined) {
    if (!AGE_RATINGS.includes(body.age_rating)) return fail('Yosh chegarasi noto‘g‘ri');
    patch.age_rating = body.age_rating;
  }
  if (body.completion_status !== undefined) {
    if (!['ongoing', 'completed'].includes(body.completion_status)) return fail('Holat noto‘g‘ri');
    patch.completion_status = body.completion_status;
  }
  if (body.access_type !== undefined) {
    // Admin uchun bepul kitoblar cheklovi (3 ta) amal qilmaydi, narx chegarasi esa amal qiladi.
    const pricing = normalizePricing({ accessType: body.access_type === 'free' ? 'free' : 'paid', price: body.full_work_price });
    if (!pricing.ok) return fail(pricing.error);
    patch.access_type = pricing.access_type;
    patch.full_work_price = pricing.full_work_price;
    patch.first_chapter_free = false;
  }

  if (Object.keys(patch).length) {
    const { error } = await db.from('works').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return fail('Saqlab bo‘lmadi');
  }
  await audit(admin.id, 'admin_edit_work', 'work', id, { ...body, title: work.title });

  const changedForAuthor = ['title', 'description', 'access_type', 'archived'].filter((k) => k in body);
  if (changedForAuthor.length) {
    const what = [
      'title' in body || 'description' in body ? 'ma’lumotlari' : '',
      'access_type' in body ? 'narxi' : '',
      'archived' in body ? (body.archived ? 'arxivlandi' : 'arxivdan chiqarildi') : '',
    ].filter(Boolean).join(', ');
    await notifyUser(work.author_id, 'moderation_result', `«${work.title}»: admin o‘zgartirish kiritdi`, `Kitobingiz ${what}. Savollar bo‘lsa, Yordam markaziga yozing.`, `/muallif/asar/${id}`);
  }
  revalidateCatalogue([`/asarlar/${work.slug}`]);
  return ok();
});
