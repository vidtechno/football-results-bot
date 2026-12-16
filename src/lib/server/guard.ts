import { NextResponse } from 'next/server';
import { createAdminClient, getCurrentProfile } from '@/lib/supabase/server';
import { PLATFORM_RULES } from '@/lib/config/platform';
import type { Profile } from '@/lib/types/platform';

export function ok(data: Record<string, unknown> = {}, status = 200) {
  return NextResponse.json({ success: true, ...data }, { status });
}

export function fail(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status });
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Route handler'larni xatolardan himoyalaydi: HttpError → mos javob, boshqasi → 500. */
export function handle<T extends any[]>(fn: (...args: T) => Promise<Response>) {
  return async (...args: T): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err: any) {
      if (err instanceof HttpError) return fail(err.message, err.status);
      console.error('[api]', err?.message || err);
      return fail('Kutilmagan xatolik yuz berdi. Birozdan keyin qayta urinib ko‘ring', 500);
    }
  };
}

export async function requireUser(request: Request): Promise<Profile> {
  const profile = await getCurrentProfile(request.headers.get('Authorization'));
  if (!profile) throw new HttpError(401, 'Avval tizimga kiring');
  const db = createAdminClient();
  const { data: state } = await db.from('user_admin_state').select('is_blocked').eq('user_id', profile.id).maybeSingle();
  if (state?.is_blocked) throw new HttpError(403, 'Akkauntingiz bloklangan. Yordam bo‘limiga murojaat qiling');
  void db.rpc('touch_last_seen', { p_user_id: profile.id }).then(() => undefined, () => undefined);
  return profile;
}

export async function requireAdmin(request: Request): Promise<Profile> {
  const profile = await getCurrentProfile(request.headers.get('Authorization'));
  if (!profile) throw new HttpError(401, 'Avval tizimga kiring');
  if (!profile.is_admin) throw new HttpError(403, 'Bu bo‘lim faqat administrator uchun');
  return profile;
}

export async function requireApprovedWriter(request: Request): Promise<Profile> {
  const profile = await requireUser(request);
  const db = createAdminClient();
  const { data: author } = await db.from('author_profiles').select('status').eq('user_id', profile.id).maybeSingle();
  if (!author) throw new HttpError(403, 'Kitob joylash uchun avval yozuvchilikka ariza topshiring');
  if (author.status === 'pending') throw new HttpError(403, 'Arizangiz hali tekshirilmoqda. Tasdiqlangach kitob joylay olasiz');
  if (author.status !== 'approved') throw new HttpError(403, 'Yozuvchi akkauntingiz faol emas. Yordam bo‘limiga yozing');
  return profile;
}

export type PlatformSettings = {
  commissionPercent: number;
  minimumPayout: number;
  topupMin: number;
  topupMax: number;
  telegramSupport: string | null;
};

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const db = createAdminClient();
  const { data } = await db.from('platform_settings').select('key, value');
  const map = new Map<string, any>((data || []).map((r: any) => [r.key, r.value]));
  const num = (k: string, d: number) => {
    const v = Number(map.get(k));
    return Number.isFinite(v) && v > 0 ? v : d;
  };
  return {
    commissionPercent: num('commission_percentage', PLATFORM_RULES.commissionPercent),
    minimumPayout: num('minimum_payout', PLATFORM_RULES.minimumPayout),
    topupMin: num('topup_min', PLATFORM_RULES.topupMin),
    topupMax: num('topup_max', PLATFORM_RULES.topupMax),
    telegramSupport: typeof map.get('telegram_support_username') === 'string' ? map.get('telegram_support_username') : null,
  };
}

export async function readJson<T = any>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new HttpError(400, 'So‘rov ma’lumotlari noto‘g‘ri');
  }
}

/** Postgres RAISE EXCEPTION matnini foydalanuvchiga ko'rsatish uchun tozalaydi. */
export function dbErrorMessage(error: any, fallback = 'Amalni bajarib bo‘lmadi'): string {
  const msg = String(error?.message || '').trim();
  if (!msg) return fallback;
  if (/violates|duplicate key|syntax|relation|column|function/i.test(msg)) return fallback;
  return msg;
}

export async function audit(adminId: string, action: string, entityType: string, entityId: string, metadata: Record<string, unknown> = {}) {
  try {
    await createAdminClient().from('admin_audit_logs').insert({
      admin_id: adminId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata,
    });
  } catch {
    // audit hech qachon asosiy amalni to'xtatmaydi
  }
}
