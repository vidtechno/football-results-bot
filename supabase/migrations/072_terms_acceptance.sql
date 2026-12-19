-- Ro'yxatdan o'tishda Foydalanish shartlari va Maxfiylik siyosatiga rozilik.
alter table public.profiles
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists terms_version text;
comment on column public.profiles.terms_accepted_at is 'Foydalanish shartlari va maxfiylik siyosatiga rozilik bildirilgan vaqt';
comment on column public.profiles.terms_version is 'Rozilik bildirilgan shartlar tahriri (sana)';
