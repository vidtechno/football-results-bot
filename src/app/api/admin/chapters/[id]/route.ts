import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin, audit } from '@/lib/server/guard';
import { revalidateCatalogue, refreshWorkWordCount } from '@/lib/studio/service';
import { notifyUser } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

type Body = { action: 'hide' | 'publish'; reason?: string };

/** Admin: bobni saytdan yashirish yoki qaytadan e'lon qilish. */
export const PATCH = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin(request);
  const { id } = await ctx.params;
  const body = await readJson<Body>(request);
  if (!['hide', 'publish'].includes(body?.action)) return fail('Noma’lum amal');
  const db = createAdminClient();
  const { data: ch } = await db
    .from('chapters')
    .select('id, chapter_number, title, status, work_id, work:works(id, title, slug, author_id, status)')
    .eq('id', id)
    .maybeSingle();
  if (!ch) return fail('Bob topilmadi', 404);
  const work: any = ch.work;
  const now = new Date().toISOString();

  if (body.action === 'hide') {
    if (ch.status !== 'published') return fail('Faqat e’lon qilingan bobni yashirish mumkin');
    const reason = (body.reason || '').trim().slice(0, 500);
    const { error } = await db.from('chapters').update({ status: 'archived', rejection_reason: reason || null, updated_at: now }).eq('id', id);
    if (error) return fail('Saqlab bo‘lmadi');
    await notifyUser(
      work.author_id,
      'moderation_result',
      `${ch.chapter_number}-bob saytdan yashirildi`,
      `«${work.title}» kitobining «${ch.title}» bobi admin tomonidan yashirildi.${reason ? ` Sabab: ${reason}` : ''}`,
      `/muallif/asar/${ch.work_id}`,
    );
  } else {
    if (ch.status === 'published') return fail('Bob allaqachon e’lon qilingan');
    if (work.status !== 'published') return fail('Avval kitobning o‘zi e’lon qilinishi kerak');
    const { error } = await db.from('chapters').update({ status: 'published', published_at: now, rejection_reason: null, updated_at: now }).eq('id', id);
    if (error) return fail('Saqlab bo‘lmadi');
  }

  await refreshWorkWordCount(ch.work_id);
  await audit(admin.id, body.action === 'hide' ? 'admin_hide_chapter' : 'admin_publish_chapter', 'chapter', id, { work_id: ch.work_id, reason: body.reason });
  revalidateCatalogue([`/asarlar/${work.slug}`]);
  return ok();
});
