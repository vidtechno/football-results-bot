import { NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { getCheckoutPaymentMethods, isCheckoutConfigured } from '@/lib/payments/checkout';

const cachedMethods = unstable_cache(
  async () => {
    try {
      return await getCheckoutPaymentMethods();
    } catch {
      return [];
    }
  },
  ['checkout-payment-methods'],
  { revalidate: 3600 },
);

/** Kassada yoqilgan to'lov tizimlari (rasmiy logotiplari bilan) — checkout.uz'dan. */
export async function GET() {
  // Visa/Mastercard qabul qilinmaydi — ro'yxatdan chiqarib tashlaymiz.
  const methods = (isCheckoutConfigured() ? await cachedMethods() : []).filter(
    (m: any) => !['via_card', 'vmcard'].includes(String(m?.key || '').toLowerCase()) && !/visa|mastercard/i.test(String(m?.name || '')),
  );
  return NextResponse.json({ success: true, methods });
}
