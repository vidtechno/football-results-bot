import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireApprovedWriter, requireUser, dbErrorMessage } from '@/lib/server/guard';
import { loadOwnChapter, cleanChapterContent, WORK_LIMITS, revalidateCatalogue, refreshWorkWordCount, notifyAdmins } from '@/lib/studio/service';

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (request: Request, { params }: Ctx) => {
  const profile = await requireUser(request);
  const { id } = await params;
  const { chapter, work } = await loadOwnChapter(id, profile.id);
  const db = createAdminClient();
  const [{ data: content }, { data: revision }] = await Promise.all([
    db.from('chapter_contents').select('content').eq('chapter_id', id).maybeSingle(),
    db.from('chapter_revisions').select('id, title, content, status, rejection_reason, updated_at').eq('chapter_id', id).neq('status', 'approved').order('updated_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  return ok({
    chapter: { ...chapter, work: undefined, content: content?.content || '' },
    work: { id: work.id, title: work.title, slug: work.slug, status: work.status },
    revision: revision || null,
  });
});

/**
 * Bobni tahrirlash.
 *  - E’lon qilinmagan bob: darhol saqlanadi (tekshiruvda bo‘lsa — qoralamaga qaytadi).
 *  - E’lon qilingan bob: tahrir so‘rovi adminga boradi, o‘quvchilar eski matnni ko‘radi.
 */
export const PATCH = handle(async (request: Request, { params }: Ctx) => {
  const profile = await requireApprovedWriter(request);
  const { id } = await params;
  const { chapter, work } = await loadOwnChapter(id, profile.id);
  const body = await readJson<{ title?: string; content?: string }>(request);
  const db = createAdminClient();

  const title = body.title !== undefined ? String(body.title).replace(/\s+/g, ' ').trim() : chapter.title;
  if (!title) return fail('Bob nomini kiriting');
  if (title.length > WORK_LIMITS.chapterTitleMax) return fail('Bob nomi juda uzun');

  let content: string | undefined;
  if (body.content !== undefined) content = cleanChapterContent(body.content).content;

  if (chapter.status === 'published') {
    if (content === undefined) {
      const { data } = await db.from('chapter_contents').select('content').eq('chapter_id', id).maybeSingle();
      content = data?.content || '';
    }
    const revision = {
      chapter_id: id,
      work_id: work.id,
      author_id: profile.id,
      title,
      content,
      is_free: Boolean(chapter.is_free),
      is_preview_free: Boolean(chapter.is_preview_free),
      price: 0,
      status: 'pending_review',
      rejection_reason: null,
      updated_at: new Date().toISOString(),
    };
    const { data: open } = await db.from('chapter_revisions').select('id').eq('chapter_id', id).in('status', ['pending_review', 'draft', 'rejected']).maybeSingle();
    const res = open ? await db.from('chapter_revisions').update(revision).eq('id', open.id) : await db.from('chapter_revisions').insert(revision);
    if (res.error) return fail('Tahrirni saqlab bo‘lmadi');
    await notifyAdmins('Bob tahriri tekshiruvga keldi', `«${work.title}» — ${title}`, '/diyoration/moderatsiya');
    return ok({ revisionCreated: true });
  }

  const updates: Record<string, unknown> = { title, updated_at: new Date().toISOString() };
  if (chapter.status === 'pending_review' || chapter.status === 'rejected') updates.status = 'draft';
  const { error } = await db.from('chapters').update(updates).eq('id', id);
  if (error) return fail('Saqlab bo‘lmadi');
  if (content !== undefined) {
    const { error: cErr } = await db.from('chapter_contents').upsert({ chapter_id: id, content, updated_at: new Date().toISOString() });
    if (cErr) return fail('Matnni saqlab bo‘lmadi');
  }
  return ok({ revisionCreated: false, status: updates.status || chapter.status });
});

/** Bobni o‘chirish (admin tasdig‘isiz). Keyingi boblar raqami bittaga suriladi. */
export const DELETE = handle(async (request: Request, { params }: Ctx) => {
  const profile = await requireApprovedWriter(request);
  const { id } = await params;
  const { chapter, work } = await loadOwnChapter(id, profile.id);
  const db = createAdminClient();
  const { error } = await db.rpc('studio_delete_chapter', { p_chapter_id: id, p_author_id: profile.id });
  if (error) return fail(dbErrorMessage(error, 'Bobni o‘chirib bo‘lmadi'));
  if (chapter.status === 'published') {
    await refreshWorkWordCount(work.id);
    revalidateCatalogue([`/asarlar/${work.slug}`]);
  }
  return ok();
});
