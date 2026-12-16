'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PenTool, Wallet, BarChart3, ShieldCheck, Clock, CheckCircle2, BookOpen } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { api } from '@/lib/client/api';
import { Alert, Card, Spinner } from '@/components/ui/kit';
import { WriterApplicationFields, EMPTY_WRITER_FORM, type WriterForm } from '@/components/auth/WriterApplicationFields';

const BENEFITS = [
  { icon: Wallet, title: 'Sotuvdan 70% sizga', text: 'Har bir sotilgan kitobdan 70% darhol hisobingizga tushadi.' },
  { icon: BarChart3, title: 'Shaffof statistika', text: 'Bugungi, haftalik va oylik sotuvlar, daromad va komissiya bir joyda.' },
  { icon: PenTool, title: 'Qulay muharrir', text: 'Kitobni boblarga bo‘lib yozing, narxni o‘zingiz belgilang.' },
  { icon: ShieldCheck, title: 'Kartaga to‘lov', text: '200 000 so‘mdan boshlab daromadni kartangizga yechib olasiz.' },
];

const STEPS = [
  'Ro‘yxatdan o‘ting va ariza to‘ldiring',
  'Admin arizangizni 1–2 kunda tekshiradi',
  'Kitobingizni yozing, narxini belgilang va tekshiruvga yuboring',
  'Kitobxonlar sotib oladi, daromad hisobingizga tushadi',
];

export function WriterApplyClient() {
  const router = useRouter();
  const { user, author, isLoading, refreshAuth } = useAuth();
  const [form, setForm] = useState<WriterForm>(EMPTY_WRITER_FORM);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [rejection, setRejection] = useState<string | null>(null);

  useEffect(() => {
    if (!user || author?.status !== 'rejected') return;
    api('/api/writer/apply').then((r) => {
      if (r.ok && r.data.application) {
        const a = r.data.application;
        setRejection(a.rejection_reason || null);
        setForm((f) => ({
          ...f,
          fullName: a.full_name || '',
          penName: a.pen_name || '',
          region: a.region || '',
          phone: a.phone || '+998 ',
          telegram: a.telegram_username || '',
          bio: a.biography || '',
          genres: a.writing_genres || [],
          experience: a.experience || '',
          sampleUrl: a.sample_url || '',
        }));
      }
    });
  }, [user, author?.status]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await api('/api/writer/apply', { body: form });
    if (!r.ok) {
      setError(r.error);
      setBusy(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    await refreshAuth();
    router.push('/muallif');
  }

  const status = author?.status;

  return (
    <div className="mx-auto max-w-5xl">
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-900 via-emerald-800 to-stone-900 px-6 py-10 text-white sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-amber-400/20 blur-3xl" />
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Yozuvchilar uchun</p>
        <h1 className="mt-3 max-w-2xl font-display text-3xl font-bold leading-tight sm:text-5xl">
          Kitobingizni chiqaring. Kitobxonlaringizni toping.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-emerald-50/90 sm:text-base">
          Manbora’da kitoblaringizni o‘zingiz joylaysiz, narxini o‘zingiz belgilaysiz va har bir sotuvdan 70% daromad olasiz.
        </p>
        {!user && !isLoading && (
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/royxatdan-otish?tur=yozuvchi" className="btn btn-accent btn-lg">
              Yozuvchi sifatida ro‘yxatdan o‘tish
            </Link>
            <Link href="/kirish?returnUrl=/yozuvchi-bolish" className="btn btn-lg border border-white/30 text-white hover:bg-white/10">
              Akkauntim bor
            </Link>
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {BENEFITS.map((b) => (
          <div key={b.title} className="card p-5">
            <b.icon className="h-6 w-6 text-emerald-700" />
            <p className="mt-3 font-semibold text-stone-900">{b.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-stone-600">{b.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          {isLoading ? (
            <Card className="flex items-center justify-center py-16"><Spinner className="h-6 w-6" /></Card>
          ) : !user ? (
            <Card>
              <h2 className="section-title">Qanday ishlaydi?</h2>
              <ol className="mt-4 space-y-3">
                {STEPS.map((s, i) => (
                  <li key={s} className="flex gap-3 text-sm text-stone-700">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">{i + 1}</span>
                    <span className="pt-1">{s}</span>
                  </li>
                ))}
              </ol>
            </Card>
          ) : status === 'approved' ? (
            <Card className="text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h2 className="mt-3 section-title">Siz tasdiqlangan yozuvchisiz</h2>
              <p className="mt-1 text-sm text-stone-600">Studiyada yangi kitob yarating yoki statistikangizni ko‘ring.</p>
              <Link href="/muallif" className="btn btn-primary mt-5">Studiyaga o‘tish</Link>
            </Card>
          ) : status === 'pending' ? (
            <Card className="text-center">
              <Clock className="mx-auto h-12 w-12 text-amber-500" />
              <h2 className="mt-3 section-title">Arizangiz tekshirilmoqda</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-stone-600">
                Admin arizangizni ko‘rib chiqmoqda. Tasdiqlangach shu yerda va studiyada xabar ko‘rasiz va kitob joylay olasiz.
              </p>
              <Link href="/kabinet" className="btn btn-secondary mt-5">Kabinetga qaytish</Link>
            </Card>
          ) : status === 'suspended' ? (
            <Alert tone="error" title="Yozuvchi akkauntingiz to‘xtatilgan">
              Batafsil ma’lumot uchun <Link href="/yordam" className="underline">yordam bo‘limiga</Link> yozing.
            </Alert>
          ) : (
            <Card>
              <h2 className="section-title">{status === 'rejected' ? 'Arizani qayta yuborish' : 'Yozuvchilikka ariza'}</h2>
              <p className="mt-1 text-sm text-stone-600">Ma’lumotlaringizni to‘g‘ri kiriting: admin siz bilan shu raqam orqali bog‘lanadi.</p>
              {status === 'rejected' && (
                <Alert tone="warning" title="Oldingi arizangiz rad etilgan" className="mt-4">
                  {rejection || 'Sabab ko‘rsatilmagan.'} Kamchiliklarni to‘g‘rilab qayta yuboring.
                </Alert>
              )}
              <form onSubmit={submit} className="mt-5 space-y-5">
                {error && <Alert tone="error">{error}</Alert>}
                <WriterApplicationFields value={form} onChange={setForm} />
                <button type="submit" disabled={busy} className="btn btn-primary w-full sm:w-auto">
                  {busy && <Spinner />} Arizani yuborish
                </button>
              </form>
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Daromad misoli</p>
            <p className="mt-3 text-sm text-stone-600">Kitob narxi: <b className="text-stone-900">30 000 so‘m</b></p>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-stone-600">Sizga (70%)</span><b className="text-emerald-700">21 000 so‘m</b></div>
              <div className="flex justify-between"><span className="text-stone-600">Platforma (30%)</span><span className="text-stone-500">9 000 so‘m</span></div>
            </div>
            <p className="mt-4 rounded-xl bg-stone-50 p-3 text-xs leading-relaxed text-stone-600">
              100 ta sotuv = <b>2 100 000 so‘m</b> daromad.
            </p>
          </Card>
          <Card>
            <BookOpen className="h-5 w-5 text-stone-400" />
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              Savollaringiz bormi? <Link href="/yordam" className="font-semibold text-emerald-800 underline">Yordam</Link> bo‘limiga yozing.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
