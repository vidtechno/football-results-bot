import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireAdmin } from '@/lib/server/guard';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const db = createAdminClient();
  const head = { count: 'exact' as const, head: true };
  const [writers, works, chapters, wrev, crev, payouts, support, users, finance, recentInvoices] = await Promise.all([
    db.from('author_profiles').select('user_id', head).eq('status', 'pending'),
    db.from('works').select('id', head).eq('status', 'pending_review'),
    db.from('chapters').select('id, work:works!inner(status)', head).eq('status', 'pending_review').eq('work.status', 'published'),
    db.from('work_revisions').select('id', head).eq('status', 'pending_review'),
    db.from('chapter_revisions').select('id', head).eq('status', 'pending_review'),
    db.from('payout_requests').select('id', head).in('status', ['pending', 'under_review', 'approved']),
    db.from('support_threads').select('id', head).eq('admin_unread', true).neq('status', 'closed'),
    db.from('profiles').select('id', head),
    db.rpc('admin_finance_summary', { p_days: 30 }),
    db
      .from('payment_invoices')
      .select('id, user_id, amount, status, payment_system, created_at, paid_at')
      .order('created_at', { ascending: false })
      .limit(6),
  ]);
  return ok({
    counts: {
      writers: writers.count || 0,
      moderation: (works.count || 0) + (chapters.count || 0) + (wrev.count || 0) + (crev.count || 0),
      payouts: payouts.count || 0,
      support: support.count || 0,
      users: users.count || 0,
    },
    finance: finance.data || null,
    recentInvoices: recentInvoices.data || [],
  });
});
