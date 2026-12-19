import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireAdmin } from '@/lib/server/guard';
import { pageParams, likeTerm } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

type Filter = 'all' | 'online' | 'active7' | 'writers' | 'buyers' | 'blocked' | 'admins' | 'new';
const ONLINE_MS = 3 * 60_000;

/** Filtr bo'yicha mos foydalanuvchi id'lari (null — cheklov yo'q). */
async function idsForFilter(db: ReturnType<typeof createAdminClient>, filter: Filter): Promise<string[] | null> {
  const now = Date.now();
  switch (filter) {
    case 'online': {
      const { data } = await db.from('analytics_presence').select('user_id').not('user_id', 'is', null).gte('last_seen_at', new Date(now - ONLINE_MS).toISOString()).limit(5000);
      return Array.from(new Set((data || []).map((r: any) => r.user_id)));
    }
    case 'active7': {
      const { data } = await db.from('user_admin_state').select('user_id').gte('last_seen_at', new Date(now - 7 * 86400_000).toISOString()).limit(50000);
      return (data || []).map((r: any) => r.user_id);
    }
    case 'writers': {
      const { data } = await db.from('author_profiles').select('user_id').limit(50000);
      return (data || []).map((r: any) => r.user_id);
    }
    case 'buyers': {
      const { data } = await db.from('payment_invoices').select('user_id').eq('status', 'paid').limit(50000);
      return Array.from(new Set((data || []).map((r: any) => r.user_id)));
    }
    case 'blocked': {
      const { data } = await db.from('user_admin_state').select('user_id').eq('is_blocked', true).limit(50000);
      return (data || []).map((r: any) => r.user_id);
    }
    case 'admins': {
      const { data } = await db.from('profiles').select('id').eq('is_admin', true);
      return (data || []).map((r: any) => r.id);
    }
    case 'new': {
      const { data } = await db.from('profiles').select('id').gte('created_at', new Date(now - 7 * 86400_000).toISOString()).limit(50000);
      return (data || []).map((r: any) => r.id);
    }
    default:
      return null;
  }
}

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const url = new URL(request.url);
  const { from, to, page, size } = pageParams(url);
  const filter = (url.searchParams.get('filter') || 'all') as Filter;
  const sort = url.searchParams.get('sort') === 'seen' ? 'seen' : 'new';
  const db = createAdminClient();

  const scoped = await idsForFilter(db, filter);
  if (scoped && !scoped.length) return ok({ items: [], total: 0, page, size, filter, sort });

  const select = 'id, display_name, username, avatar_url, is_admin, created_at, email, telegram_username';
  let items: any[] = [];
  let total = 0;
  const term = likeTerm(url.searchParams.get('q'));

  if (sort === 'seen' && !term) {
    // Oxirgi faollik bo'yicha: user_admin_state'dan tartiblab olamiz
    let sq = db.from('user_admin_state').select('user_id, last_seen_at', { count: 'exact' }).not('last_seen_at', 'is', null).order('last_seen_at', { ascending: false }).range(from, to);
    if (scoped) sq = sq.in('user_id', scoped.slice(0, 1000));
    const { data: st, count } = await sq;
    total = count || 0;
    const order = (st || []).map((s: any) => s.user_id);
    if (order.length) {
      const { data } = await db.from('profiles').select(select).in('id', order);
      const byId = new Map((data || []).map((p: any) => [p.id, p]));
      items = order.map((id) => byId.get(id)).filter(Boolean);
    }
  } else {
    let q = db.from('profiles').select(select, { count: 'exact' }).order('created_at', { ascending: false }).range(from, to);
    if (term) q = q.or(`username.ilike.${term},display_name.ilike.${term},email.ilike.${term},telegram_username.ilike.${term}`);
    if (scoped) q = q.in('id', scoped.slice(0, 1000));
    const { data, count } = await q;
    items = data || [];
    total = count || 0;
  }

  const ids = items.map((p: any) => p.id);
  const empty = { data: [] as any[] };
  const [wallets, states, authors, presence, invoices, purchases, reading] = ids.length
    ? await Promise.all([
        db.from('wallet_accounts').select('user_id, account_type, balance').in('user_id', ids),
        db.from('user_admin_state').select('user_id, is_blocked, blocked_reason, last_seen_at').in('user_id', ids),
        db.from('author_profiles').select('user_id, status').in('user_id', ids),
        db.from('analytics_presence').select('user_id, path, last_seen_at').in('user_id', ids).gte('last_seen_at', new Date(Date.now() - ONLINE_MS).toISOString()),
        db.from('payment_invoices').select('user_id, paid_amount, amount').eq('status', 'paid').in('user_id', ids),
        db.from('purchases').select('buyer_id').eq('status', 'active').in('buyer_id', ids),
        db.from('reading_progress').select('user_id').in('user_id', ids),
      ])
    : [empty, empty, empty, empty, empty, empty, empty];

  const bal = new Map<string, Record<string, number>>();
  for (const w of (wallets.data || []) as any[]) {
    const m = bal.get(w.user_id) || {};
    m[w.account_type] = Number(w.balance) || 0;
    bal.set(w.user_id, m);
  }
  const st = new Map(((states.data || []) as any[]).map((s) => [s.user_id, s]));
  const au = new Map(((authors.data || []) as any[]).map((a) => [a.user_id, a.status]));
  const on = new Map(((presence.data || []) as any[]).map((p) => [p.user_id, p]));
  const paid = new Map<string, number>();
  for (const i of (invoices.data || []) as any[]) paid.set(i.user_id, (paid.get(i.user_id) || 0) + Number(i.paid_amount || i.amount || 0));
  const bought = new Map<string, number>();
  for (const p of (purchases.data || []) as any[]) bought.set(p.buyer_id, (bought.get(p.buyer_id) || 0) + 1);
  const reads = new Map<string, number>();
  for (const r of (reading.data || []) as any[]) reads.set(r.user_id, (reads.get(r.user_id) || 0) + 1);

  return ok({
    items: items.map((p: any) => {
      const s = st.get(p.id) as any;
      const live = on.get(p.id) as any;
      return {
        ...p,
        balance: bal.get(p.id)?.reader_credit || 0,
        earnings: (bal.get(p.id)?.author_earnings_available || 0) + (bal.get(p.id)?.author_earnings_reserved || 0),
        is_blocked: Boolean(s?.is_blocked),
        blocked_reason: s?.blocked_reason || null,
        last_seen_at: live?.last_seen_at || s?.last_seen_at || null,
        online: Boolean(live),
        online_path: live?.path || null,
        writer_status: au.get(p.id) || null,
        topup_total: paid.get(p.id) || 0,
        purchases_count: bought.get(p.id) || 0,
        reading_count: reads.get(p.id) || 0,
      };
    }),
    total,
    page,
    size,
    filter,
    sort,
  });
});
