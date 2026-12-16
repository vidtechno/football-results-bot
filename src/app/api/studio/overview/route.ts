import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireUser, getPlatformSettings } from '@/lib/server/guard';

export const dynamic = 'force-dynamic';

/** Studiya bosh sahifasi uchun hamma narsa bitta so‘rovda. */
export const GET = handle(async (request: Request) => {
  const profile = await requireUser(request);
  const db = createAdminClient();
  const { data: author } = await db
    .from('author_profiles')
    .select('status, rejection_reason, full_name, created_at, reviewed_at')
    .eq('user_id', profile.id)
    .maybeSingle();

  if (!author || author.status !== 'approved') {
    return ok({ author: author || null, works: [], stats: null, payouts: [], earnings: [] });
  }

  const [worksRes, statsRes, payoutsRes, accountsRes, settings] = await Promise.all([
    db
      .from('works')
      .select('id, title, slug, cover_url, status, is_archived, access_type, full_work_price, first_chapter_free, completion_status, rejection_reason, sales_count, view_count, average_rating, rating_count, updated_at, published_at, chapters(id, status)')
      .eq('author_id', profile.id)
      .order('updated_at', { ascending: false }),
    db.rpc('author_sales_stats', { p_author_id: profile.id }),
    db
      .from('payout_requests')
      .select('id, requested_amount, masked_card, full_legal_name, phone, status, author_note, admin_note, created_at, reviewed_at, paid_at')
      .eq('author_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(50),
    db.from('wallet_accounts').select('id, account_type').eq('user_id', profile.id).in('account_type', ['author_earnings_available', 'author_earnings_reserved']),
    getPlatformSettings(),
  ]);

  const workIds = (worksRes.data || []).map((w) => w.id);
  const [{ data: workRevs }, { data: chapterRevs }] = await Promise.all([
    workIds.length
      ? db.from('work_revisions').select('work_id, status, rejection_reason, updated_at').in('work_id', workIds).order('updated_at', { ascending: false })
      : Promise.resolve({ data: [] as any[] }),
    workIds.length
      ? db.from('chapter_revisions').select('work_id, status').in('work_id', workIds).eq('status', 'pending_review')
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const works = (worksRes.data || []).map((w: any) => {
    const chapters = (w.chapters || []) as Array<{ status: string }>;
    const latestRev = (workRevs || []).find((r: any) => r.work_id === w.id);
    return {
      ...w,
      chapters: undefined,
      chapter_counts: {
        total: chapters.length,
        published: chapters.filter((c) => c.status === 'published').length,
        draft: chapters.filter((c) => c.status === 'draft').length,
        pending: chapters.filter((c) => c.status === 'pending_review').length,
        rejected: chapters.filter((c) => c.status === 'rejected').length,
      },
      revision: latestRev && latestRev.status !== 'approved' ? latestRev : null,
      pending_chapter_edits: (chapterRevs || []).filter((r: any) => r.work_id === w.id).length,
    };
  });

  const accountIds = (accountsRes.data || []).map((a) => a.id);
  const { data: earnings } = accountIds.length
    ? await db
        .from('wallet_transactions')
        .select('id, amount, transaction_type, description, created_at')
        .in('account_id', accountIds)
        .order('created_at', { ascending: false })
        .limit(100)
    : { data: [] as any[] };

  return ok({
    author,
    works,
    stats: statsRes.data || null,
    payouts: payoutsRes.data || [],
    earnings: earnings || [],
    settings: { minimumPayout: settings.minimumPayout, commissionPercent: settings.commissionPercent },
  });
});
