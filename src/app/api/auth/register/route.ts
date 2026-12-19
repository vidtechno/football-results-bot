import { createAdminClient } from '@/lib/supabase/server';
import { TERMS_VERSION } from '@/lib/legal/version';
import { handle, ok, fail, readJson } from '@/lib/server/guard';
import { signInWithEmailPassword } from '@/lib/server/auth';
import { enforceDeviceLimit } from '@/lib/server/devices';
import { normalizeUsername, usernameToAuthEmail, validateUsername } from '@/lib/config/platform';
import { validateWriterApplication, type WriterApplicationInput } from '@/lib/writer/application';

type Body = {
  username?: string;
  displayName?: string;
  password?: string;
  passwordConfirm?: string;
  asWriter?: boolean;
  writer?: WriterApplicationInput;
  acceptTerms?: boolean;
};

export const POST = handle(async (request: Request) => {
  const body = await readJson<Body>(request);
  const usernameError = validateUsername(body.username || '');
  if (usernameError) return fail(usernameError);
  const username = normalizeUsername(body.username || '');

  const displayName = String(body.displayName || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  if (displayName.length < 2) return fail('Ismingizni yozing');

  const password = String(body.password || '');
  if (password.length < 8) return fail('Parol kamida 8 ta belgidan iborat bo‘lsin');
  if (password.length > 72) return fail('Parol juda uzun');
  if (password !== String(body.passwordConfirm || '')) return fail('Parollar bir xil emas');
  if (body.acceptTerms !== true) return fail('Foydalanish shartlari va Maxfiylik siyosatiga roziligingizni belgilang');

  let writerRow: Record<string, unknown> | null = null;
  if (body.asWriter) {
    const res = validateWriterApplication(body.writer || {});
    if (!res.ok) return fail(res.error);
    writerRow = res.row;
  }

  const db = createAdminClient();
  const { data: taken } = await db.from('profiles').select('id').ilike('username', username).maybeSingle();
  if (taken) return fail('Bu username band. Boshqasini tanlang');

  const email = usernameToAuthEmail(username);
  const { data: created, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username, display_name: displayName },
  });
  if (error || !created?.user) {
    const msg = /already|registered|exists/i.test(error?.message || '')
      ? 'Bu username band. Boshqasini tanlang'
      : 'Akkaunt yaratib bo‘lmadi. Qayta urinib ko‘ring';
    return fail(msg);
  }

  const userId = created.user.id;
  // Trigger profilni yaratadi; username/display_name aniq bo'lishini ta'minlaymiz.
  await db
    .from('profiles')
    .update({ username, display_name: displayName, terms_accepted_at: new Date().toISOString(), terms_version: TERMS_VERSION })
    .eq('id', userId);

  if (writerRow) {
    await db.from('author_profiles').upsert({ user_id: userId, ...writerRow }, { onConflict: 'user_id' });
    if (writerRow.telegram_username) {
      await db.from('profiles').update({ telegram_username: writerRow.telegram_username }).eq('id', userId);
    }
  }

  const session = await signInWithEmailPassword(email, password);
  await enforceDeviceLimit({ userId, accessToken: session.access_token, request });
  return ok({ session, writerApplied: Boolean(writerRow) });
});
