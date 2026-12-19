import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin, audit, dbErrorMessage } from '@/lib/server/guard';
import { notifyUser } from '@/lib/admin/service';
import { listDevices } from '@/lib/server/devices';

export const dynamic = 'force-dynamic';

type Body =
  | { action: 'block'; reason?: string }
  | { action: 'unblock' }
  | { action: 'set_password'; password: string }
  | { action: 'adjust'; direction: 'credit' | 'debit'; amount: number; reason: string }
  | { action: 'message'; title: string; body: string; link?: string }
  | { action: 'revoke_devices'; sessionIds?: string[] };

const ONLINE_MS = 3 * 60_000;

/** Foydalanuvchi haqida to'liq ma'lumot (admin uchun). */
export const GET = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const db = createAdminClient();
  const { data: profile } = await db.from('profiles').select('*').eq('id', id).maybeSingle();
  if (!profile) return fail('Foydalanuvchi topilmadi', 404);
  const since30 = new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10);

  const [authRes, state, wallets, author, presence, devices, deviceRows, reading, library, bookmarks, purchases, invoices, activity, support, works, follows, audit, events] = await Promise.all([
    db.auth.admin.getUserById(id),
    db.from('user_admin_state').select('*').eq('user_id', id).maybeSingle(),
    db.from('wallet_accounts').select('id, account_type, balance').eq('user_id', id),
    db.from('author_profiles').select('status, pen_name, full_name, phone, region, telegram_username, created_at').eq('user_id', id).maybeSingle(),
    db.from('analytics_presence').select('path, device_type, last_seen_at, first_seen_at').eq('user_id', id).order('last_seen_at', { ascending: false }).limit(1),
    listDevices(id),
    db.from('user_device_sessions').select('session_id, ip').eq('user_id', id),
    db.from('reading_progress').select('work_id, chapter_id, percentage, is_completed, last_read_at').eq('user_id', id).order('last_read_at', { ascending: false }).limit(20),
    db.from('library_items').select('work_id', { count: 'exact', head: true }).eq('user_id', id),
    db.from('reading_bookmarks').select('id', { count: 'exact', head: true }).eq('user_id', id),
    db.from('purchases').select('id, work_id, chapter_id, purchase_type, gross_amount, status, created_at').eq('buyer_id', id).order('created_at', { ascending: false }).limit(30),
    db.from('payment_invoices').select('id, amount, paid_amount, status, payment_system, created_at, paid_at').eq('user_id', id).order('created_at', { ascending: false }).limit(30),
    db.from('reading_daily_activity').select('activity_date, active_seconds, pages_read, chapters_completed').eq('user_id', id).gte('activity_date', since30).order('activity_date', { ascending: false }),
    db.from('support_threads').select('id, subject, status, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(5),
    db.from('works').select('id, title, slug, status, is_archived').eq('author_id', id).limit(50),
    db.from('author_follows').select('author_id', { count: 'exact', head: true }).eq('user_id', id),
    db.from('admin_audit_logs').select('id, action, metadata, created_at, admin_id').eq('entity_id', id).order('created_at', { ascending: false }).limit(15),
    db.from('device_session_events').select('action, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(10),
  ]);

  const accountIds = ((wallets.data || []) as any[]).map((w) => w.id);
  const { data: tx } = accountIds.length
    ? await db.from('wallet_transactions').select('id, amount, transaction_type, description, balance_after, created_at').in('account_id', accountIds).order('created_at', { ascending: false }).limit(30)
    : { data: [] };

  const workIds = Array.from(new Set([...((reading.data || []) as any[]).map((r) => r.work_id), ...((purchases.data || []) as any[]).map((p) => p.work_id)].filter(Boolean)));
  const { data: wk } = workIds.length ? await db.from('works').select('id, title, slug, cover_url').in('id', workIds) : { data: [] };
  const wmap = new Map(((wk || []) as any[]).map((w) => [w.id, w]));
  const ipBy = new Map(((deviceRows.data || []) as any[]).map((d) => [d.session_id, d.ip]));
  const bal: Record<string, number> = {};
  for (const w of (wallets.data || []) as any[]) bal[w.account_type] = Number(w.balance) || 0;
  const act = (activity.data || []) as any[];
  const u = (authRes as any)?.data?.user;
  const live = ((presence.data || []) as any[])[0];

  return ok({
    profile,
    auth: u
      ? {
          email: u.email || null,
          phone: u.phone || null,
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at,
          email_confirmed_at: u.email_confirmed_at || null,
          provider: u.app_metadata?.provider || null,
        }
      : null,
    state: state.data || null,
    online: Boolean(live && Date.now() - new Date(live.last_seen_at).getTime() < ONLINE_MS),
    presence: live || null,
    wallet: {
      balance: bal.reader_credit || 0,
      earnings_available: bal.author_earnings_available || 0,
      earnings_reserved: bal.author_earnings_reserved || 0,
    },
    author: author.data || null,
    works: works.data || [],
    devices: devices.map((d) => ({ ...d, ip: ipBy.get(d.id) || null })),
    deviceEvents: events.data || [],
    reading: ((reading.data || []) as any[]).map((r) => ({ ...r, work: wmap.get(r.work_id) || null })),
    counts: {
      library: library.count || 0,
      bookmarks: bookmarks.count || 0,
      following: follows.count || 0,
      purchases: (purchases.data || []).length,
    },
    purchases: ((purchases.data || []) as any[]).map((p) => ({ ...p, work: wmap.get(p.work_id) || null })),
    invoices: invoices.data || [],
    transactions: tx || [],
    activity: {
      days: act.length,
      minutes: Math.round(act.reduce((s, a) => s + (a.active_seconds || 0), 0) / 60),
      pages: act.reduce((s, a) => s + (a.pages_read || 0), 0),
      chapters: act.reduce((s, a) => s + (a.chapters_completed || 0), 0),
      daily: act,
    },
    support: support.data || [],
    audit: audit.data || [],
  });
});

export const POST = handle(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin(request);
  const { id } = await ctx.params;
  const body = await readJson<Body>(request);
  const db = createAdminClient();
  const { data: target } = await db.from('profiles').select('id, username, is_admin').eq('id', id).maybeSingle();
  if (!target) return fail('Foydalanuvchi topilmadi', 404);
  const now = new Date().toISOString();

  switch (body.action) {
    case 'block': {
      if (target.is_admin) return fail('Administratorni bloklab bo‘lmaydi');
      const reason = (body.reason || '').trim().slice(0, 300) || null;
      await db.from('user_admin_state').upsert(
        { user_id: id, is_blocked: true, blocked_at: now, blocked_reason: reason, blocked_by: admin.id, updated_at: now },
        { onConflict: 'user_id' },
      );
      await db.auth.admin.updateUserById(id, { ban_duration: '876000h' } as any);
      await audit(admin.id, 'block_user', 'profile', id, { reason });
      return ok();
    }
    case 'unblock': {
      await db.from('user_admin_state').upsert(
        { user_id: id, is_blocked: false, blocked_at: null, blocked_reason: null, blocked_by: null, updated_at: now },
        { onConflict: 'user_id' },
      );
      await db.auth.admin.updateUserById(id, { ban_duration: 'none' } as any);
      await audit(admin.id, 'unblock_user', 'profile', id);
      return ok();
    }
    case 'set_password': {
      const pw = String(body.password || '');
      if (pw.length < 8) return fail(`Parol kamida 8 ta belgidan iborat bo‘lsin`);
      if (pw.length > 72) return fail('Parol juda uzun');
      const { error } = await db.auth.admin.updateUserById(id, { password: pw });
      if (error) return fail('Parolni o‘zgartirib bo‘lmadi');
      await audit(admin.id, 'set_user_password', 'profile', id);
      return ok();
    }
    case 'adjust': {
      const amount = Math.floor(Number(body.amount));
      const reason = String(body.reason || '').trim();
      if (!Number.isFinite(amount) || amount <= 0) return fail('Summani to‘g‘ri kiriting');
      if (reason.length < 3) return fail('Sababini yozing');
      if (!['credit', 'debit'].includes(body.direction)) return fail('Amal turini tanlang');
      const { data, error } = await db.rpc('admin_adjust_wallet_balance', {
        p_target_user_id: id,
        p_action: body.direction,
        p_amount: amount,
        p_reason: reason,
        p_admin_id: admin.id,
      });
      if (error) return fail(dbErrorMessage(error));
      await notifyUser(
        id,
        'wallet_adjustment',
        body.direction === 'credit' ? 'Balansingiz to‘ldirildi' : 'Balansingizdan yechildi',
        `${amount.toLocaleString('ru-RU')} so‘m. Izoh: ${reason}`,
        '/kabinet',
      );
      return ok({ result: data });
    }
    case 'message': {
      const title = String(body.title || '').trim().slice(0, 120);
      const text = String(body.body || '').trim().slice(0, 1000);
      const link = String(body.link || '').trim();
      if (title.length < 2) return fail('Sarlavhani yozing');
      if (text.length < 2) return fail('Xabar matnini yozing');
      if (link && !/^\/(?!\/)/.test(link)) return fail('Havola sayt ichidagi manzil bo‘lsin, masalan /asarlar');
      await notifyUser(id, 'admin_message', title, text, link || undefined);
      await audit(admin.id, 'message_user', 'profile', id, { title });
      return ok();
    }
    case 'revoke_devices': {
      if (target.is_admin) return fail('Administrator qurilmalarini bu yerdan chiqarib bo‘lmaydi');
      const current = await listDevices(id);
      const wanted = body.sessionIds?.length ? current.filter((d) => body.sessionIds!.includes(d.id)).map((d) => d.id) : current.map((d) => d.id);
      if (!wanted.length) return fail('Faol qurilma topilmadi');
      await db.rpc('revoke_user_sessions', { p_user: id, p_session_ids: wanted });
      await db.from('device_session_events').insert(wanted.map((sid) => ({ user_id: id, action: 'revoked_by_admin', session_id: sid })));
      await audit(admin.id, 'revoke_user_devices', 'profile', id, { count: wanted.length });
      return ok({ revoked: wanted.length });
    }
    default:
      return fail('Noma’lum amal');
  }
});
