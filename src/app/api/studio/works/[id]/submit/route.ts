import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, requireApprovedWriter } from '@/lib/server/guard';
import { loadOwnWork, notifyAdmins } from '@/lib/studio/service';

type Ctx = { params: Promise<{ id: string }> };

/**
 * Tekshiruvga yuborish.
 *  - Yangi kitob: kamida 1 bob kerak; kitob va qoralama boblar "tekshiruvda" bo‘ladi.
 *  - E’lon qilingan kitob: qoralama boblarni yuboradi.
 */
export const POST = handle(async (request: Request, { params }: Ctx) => {
  const profile = await requireApprovedWriter(request);
  const { id } = await params;
  const work = await loadOwnWork(id, profile.id);
  const db = createAdminClient();

  const { data: chapters } = await db.from('chapters').select('id, status').eq('work_id', id);
  const drafts = (chapters || []).filter((c) => c.status === 'draft' || c.status === 'rejected');

  if (work.status === 'published') {
    if (!drafts.length) return fail('Yuboriladigan yangi bob yo‘q');
  } else {
    if (!work.cover_url) return fail('Avval muqova rasmini yuklang');
    if (!work.description || work.description.length < 30) return fail('Tavsif kamida 30 belgi bo‘lsin — kitobxon nima haqida ekanini bilsin');
    if (!(chapters || []).length) return fail('Kamida bitta bob qo‘shing');
    const { count } = await db.from('work_genres').select('genre_id', { count: 'exact', head: true }).eq('work_id', id);
    if (!count) return fail('Kamida bitta janr tanlang');
    const { error } = await db.from('works').update({ status: 'pending_review', rejection_reason: null, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return fail('Yuborib bo‘lmadi');
  }

  if (drafts.length) {
    await db
      .from('chapters')
      .update({ status: 'pending_review', rejection_reason: null, updated_at: new Date().toISOString() })
      .in('id', drafts.map((d) => d.id));
  }
  await notifyAdmins(
    work.status === 'published' ? 'Yangi boblar tekshiruvga keldi' : 'Yangi kitob tekshiruvga keldi',
    `«${work.title}»`,
    '/diyoration/moderatsiya',
  );
  return ok({ submittedChapters: drafts.length });
});
