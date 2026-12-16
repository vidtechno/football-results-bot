import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, requireAdmin } from '@/lib/server/guard';

export const dynamic = 'force-dynamic';

/** Moderator uchun matnni ko'rish: bob (joriy) yoki bob tahriri (eski va yangi). */
export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const url = new URL(request.url);
  const kind = url.searchParams.get('kind');
  const id = url.searchParams.get('id');
  if (!id) return fail('id kerak');
  const db = createAdminClient();

  if (kind === 'chapter') {
    const [{ data: ch }, { data: content }] = await Promise.all([
      db.from('chapters').select('id, title, chapter_number').eq('id', id).maybeSingle(),
      db.from('chapter_contents').select('content').eq('chapter_id', id).maybeSingle(),
    ]);
    if (!ch) return fail('Bob topilmadi', 404);
    return ok({ title: `${ch.chapter_number}-bob. ${ch.title}`, content: content?.content || '' });
  }

  if (kind === 'chapter_revision') {
    const { data: rev } = await db.from('chapter_revisions').select('id, chapter_id, title, content').eq('id', id).maybeSingle();
    if (!rev) return fail('Tahrir topilmadi', 404);
    const [{ data: ch }, { data: current }] = await Promise.all([
      db.from('chapters').select('title, chapter_number').eq('id', rev.chapter_id).maybeSingle(),
      db.from('chapter_contents').select('content').eq('chapter_id', rev.chapter_id).maybeSingle(),
    ]);
    return ok({
      title: `${ch?.chapter_number}-bob. ${rev.title || ch?.title}`,
      content: rev.content ?? current?.content ?? '',
      previousTitle: ch?.title,
      previousContent: current?.content || '',
    });
  }

  if (kind === 'work') {
    const [{ data: work }, { data: chapters }, { data: genres }] = await Promise.all([
      db.from('works').select('id, title, description, cover_url, type, age_rating, access_type, full_work_price, first_chapter_free').eq('id', id).maybeSingle(),
      db.from('chapters').select('id, title, chapter_number, status').eq('work_id', id).order('chapter_number'),
      db.from('work_genres').select('genre:genres(name)').eq('work_id', id),
    ]);
    if (!work) return fail('Kitob topilmadi', 404);
    return ok({ work, chapters: chapters || [], genres: (genres || []).map((g: any) => g.genre?.name).filter(Boolean) });
  }

  return fail('Noma’lum tur');
});
