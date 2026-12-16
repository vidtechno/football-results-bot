import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireAdmin } from '@/lib/server/guard';
import { pageParams, profilesMap, likeTerm } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const url = new URL(request.url);
  const status = url.searchParams.get('status') || 'pending';
  const { from, to, page, size } = pageParams(url);
  const db = createAdminClient();
  let q = db
    .from('author_profiles')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: status === 'pending' })
    .range(from, to);
  if (status !== 'all') q = q.eq('status', status);
  const term = likeTerm(url.searchParams.get('q'));
  if (term) q = q.or(`pen_name.ilike.${term},full_name.ilike.${term},phone.ilike.${term}`);
  const { data, count } = await q;
  const map = await profilesMap((data || []).map((a: any) => a.user_id));
  const ids = (data || []).map((a: any) => a.user_id);
  const { data: workRows } = ids.length
    ? await db.from('works').select('author_id').in('author_id', ids).eq('status', 'published')
    : { data: [] as any[] };
  const workCounts = new Map<string, number>();
  for (const w of workRows || []) workCounts.set(w.author_id, (workCounts.get(w.author_id) || 0) + 1);
  return ok({
    items: (data || []).map((a: any) => ({ ...a, profile: map.get(a.user_id) || null, published_works: workCounts.get(a.user_id) || 0 })),
    total: count || 0,
    page,
    size,
  });
});
