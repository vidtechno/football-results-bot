import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, readJson, requireApprovedWriter } from '@/lib/server/guard';
import {
  type WorkInput,
  validateContentFields,
  validateGenres,
  pricingFields,
  uniqueWorkSlug,
  setWorkGenres,
  assertFreeWorkAllowed,
} from '@/lib/studio/service';

/** Yangi kitob (qoralama) yaratadi. */
export const POST = handle(async (request: Request) => {
  const profile = await requireApprovedWriter(request);
  const body = await readJson<WorkInput>(request);
  const content = validateContentFields(body, true);
  const genres = validateGenres(body.genre_ids ?? []) as string[];
  const pricing = pricingFields({ accessType: body.accessType || 'free', price: body.price, firstChapterFree: body.firstChapterFree });
  if (pricing.access_type === 'free') await assertFreeWorkAllowed(profile.id);
  const db = createAdminClient();

  const { data: work, error } = await db
    .from('works')
    .insert({
      author_id: profile.id,
      slug: await uniqueWorkSlug(String(content.title)),
      type: 'book',
      age_rating: '0+',
      ...content,
      ...pricing,
      completion_status: body.completion_status === 'completed' ? 'completed' : 'ongoing',
      language: 'uz',
      status: 'draft',
    })
    .select('id, slug')
    .single();
  if (error || !work) throw new Error(error?.message || 'insert failed');
  await setWorkGenres(work.id, genres);
  return ok({ work }, 201);
});
