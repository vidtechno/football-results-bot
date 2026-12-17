import { NextResponse } from 'next/server';
import { handle, ok, fail, readJson } from '@/lib/server/guard';
import { isUserBlocked, resolveLoginEmail, signInWithEmailPassword } from '@/lib/server/auth';
import { enforceDeviceLimit } from '@/lib/server/devices';
import { createAdminClient } from '@/lib/supabase/server';

export const POST = handle(async (request: Request) => {
  const body = await readJson<{ login?: string; password?: string; replaceSessionIds?: string[] }>(request);
  const login = String(body.login || '').trim();
  const password = String(body.password || '');
  if (!login || !password) return fail('Username va parolni kiriting');

  const resolved = await resolveLoginEmail(login);
  if (!resolved) return fail('Username yoki parol noto‘g‘ri', 401);

  const session = await signInWithEmailPassword(resolved.email, password);
  if (await isUserBlocked(resolved.userId)) {
    return fail('Akkauntingiz bloklangan. Yordam uchun @manbora_admin ga yozing', 403);
  }

  const { data: prof } = await createAdminClient().from('profiles').select('is_admin').eq('id', resolved.userId).maybeSingle();
  const replace = Array.isArray(body.replaceSessionIds)
    ? body.replaceSessionIds.map(String).filter((id) => /^[0-9a-f-]{36}$/i.test(id)).slice(0, 5)
    : [];
  const limit = await enforceDeviceLimit({
    userId: resolved.userId,
    accessToken: session.access_token,
    request,
    isAdmin: Boolean(prof?.is_admin),
    replaceSessionIds: replace,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { success: false, code: limit.code, error: limit.message, devices: limit.devices, canReplace: limit.canReplace },
      { status: 409 },
    );
  }
  return ok({ session });
});
