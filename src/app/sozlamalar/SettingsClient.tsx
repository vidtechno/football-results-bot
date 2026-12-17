'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, KeyRound } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { ImageUploadDropzone } from '@/components/ui/ImageUploadDropzone';
import { api } from '@/lib/client/api';
import { DevicesCard } from './DevicesCard';
import { Alert, Card, Field, PageHeader, Spinner } from '@/components/ui/kit';

export default function SettingsClient() {
  const { user, profile, author, isLoading, refreshAuth } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ display_name: '', username: '', bio: '', avatar_url: '' as string | null, telegram: '', instagram: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', newPasswordConfirm: '' });
  const [pwMsg, setPwMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/kirish?returnUrl=/sozlamalar');
  }, [isLoading, user, router]);

  useEffect(() => {
    if (!profile) return;
    const links = ((profile as any).social_links || {}) as Record<string, string>;
    setForm({
      display_name: profile.display_name || '',
      username: profile.username || '',
      bio: (profile as any).bio || '',
      avatar_url: profile.avatar_url || null,
      telegram: links.telegram || '',
      instagram: links.instagram || '',
    });
  }, [profile]);

  if (isLoading || !user) return <div className="flex justify-center py-20"><Spinner className="h-6 w-6" /></div>;

  const isWriter = author?.status === 'approved';

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const social: Record<string, string> = {};
    if (form.telegram.trim()) social.telegram = form.telegram.trim();
    if (form.instagram.trim()) social.instagram = form.instagram.trim();
    const res = await api('/api/user/profile', {
      method: 'PATCH',
      body: { display_name: form.display_name, username: form.username, bio: form.bio, social_links: social },
    });
    setSaving(false);
    if (!res.ok) return setMsg({ tone: 'error', text: res.error });
    await refreshAuth();
    setMsg({ tone: 'success', text: 'Profil saqlandi' });
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwSaving(true);
    setPwMsg(null);
    const res = await api('/api/auth/password', { method: 'POST', body: pw });
    setPwSaving(false);
    if (!res.ok) return setPwMsg({ tone: 'error', text: res.error });
    setPw({ currentPassword: '', newPassword: '', newPasswordConfirm: '' });
    setPwMsg({ tone: 'success', text: 'Parol yangilandi' });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Sozlamalar"
        subtitle={isWriter ? 'Bu ma’lumotlar ommaviy yozuvchi profilingizda ko‘rinadi.' : 'Profil va xavfsizlik.'}
        back={isWriter && profile?.username ? { href: `/mualliflar/${profile.username}`, label: 'Profilga qaytish' } : { href: '/kabinet', label: 'Kabinet' }}
      />

      <form onSubmit={saveProfile} className="space-y-5">
        <Card className="space-y-5">
          <h2 className="section-title">Profil</h2>
          <div className="max-w-[180px]">
            <ImageUploadDropzone
              type="avatar"
              value={form.avatar_url}
              onChange={async (url) => {
                setForm((f) => ({ ...f, avatar_url: url }));
                await refreshAuth();
              }}
              label="Rasm"
              recommendedRatio="1:1"
            />
          </div>
          <Field label="Ism" htmlFor="s-name" required hint={isWriter ? 'Google’da shu ism bilan qidirilganda profilingiz chiqadi — to‘liq ism-familiyangizni yozing.' : undefined}>
            <input id="s-name" className="input" value={form.display_name} maxLength={100} onChange={(e) => setForm({ ...form, display_name: e.target.value })} />
          </Field>
          <Field label="Username" htmlFor="s-user" hint="Kirish uchun ishlatiladi. Faqat lotin harflari, raqam va _">
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400">@</span>
              <input id="s-user" className="input pl-8" value={form.username} maxLength={30} onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} />
            </div>
          </Field>
          <Field label="O‘zingiz haqingizda" htmlFor="s-bio" counter={`${form.bio.length}/500`}>
            <textarea id="s-bio" className="input min-h-[110px]" maxLength={500} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder={isWriter ? 'Qisqacha tarjimai hol, qaysi janrda yozasiz…' : ''} />
          </Field>
          {isWriter && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Telegram" htmlFor="s-tg">
                <input id="s-tg" className="input" placeholder="https://t.me/username" value={form.telegram} onChange={(e) => setForm({ ...form, telegram: e.target.value })} />
              </Field>
              <Field label="Instagram" htmlFor="s-ig">
                <input id="s-ig" className="input" placeholder="https://instagram.com/username" value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} />
              </Field>
            </div>
          )}
          {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? <Spinner /> : <Save className="h-4 w-4" />} Saqlash
          </button>
        </Card>
      </form>

      <form onSubmit={savePassword} className="mt-6">
        <Card className="space-y-4">
          <h2 className="section-title flex items-center gap-2"><KeyRound className="h-5 w-5 text-stone-400" /> Parolni almashtirish</h2>
          <Field label="Joriy parol" htmlFor="pw-cur">
            <input id="pw-cur" type="password" autoComplete="current-password" className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Yangi parol" htmlFor="pw-new" hint="Kamida 8 ta belgi">
              <input id="pw-new" type="password" autoComplete="new-password" className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            </Field>
            <Field label="Yangi parolni takrorlang" htmlFor="pw-new2">
              <input id="pw-new2" type="password" autoComplete="new-password" className="input" value={pw.newPasswordConfirm} onChange={(e) => setPw({ ...pw, newPasswordConfirm: e.target.value })} />
            </Field>
          </div>
          {pwMsg && <Alert tone={pwMsg.tone}>{pwMsg.text}</Alert>}
          <button type="submit" disabled={pwSaving || !pw.currentPassword || !pw.newPassword} className="btn btn-secondary">
            {pwSaving && <Spinner />} Parolni yangilash
          </button>
        </Card>
      </form>

      <DevicesCard />
    </div>
  );
}
