import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireUser } from '@/lib/server/guard';

/** Kitobxon hamyoni: balans, tranzaksiyalar va to'lovlar tarixi. */
export const GET = handle(async (request: Request) => {
  const profile = await requireUser(request);
  const db = createAdminClient();
  const { data: account } = await db
    .from('wallet_accounts')
    .select('id, balance')
    .eq('user_id', profile.id)
    .eq('account_type', 'reader_credit')
    .maybeSingle();

  const [{ data: transactions }, { data: invoices }] = await Promise.all([
    account
      ? db
          .from('wallet_transactions')
          .select('id, amount, transaction_type, description, balance_after, created_at')
          .eq('account_id', account.id)
          .order('created_at', { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [] as any[] }),
    db
      .from('payment_invoices')
      .select('id, amount, status, payment_system, created_at, paid_at')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  return ok({ balance: Number(account?.balance || 0), transactions: transactions || [], invoices: invoices || [] });
});
