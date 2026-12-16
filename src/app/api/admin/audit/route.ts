import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireAdmin } from '@/lib/server/guard';
import { pageParams, profilesMap } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const { from, to, page, size } = pageParams(new URL(request.url), 30);
  const { data, count } = await createAdminClient()
    .from('admin_audit_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);
  const admins = await profilesMap((data || []).map((l: any) => l.admin_id));
  return ok({ items: (data || []).map((l: any) => ({ ...l, admin: admins.get(l.admin_id) || null })), total: count || 0, page, size });
});
