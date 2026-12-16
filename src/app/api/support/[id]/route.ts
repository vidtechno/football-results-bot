import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireUser } from '@/lib/server/guard';
import { cleanMessage, loadThreadMessages, SUPPORT_LIMITS } from '@/lib/admin/support';
import { notifyAdmins } from '@/lib/studio/service';

export const dynamic = 'force-dynamic';

async function ownThread(id: string, userId: string) {
  const { data } = await createAdminClient()
    .from('support_threads')
    .select('id, subject, category, status, user_id, created_at, last_message_at')
    .eq('id', id)
    .maybeSingle();
  return data && data.user_id === userId ? data : null;
}

export const GET = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser(request);
  const { id } = await ctx.params;
  const thread = await ownThread(id, user.id);
  if (!thread) return fail('Murojaat topilmadi', 404);
  await createAdminClient().from('support_threads').update({ user_unread: false }).eq('id', id);
  return ok({ thread, messages: await loadThreadMessages(id) });
});

export const POST = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser(request);
  const { id } = await ctx.params;
  const thread = await ownThread(id, user.id);
  if (!thread) return fail('Murojaat topilmadi', 404);
  const b = await readJson<{ message?: string; close?: boolean }>(request);
  const db = createAdminClient();
  const now = new Date().toISOString();
  if (b.close) {
    await db.from('support_threads').update({ status: 'closed', admin_unread: false }).eq('id', id);
    return ok();
  }
  const message = cleanMessage(b.message);
  if (!message) return fail(`Xabar ${SUPPORT_LIMITS.bodyMin}–${SUPPORT_LIMITS.bodyMax} belgi bo‘lsin`);
  await db.from('support_messages').insert({ thread_id: id, sender_id: user.id, is_admin: false, body: message });
  await db.from('support_threads').update({ status: 'open', admin_unread: true, last_message_at: now }).eq('id', id);
  if (thread.status !== 'open') await notifyAdmins('Murojaatga yangi xabar', thread.subject, `/diyoration?tab=support&thread=${id}`);
  return ok({ messages: await loadThreadMessages(id) });
});
