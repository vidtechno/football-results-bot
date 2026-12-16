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
  const methods = isCheckoutConfigured() ? await cachedMethods() : [];
  return NextResponse.json({ success: true, methods });
}
