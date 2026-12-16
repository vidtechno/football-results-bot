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
    redirect_url: params.returnUrl,
    success_url: params.returnUrl,
    webhook_url: params.webhookUrl,
  });
  const orderId = pickString(raw, ['_id', 'id', 'order_id', 'invoice_id']);
  const paymentUrl = pickString(raw, ['url', 'payment_url', 'pay_url', 'link', 'payment_link', 'checkout_url', 'redirect_url']);
  if (!orderId || !paymentUrl) {
    throw new Error('checkout.uz javobida to‘lov havolasi topilmadi');
  }
  return { orderId, uuid: pickString(raw, ['uuid', 'payment_uuid']), paymentUrl, raw };
}

const PAID_STATUSES = new Set(['paid', 'success', 'succeeded', 'confirmed', 'completed', 'performed', 'done', '2']);

export type PaymentVerification = { paid: boolean; amount: number | null; paymentSystem: string | null; status: string | null; raw: any };

export async function verifyCheckoutPayment(orderId: string, uuid?: string | null): Promise<PaymentVerification> {
  const body: Record<string, unknown> = { id: isNaN(Number(orderId)) ? orderId : Number(orderId) };
  if (uuid) body.uuid = uuid;
  const raw = await call('/status_payment', body);
  const status = pickString(raw, ['status', 'state', 'payment_status']);
  const isPaidFlag = pick(raw, ['is_paid', 'paid']);
  const paid = isPaidFlag === true || (status ? PAID_STATUSES.has(status.toLowerCase()) : false);
  const amountRaw = pick(raw, ['amount', 'sum', 'total']);
  const amount = amountRaw === undefined ? null : Math.round(Number(amountRaw));
  return {
    paid,
    amount: Number.isFinite(amount as number) ? amount : null,
    paymentSystem: pickString(raw, ['payment_system', 'system', 'provider', 'method']),
    status,
    raw,
  };
}

export type PaymentMethod = { key: string; name: string; logo: string | null };

export async function getCheckoutPaymentMethods(): Promise<PaymentMethod[]> {
  const raw = await call('/get_payment_methods', {});
  const list: any[] = Array.isArray(raw) ? raw : pick(raw, ['methods', 'payment_methods', 'items', 'list', 'data']) || [];
  if (!Array.isArray(list)) return [];
  return list
    .map((m: any) => ({
      key: String(m?.key ?? m?.code ?? m?.slug ?? m?.name ?? '').toLowerCase(),
      name: String(m?.name ?? m?.title ?? m?.key ?? ''),
      logo: typeof (m?.logo ?? m?.logo_url ?? m?.icon ?? m?.image) === 'string' ? (m.logo ?? m.logo_url ?? m.icon ?? m.image) : null,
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
export async function reconcileInvoice(invoiceId: string): Promise<{ status: string; credited: boolean; error?: string }> {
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
    const st = (verification.status || '').toLowerCase();
    if (['cancelled', 'canceled', 'failed', 'expired', 'rejected'].includes(st)) {
      const mapped = st === 'expired' ? 'expired' : st.startsWith('cancel') ? 'cancelled' : 'failed';
      await db.from('payment_invoices').update({ status: mapped, updated_at: new Date().toISOString() }).eq('id', inv.id).eq('status', 'pending');
      return { status: mapped, credited: false };
    }
    return { status: 'pending', credited: false };
  }

  const paidAmount = verification.amount ?? Number(inv.amount);
  const { data, error } = await db.rpc('credit_payment_invoice', {
    p_invoice_id: inv.id,
    p_paid_amount: paidAmount,
    p_payment_system: verification.paymentSystem,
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
