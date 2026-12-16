import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireUser, getPlatformSettings } from '@/lib/server/guard';
import { createCheckoutPayment, invoiceToken, isCheckoutConfigured, siteUrl } from '@/lib/payments/checkout';

/** Hisob to'ldirish: invoys yaratadi va checkout.uz to'lov sahifasi havolasini qaytaradi. */
export const POST = handle(async (request: Request) => {
  const profile = await requireUser(request);
  if (!isCheckoutConfigured()) return fail('To‘lov tizimi vaqtincha sozlanmagan. Yordam bo‘limiga yozing', 503);

  const body = await readJson<{ amount?: number; returnTo?: string }>(request);
  const settings = await getPlatformSettings();
  const amount = Math.round(Number(body.amount || 0));
  if (!Number.isFinite(amount) || amount < settings.topupMin) {
    return fail(`Eng kam to‘ldirish summasi ${settings.topupMin.toLocaleString('ru-RU')} so‘m`);
  }
  if (amount > settings.topupMax) {
    return fail(`Eng ko‘p to‘ldirish summasi ${settings.topupMax.toLocaleString('ru-RU')} so‘m`);
  }

  const db = createAdminClient();

  // Suiiste'mollikdan himoya: 10 daqiqada 6 tadan ortiq invoys yaratilmaydi.
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count } = await db
    .from('payment_invoices')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', profile.id)
    .gte('created_at', since);
  if ((count || 0) >= 6) return fail('Juda ko‘p urinish. Bir necha daqiqadan keyin qayta urinib ko‘ring', 429);

  const { data: invoice, error } = await db
    .from('payment_invoices')
    .insert({ user_id: profile.id, amount, status: 'pending' })
    .select('id')
    .single();
  if (error || !invoice) return fail('To‘lovni yaratib bo‘lmadi');

  const returnTo = typeof body.returnTo === 'string' && body.returnTo.startsWith('/') && !body.returnTo.startsWith('//') ? body.returnTo : '';
  const returnUrl = `${siteUrl()}/hisob/natija?invoice=${invoice.id}${returnTo ? `&next=${encodeURIComponent(returnTo)}` : ''}`;
  const webhookUrl = `${siteUrl()}/api/payments/webhook?invoice=${invoice.id}&token=${invoiceToken(invoice.id)}`;

  try {
    const created = await createCheckoutPayment({
      amount,
      description: `Manbora hisobini to‘ldirish (@${profile.username})`,
      returnUrl,
      webhookUrl,
    });
    await db
      .from('payment_invoices')
      .update({
        provider_order_id: created.orderId,
        provider_uuid: created.uuid,
        payment_url: created.paymentUrl,
        raw: { create: created.raw },
        updated_at: new Date().toISOString(),
      })
      .eq('id', invoice.id);
    return ok({ invoiceId: invoice.id, paymentUrl: created.paymentUrl });
  } catch (err: any) {
    await db
      .from('payment_invoices')
      .update({ status: 'failed', raw: { create_error: String(err?.message || err) }, updated_at: new Date().toISOString() })
      .eq('id', invoice.id);
    console.error('[checkout.uz create_payment]', err?.message || err);
    return fail('To‘lov tizimiga ulanib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring', 502);
  }
});
