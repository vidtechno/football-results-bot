import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin, audit } from '@/lib/server/guard';

export const dynamic = 'force-dynamic';

type Segment = 'all' | 'active30' | 'readers' | 'buyers' | 'writers' | 'inactive30';
const SEGMENTS: Segment[] = ['all', 'active30', 'readers', 'buyers', 'writers', 'inactive30'];

async function audienceIds(db: ReturnType<typeof createAdminClient>, segment: Segment): Promise<string[]> {
  const day30 = new Date(Date.now() - 30 * 86400_000).toISOString();
  const all = async () => ((await db.from('profiles').select('id').limit(100000)).data || []).map((r: any) => r.id as string);
  switch (segment) {
    case 'active30':
      return ((await db.from('user_admin_state').select('user_id').gte('last_seen_at', day30).limit(100000)).data || []).map((r: any) => r.user_id);
    case 'inactive30': {
      const active = new Set(((await db.from('user_admin_state').select('user_id').gte('last_seen_at', day30).limit(100000)).data || []).map((r: any) => r.user_id));
      return (await all()).filter((id) => !active.has(id));
    }
    case 'readers':
      return Array.from(new Set(((await db.from('reading_progress').select('user_id').limit(100000)).data || []).map((r: any) => r.user_id)));
    case 'buyers':
      return Array.from(new Set(((await db.from('payment_invoices').select('user_id').eq('status', 'paid').limit(100000)).data || []).map((r: any) => r.user_id)));
    case 'writers':
      return ((await db.from('author_profiles').select('user_id').eq('status', 'approved').limit(100000)).data || []).map((r: any) => r.user_id);
    default:
      return all();
  }
}

/** Auditoriya hajmi (yuborishdan oldin ko'rsatish uchun). */
export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const db = createAdminClient();
  const counts: Record<string, number> = {};
  for (const s of SEGMENTS) counts[s] = (await audienceIds(db, s)).length;
  const { data: history } = await db
    .from('admin_audit_logs')
    .select('id, metadata, created_at')
    .eq('action', 'broadcast')
    .order('created_at', { ascending: false })
    .limit(15);
  return ok({ counts, history: history || [] });
});

export const POST = handle(async (request: Request) => {
  const admin = await requireAdmin(request);
  const body = await readJson<{ segment: Segment; title: string; body: string; link?: string }>(request);
  const segment = SEGMENTS.includes(body.segment) ? body.segment : null;
  const title = String(body.title || '').trim().slice(0, 120);
  const text = String(body.body || '').trim().slice(0, 1000);
  const link = String(body.link || '').trim();
  if (!segment) return fail('Kimga yuborishni tanlang');
  if (title.length < 2) return fail('Sarlavhani yozing');
  if (text.length < 2) return fail('Xabar matnini yozing');
  if (link && !/^\/(?!\/)/.test(link)) return fail('Havola sayt ichidagi manzil bo‘lsin, masalan /asarlar');

  const db = createAdminClient();
  const ids = await audienceIds(db, segment);
  if (!ids.length) return fail('Bu guruhda foydalanuvchi yo‘q');
  const sourceId = `broadcast:${Date.now()}`;
  let sent = 0;
  for (let i = 0; i < ids.length; i += 500) {
    const chunk = ids.slice(i, i + 500).map((uid) => ({
      user_id: uid,
      type: 'announcement',
      title,
      body: text,
      link_url: link || null,
      data: {},
      is_read: false,
      source_type: 'broadcast',
      source_id: sourceId,
    }));
    const { error } = await db.from('in_site_notifications').insert(chunk);
    if (error) return fail(`Yuborishda xato (${sent} ta yuborildi): ${error.message}`);
    sent += chunk.length;
  }
  await audit(admin.id, 'broadcast', 'notification', sourceId, { segment, title, body: text, link: link || null, sent });
  return ok({ sent });
});
