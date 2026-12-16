import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin, audit } from '@/lib/server/guard';
import { pageParams, profilesMap } from '@/lib/admin/service';
import { reconcileInvoice } from '@/lib/payments/checkout';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const url = new URL(request.url);
  const { from, to, page, size } = pageParams(url);
  const status = url.searchParams.get('status') || 'all';
  const db = createAdminClient();
  let q = db
    .from('payment_invoices')
    .select('id, user_id, amount, status, payment_system, paid_amount, paid_at, provider_order_id, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);
  if (status !== 'all') q = q.eq('status', status);
  const { data, count } = await q;
  const users = await profilesMap((data || []).map((i: any) => i.user_id));
  return ok({
    items: (data || []).map((i: any) => ({ ...i, user: users.get(i.user_id) || null })),
    total: count || 0,
    page,
    size,
  });
});

/** To'lov holatini checkout.uz'dan qayta tekshiradi (webhook kelmay qolgan holatlar uchun). */
export const POST = handle(async (request: Request) => {
  const admin = await requireAdmin(request);
  const { invoiceId } = await readJson<{ invoiceId: string }>(request);
  if (!invoiceId) return fail('invoiceId kerak');
  const result = await reconcileInvoice(invoiceId);
  await audit(admin.id, 'recheck_invoice', 'payment_invoice', invoiceId, result);
  if (result.error) return fail(result.error);
  return ok(result);
});
