import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { reconcileInvoice } from '@/lib/payments/checkout';

/**
 * checkout.uz webhook (event: payment_confirmed).
 * Ma'lumotga to'g'ridan-to'g'ri ishonilmaydi: invoys topiladi va holati checkout.uz'dan qayta so'raladi.
 * Har doim 200 qaytariladi (checkout.uz qayta yubormaydi), xatolar log qilinadi.
 */
export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const body: any = await request.json().catch(() => ({}));
    const orderId = body?.data?.order_id ?? body?.order_id ?? null;
    const db = createAdminClient();

    let invoiceId: string | null = null;
    if (orderId !== null && orderId !== undefined) {
      const { data } = await db.from('payment_invoices').select('id').eq('provider_order_id', String(orderId)).maybeSingle();
      invoiceId = data?.id || null;
    }
    if (!invoiceId) {
      const q = url.searchParams.get('invoice');
      if (q && /^[0-9a-f-]{36}$/i.test(q)) invoiceId = q;
    }
    if (!invoiceId) {
      console.warn('[checkout.uz webhook] invoys topilmadi', { orderId });
      return NextResponse.json({ ok: true });
    }

    await db
      .from('payment_invoices')
      .update({ raw: { webhook: body }, updated_at: new Date().toISOString() })
      .eq('id', invoiceId)
      .eq('status', 'pending');

    const paymentSystem = typeof body?.payment_system === 'string' ? body.payment_system.slice(0, 32) : null;
    const result = await reconcileInvoice(invoiceId, paymentSystem);
    if (result.error) console.warn('[checkout.uz webhook]', invoiceId, result.error);
    return NextResponse.json({ ok: true, status: result.status });
  } catch (err: any) {
    console.error('[checkout.uz webhook] xatolik', err?.message || err);
    return NextResponse.json({ ok: true });
  }
}
