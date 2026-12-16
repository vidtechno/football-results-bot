import { handle, ok, fail, readJson } from '@/lib/server/guard';
import { isUserBlocked, resolveLoginEmail, signInWithEmailPassword } from '@/lib/server/auth';

export const POST = handle(async (request: Request) => {
  const body = await readJson<{ login?: string; password?: string }>(request);
  const login = String(body.login || '').trim();
  const password = String(body.password || '');
  if (!login || !password) return fail('Username va parolni kiriting');

  const resolved = await resolveLoginEmail(login);
  if (!resolved) return fail('Username yoki parol noto‘g‘ri', 401);

  const session = await signInWithEmailPassword(resolved.email, password);
  if (await isUserBlocked(resolved.userId)) {
    return fail('Akkauntingiz bloklangan. Yordam uchun @manbora_admin ga yozing', 403);
  }
  return ok({ session });
});
