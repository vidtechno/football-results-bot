import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, requireUser } from '@/lib/server/guard';
import { reconcileInvoice } from '@/lib/payments/checkout';

/** Natija sahifasi uchun: invoys holatini qaytaradi, kerak bo'lsa checkout.uz'dan qayta tekshiradi. */
export const GET = handle(async (request: Request) => {
  const profile = await requireUser(request);
  const id = new URL(request.url).searchParams.get('invoice') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('Invoys noto‘g‘ri');

  const db = createAdminClient();
  const { data: inv } = await db.from('payment_invoices').select('id, user_id, status, amount').eq('id', id).maybeSingle();
  if (!inv || inv.user_id !== profile.id) return fail('Invoys topilmadi', 404);

  let status = inv.status;
  if (status === 'pending') {
    const res = await reconcileInvoice(inv.id);
    status = res.status === 'not_found' ? status : res.status;
  }
  const { data: wallet } = await db
    .from('wallet_accounts')
    .select('balance')
    .eq('user_id', profile.id)
    .eq('account_type', 'reader_credit')
    .maybeSingle();
  return ok({ status, amount: inv.amount, balance: Number(wallet?.balance || 0) });
});
