import crypto from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/server';
import { createInSiteNotification } from '@/lib/notifications/inSite';

/**
 * checkout.uz API v1 mijozi (server tomonida).
 * Hujjat: https://checkout.uz/api/v1 — Authorization: Bearer <API kalit>.
 *
 * Xavfsizlik: webhook imzosiz keladi, shuning uchun balans HECH QACHON faqat webhook
 * ma'lumotiga ishonib to'ldirilmaydi — har safar /status_payment orqali checkout.uz'dan
 * to'lov holati qayta so'raladi (verifyPaid).
 */

const BASE_URL = (process.env.CHECKOUT_UZ_API_URL || 'https://checkout.uz/api/v1').replace(/\/+$/, '');

export function isCheckoutConfigured(): boolean {
  return Boolean(process.env.CHECKOUT_UZ_API_KEY);
}

function apiKey(): string {
  const key = process.env.CHECKOUT_UZ_API_KEY;
  if (!key) throw new Error('CHECKOUT_UZ_API_KEY o‘rnatilmagan');
  return key;
}

async function call(path: string, body: Record<string, unknown>): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey()}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: 'no-store',
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }
    if (!res.ok) {
      const message = pickString(json, ['message', 'error', 'detail']) || `checkout.uz xatosi (${res.status})`;
      throw new Error(message);
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

/** Javob ichidan (ichma-ich data/result/payment obyektlari ham) birinchi mos maydonni topadi. */
function pick(obj: any, keys: string[], depth = 0): any {
  if (!obj || typeof obj !== 'object' || depth > 3) return undefined;
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
  }
  for (const nested of ['data', 'result', 'payment', 'invoice', 'order']) {
    const found = pick(obj[nested], keys, depth + 1);
    if (found !== undefined) return found;
  }
  return undefined;
}

function pickString(obj: any, keys: string[]): string | null {
  const v = pick(obj, keys);
  return v === undefined ? null : String(v);
}

export type CreatedPayment = { orderId: string; uuid: string | null; paymentUrl: string; raw: any };

/**
 * POST /create_payment — javob: { status: "success", payment: { _id, _uuid, _url, _amount, _status, ... } }
 * (https://checkout.uz/llm.txt)
 */
export async function createCheckoutPayment(params: {
  amount: number;
  description: string;
  returnUrl: string;
  webhookUrl: string;
}): Promise<CreatedPayment> {
  const raw = await call('/create_payment', {
    amount: params.amount,
    description: params.description,
    return_url: params.returnUrl,
    webhook_url: params.webhookUrl,
  });
  const payment = raw?.payment ?? {};
  const orderId = payment._id ?? null;
  const paymentUrl = typeof payment._url === 'string' ? payment._url : null;
  if (orderId === null || orderId === undefined || !paymentUrl) {
    throw new Error('checkout.uz javobida to‘lov havolasi topilmadi');
  }
  return { orderId: String(orderId), uuid: typeof payment._uuid === 'string' ? payment._uuid : null, paymentUrl, raw };
}

export type PaymentVerification = { paid: boolean; amount: number | null; status: string | null; raw: any };

/**
 * POST /status_payment — faqat BITTASI: { id } yoki { uuid }.
 * Javob: { status: "success", data: { id, amount, status: "pending" | "paid", created_at, paid_at } }.
 * Muhim: yuqoridagi "status": "success" so'rov muvaffaqiyatini bildiradi, to'lov holatini emas —
 * to'lov holati faqat data.status dan olinadi.
 */
export async function verifyCheckoutPayment(orderId: string, uuid?: string | null): Promise<PaymentVerification> {
  const body = uuid ? { uuid } : { id: Number(orderId) };
  const raw = await call('/status_payment', body);
  const data = raw?.data ?? {};
  const status = typeof data.status === 'string' ? data.status.toLowerCase() : null;
  const amount = Number(data.amount);
  return {
    paid: status === 'paid',
    amount: Number.isFinite(amount) && amount > 0 ? Math.round(amount) : null,
    status,
    raw,
  };
}

export type PaymentMethod = { key: string; name: string; logo: string | null };

/** POST /get_payment_methods — javob: { status: "success", data: [{ key, name, logo_light, logo_dark }] } */
export async function getCheckoutPaymentMethods(): Promise<PaymentMethod[]> {
  const raw = await call('/get_payment_methods', {});
  const list: any[] = Array.isArray(raw?.data) ? raw.data : [];
  return list
    .map((m: any) => ({
      key: String(m?.key ?? '').toLowerCase(),
      name: String(m?.name ?? ''),
      logo: typeof m?.logo_light === 'string' ? m.logo_light : null,
    }))
    .filter((m) => m.key && m.name);
}

/** Webhook URL ga qo'shiladigan tekshiruv tokeni (qo'shimcha himoya). */
export function invoiceToken(invoiceId: string): string {
  const secret = process.env.CHECKOUT_UZ_WEBHOOK_SECRET || process.env.CHECKOUT_UZ_API_KEY || 'manbora';
  return crypto.createHmac('sha256', secret).update(invoiceId).digest('hex').slice(0, 32);
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://manbora.uz').replace(/\/+$/, '');
}

/**
 * Invoysni checkout.uz orqali tekshiradi va to'langan bo'lsa balansni bir marta to'ldiradi.
 * Webhook, natija sahifasi va admin "qayta tekshirish" tugmasi shu funksiyani chaqiradi.
 */
export async function reconcileInvoice(
  invoiceId: string,
  paymentSystem?: string | null,
): Promise<{ status: string; credited: boolean; error?: string }> {
  const db = createAdminClient();
  const { data: inv } = await db.from('payment_invoices').select('*').eq('id', invoiceId).maybeSingle();
  if (!inv) return { status: 'not_found', credited: false, error: 'Invoys topilmadi' };
  if (inv.status === 'paid') return { status: 'paid', credited: false };
  if (!inv.provider_order_id) return { status: inv.status, credited: false };

  let verification: PaymentVerification;
  try {
    verification = await verifyCheckoutPayment(inv.provider_order_id, inv.provider_uuid);
  } catch (err: any) {
    return { status: inv.status, credited: false, error: err?.message || 'Holatni tekshirib bo‘lmadi' };
  }

  if (!verification.paid) {
    const st = verification.status || '';
    if (['cancelled', 'canceled', 'failed', 'expired', 'rejected'].includes(st)) {
      const mapped = st === 'expired' ? 'expired' : st.startsWith('cancel') ? 'cancelled' : 'failed';
      await db.from('payment_invoices').update({ status: mapped, updated_at: new Date().toISOString() }).eq('id', inv.id).eq('status', 'pending');
      return { status: mapped, credited: false };
    }
    return { status: 'pending', credited: false };
  }

  // Summa checkout.uz'dan kelmasa, taxmin qilmaymiz — balans to'ldirilmaydi.
  if (verification.amount === null) return { status: inv.status, credited: false, error: 'checkout.uz to‘lov summasini qaytarmadi' };
  const paidAmount = verification.amount;
  const { data, error } = await db.rpc('credit_payment_invoice', {
    p_invoice_id: inv.id,
    p_paid_amount: paidAmount,
    p_payment_system: paymentSystem ?? null,
    p_raw: verification.raw ?? {},
  });
  if (error) return { status: inv.status, credited: false, error: error.message };

  const result = data as any;
  if (result?.success && !result?.already_paid) {
    await createInSiteNotification({
      userId: inv.user_id,
      type: 'topup_success',
      title: 'Hisobingiz to‘ldirildi',
      body: `${Number(inv.amount).toLocaleString('ru-RU')} so‘m balansingizga qo‘shildi.`,
      linkUrl: '/kabinet?tab=wallet',
      sourceType: 'payment_invoice',
      sourceId: inv.id,
    });
    return { status: 'paid', credited: true };
  }
  return { status: 'paid', credited: false };
}
