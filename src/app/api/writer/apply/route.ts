import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireUser } from '@/lib/server/guard';
import { validateWriterApplication, type WriterApplicationInput } from '@/lib/writer/application';

/** Ro'yxatdan o'tgan foydalanuvchi yozuvchilikka ariza topshiradi (yoki rad etilgandan keyin qayta). */
export const POST = handle(async (request: Request) => {
  const profile = await requireUser(request);
  const body = await readJson<WriterApplicationInput>(request);
  const res = validateWriterApplication(body);
  if (!res.ok) return fail(res.error);

  const db = createAdminClient();
  const { data: existing } = await db.from('author_profiles').select('status').eq('user_id', profile.id).maybeSingle();
  if (existing?.status === 'approved') return fail('Siz allaqachon tasdiqlangan yozuvchisiz');
  if (existing?.status === 'pending') return fail('Arizangiz allaqachon yuborilgan va tekshirilmoqda');
  if (existing?.status === 'suspended') return fail('Yozuvchi akkauntingiz to‘xtatilgan. Yordam bo‘limiga yozing');

  const { error } = await db.from('author_profiles').upsert({ user_id: profile.id, ...res.row }, { onConflict: 'user_id' });
  if (error) return fail('Arizani saqlab bo‘lmadi');
  return ok({ status: 'pending' });
});

export const GET = handle(async (request: Request) => {
  const profile = await requireUser(request);
  const { data } = await createAdminClient()
    .from('author_profiles')
    .select('status, rejection_reason, full_name, pen_name, region, phone, telegram_username, biography, writing_genres, experience, sample_url, created_at, updated_at')
    .eq('user_id', profile.id)
    .maybeSingle();
  return ok({ application: data || null });
});
