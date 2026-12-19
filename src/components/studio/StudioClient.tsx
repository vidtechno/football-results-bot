'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus, BookOpen, BarChart3, Wallet, Clock, PenTool, Eye, ShoppingBag, Star } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { api } from '@/lib/client/api';
import { formatSom } from '@/lib/config/platform';
import { Alert, Badge, Card, EmptyBox, PageHeader, Spinner, Tabs } from '@/components/ui/kit';
import { StudioStats } from './StudioStats';
import { StudioReaders } from './StudioReaders';
import { StudioDailyChart } from './StudioDailyChart';
import { StudioWallet } from './StudioWallet';
import { type Overview, workStatusLine } from './types';

type Tab = 'kitoblar' | 'statistika' | 'hamyon';

export function StudioClient() {
  const { user, profile, isLoading } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const initial = (sp.get('tab') as Tab) || 'kitoblar';
  const [tab, setTab] = useState<Tab>(['kitoblar', 'statistika', 'hamyon'].includes(initial) ? initial : 'kitoblar');
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await api<Overview>('/api/studio/overview');
    if (res.ok) setData(res.data);
    else setError(res.error);
  }, []);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/kirish?returnUrl=/muallif');
    if (user) void load();
  }, [isLoading, user, router, load]);

  const changeTab = (t: Tab) => {
    setTab(t);
    router.replace(t === 'kitoblar' ? '/muallif' : `/muallif?tab=${t}`, { scroll: false });
  };

  if (isLoading || (!data && !error)) return <div className="flex justify-center py-20"><Spinner className="h-6 w-6" /></div>;
  if (error) return <Alert tone="error">{error}</Alert>;
  if (!data) return null;

  const status = data.author?.status;
  if (status !== 'approved') {
    return (
      <div className="mx-auto max-w-xl py-6">
        {status === 'pending' ? (
          <Card className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700"><Clock className="h-7 w-7" /></div>
            <h1 className="font-display text-2xl font-bold">Arizangiz tekshirilmoqda</h1>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              Admin yozuvchilik arizangizni ko‘rib chiqmoqda. Tasdiqlangach shu yerda kitob joylay olasiz. Odatda 1–2 ish kuni ichida.
            </p>
            <Link href="/yordam" className="btn btn-secondary mt-5">Savol bo‘lsa — Yordam</Link>
          </Card>
        ) : status === 'rejected' ? (
          <Alert tone="error" title="Arizangiz rad etildi">
            {data.author?.rejection_reason} <Link href="/yozuvchi-bolish" className="font-semibold underline">Qayta topshirish</Link>
          </Alert>
        ) : status === 'suspended' ? (
          <Alert tone="error" title="Yozuvchi akkauntingiz to‘xtatilgan">Batafsil ma’lumot uchun Yordam bo‘limiga yozing.</Alert>
        ) : (
          <EmptyBox icon={PenTool} title="Siz hali yozuvchi emassiz" text="Kitob chiqarish uchun yozuvchilikka ariza topshiring." action={<Link href="/yozuvchi-bolish" className="btn btn-primary">Ariza topshirish</Link>} />
        )}
      </div>
    );
  }

  const stats = data.stats;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Yozuvchi studiyasi"
        subtitle="Kitoblaringiz, sotuvlar va daromad — bir joyda."
        actions={
          <>
            {profile?.username && <Link href={`/mualliflar/${profile.username}`} className="btn btn-secondary btn-sm">Profilim</Link>}
            <Link href="/muallif/asar/yangi" className="btn btn-primary"><Plus className="h-4 w-4" /> Yangi kitob</Link>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-emerald-950 bg-gradient-to-br from-emerald-900 to-stone-900 p-4 text-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-100/80">Yechish mumkin</p>
          <p className="mt-1 text-xl font-extrabold">{formatSom(stats?.available || 0)}</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Bugun</p>
          <p className="mt-1 text-xl font-extrabold">{stats?.today.count || 0} ta</p>
          <p className="text-xs text-stone-500">{formatSom(stats?.today.net || 0)}</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Shu oy</p>
          <p className="mt-1 text-xl font-extrabold">{stats?.month.count || 0} ta</p>
          <p className="text-xs text-stone-500">{formatSom(stats?.month.net || 0)}</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Kitoblar</p>
          <p className="mt-1 text-xl font-extrabold">{data.works.length}</p>
          <p className="text-xs text-stone-500">{data.works.filter((w) => w.status === 'published' && !w.is_archived).length} ta saytda</p>
        </div>
      </div>

      <div className="mb-5">
        <Tabs
          value={tab}
          onChange={changeTab}
          items={[
            { value: 'kitoblar', label: <span className="flex items-center gap-1.5"><BookOpen className="h-4 w-4" /> Kitoblarim</span>, count: data.works.length },
            { value: 'statistika', label: <span className="flex items-center gap-1.5"><BarChart3 className="h-4 w-4" /> Statistika</span> },
            { value: 'hamyon', label: <span className="flex items-center gap-1.5"><Wallet className="h-4 w-4" /> Hamyon</span> },
          ]}
        />
      </div>

      {tab === 'kitoblar' &&
        (data.works.length === 0 ? (
          <EmptyBox
            icon={BookOpen}
            title="Birinchi kitobingizni qo‘shing"
            text="Nom, muqova, tavsif va boblarni kiriting, so‘ng tekshiruvga yuboring. Admin tasdiqlagach kitob saytda chiqadi."
            action={<Link href="/muallif/asar/yangi" className="btn btn-primary"><Plus className="h-4 w-4" /> Yangi kitob</Link>}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {data.works.map((w) => {
              const st = workStatusLine(w);
              return (
                <Link key={w.id} href={`/muallif/asar/${w.id}`} className="card flex gap-4 p-3 transition hover:border-emerald-300 hover:shadow-md sm:p-4">
                  <span className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                    {w.cover_url ? (
                      <Image src={w.cover_url} alt="" fill sizes="80px" className="object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center"><BookOpen className="h-6 w-6 text-stone-300" /></span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-stone-900">{w.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge tone={st.tone}>{st.label}</Badge>
                      <Badge tone="neutral">{w.access_type === 'free' ? 'Bepul' : formatSom(w.full_work_price)}</Badge>
                    </span>
                    <span className="mt-1.5 block text-xs leading-snug text-stone-500">{st.hint}</span>
                    <span className="mt-2 flex flex-wrap gap-3 text-xs text-stone-500">
                      <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> {w.chapter_counts.total} bob</span>
                      <span className="flex items-center gap-1"><ShoppingBag className="h-3.5 w-3.5" /> {w.sales_count}</span>
                      <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {w.view_count}</span>
                      {w.rating_count > 0 && <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5" /> {Number(w.average_rating).toFixed(1)}</span>}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        ))}

      {tab === 'statistika' && (
        <div className="space-y-8">
          <StudioDailyChart />
          <StudioReaders />
          <div className="space-y-4">
            <h2 className="section-title">Sotuvlar va daromad</h2>
            <StudioStats stats={stats} commissionPercent={data.settings?.commissionPercent || 30} />
          </div>
        </div>
      )}
      {tab === 'hamyon' && <StudioWallet data={data} onChanged={load} />}
    </div>
  );
}
