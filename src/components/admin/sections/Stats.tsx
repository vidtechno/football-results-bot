'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, UserPlus, PenTool, Activity, BookOpen, FileText, MessageSquare, ShoppingBag, Eye, Star, TrendingUp, Sparkles } from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatSom } from '@/lib/config/platform';
import { Alert, Card, PageHeader, StatCard, Tabs } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { Cover, LoadingBlock } from '../shared';

type TopKey = 'read' | 'sold' | 'viewed' | 'rated' | 'newest';

export function Stats(_: SectionProps) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [top, setTop] = useState<TopKey>('read');
  useEffect(() => {
    void api('/api/admin/stats').then((r) => (r.ok ? setData(r.data) : setError(r.error)));
  }, []);
  if (error) return <Alert tone="error">{error}</Alert>;
  if (!data) return <LoadingBlock />;
  const u = data.users;
  const w = data.works;
  const s = data.sales;

  return (
    <div className="space-y-6">
      <PageHeader title="Statistika" subtitle="Foydalanuvchilar, kitoblar va o‘qish ko‘rsatkichlari. Kunlar Toshkent vaqti bo‘yicha hisoblanadi." />

      <section className="space-y-3">
        <h2 className="section-title">Foydalanuvchilar</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard tone="dark" label="Jami foydalanuvchilar" value={u.total.toLocaleString('ru-RU')} icon={Users} />
          <StatCard label="Bugun qo‘shildi" value={u.today} icon={UserPlus} />
          <StatCard label="Shu hafta (7 kun)" value={u.week} icon={UserPlus} />
          <StatCard label="Shu oy (30 kun)" value={u.month} icon={UserPlus} />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Faol (24 soat)" value={u.active1} icon={Activity} hint={`7 kun: ${u.active7} · 30 kun: ${u.active30}`} />
          <StatCard label="Kitob o‘qiganlar (7 kun)" value={u.readersWeek} icon={BookOpen} />
          <StatCard label="Xaridorlar" value={u.buyers} icon={ShoppingBag} hint="kamida 1 ta kitob sotib olgan" />
          <StatCard label="Yozuvchilar" value={u.writers} icon={PenTool} hint={u.writersPending ? `${u.writersPending} ta ariza kutmoqda` : 'arizalar yo‘q'} />
        </div>
      </section>

      <Card>
        <h2 className="section-title mb-4">Oxirgi 30 kun: ro‘yxatdan o‘tish va sotuvlar</h2>
        <DailyChart daily={data.daily} />
      </Card>

      <section className="space-y-3">
        <h2 className="section-title">Kitoblar</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Saytdagi kitoblar" value={w.published} icon={BookOpen} hint={`${w.free} bepul · ${w.paid} pullik`} />
          <StatCard label="Shu oy qo‘shildi" value={w.newMonth} icon={Sparkles} hint={`${w.pending} ta tekshiruvda · ${w.archived} arxivda`} />
          <StatCard label="E’lon qilingan boblar" value={w.chapters} icon={FileText} />
          <StatCard label="Sharhlar" value={w.reviews} icon={MessageSquare} hint={`Shu oy: ${w.reviewsMonth}`} />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Sotuvlar bugun" value={s.today} icon={ShoppingBag} />
          <StatCard label="Sotuvlar (7 kun)" value={s.week} icon={ShoppingBag} />
          <StatCard label="Sotuvlar (30 kun)" value={s.month} icon={ShoppingBag} />
          <StatCard label="Jami sotuvlar" value={s.total} icon={TrendingUp} />
        </div>
      </section>

      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="section-title">Kitoblar reytingi</h2>
          <Tabs
            value={top}
            onChange={setTop}
            items={[
              { value: 'read', label: 'Eng ko‘p o‘qilgan' },
              { value: 'sold', label: 'Eng ko‘p sotilgan' },
              { value: 'viewed', label: 'Eng ko‘p ko‘rilgan' },
              { value: 'rated', label: 'Eng yuqori baho' },
              { value: 'newest', label: 'Eng yangi' },
            ]}
          />
        </div>
        <TopList rows={data.top[top]} metric={top} />
      </Card>
    </div>
  );
}

function DailyChart({ daily }: { daily: Array<{ day: string; signups: number; purchases: number }> }) {
  const max = Math.max(1, ...daily.map((d) => Math.max(d.signups, d.purchases)));
  return (
    <div>
      <div className="flex h-40 items-end gap-[3px]">
        {daily.map((d) => (
          <div key={d.day} className="flex h-full flex-1 items-end gap-[1px]" title={`${d.day}\nRo‘yxatdan o‘tdi: ${d.signups}\nSotuv: ${d.purchases}`}>
            <div className="w-1/2 rounded-t bg-violet-400" style={{ height: `${(d.signups / max) * 100}%`, minHeight: d.signups ? 2 : 0 }} />
            <div className="w-1/2 rounded-t bg-emerald-600" style={{ height: `${(d.purchases / max) * 100}%`, minHeight: d.purchases ? 2 : 0 }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-stone-400">
        <span>{daily[0]?.day.slice(5)}</span>
        <span>{daily[daily.length - 1]?.day.slice(5)}</span>
      </div>
      <div className="mt-2 flex gap-4 text-xs text-stone-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-violet-400" />Yangi foydalanuvchilar</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-emerald-600" />Sotuvlar</span>
      </div>
    </div>
  );
}

function TopList({ rows, metric }: { rows: any[]; metric: TopKey }) {
  if (!rows?.length) return <p className="py-8 text-center text-sm text-stone-500">Hozircha ma’lumot yo‘q</p>;
  const value = (w: any) =>
    metric === 'read' ? `${Number(w.unique_readers_count || 0)} o‘quvchi`
    : metric === 'sold' ? `${Number(w.sales_count || 0)} ta sotuv`
    : metric === 'viewed' ? `${Number(w.view_count || 0)} ko‘rish`
    : metric === 'rated' ? `★ ${Number(w.average_rating || 0).toFixed(1)} (${w.rating_count})`
    : new Date(w.published_at).toLocaleDateString('uz-UZ');
  return (
    <ol className="divide-y divide-stone-100">
      {rows.map((w, i) => (
        <li key={w.id} className="flex items-center gap-3 py-2.5">
          <span className="w-5 text-center text-sm font-bold text-stone-400">{i + 1}</span>
          <Cover src={w.cover_url} title={w.title} w={36} />
          <div className="min-w-0 flex-1">
            <Link href={`/asarlar/${w.slug}`} target="_blank" className="block truncate font-semibold text-stone-900 hover:underline">{w.title}</Link>
            <p className="truncate text-xs text-stone-500">
              {w.author_name} · {w.access_type === 'free' ? 'Bepul' : formatSom(w.full_work_price)}
            </p>
          </div>
          <div className="shrink-0 text-right text-sm">
            <p className="font-bold text-stone-900">{value(w)}</p>
            <p className="text-[11px] text-stone-500"><Eye className="mr-0.5 inline h-3 w-3" />{Number(w.view_count || 0)} · <Star className="mr-0.5 inline h-3 w-3" />{Number(w.average_rating || 0).toFixed(1)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
