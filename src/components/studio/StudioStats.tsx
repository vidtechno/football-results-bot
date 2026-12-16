'use client';

import React from 'react';
import Link from 'next/link';
import { BarChart3 } from 'lucide-react';
import { formatSom } from '@/lib/config/platform';
import { Card, EmptyBox } from '@/components/ui/kit';
import type { Period, SalesStats } from './types';

function PeriodCard({ label, p }: { label: string; p: Period }) {
  return (
    <Card className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-wide text-stone-500">{label}</p>
      <p className="text-2xl font-extrabold text-stone-900">{p.count} <span className="text-sm font-semibold text-stone-500">ta sotuv</span></p>
      <dl className="space-y-1 text-sm">
        <div className="flex justify-between"><dt className="text-stone-500">Jami summa</dt><dd className="font-semibold">{formatSom(p.gross)}</dd></div>
        <div className="flex justify-between"><dt className="text-stone-500">Sayt komissiyasi</dt><dd className="font-semibold text-stone-600">−{formatSom(p.commission)}</dd></div>
        <div className="flex justify-between border-t border-stone-100 pt-1"><dt className="font-semibold text-emerald-800">Sizga</dt><dd className="font-bold text-emerald-800">{formatSom(p.net)}</dd></div>
      </dl>
    </Card>
  );
}

export function StudioStats({ stats, commissionPercent }: { stats: SalesStats | null; commissionPercent: number }) {
  if (!stats) return <EmptyBox icon={BarChart3} title="Statistika hali yo‘q" />;
  const max = Math.max(1, ...stats.daily.map((d) => Number(d.net)));
  const byWork = stats.by_work.filter((w) => w.access_type !== 'free' || w.count > 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <PeriodCard label="Bugun" p={stats.today} />
        <PeriodCard label="Shu hafta" p={stats.week} />
        <PeriodCard label="Shu oy" p={stats.month} />
        <PeriodCard label="Jami" p={stats.all} />
      </div>
      <p className="text-xs text-stone-500">
        Har bir sotuvdan {commissionPercent}% sayt komissiyasi, {100 - commissionPercent}% sizniki. Sizning ulushingiz darhol “Yechish mumkin” balansiga tushadi.
      </p>

      <Card>
        <h3 className="section-title mb-4">So‘nggi 30 kun (sizning daromadingiz)</h3>
        <div className="flex h-36 items-end gap-[3px]" role="img" aria-label="Kunlik daromad grafigi">
          {stats.daily.map((d) => (
            <div key={d.day} className="group relative flex-1">
              <div
                className="w-full rounded-t bg-emerald-600/80 transition group-hover:bg-emerald-700"
                style={{ height: `${Math.max(2, (Number(d.net) / max) * 136)}px` }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-stone-900 px-2 py-1 text-[11px] text-white group-hover:block">
                {d.day.slice(5)}: {d.count} ta · {formatSom(d.net)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-stone-400">
          <span>{stats.daily[0]?.day.slice(5)}</span>
          <span>Bugun</span>
        </div>
      </Card>

      <Card pad={false}>
        <h3 className="section-title px-5 pt-5">Kitoblar bo‘yicha</h3>
        {byWork.length === 0 ? (
          <p className="px-5 pb-5 pt-2 text-sm text-stone-500">Hali pullik kitob yoki sotuv yo‘q.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="border-y border-stone-100 bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-5 py-2.5">Kitob</th>
                  <th className="px-3 py-2.5 text-right">Narx</th>
                  <th className="px-3 py-2.5 text-right">Sotuv</th>
                  <th className="px-3 py-2.5 text-right">Jami</th>
                  <th className="px-5 py-2.5 text-right">Sizga</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {byWork.map((w) => (
                  <tr key={w.work_id}>
                    <td className="px-5 py-3 font-medium"><Link href={`/muallif/asar/${w.work_id}`} className="hover:underline">{w.title}</Link></td>
                    <td className="px-3 py-3 text-right text-stone-600">{w.access_type === 'free' ? 'Bepul' : formatSom(w.price)}</td>
                    <td className="px-3 py-3 text-right font-semibold">{w.count}</td>
                    <td className="px-3 py-3 text-right">{formatSom(w.gross)}</td>
                    <td className="px-5 py-3 text-right font-bold text-emerald-800">{formatSom(w.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
