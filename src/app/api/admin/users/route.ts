import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireAdmin } from '@/lib/server/guard';
import { pageParams, likeTerm } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const url = new URL(request.url);
  const { from, to, page, size } = pageParams(url);
  const db = createAdminClient();
  let q = db
    .from('profiles')
    .select('id, display_name, username, avatar_url, is_admin, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);
  const term = likeTerm(url.searchParams.get('q'));
  if (term) q = q.or(`username.ilike.${term},display_name.ilike.${term}`);
  const { data, count } = await q;
  const ids = (data || []).map((p: any) => p.id);
  const [wallets, states, authors] = ids.length
    ? await Promise.all([
        db.from('wallet_accounts').select('user_id, account_type, balance').in('user_id', ids),
        db.from('user_admin_state').select('user_id, is_blocked, blocked_reason, last_seen_at').in('user_id', ids),
        db.from('author_profiles').select('user_id, status').in('user_id', ids),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const bal = new Map<string, Record<string, number>>();
  for (const w of (wallets.data || []) as any[]) {
    const m = bal.get(w.user_id) || {};
    m[w.account_type] = Number(w.balance) || 0;
    bal.set(w.user_id, m);
  }
  const st = new Map(((states.data || []) as any[]).map((s) => [s.user_id, s]));
  const au = new Map(((authors.data || []) as any[]).map((a) => [a.user_id, a.status]));
  return ok({
    items: (data || []).map((p: any) => ({
      ...p,
      balance: bal.get(p.id)?.reader_credit || 0,
      earnings: (bal.get(p.id)?.author_earnings_available || 0) + (bal.get(p.id)?.author_earnings_reserved || 0),
      is_blocked: Boolean((st.get(p.id) as any)?.is_blocked),
      blocked_reason: (st.get(p.id) as any)?.blocked_reason || null,
      last_seen_at: (st.get(p.id) as any)?.last_seen_at || null,
      writer_status: au.get(p.id) || null,
    })),
    total: count || 0,
    page,
    size,
  });
});
