import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireApprovedWriter } from '@/lib/server/guard';
import { loadOwnWork, cleanChapterContent, uniqueChapterSlug, WORK_LIMITS } from '@/lib/studio/service';

type Ctx = { params: Promise<{ id: string }> };

/** Yangi bob (qoralama). Keyin "Tekshiruvga yuborish" bilan adminga boradi. */
export const POST = handle(async (request: Request, { params }: Ctx) => {
  const profile = await requireApprovedWriter(request);
  const { id } = await params;
  const work = await loadOwnWork(id, profile.id);
  const body = await readJson<{ title?: string; content?: string; submit?: boolean }>(request);
  const title = String(body.title || '').replace(/\s+/g, ' ').trim();
  if (title.length < 1) return fail('Bob nomini kiriting');
  if (title.length > WORK_LIMITS.chapterTitleMax) return fail('Bob nomi juda uzun');
  const { content, words } = cleanChapterContent(body.content);
  if (body.submit && words < WORK_LIMITS.chapterMinWords) return fail(`Bob matni kamida ${WORK_LIMITS.chapterMinWords} so‘z bo‘lsin`);

  const db = createAdminClient();
  const { data: last } = await db.from('chapters').select('chapter_number').eq('work_id', id).order('chapter_number', { ascending: false }).limit(1).maybeSingle();
  const chapterNumber = Number(last?.chapter_number || 0) + 1;
  // Yangi kitobda bob kitob bilan birga yuboriladi; e’lon qilingan kitobda "submit" bilan darhol navbatga tushadi.
  const status = body.submit && work.status === 'published' ? 'pending_review' : 'draft';

  const { data: chapter, error } = await db
    .from('chapters')
    .insert({
      work_id: id,
      chapter_number: chapterNumber,
      title,
      slug: await uniqueChapterSlug(id, title, chapterNumber),
      status,
      price: 0,
      is_free: false,
    })
    .select('id, chapter_number, status')
    .single();
  if (error || !chapter) return fail('Bobni saqlab bo‘lmadi');
  const { error: cErr } = await db.from('chapter_contents').insert({ chapter_id: chapter.id, content });
  if (cErr) {
    await db.from('chapters').delete().eq('id', chapter.id);
    return fail('Bob matnini saqlab bo‘lmadi');
  }
  return ok({ chapter }, 201);
});
