import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, requireAdmin } from '@/lib/server/guard';
import { profilesMap } from '@/lib/admin/service';

export const dynamic = 'force-dynamic';

/** Onlayn hisoblanadigan oyna: ping har 60 soniyada, kechikish uchun zaxira bilan. */
const ONLINE_WINDOW_MS = 3 * 60_000;
const TZ_OFFSET_MS = 5 * 3600_000; // Toshkent

function tashkentDayStartIso(): string {
  const local = new Date(Date.now() + TZ_OFFSET_MS);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - TZ_OFFSET_MS).toISOString();
}

function pageLabel(path: string, titles: Map<string, string>): string {
  if (path === '/' || !path) return 'Bosh sahifa';
  const m = path.match(/^\/asarlar\/([^/?#]+)(\/[^?#]+)?/);
  if (m) {
    const t = titles.get(decodeURIComponent(m[1]));
    if (t) return m[2] ? `${t} — o‘qiyapti` : t;
  }
  const fixed: Record<string, string> = {
    '/asarlar': 'Kitoblar katalogi',
    '/janrlar': 'Janrlar',
    '/mualliflar': 'Mualliflar',
    '/kutubxona': 'Kutubxona',
    '/kabinet': 'Kabinet',
    '/qidiruv': 'Qidiruv',
    '/kirish': 'Kirish sahifasi',
    '/royxatdan-otish': 'Ro‘yxatdan o‘tish',
    '/yordam': 'Yordam',
    '/diyoration': 'Admin panel',
    '/muallif': 'Yozuvchi studiyasi',
  };
  return fixed[path] || path;
}

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const db = createAdminClient();
  const now = Date.now();
  const onlineSince = new Date(now - ONLINE_WINDOW_MS).toISOString();
  const last30 = new Date(now - 30 * 60_000).toISOString();
  const today = tashkentDayStartIso();

  const [online, recent, todaySessions] = await Promise.all([
    db
      .from('analytics_presence')
      .select('session_id, user_id, path, device_type, referrer_host, first_seen_at, last_seen_at')
      .gte('last_seen_at', onlineSince)
      .order('last_seen_at', { ascending: false })
      .limit(2000),
    db.from('analytics_presence').select('session_id', { count: 'exact', head: true }).gte('last_seen_at', last30),
    db.from('analytics_presence').select('session_id, user_id').gte('last_seen_at', today).limit(50000),
  ]);

  const rows = (online.data || []) as any[];
  const slugs = Array.from(new Set(rows.map((r) => r.path?.match(/^\/asarlar\/([^/?#]+)/)?.[1]).filter(Boolean).map((s) => decodeURIComponent(s as string))));
  const { data: works } = slugs.length ? await db.from('works').select('slug, title').in('slug', slugs) : { data: [] };
  const titles = new Map(((works || []) as any[]).map((w) => [w.slug, w.title]));

  const userIds = Array.from(new Set(rows.map((r) => r.user_id).filter(Boolean)));
  const profiles = await profilesMap(userIds);

  const devices: Record<string, number> = { mobile: 0, tablet: 0, desktop: 0 };
  const pages = new Map<string, { path: string; label: string; count: number }>();
  const referrers = new Map<string, number>();
  for (const r of rows) {
    devices[r.device_type || 'desktop'] = (devices[r.device_type || 'desktop'] || 0) + 1;
    const label = pageLabel(r.path, titles);
    const p = pages.get(label) || { path: r.path, label, count: 0 };
    p.count += 1;
    pages.set(label, p);
    if (r.referrer_host && !/manbora\.uz$/i.test(r.referrer_host)) referrers.set(r.referrer_host, (referrers.get(r.referrer_host) || 0) + 1);
  }

  // Bitta foydalanuvchi bir nechta tabda bo'lsa — eng so'nggisini ko'rsatamiz
  const seenUsers = new Set<string>();
  const users = rows
    .filter((r) => r.user_id && !seenUsers.has(r.user_id) && seenUsers.add(r.user_id))
    .map((r) => ({
      id: r.user_id,
      profile: profiles.get(r.user_id) || null,
      path: r.path,
      page: pageLabel(r.path, titles),
      device: r.device_type || 'desktop',
      since: r.first_seen_at,
      last: r.last_seen_at,
    }));

  const todayRows = (todaySessions.data || []) as any[];
  const guestsOnline = rows.filter((r) => !r.user_id).length;

  return ok({
    online: users.length + guestsOnline,
    registered: users.length,
    guests: guestsOnline,
    last30: recent.count || 0,
    todayVisitors: todayRows.length,
    todayRegistered: new Set(todayRows.map((r) => r.user_id).filter(Boolean)).size,
    devices,
    pages: Array.from(pages.values()).sort((a, b) => b.count - a.count).slice(0, 10),
    referrers: Array.from(referrers.entries()).map(([host, count]) => ({ host, count })).sort((a, b) => b.count - a.count).slice(0, 8),
    users,
    windowMinutes: ONLINE_WINDOW_MS / 60_000,
    at: new Date(now).toISOString(),
  });
});
