import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, requireApprovedWriter } from '@/lib/server/guard';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Muallif kabineti: har kunlik sotuv, o'quvchi va daromad (Toshkent vaqti bo'yicha). */
export const GET = handle(async (request: Request) => {
  const profile = await requireApprovedWriter(request);
  const url = new URL(request.url);
  const days = [7, 30, 90].includes(Number(url.searchParams.get('days'))) ? Number(url.searchParams.get('days')) : 30;
  const workParam = url.searchParams.get('workId');
  const workId = workParam && UUID.test(workParam) ? workParam : null;

  const db = createAdminClient();
  const [stats, works] = await Promise.all([
    db.rpc('author_daily_stats', { p_author_id: profile.id, p_days: days, p_work_id: workId }),
    db.from('works').select('id, title').eq('author_id', profile.id).neq('status', 'archived').order('created_at', { ascending: false }).limit(200),
  ]);
  if (stats.error) return fail('Statistikani yuklab bo‘lmadi', 500);
  return ok({ days: stats.data ?? [], works: works.data ?? [], period: days, workId });
});
