import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireAdmin } from '@/lib/server/guard';
import { ADMIN_NOTIFICATION_TYPE } from '@/lib/notifications/kinds';

export const dynamic = 'force-dynamic';

/** Admin xizmat xabarlari: faqat admin panelda ko‘rinadi. */
export const GET = handle(async (request: Request) => {
  const profile = await requireAdmin(request);
  const db = createAdminClient();
  const [list, unread] = await Promise.all([
    db
      .from('in_site_notifications')
      .select('id, title, body, link_url, is_read, read_at, created_at')
      .eq('user_id', profile.id)
      .eq('type', ADMIN_NOTIFICATION_TYPE)
      .order('created_at', { ascending: false })
      .limit(30),
    db
      .from('in_site_notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', profile.id)
      .eq('type', ADMIN_NOTIFICATION_TYPE)
      .eq('is_read', false),
  ]);
  return ok({ notifications: list.data || [], unread: unread.count || 0 });
});

export const POST = handle(async (request: Request) => {
  const profile = await requireAdmin(request);
  const body = await request.json().catch(() => ({}));
  const db = createAdminClient();
  let q = db
    .from('in_site_notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('user_id', profile.id)
    .eq('type', ADMIN_NOTIFICATION_TYPE)
    .eq('is_read', false);
  if (typeof body?.id === 'string' && body.id) q = q.eq('id', body.id);
  await q;
  return ok();
});
