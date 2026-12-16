import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireApprovedWriter } from '@/lib/server/guard';
import { loadOwnWork, revalidateCatalogue } from '@/lib/studio/service';

type Ctx = { params: Promise<{ id: string }> };

/** Kitobni arxivga olish yoki qaytarish (admin tasdig‘isiz). Xaridorlar o‘qishda davom etadi. */
export const POST = handle(async (request: Request, { params }: Ctx) => {
  const profile = await requireApprovedWriter(request);
  const { id } = await params;
  const work = await loadOwnWork(id, profile.id);
  const { archived } = await readJson<{ archived?: boolean }>(request);
  const db = createAdminClient();
  const { error } = await db.from('works').update({ is_archived: Boolean(archived), updated_at: new Date().toISOString() }).eq('id', id);
  if (error) return fail('Saqlab bo‘lmadi');
  revalidateCatalogue([`/asarlar/${work.slug}`]);
  return ok({ archived: Boolean(archived) });
});
