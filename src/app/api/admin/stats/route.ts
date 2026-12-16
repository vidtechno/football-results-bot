import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireAdmin } from '@/lib/server/guard';

export const dynamic = 'force-dynamic';

const TZ_OFFSET_MS = 5 * 3600_000; // Asia/Tashkent (UTC+5, yozgi vaqt yo'q)

/** Toshkent vaqti bo'yicha bugungi kun boshlanishi (UTC ISO). */
function tashkentDayStart(daysAgo = 0): Date {
  const local = new Date(Date.now() + TZ_OFFSET_MS);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - TZ_OFFSET_MS - daysAgo * 86400_000);
}
const dayKey = (iso: string) => new Date(new Date(iso).getTime() + TZ_OFFSET_MS).toISOString().slice(0, 10);

const WORK_FIELDS = 'id, title, slug, cover_url, author_id, access_type, full_work_price, view_count, unique_readers_count, sales_count, average_rating, rating_count, published_at';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const db = createAdminClient();
  const head = { count: 'exact' as const, head: true };
  const today = tashkentDayStart(0).toISOString();
  const week = tashkentDayStart(6).toISOString();
  const month = tashkentDayStart(29).toISOString();
  const now = Date.now();
  const day1 = new Date(now - 86400_000).toISOString();
  const day7 = new Date(now - 7 * 86400_000).toISOString();
  const day30 = new Date(now - 30 * 86400_000).toISOString();

  const published = () => db.from('works').select(WORK_FIELDS).eq('status', 'published').eq('is_archived', false);

  const [
    usersTotal, usersToday, usersWeek, usersMonth,
    writersApproved, writersPending,
    active1, active7, active30,
    worksPublished, worksFree, worksPending, worksArchived, worksNewMonth,
    chaptersPublished, reviewsTotal, reviewsMonth,
    purchasesTotal, purchasesToday, purchasesWeek, purchasesMonth,
    readersWeek,
    signupRows, purchaseRows, buyerRows,
    topRead, topViewed, topSold, topRated, newest,
    supportOpen,
  ] = await Promise.all([
    db.from('profiles').select('id', head),
    db.from('profiles').select('id', head).gte('created_at', today),
    db.from('profiles').select('id', head).gte('created_at', week),
    db.from('profiles').select('id', head).gte('created_at', month),
    db.from('author_profiles').select('user_id', head).eq('status', 'approved'),
    db.from('author_profiles').select('user_id', head).eq('status', 'pending'),
    db.from('user_admin_state').select('user_id', head).gte('last_seen_at', day1),
    db.from('user_admin_state').select('user_id', head).gte('last_seen_at', day7),
    db.from('user_admin_state').select('user_id', head).gte('last_seen_at', day30),
    db.from('works').select('id', head).eq('status', 'published').eq('is_archived', false),
    db.from('works').select('id', head).eq('status', 'published').eq('is_archived', false).eq('access_type', 'free'),
    db.from('works').select('id', head).eq('status', 'pending_review'),
    db.from('works').select('id', head).eq('is_archived', true),
    db.from('works').select('id', head).eq('status', 'published').gte('published_at', month),
    db.from('chapters').select('id', head).eq('status', 'published'),
    db.from('work_reviews').select('id', head).eq('is_hidden', false),
    db.from('work_reviews').select('id', head).eq('is_hidden', false).gte('created_at', month),
    db.from('purchases').select('id', head).eq('status', 'active'),
    db.from('purchases').select('id', head).eq('status', 'active').gte('created_at', today),
    db.from('purchases').select('id', head).eq('status', 'active').gte('created_at', week),
    db.from('purchases').select('id', head).eq('status', 'active').gte('created_at', month),
    db.from('reading_progress').select('user_id').gte('last_read_at', day7).limit(50000),
    db.from('profiles').select('created_at').gte('created_at', month).limit(50000),
    db.from('purchases').select('created_at').eq('status', 'active').gte('created_at', month).limit(50000),
    db.from('purchases').select('buyer_id').eq('status', 'active').limit(50000),
    published().order('unique_readers_count', { ascending: false }).limit(10),
    published().order('view_count', { ascending: false }).limit(10),
    published().order('sales_count', { ascending: false }).gt('sales_count', 0).limit(10),
    published().gt('rating_count', 0).order('average_rating', { ascending: false }).order('rating_count', { ascending: false }).limit(10),
    published().order('published_at', { ascending: false }).limit(5),
    db.from('support_threads').select('id', head).neq('status', 'closed'),
  ]);

  // Kunlik grafik: oxirgi 30 kun ro'yxatdan o'tish va sotuvlar
  const daily: Array<{ day: string; signups: number; purchases: number }> = [];
  const idx = new Map<string, number>();
  for (let i = 29; i >= 0; i--) {
    const key = dayKey(tashkentDayStart(i).toISOString());
    idx.set(key, daily.length);
    daily.push({ day: key, signups: 0, purchases: 0 });
  }
  for (const r of (signupRows.data || []) as any[]) {
    const i = idx.get(dayKey(r.created_at));
    if (i !== undefined) daily[i].signups++;
  }
  for (const r of (purchaseRows.data || []) as any[]) {
    const i = idx.get(dayKey(r.created_at));
    if (i !== undefined) daily[i].purchases++;
  }

  // Muallif ismlari
  const allWorks = [topRead, topViewed, topSold, topRated, newest].flatMap((r) => (r.data || []) as any[]);
  const authorIds = Array.from(new Set(allWorks.map((w) => w.author_id)));
  const { data: authors } = authorIds.length
    ? await db.from('author_profiles').select('user_id, pen_name').in('user_id', authorIds)
    : { data: [] as any[] };
  const am = new Map((authors || []).map((a: any) => [a.user_id, a.pen_name]));
  const withAuthor = (rows: any) => ((rows.data || []) as any[]).map((w) => ({ ...w, author_name: am.get(w.author_id) || '—' }));

  const c = (r: { count: number | null }) => r.count || 0;
  return ok({
    users: {
      total: c(usersTotal),
      today: c(usersToday),
      week: c(usersWeek),
      month: c(usersMonth),
      writers: c(writersApproved),
      writersPending: c(writersPending),
      active1: c(active1),
      active7: c(active7),
      active30: c(active30),
      readersWeek: new Set(((readersWeek.data || []) as any[]).map((r) => r.user_id)).size,
      buyers: new Set(((buyerRows.data || []) as any[]).map((r) => r.buyer_id)).size,
    },
    works: {
      published: c(worksPublished),
      free: c(worksFree),
      paid: c(worksPublished) - c(worksFree),
      pending: c(worksPending),
      archived: c(worksArchived),
      newMonth: c(worksNewMonth),
      chapters: c(chaptersPublished),
      reviews: c(reviewsTotal),
      reviewsMonth: c(reviewsMonth),
    },
    sales: { total: c(purchasesTotal), today: c(purchasesToday), week: c(purchasesWeek), month: c(purchasesMonth) },
    supportOpen: c(supportOpen),
    daily,
    top: {
      read: withAuthor(topRead),
      viewed: withAuthor(topViewed),
      sold: withAuthor(topSold),
      rated: withAuthor(topRated),
      newest: withAuthor(newest),
    },
  });
});
