import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, requireAdmin } from '@/lib/server/guard';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const url = new URL(request.url);
  const days = Math.min(365, Math.max(1, Number(url.searchParams.get('days')) || 30));
  const db = createAdminClient();
  const since = new Date(Date.now() - days * 86400_000).toISOString();
  const [summary, sales] = await Promise.all([
    db.rpc('admin_finance_summary', { p_days: days }),
    db
      .from('purchases')
      .select('work_id, author_id, gross_amount, commission_amount, author_net_amount')
      .eq('status', 'active')
      .gte('created_at', since)
      .limit(20000),
  ]);
  if (summary.error) return fail('Hisobotni yuklab bo‘lmadi', 500);

  // Eng ko'p sotilgan kitoblar va yozuvchilar
  const byWork = new Map<string, { count: number; gross: number; commission: number; net: number; author_id: string }>();
  const byAuthor = new Map<string, { count: number; gross: number; net: number }>();
  for (const p of (sales.data || []) as any[]) {
    const w = byWork.get(p.work_id) || { count: 0, gross: 0, commission: 0, net: 0, author_id: p.author_id };
    w.count++;
    w.gross += Number(p.gross_amount);
    w.commission += Number(p.commission_amount);
    w.net += Number(p.author_net_amount);
    byWork.set(p.work_id, w);
    const a = byAuthor.get(p.author_id) || { count: 0, gross: 0, net: 0 };
    a.count++;
    a.gross += Number(p.gross_amount);
    a.net += Number(p.author_net_amount);
    byAuthor.set(p.author_id, a);
  }
  const topWorkIds = [...byWork.entries()].sort((a, b) => b[1].gross - a[1].gross).slice(0, 10);
  const topAuthorIds = [...byAuthor.entries()].sort((a, b) => b[1].gross - a[1].gross).slice(0, 10);
  const [{ data: works }, { data: authors }] = await Promise.all([
    topWorkIds.length ? db.from('works').select('id, title, slug').in('id', topWorkIds.map((x) => x[0])) : Promise.resolve({ data: [] as any[] }),
    topAuthorIds.length ? db.from('author_profiles').select('user_id, pen_name').in('user_id', topAuthorIds.map((x) => x[0])) : Promise.resolve({ data: [] as any[] }),
  ]);
  const wm = new Map((works || []).map((w: any) => [w.id, w]));
  const am = new Map((authors || []).map((a: any) => [a.user_id, a]));

  return ok({
    days,
    summary: summary.data,
    topWorks: topWorkIds.map(([id, v]) => ({ id, title: (wm.get(id) as any)?.title || '—', slug: (wm.get(id) as any)?.slug, ...v })),
    topAuthors: topAuthorIds.map(([id, v]) => ({ id, name: (am.get(id) as any)?.pen_name || '—', ...v })),
  });
});
