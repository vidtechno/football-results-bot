import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, requireApprovedWriter } from '@/lib/server/guard';
import { loadOwnChapter, notifyAdmins, WORK_LIMITS } from '@/lib/studio/service';
import { getRichTextStats } from '@/lib/utils/sanitizer';

type Ctx = { params: Promise<{ id: string }> };

/** Bitta bobni tekshiruvga yuborish (kitob allaqachon e’lon qilingan bo‘lsa). */
export const POST = handle(async (request: Request, { params }: Ctx) => {
  const profile = await requireApprovedWriter(request);
  const { id } = await params;
  const { chapter, work } = await loadOwnChapter(id, profile.id);
  if (work.status !== 'published') return fail('Yangi kitobda boblar kitob bilan birga yuboriladi — “Tekshiruvga yuborish” tugmasini kitob sahifasida bosing');
  if (!['draft', 'rejected'].includes(chapter.status)) return fail('Bu bob allaqachon yuborilgan');
  const db = createAdminClient();
  const { data: content } = await db.from('chapter_contents').select('content').eq('chapter_id', id).maybeSingle();
  if (getRichTextStats(content?.content || '').wordCount < WORK_LIMITS.chapterMinWords) return fail(`Bob matni kamida ${WORK_LIMITS.chapterMinWords} so‘z bo‘lsin`);
  const { error } = await db.from('chapters').update({ status: 'pending_review', rejection_reason: null, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) return fail('Yuborib bo‘lmadi');
  await notifyAdmins('Yangi bob tekshiruvga keldi', `«${work.title}» — ${chapter.title}`, '/diyoration/moderatsiya');
  return ok();
});
