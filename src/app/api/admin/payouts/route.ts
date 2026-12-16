import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireAdmin } from '@/lib/server/guard';
import { pageParams, profilesMap } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const url = new URL(request.url);
  const { from, to, page, size } = pageParams(url);
  const status = url.searchParams.get('status') || 'open';
  const db = createAdminClient();
  let q = db
    .from('payout_requests')
    .select('id, author_id, requested_amount, full_legal_name, masked_card, phone, status, author_note, admin_note, created_at, reviewed_at, paid_at', { count: 'exact' })
    .order('created_at', { ascending: status === 'open' })
    .range(from, to);
  if (status === 'open') q = q.in('status', ['pending', 'under_review', 'approved']);
  else if (status !== 'all') q = q.eq('status', status);
  const { data, count } = await q;
  const authors = await profilesMap((data || []).map((p: any) => p.author_id));
  return ok({
    items: (data || []).map((p: any) => ({ ...p, author: authors.get(p.author_id) || null })),
    total: count || 0,
    page,
    size,
  });
});
