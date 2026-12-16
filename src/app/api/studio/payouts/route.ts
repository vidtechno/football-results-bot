import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireApprovedWriter, getPlatformSettings, dbErrorMessage } from '@/lib/server/guard';
import { isValidUzbekCardNumber, encryptCardData } from '@/lib/utils/encryption';
import { maskCardNumber } from '@/lib/utils/currency';
import { countWords, normalizeUzPhone, PLATFORM_RULES, formatSom } from '@/lib/config/platform';
import { notifyAdmins } from '@/lib/studio/service';

/** Daromadni kartaga yechish so‘rovi. Summa band qilinadi, admin "o‘tkazildi" deb belgilaydi. */
export const POST = handle(async (request: Request) => {
  const profile = await requireApprovedWriter(request);
  const body = await readJson<{ amount?: number; cardNumber?: string; cardHolder?: string; phone?: string; note?: string }>(request);
  const settings = await getPlatformSettings();

  const amount = Math.floor(Number(body.amount || 0));
  if (!Number.isFinite(amount) || amount < settings.minimumPayout) {
    return fail(`Eng kam yechish summasi — ${formatSom(settings.minimumPayout)}`);
  }
  const card = String(body.cardNumber || '').replace(/\D/g, '');
  if (!isValidUzbekCardNumber(card)) return fail('Karta raqami noto‘g‘ri (Uzcard, Humo, Visa yoki Mastercard, 16 raqam)');
  const holder = String(body.cardHolder || '').replace(/\s+/g, ' ').trim();
  if (holder.split(' ').length < 2 || holder.length < 5 || holder.length > 120) return fail('Karta egasining ism-familiyasini to‘liq yozing');
  const phone = normalizeUzPhone(body.phone);
  if (!phone) return fail('Bog‘lanish uchun telefon raqamini to‘g‘ri kiriting');
  const note = String(body.note || '').trim();
  if (countWords(note) > PLATFORM_RULES.payoutNoteMaxWords) return fail(`Xabar ${PLATFORM_RULES.payoutNoteMaxWords} so‘zdan oshmasin`);

  const db = createAdminClient();
  const { data: open } = await db.from('payout_requests').select('id').eq('author_id', profile.id).in('status', ['pending', 'under_review', 'approved']).limit(1);
  if (open && open.length) return fail('Sizda ko‘rib chiqilayotgan so‘rov bor. U yakunlangach yangisini yuborishingiz mumkin');

  const { data, error } = await db.rpc('author_create_payout_request', {
    p_amount: amount,
    p_legal_name: holder,
    p_encrypted_card: encryptCardData(card),
    p_masked_card: maskCardNumber(card),
    p_author_note: note,
    p_user_id: profile.id,
  });
  if (error) return fail(dbErrorMessage(error, 'So‘rovni yaratib bo‘lmadi'));
  const payoutId = (data as any)?.payout_id;
  if (payoutId) await db.from('payout_requests').update({ phone }).eq('id', payoutId);
  await notifyAdmins('Yangi pul yechish so‘rovi', `${formatSom(amount)} — ${holder}`, '/diyoration/pul-yechish');
  return ok({ payoutId }, 201);
});
