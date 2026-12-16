import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getCurrentProfile } from '@/lib/supabase/server';
import { getSafeRedirectUrl } from '@/lib/utils/redirect';
import { RegisterForm } from '@/components/auth/AuthForms';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Ro‘yxatdan o‘tish',
  description: 'Manbora’da kitobxon yoki yozuvchi sifatida ro‘yxatdan o‘ting.',
  alternates: { canonical: 'https://manbora.uz/royxatdan-otish' },
};

type Props = { searchParams?: Promise<{ returnUrl?: string; redirect?: string; tur?: string; role?: string }> };

export default async function RoyxatdanOtishPage({ searchParams }: Props) {
  const sp = await searchParams;
  const raw = sp?.returnUrl || sp?.redirect;
  const profile = await getCurrentProfile();
  const isWriter = sp?.tur === 'yozuvchi' || sp?.role === 'author';
  if (profile) redirect(isWriter ? '/yozuvchi-bolish' : getSafeRedirectUrl(raw, '/kabinet'));
  return <RegisterForm initialRole={isWriter ? 'writer' : 'reader'} redirectTo={getSafeRedirectUrl(raw, '/')} />;
}
