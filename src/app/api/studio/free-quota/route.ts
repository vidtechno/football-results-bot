import { handle, ok, requireUser } from '@/lib/server/guard';
import { getFreeWorkQuota } from '@/lib/studio/service';

export const dynamic = 'force-dynamic';

/** Yozuvchining bepul kitob kvotasi (yangi kitob formasi uchun). */
export const GET = handle(async (request: Request) => {
  const profile = await requireUser(request);
  const url = new URL(request.url);
  const excludeWorkId = url.searchParams.get('workId') || undefined;
  return ok({ quota: await getFreeWorkQuota(profile.id, excludeWorkId) });
});
