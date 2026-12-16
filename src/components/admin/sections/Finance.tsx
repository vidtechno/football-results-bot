'use client';

import React, { useEffect, useState } from 'react';
import { Percent, TrendingUp, Wallet, Banknote, Users, PenTool, Building2, Clock } from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatSom } from '@/lib/config/platform';
import { Alert, Card, PageHeader, StatCard } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { FilterChips, LoadingBlock } from '../shared';

type Daily = { day: string; topups: number; sales: number; commission: number };

/** Oddiy ustunli grafik: to'ldirishlar va sotuvlar. */
export function MiniBars({ daily }: { daily: Daily[] }) {
  const max = Math.max(1, ...daily.map((d) => Math.max(Number(d.topups), Number(d.sales))));
  if (!daily.length) return <p className="py-8 text-center text-sm text-stone-500">Ma’lumot yo‘q</p>;
  return (
    <div>
      <div className="flex h-40 items-end gap-[3px]">
        {daily.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end gap-[1px]" title={`${d.day}\nTo‘ldirish: ${formatSom(d.topups)}\nSotuv: ${formatSom(d.sales)}\nKomissiya: ${formatSom(d.commission)}`}>
            <div className="w-1/2 rounded-t bg-sky-400/80" style={{ height: `${(Number(d.topups) / max) * 100}%`, minHeight: Number(d.topups) ? 2 : 0 }} />
            <div className="w-1/2 rounded-t bg-emerald-600" style={{ height: `${(Number(d.sales) / max) * 100}%`, minHeight: Number(d.sales) ? 2 : 0 }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-stone-400">
        <span>{daily[0]?.day.slice(5)}</span>
        <span>{daily[daily.length - 1]?.day.slice(5)}</span>
      </div>
      <div className="mt-2 flex gap-4 text-xs text-stone-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-sky-400" />To‘ldirish</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-emerald-600" />Sotuv</span>
      </div>
    </div>
  );
}

export function Finance(_: SectionProps) {
  const [days, setDays] = useState<'7' | '30' | '90' | '365'>('30');
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setData(null);
    void api(`/api/admin/finance?days=${days}`).then((r) => (r.ok ? setData(r.data) : setError(r.error)));
  }, [days]);

  const s = data?.summary || {};
  return (
    <div className="space-y-5">
      <PageHeader title="Moliya hisoboti" subtitle="Har bir sotuvdan 30% platformaga, 70% yozuvchiga. Barcha summalar so‘mda." />
      <FilterChips
        value={days}
        onChange={setDays}
        items={[
          { value: '7', label: '7 kun' },
          { value: '30', label: '30 kun' },
          { value: '90', label: '90 kun' },
          { value: '365', label: '1 yil' },
        ]}
      />
      {error && <Alert tone="error">{error}</Alert>}
      {!data ? (
        <LoadingBlock />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard tone="dark" label="Platforma daromadi (30%)" value={formatSom(s.commission_period)} icon={Percent} hint={`Jami: ${formatSom(s.commission_total)}`} />
            <StatCard label="Sotuvlar" value={formatSom(s.sales_gross_period)} icon={TrendingUp} hint={`${s.sales_count_period || 0} ta sotuv`} />
            <StatCard label="Hisob to‘ldirishlar" value={formatSom(s.topups_period)} icon={Wallet} hint={`${s.topups_count_period || 0} ta to‘lov · jami ${formatSom(s.topups_total)}`} />
            <StatCard label="Yozuvchilarga to‘landi" value={formatSom(s.payouts_paid_period)} icon={Banknote} hint={`Jami: ${formatSom(s.payouts_paid_total)}`} />
          </div>
          <Card>
            <h2 className="section-title mb-4">Kunlik dinamika</h2>
            <MiniBars daily={s.daily || []} />
          </Card>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="O‘quvchilar balansida" value={formatSom(s.reader_balances)} icon={Users} hint="hali sarflanmagan pul" />
            <StatCard label="Yozuvchilar daromadi" value={formatSom(s.author_available)} icon={PenTool} hint="yechish mumkin" />
            <StatCard tone="amber" label="Yechishga band" value={formatSom(s.payouts_pending)} icon={Clock} hint={`${s.payouts_pending_count || 0} ta so‘rov kutmoqda`} />
            <StatCard label="Yozuvchilar ulushi (jami 70%)" value={formatSom(s.author_net_total)} icon={Building2} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="section-title mb-3">Eng ko‘p sotilgan kitoblar</h2>
              <RankTable rows={data.topWorks.map((w: any) => ({ id: w.id, name: w.title, count: w.count, gross: w.gross, extra: w.commission }))} extraLabel="Komissiya" />
            </Card>
            <Card>
              <h2 className="section-title mb-3">Eng ko‘p sotgan yozuvchilar</h2>
              <RankTable rows={data.topAuthors.map((a: any) => ({ id: a.id, name: a.name, count: a.count, gross: a.gross, extra: a.net }))} extraLabel="Yozuvchiga" />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function RankTable({ rows, extraLabel }: { rows: Array<{ id: string; name: string; count: number; gross: number; extra: number }>; extraLabel: string }) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-stone-500">Bu davrda sotuv yo‘q</p>;
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-xs text-stone-500">
        <tr><th className="pb-2">#</th><th className="pb-2">Nomi</th><th className="pb-2 text-right">Soni</th><th className="pb-2 text-right">Summa</th><th className="pb-2 text-right">{extraLabel}</th></tr>
      </thead>
      <tbody className="divide-y divide-stone-100">
        {rows.map((r, i) => (
          <tr key={r.id}>
            <td className="py-2 text-stone-400">{i + 1}</td>
            <td className="py-2 font-semibold">{r.name}</td>
            <td className="py-2 text-right">{r.count}</td>
            <td className="py-2 text-right">{formatSom(r.gross)}</td>
            <td className="py-2 text-right text-stone-600">{formatSom(r.extra)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
