import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireAdmin } from '@/lib/server/guard';
import { pageParams, profilesMap } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const url = new URL(request.url);
  const { from, to, page, size } = pageParams(url, 30);
  const status = url.searchParams.get('status') || 'active';
  let q = createAdminClient()
    .from('support_threads')
    .select('id, user_id, subject, category, status, admin_unread, last_message_at, created_at', { count: 'exact' })
    .order('admin_unread', { ascending: false })
    .order('last_message_at', { ascending: false })
    .range(from, to);
  if (status === 'active') q = q.neq('status', 'closed');
  else if (status !== 'all') q = q.eq('status', status);
  const { data, count } = await q;
  const users = await profilesMap((data || []).map((t: any) => t.user_id));
  return ok({ items: (data || []).map((t: any) => ({ ...t, user: users.get(t.user_id) || null })), total: count || 0, page, size });
});
