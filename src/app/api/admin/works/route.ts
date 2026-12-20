import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireAdmin } from '@/lib/server/guard';
import { pageParams, profilesMap, likeTerm } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const url = new URL(request.url);
  const { from, to, page, size } = pageParams(url);
  const status = url.searchParams.get('status') || 'published';
  const db = createAdminClient();
  const sort = url.searchParams.get('sort') || 'new';
  const term = likeTerm(url.searchParams.get('q'))?.replace(/["\\]/g, ' ') ?? null;
  let authorIds: string[] = [];
  if (term) {
    const { data: found } = await db.from('profiles').select('id').or(`display_name.ilike."${term}",username.ilike."${term}"`).limit(50);
    authorIds = (found || []).map((p: any) => p.id);
  }
  const SORTS: Record<string, [string, boolean]> = {
    new: ['created_at', false],
    updated: ['updated_at', false],
    sales: ['sales_count', false],
    readers: ['unique_readers_count', false],
    rating: ['average_rating', false],
    title: ['title', true],
  };
  const [sortCol, asc] = SORTS[sort] || SORTS.new;
  let q = db
    .from('works')
    .select(
      'id, title, slug, cover_url, author_id, status, is_archived, is_featured, access_type, full_work_price, sales_count, view_count, unique_readers_count, average_rating, rating_count, total_words, published_at, created_at, updated_at, work_genres(genre_id)',
      { count: 'exact' },
    )
    .order(sortCol, { ascending: asc, nullsFirst: false })
    .range(from, to);
  if (status === 'archived') q = q.eq('is_archived', true);
  else if (status !== 'all') q = q.eq('status', status).eq('is_archived', false);
  if (term) q = authorIds.length ? q.or(`title.ilike."${term}",author_id.in.(${authorIds.join(',')})`) : q.ilike('title', term);
  const [{ data, count }, { data: genres }] = await Promise.all([
    q,
    db.from('genres').select('id, name').eq('is_active', true).order('sort_order'),
  ]);
  const authors = await profilesMap((data || []).map((w: any) => w.author_id));
  return ok({
    items: (data || []).map((w: any) => ({
      ...w,
      genre_ids: (w.work_genres || []).map((g: any) => g.genre_id),
      work_genres: undefined,
      author: authors.get(w.author_id) || null,
    })),
    genres: genres || [],
    total: count || 0,
    page,
    size,
  });
});
