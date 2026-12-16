import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireUser } from '@/lib/server/guard';
import { SUPPORT_CATEGORIES, SUPPORT_LIMITS, cleanMessage } from '@/lib/admin/support';
import { notifyAdmins } from '@/lib/studio/service';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  const user = await requireUser(request);
  const { data } = await createAdminClient()
    .from('support_threads')
    .select('id, subject, category, status, user_unread, last_message_at, created_at')
    .eq('user_id', user.id)
    .order('last_message_at', { ascending: false })
    .limit(50);
  return ok({ threads: data || [], categories: SUPPORT_CATEGORIES });
});

export const POST = handle(async (request: Request) => {
  const user = await requireUser(request);
  const b = await readJson<{ subject?: string; category?: string; message?: string }>(request);
  const subject = String(b.subject || '').trim();
  if (subject.length < SUPPORT_LIMITS.subjectMin || subject.length > SUPPORT_LIMITS.subjectMax) {
    return fail(`Mavzu ${SUPPORT_LIMITS.subjectMin}–${SUPPORT_LIMITS.subjectMax} belgi bo‘lsin`);
  }
  const category = b.category && SUPPORT_CATEGORIES[b.category] ? b.category : 'other';
  const message = cleanMessage(b.message);
  if (!message) return fail(`Xabar ${SUPPORT_LIMITS.bodyMin}–${SUPPORT_LIMITS.bodyMax} belgi bo‘lsin`);

  const db = createAdminClient();
  const { count } = await db
    .from('support_threads')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .neq('status', 'closed');
  if ((count || 0) >= 5) return fail('Sizda 5 ta ochiq murojaat bor. Avval ularga javobni kuting');

  const now = new Date().toISOString();
  const { data: thread, error } = await db
    .from('support_threads')
    .insert({ user_id: user.id, subject, category, status: 'open', admin_unread: true, user_unread: false, last_message_at: now })
    .select('id')
    .single();
  if (error || !thread) return fail('Murojaatni yuborib bo‘lmadi');
  await db.from('support_messages').insert({ thread_id: thread.id, sender_id: user.id, is_admin: false, body: message });
  await notifyAdmins('Yangi murojaat', `${SUPPORT_CATEGORIES[category]}: ${subject}`, `/diyoration?tab=support&thread=${thread.id}`);
  return ok({ id: thread.id }, 201);
});
