import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient, getCurrentProfile } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f-]{36}$/i;
const DEVICES = new Set(['mobile', 'tablet', 'desktop']);

/**
 * Jonli onlayn hisoblagich. Ochiq tab daqiqada bir marta chaqiradi.
 * Foydalanuvchi faqat `auth: true` kelganda (sessiya boshida va har 5 daqiqada) tekshiriladi,
 * qolgan pinglarda avval aniqlangan user_id saqlanib qoladi — har daqiqada Auth so'rovi bo'lmaydi.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    if (!UUID.test(body.sessionId || '')) return NextResponse.json({ ok: false }, { status: 400 });
    const profile = body.auth === true ? await getCurrentProfile(req.headers.get('Authorization')) : null;
    const db = createAdminClient();
    await db.rpc('presence_ping', {
      p_session: body.sessionId,
      p_user: profile?.id || null,
      p_path: String(body.path || '/').slice(0, 500),
      p_device: DEVICES.has(body.deviceType) ? body.deviceType : null,
      p_referrer: body.referrerHost ? String(body.referrerHost).slice(0, 150) : null,
    });
    if (profile) await db.rpc('touch_user_seen', { p_user_id: profile.id });
    // Eski yozuvlarni vaqti-vaqti bilan tozalaymiz (2 kundan eski).
    if (Math.random() < 0.01) {
      await db.from('analytics_presence').delete().lt('last_seen_at', new Date(Date.now() - 2 * 86400_000).toISOString());
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
