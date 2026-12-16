import { createAdminClient } from '@/lib/supabase/server';
import { createInSiteNotification } from '@/lib/notifications/inSite';

/** Foydalanuvchiga bitta bildirishnoma (har doim xavfsiz, xato tashlamaydi). */
export async function notifyUser(userId: string, type: string, title: string, body: string, linkUrl?: string) {
  await createInSiteNotification({
    userId,
    type,
    title,
    body,
    linkUrl,
    sourceType: type,
    sourceId: `${type}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
  });
}

export function pageParams(url: URL, defSize = 20) {
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
  const size = Math.min(100, Math.max(5, Number(url.searchParams.get('size')) || defSize));
  return { page, size, from: (page - 1) * size, to: page * size - 1 };
}

export async function profilesMap(ids: string[]) {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!unique.length) return new Map<string, any>();
  const { data } = await createAdminClient()
    .from('profiles')
    .select('id, display_name, username, avatar_url')
    .in('id', unique);
  return new Map((data || []).map((p: any) => [p.id, p]));
}

/** ilike uchun xavfsiz qidiruv matni. */
export function likeTerm(q: string | null): string | null {
  const t = (q || '').trim().replace(/[%_,()]/g, ' ').trim();
  return t ? `%${t}%` : null;
}
