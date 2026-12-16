import { createClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/server';
import { HttpError } from '@/lib/server/guard';

/** Login uchun alohida anon klient (sessiyani saqlamaydi). */
function createAnonAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder_anon_key';
  return createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type SessionTokens = { access_token: string; refresh_token: string; expires_at?: number };

export async function signInWithEmailPassword(email: string, password: string): Promise<SessionTokens> {
  const client = createAnonAuthClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    throw new HttpError(401, 'Username yoki parol noto‘g‘ri');
  }
  return {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_at: data.session.expires_at,
  };
}

/** Username yoki email bo'yicha auth emailini topadi (emailni hech qachon mijozga qaytarmaydi). */
export async function resolveLoginEmail(login: string): Promise<{ email: string; userId: string } | null> {
  const db = createAdminClient();
  const value = login.trim();
  if (!value) return null;

  if (value.includes('@')) {
    const { data } = await db.from('profiles').select('id, email').ilike('email', value).maybeSingle();
    if (data?.email) return { email: data.email, userId: data.id };
    return { email: value.toLowerCase(), userId: '' };
  }

  const username = value.replace(/^@+/, '').toLowerCase();
  const { data: profile } = await db.from('profiles').select('id').ilike('username', username).maybeSingle();
  if (!profile) return null;
  const { data: authUser } = await db.auth.admin.getUserById(profile.id);
  const email = authUser?.user?.email;
  if (!email) return null;
  return { email, userId: profile.id };
}

export async function isUserBlocked(userId: string): Promise<boolean> {
  if (!userId) return false;
  const { data } = await createAdminClient()
    .from('user_admin_state')
    .select('is_blocked')
    .eq('user_id', userId)
    .maybeSingle();
  return Boolean(data?.is_blocked);
}
