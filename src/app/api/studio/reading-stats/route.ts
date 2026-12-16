import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, requireApprovedWriter } from '@/lib/server/guard';

export const dynamic = 'force-dynamic';

/** Yozuvchi kitoblarini kim, qachon o'qiyotgani: bugun / hafta / oy. */
export const GET = handle(async (request: Request) => {
  const profile = await requireApprovedWriter(request);
  const { data, error } = await createAdminClient().rpc('author_reading_stats', { p_author_id: profile.id });
  if (error) return fail('Statistikani yuklab bo‘lmadi', 500);
  return ok({ stats: data });
});
