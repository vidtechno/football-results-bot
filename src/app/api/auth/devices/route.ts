import { handle, ok, fail, readJson, requireUser } from '@/lib/server/guard';
import { listDevices, revokeOwnDevice, selfRevokesRemaining, sessionIdFromToken, MAX_DEVICES } from '@/lib/server/devices';

function currentSessionId(request: Request): string | null {
  const auth = request.headers.get('Authorization') || '';
  return auth.startsWith('Bearer ') ? sessionIdFromToken(auth.slice(7).trim()) : null;
}

/** Akkauntga kirilgan qurilmalar ro'yxati. */
export const GET = handle(async (request: Request) => {
  const profile = await requireUser(request);
  const current = currentSessionId(request);
  const [devices, remaining] = await Promise.all([listDevices(profile.id), selfRevokesRemaining(profile.id)]);
  return ok({
    maxDevices: MAX_DEVICES,
    remainingRevokes: remaining,
    devices: devices.map((d) => ({ ...d, current: d.id === current })),
  });
});

/** Boshqa qurilmani chiqarish. */
export const POST = handle(async (request: Request) => {
  const profile = await requireUser(request);
  const body = await readJson<{ sessionId?: string }>(request);
  const sessionId = String(body.sessionId || '');
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) return fail('Qurilma noto‘g‘ri');
  if (sessionId === currentSessionId(request)) return fail('Joriy qurilmadan chiqish uchun “Chiqish” tugmasidan foydalaning');
  const res = await revokeOwnDevice(profile.id, sessionId);
  if (!res.ok) return fail(res.error || 'Qurilmani chiqarib bo‘lmadi');
  return ok({ remainingRevokes: res.remaining });
});
