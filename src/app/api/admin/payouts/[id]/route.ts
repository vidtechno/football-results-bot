import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin, audit, dbErrorMessage } from '@/lib/server/guard';
import { validateRejectReason, formatSom } from '@/lib/config/platform';
import { decryptCardData } from '@/lib/utils/encryption';
import { notifyUser } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

type Body = { action: 'reveal' | 'paid' | 'reject'; note?: string; reason?: string };

export const POST = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin(request);
  const { id } = await ctx.params;
  const body = await readJson<Body>(request);
  const db = createAdminClient();
  const { data: payout } = await db
    .from('payout_requests')
    .select('id, author_id, requested_amount, protected_card_data, masked_card, status')
    .eq('id', id)
    .maybeSingle();
  if (!payout) return fail('So‘rov topilmadi', 404);

  if (body.action === 'reveal') {
    let card = '';
    try {
      card = decryptCardData(payout.protected_card_data);
    } catch {
      return fail('Karta raqamini ochib bo‘lmadi (shifrlash kaliti mos emas)');
    }
    await audit(admin.id, 'reveal_payout_card', 'payout_request', id);
    return ok({ card: card.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ') });
  }

  if (body.action === 'paid') {
    const { error } = await db.rpc('admin_mark_payout_paid', {
      p_request_id: id,
      p_admin_id: admin.id,
      p_admin_note: (body.note || '').trim().slice(0, 500) || null,
    });
    if (error) return fail(dbErrorMessage(error));
    await notifyUser(
      payout.author_id,
      'payout_paid',
      'Pulingiz kartaga o‘tkazildi',
      `${formatSom(payout.requested_amount)} ${payout.masked_card || ''} kartangizga yuborildi. Bank tomonidan tushishi 1–5 ish kuni olishi mumkin.`,
      '/muallif?tab=wallet',
    );
    return ok();
  }

  if (body.action === 'reject') {
    const reason = (body.reason || '').trim();
    const err = validateRejectReason(reason);
    if (err) return fail(err);
    const { error } = await db.rpc('admin_reject_payout', {
      p_request_id: id,
      p_admin_note: reason,
      p_is_cancel: false,
      p_admin_id: admin.id,
    });
    if (error) return fail(dbErrorMessage(error));
    await notifyUser(
      payout.author_id,
      'payout_rejected',
      'Pul yechish so‘rovingiz rad etildi',
      `Mablag‘ hisobingizga qaytarildi. Sabab: ${reason}`,
      '/muallif?tab=wallet',
    );
    return ok();
  }

  return fail('Noma’lum amal');
});
