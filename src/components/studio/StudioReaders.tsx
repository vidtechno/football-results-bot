'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Users, Eye, BookCheck } from 'lucide-react';
import { api } from '@/lib/client/api';
import { Alert, Card, Spinner, Tabs } from '@/components/ui/kit';

type Row = {
  work_id: string;
  title: string;
  cover_url: string | null;
  readers_all: number;
  rating: number;
  rating_count: number;
  readers_today: number;
  readers_week: number;
  readers_month: number;
  views_today: number;
  views_week: number;
  views_month: number;
  completed_month: number;
  completed_total: number;
  reviews_month: number;
};
type Data = {
  totals: Record<string, number>;
  by_work: Row[];
  daily: Array<{ day: string; readers: number; views: number }>;
};
type P = 'today' | 'week' | 'month';
const LABEL: Record<P, string> = { today: 'Bugun', week: 'Shu hafta', month: 'Shu oy' };

export function StudioReaders() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [p, setP] = useState<P>('week');
  useEffect(() => {
    void api<{ stats: Data }>('/api/studio/reading-stats').then((r) => (r.ok ? setData(r.data.stats) : setError(r.error)));
  }, []);
  if (error) return <Alert tone="error">{error}</Alert>;
  if (!data) return <div className="flex justify-center py-8"><Spinner /></div>;
  const t = data.totals;
  const max = Math.max(1, ...data.daily.map((d) => Math.max(d.readers, d.views)));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="section-title">O‘quvchilar</h2>
        <Tabs value={p} onChange={setP} items={(['today', 'week', 'month'] as P[]).map((v) => ({ value: v, label: LABEL[v] }))} />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric icon={Users} label={`O‘qiganlar · ${LABEL[p].toLowerCase()}`} value={t[`readers_${p}`]} hint="kamida bitta bobni ochgan odamlar" />
        <Metric icon={Eye} label={`Kitob sahifasi ko‘rildi · ${LABEL[p].toLowerCase()}`} value={t[`views_${p}`]} />
        <Metric icon={Users} label="Jami o‘quvchilar" value={t.readers_all} hint="boshidan beri" />
        <Metric icon={BookCheck} label="Oxirigacha o‘qiganlar" value={t.completed_total} />
      </div>

      <Card>
        <p className="mb-3 text-sm font-semibold text-stone-700">Oxirgi 30 kun</p>
        <div className="flex h-28 items-end gap-[3px]">
          {data.daily.map((d) => (
            <div key={d.day} className="flex h-full flex-1 items-end gap-[1px]" title={`${d.day}\nO‘qiganlar: ${d.readers}\nKo‘rishlar: ${d.views}`}>
              <div className="w-1/2 rounded-t bg-sky-300" style={{ height: `${(d.views / max) * 100}%`, minHeight: d.views ? 2 : 0 }} />
              <div className="w-1/2 rounded-t bg-emerald-600" style={{ height: `${(d.readers / max) * 100}%`, minHeight: d.readers ? 2 : 0 }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-4 text-xs text-stone-600">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-emerald-600" />O‘qiganlar</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-sky-300" />Sahifa ko‘rishlari</span>
        </div>
      </Card>

      {data.by_work.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Kitob</th>
                <th className="px-3 py-3 text-right">Bugun</th>
                <th className="px-3 py-3 text-right">Hafta</th>
                <th className="px-3 py-3 text-right">Oy</th>
                <th className="px-3 py-3 text-right">Jami o‘quvchi</th>
                <th className="px-3 py-3 text-right">Tugatgan</th>
                <th className="px-3 py-3 text-right">Baho</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data.by_work.map((w) => (
                <tr key={w.work_id}>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="relative h-11 w-8 shrink-0 overflow-hidden rounded bg-stone-200">
                        {w.cover_url && <Image src={w.cover_url} alt="" fill sizes="32px" className="object-cover" />}
                      </span>
                      <span className="font-semibold text-stone-900">{w.title}</span>
                    </div>
                  </td>
                  <Cell r={w.readers_today} v={w.views_today} />
                  <Cell r={w.readers_week} v={w.views_week} />
                  <Cell r={w.readers_month} v={w.views_month} />
                  <td className="px-3 py-2.5 text-right font-semibold">{w.readers_all}</td>
                  <td className="px-3 py-2.5 text-right">{w.completed_total}</td>
                  <td className="px-3 py-2.5 text-right">{w.rating_count ? `★ ${Number(w.rating).toFixed(1)}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 py-2 text-xs text-stone-500">Har bir katakda: o‘qiganlar soni (kichik raqam — kitob sahifasi necha marta ko‘rilgani).</p>
        </div>
      )}
    </div>
  );
}

function Cell({ r, v }: { r: number; v: number }) {
  return (
    <td className="px-3 py-2.5 text-right">
      <span className="font-bold text-stone-900">{r}</span>
      <span className="ml-1 text-[11px] text-stone-400">/{v}</span>
    </td>
  );
}

function Metric({ icon: Icon, label, value, hint }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-stone-500">{label}</p>
        <Icon className="h-4 w-4 text-stone-400" />
      </div>
      <p className="mt-2 text-2xl font-extrabold text-stone-900">{Number(value || 0).toLocaleString('ru-RU')}</p>
      {hint && <p className="mt-0.5 text-[11px] text-stone-500">{hint}</p>}
    </div>
  );
}
