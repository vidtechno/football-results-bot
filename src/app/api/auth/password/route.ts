import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireUser } from '@/lib/server/guard';
import { signInWithEmailPassword } from '@/lib/server/auth';

/** Foydalanuvchi o'z parolini almashtiradi (eski parolni tasdiqlab). */
export const POST = handle(async (request: Request) => {
  const profile = await requireUser(request);
  const body = await readJson<{ currentPassword?: string; newPassword?: string; newPasswordConfirm?: string }>(request);
  const next = String(body.newPassword || '');
  if (next.length < 8) return fail('Yangi parol kamida 8 ta belgidan iborat bo‘lsin');
  if (next !== String(body.newPasswordConfirm || '')) return fail('Yangi parollar bir xil emas');

  const db = createAdminClient();
  const { data: authUser } = await db.auth.admin.getUserById(profile.id);
  const email = authUser?.user?.email;
  if (!email) return fail('Akkaunt topilmadi', 404);

  try {
    await signInWithEmailPassword(email, String(body.currentPassword || ''));
  } catch {
    return fail('Joriy parol noto‘g‘ri');
  }
  const { error } = await db.auth.admin.updateUserById(profile.id, { password: next });
  if (error) return fail('Parolni yangilab bo‘lmadi');
  return ok();
});
