import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getCurrentProfile } from '@/lib/supabase/server';
import { getSafeRedirectUrl } from '@/lib/utils/redirect';
import { LoginForm } from '@/components/auth/AuthForms';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kirish',
  description: 'Manbora akkauntingizga username va parol bilan kiring.',
  alternates: { canonical: 'https://manbora.uz/kirish' },
};

type Props = { searchParams?: Promise<{ redirect?: string; returnUrl?: string }> };

export default async function KirishPage({ searchParams }: Props) {
  const sp = await searchParams;
  const raw = sp?.returnUrl || sp?.redirect;
  const profile = await getCurrentProfile();
  if (profile) {
    redirect(getSafeRedirectUrl(raw, profile.is_admin ? '/diyoration' : '/kabinet'));
  }
  return <LoginForm redirectTo={getSafeRedirectUrl(raw, '/kabinet')} />;
}
