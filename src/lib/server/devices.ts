import { createAdminClient } from '@/lib/supabase/server';
import { sessionIdFromToken } from '@/lib/server/sessionToken';

export { sessionIdFromToken };

/**
 * Qurilma cheklovi: bitta akkauntga bir vaqtda ko'pi bilan MAX_DEVICES ta faol qurilma (sessiya).
 * Har bir kirish (Supabase sessiyasi) faqat saytning o'z kirish/ro'yxatdan o'tish API'si orqali
 * user_device_sessions jadvaliga yoziladi. Ro'yxatda yo'q sessiya (masalan, Supabase'ga to'g'ridan-to'g'ri
 * kirish yoki chiqarib yuborilgan qurilma) server tomonda "kirmagan" deb hisoblanadi.
 */
export const MAX_DEVICES = 2;
/** Foydalanuvchi o'zi boshqa qurilmani chiqarishi mumkin bo'lgan holatlar soni (30 kunda). */
export const MAX_SELF_REVOKES_PER_30_DAYS = 3;
/** Shuncha kun ishlatilmagan sessiya avtomatik o'chiriladi (cookie tozalangan brauzerlar). */
export const STALE_SESSION_DAYS = 14;

export type DeviceInfo = { id: string; label: string; lastActiveAt: string; createdAt: string };

/** User-Agent dan qisqa, tushunarli qurilma nomi: "iPhone · Safari", "Windows · Chrome". */
export function deviceLabel(ua?: string | null): string {
  const s = ua || '';
  let os = 'Noma’lum qurilma';
  if (/iPhone/i.test(s)) os = 'iPhone';
  else if (/iPad/i.test(s)) os = 'iPad';
  else if (/Android/i.test(s)) os = /Mobile/i.test(s) ? 'Android telefon' : 'Android planshet';
  else if (/Windows/i.test(s)) os = 'Windows kompyuter';
  else if (/Macintosh|Mac OS X/i.test(s)) os = 'Mac kompyuter';
  else if (/Linux/i.test(s)) os = 'Linux kompyuter';
  let browser = '';
  if (/Telegram/i.test(s)) browser = 'Telegram';
  else if (/YaBrowser/i.test(s)) browser = 'Yandex Browser';
  else if (/Edg\//i.test(s)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(s)) browser = 'Opera';
  else if (/Firefox\//i.test(s)) browser = 'Firefox';
  else if (/Chrome\//i.test(s)) browser = 'Chrome';
  else if (/Safari\//i.test(s)) browser = 'Safari';
  return browser ? `${os} · ${browser}` : os;
}

function requestMeta(request: Request) {
  const ua = (request.headers.get('user-agent') || '').slice(0, 400);
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim().slice(0, 64) || null;
  return { ua, ip, label: deviceLabel(ua) };
}

export async function listDevices(userId: string, excludeSessionId?: string | null): Promise<DeviceInfo[]> {
  const db = createAdminClient();
  const { data } = await db.rpc('list_user_sessions', { p_user: userId });
  return ((data || []) as any[])
    .filter((s) => s.session_id !== excludeSessionId)
    .map((s) => ({
      id: s.session_id,
      label: s.device_label || deviceLabel(s.user_agent),
      lastActiveAt: s.last_active_at,
      createdAt: s.created_at,
    }));
}

async function registerSession(userId: string, sessionId: string, request: Request) {
  const db = createAdminClient();
  const meta = requestMeta(request);
  await db.from('user_device_sessions').upsert({
    session_id: sessionId,
    user_id: userId,
    device_label: meta.label,
    user_agent: meta.ua,
    ip: meta.ip,
  });
  await db.from('device_session_events').insert({ user_id: userId, action: 'login', session_id: sessionId });
}

export type DeviceLimitResult =
  | { ok: true }
  | { ok: false; code: 'DEVICE_LIMIT'; devices: DeviceInfo[]; canReplace: boolean; message: string };

/**
 * Yangi sessiya yaratilgandan keyin chaqiriladi. Limit oshsa yangi sessiya darhol bekor qilinadi.
 * replaceSessionIds berilsa (foydalanuvchi parolni bilgan holda tanlagan eski qurilmalar),
 * oylik limit doirasida o'sha qurilmalar chiqariladi va yangi kirish ruxsat etiladi.
 */
export async function enforceDeviceLimit(params: {
  userId: string;
  accessToken: string;
  request: Request;
  isAdmin?: boolean;
  replaceSessionIds?: string[];
}): Promise<DeviceLimitResult> {
  const db = createAdminClient();
  const sessionId = sessionIdFromToken(params.accessToken);
  if (!sessionId) return { ok: true };

  await db.rpc('prune_stale_sessions', { p_user: params.userId, p_days: STALE_SESSION_DAYS });

  if (params.isAdmin) {
    await registerSession(params.userId, sessionId, params.request);
    return { ok: true };
  }

  let others = await listDevices(params.userId, sessionId);

  if (others.length >= MAX_DEVICES) {
    const wanted = (params.replaceSessionIds || []).filter((id) => others.some((d) => d.id === id));
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const { count: used } = await db
      .from('device_session_events')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', params.userId)
      .eq('action', 'revoked_by_user')
      .gte('created_at', since);
    const remaining = MAX_SELF_REVOKES_PER_30_DAYS - (used || 0);
    const needed = others.length - MAX_DEVICES + 1;

    if (wanted.length >= needed && wanted.length <= remaining) {
      await db.rpc('revoke_user_sessions', { p_user: params.userId, p_session_ids: wanted });
      await db.from('device_session_events').insert(
        wanted.map((id) => ({ user_id: params.userId, action: 'revoked_by_user', session_id: id })),
      );
      others = others.filter((d) => !wanted.includes(d.id));
    }

    if (others.length >= MAX_DEVICES) {
      // Yangi sessiyani bekor qilamiz — limit oshmasin.
      await db.rpc('revoke_user_sessions', { p_user: params.userId, p_session_ids: [sessionId] });
      await db.from('device_session_events').insert({ user_id: params.userId, action: 'blocked', session_id: sessionId });
      const canReplace = remaining >= needed;
      return {
        ok: false,
        code: 'DEVICE_LIMIT',
        devices: others,
        canReplace,
        message: canReplace
          ? `Akkauntingizga allaqachon ${MAX_DEVICES} ta qurilmadan kirilgan. Davom etish uchun ulardan birini chiqaring.`
          : `Akkauntingizga allaqachon ${MAX_DEVICES} ta qurilmadan kirilgan va bu oy qurilma almashtirish limiti tugagan. Avval eski qurilmangizdan chiqing yoki @manbora_admin ga yozing.`,
      };
    }
  }

  await registerSession(params.userId, sessionId, params.request);
  return { ok: true };
}

/** Foydalanuvchi sozlamalardan o'zining boshqa qurilmasini chiqaradi (oylik limit doirasida). */
export async function revokeOwnDevice(userId: string, sessionId: string): Promise<{ ok: boolean; error?: string; remaining: number }> {
  const db = createAdminClient();
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { count: used } = await db
    .from('device_session_events')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('action', 'revoked_by_user')
    .gte('created_at', since);
  const remaining = MAX_SELF_REVOKES_PER_30_DAYS - (used || 0);
  if (remaining <= 0) {
    return { ok: false, error: 'Bu oy qurilma chiqarish limiti tugagan. Yordam uchun @manbora_admin ga yozing', remaining: 0 };
  }
  const { data: n } = await db.rpc('revoke_user_sessions', { p_user: userId, p_session_ids: [sessionId] });
  if (!n) return { ok: false, error: 'Qurilma topilmadi', remaining };
  await db.from('device_session_events').insert({ user_id: userId, action: 'revoked_by_user', session_id: sessionId });
  return { ok: true, remaining: remaining - 1 };
}

export async function selfRevokesRemaining(userId: string): Promise<number> {
  const db = createAdminClient();
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { count } = await db
    .from('device_session_events')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('action', 'revoked_by_user')
    .gte('created_at', since);
  return Math.max(0, MAX_SELF_REVOKES_PER_30_DAYS - (count || 0));
}
