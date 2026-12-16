import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin, audit } from '@/lib/server/guard';
import { validateRejectReason } from '@/lib/config/platform';
import { notifyUser } from '@/lib/admin/service';
import { revalidateCatalogue } from '@/lib/studio/service';

export const dynamic = 'force-dynamic';

type Body = { action: 'approve' | 'reject' | 'suspend' | 'restore'; reason?: string };

export const POST = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin(request);
  const { id } = await ctx.params;
  const body = await readJson<Body>(request);
  const db = createAdminClient();
  const { data: author } = await db.from('author_profiles').select('user_id, status, pen_name').eq('user_id', id).maybeSingle();
  if (!author) return fail('Yozuvchi topilmadi', 404);

  const now = new Date().toISOString();
  const reason = (body.reason || '').trim();
  let patch: Record<string, unknown>;
  let note: { title: string; body: string } | null = null;

  switch (body.action) {
    case 'approve':
    case 'restore':
      patch = { status: 'approved', rejection_reason: null };
      note = {
        title: 'Tabriklaymiz! Siz endi Manbora yozuvchisisiz',
        body: 'Arizangiz tasdiqlandi. Studiyada birinchi kitobingizni yaratishingiz mumkin.',
      };
      break;
    case 'reject':
    case 'suspend': {
      const err = validateRejectReason(reason);
      if (err) return fail(err);
      patch = { status: body.action === 'reject' ? 'rejected' : 'suspended', rejection_reason: reason };
      note =
        body.action === 'reject'
          ? { title: 'Yozuvchilik arizangiz rad etildi', body: `Sabab: ${reason}` }
          : { title: 'Yozuvchi akkauntingiz to‘xtatildi', body: `Sabab: ${reason}` };
      break;
    }
    default:
      return fail('Noma’lum amal');
  }

  const { error } = await db
    .from('author_profiles')
    .update({ ...patch, reviewed_by: admin.id, reviewed_at: now, updated_at: now })
    .eq('user_id', id);
  if (error) return fail('Saqlab bo‘lmadi');

  await audit(admin.id, `writer_${body.action}`, 'author_profile', id, { reason: reason || null, pen_name: author.pen_name });
  if (note) await notifyUser(id, 'writer_application', note.title, note.body, '/muallif');
  revalidateCatalogue(['/mualliflar']);
  return ok({ status: patch.status });
});
