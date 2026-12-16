import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin } from '@/lib/server/guard';
import { cleanMessage, loadThreadMessages, SUPPORT_LIMITS } from '@/lib/admin/support';
import { notifyUser, profilesMap } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const db = createAdminClient();
  const { data: thread } = await db.from('support_threads').select('*').eq('id', id).maybeSingle();
  if (!thread) return fail('Murojaat topilmadi', 404);
  await db.from('support_threads').update({ admin_unread: false }).eq('id', id);
  const users = await profilesMap([thread.user_id]);
  const { data: author } = await db.from('author_profiles').select('status, pen_name').eq('user_id', thread.user_id).maybeSingle();
  return ok({ thread: { ...thread, user: users.get(thread.user_id) || null, writer: author || null }, messages: await loadThreadMessages(id) });
});

export const POST = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin(request);
  const { id } = await ctx.params;
  const b = await readJson<{ message?: string; status?: 'open' | 'closed' }>(request);
  const db = createAdminClient();
  const { data: thread } = await db.from('support_threads').select('id, user_id, subject').eq('id', id).maybeSingle();
  if (!thread) return fail('Murojaat topilmadi', 404);
  const now = new Date().toISOString();

  if (b.status && !b.message) {
    await db.from('support_threads').update({ status: b.status, admin_unread: false }).eq('id', id);
    return ok();
  }
  const message = cleanMessage(b.message);
  if (!message) return fail(`Xabar ${SUPPORT_LIMITS.bodyMin}–${SUPPORT_LIMITS.bodyMax} belgi bo‘lsin`);
  await db.from('support_messages').insert({ thread_id: id, sender_id: admin.id, is_admin: true, body: message });
  await db
    .from('support_threads')
    .update({ status: b.status === 'closed' ? 'closed' : 'answered', admin_unread: false, user_unread: true, last_message_at: now })
    .eq('id', id);
  await notifyUser(thread.user_id, 'support_reply', 'Murojaatingizga javob keldi', thread.subject, `/yordam?thread=${id}`);
  return ok({ messages: await loadThreadMessages(id) });
});
