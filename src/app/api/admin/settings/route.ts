import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin, audit, getPlatformSettings } from '@/lib/server/guard';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  return ok({ settings: await getPlatformSettings() });
});

type Body = { commissionPercent?: number; minimumPayout?: number; topupMin?: number; topupMax?: number; telegramSupport?: string };

export const PATCH = handle(async (request: Request) => {
  const admin = await requireAdmin(request);
  const b = await readJson<Body>(request);
  const rows: Array<{ key: string; value: unknown }> = [];
  const intIn = (v: unknown, min: number, max: number) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= min && n <= max ? n : null;
  };
  if (b.commissionPercent !== undefined) {
    const v = intIn(b.commissionPercent, 0, 90);
    if (v === null) return fail('Komissiya 0–90% oralig‘ida bo‘lsin');
    rows.push({ key: 'commission_percentage', value: v });
  }
  if (b.minimumPayout !== undefined) {
    const v = intIn(b.minimumPayout, 10_000, 100_000_000);
    if (v === null) return fail('Minimal yechish summasi noto‘g‘ri');
    rows.push({ key: 'minimum_payout', value: v });
  }
  if (b.topupMin !== undefined || b.topupMax !== undefined) {
    const cur = await getPlatformSettings();
    const min = intIn(b.topupMin ?? cur.topupMin, 1_000, 10_000_000);
    const max = intIn(b.topupMax ?? cur.topupMax, 1_000, 100_000_000);
    if (min === null || max === null || min >= max) return fail('To‘ldirish chegaralari noto‘g‘ri');
    rows.push({ key: 'topup_min', value: min }, { key: 'topup_max', value: max });
  }
  if (b.telegramSupport !== undefined) {
    const t = String(b.telegramSupport).trim().replace(/^@/, '');
    if (t && !/^[A-Za-z0-9_]{4,32}$/.test(t)) return fail('Telegram username noto‘g‘ri');
    rows.push({ key: 'telegram_support_username', value: t || null });
  }
  if (!rows.length) return fail('O‘zgarish yo‘q');
  const now = new Date().toISOString();
  const { error } = await createAdminClient()
    .from('platform_settings')
    .upsert(rows.map((r) => ({ ...r, updated_at: now })), { onConflict: 'key' });
  if (error) return fail('Saqlab bo‘lmadi');
  await audit(admin.id, 'update_settings', 'platform_settings', 'global', Object.fromEntries(rows.map((r) => [r.key, r.value])));
  return ok({ settings: await getPlatformSettings() });
});
