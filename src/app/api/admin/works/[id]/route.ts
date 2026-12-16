import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin, audit } from '@/lib/server/guard';
import { setWorkGenres, revalidateCatalogue } from '@/lib/studio/service';

export const dynamic = 'force-dynamic';

type Body = { genre_ids?: string[]; is_featured?: boolean; archived?: boolean };

/** Admin: istalgan kitobning janrlarini, tavsiya belgisini va arxiv holatini o'zgartiradi. */
export const PATCH = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin(request);
  const { id } = await ctx.params;
  const body = await readJson<Body>(request);
  const db = createAdminClient();
  const { data: work } = await db.from('works').select('id, slug, title').eq('id', id).maybeSingle();
  if (!work) return fail('Kitob topilmadi', 404);

  if (body.genre_ids !== undefined) {
    const ids = Array.isArray(body.genre_ids) ? Array.from(new Set(body.genre_ids.filter((g) => typeof g === 'string'))) : [];
    if (ids.length < 1 || ids.length > 5) return fail('1 tadan 5 tagacha janr tanlang');
    await setWorkGenres(id, ids);
  }
  const patch: Record<string, unknown> = {};
  if (typeof body.is_featured === 'boolean') patch.is_featured = body.is_featured;
  if (typeof body.archived === 'boolean') patch.is_archived = body.archived;
  if (Object.keys(patch).length) {
    const { error } = await db.from('works').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return fail('Saqlab bo‘lmadi');
  }
  await audit(admin.id, 'admin_edit_work', 'work', id, { ...body, title: work.title });
  revalidateCatalogue([`/asarlar/${work.slug}`]);
  return ok();
});
