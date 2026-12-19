'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShoppingBag, Users, Wallet, Table2, BarChart3 } from 'lucide-react';
import { api } from '@/lib/client/api';
import { Alert, Card, Spinner, Tabs } from '@/components/ui/kit';
import { formatSom } from '@/lib/config/platform';

type Day = { day: string; sales: number; readers: number; revenue: number; gross: number };
type Work = { id: string; title: string };
type Metric = 'sales' | 'readers' | 'revenue';
type Period = '7' | '30' | '90';

const METRICS: Record<Metric, { label: string; icon: React.ComponentType<{ className?: string }>; unit: (n: number) => string }> = {
  sales: { label: 'Sotuvlar', icon: ShoppingBag, unit: (n) => `${n.toLocaleString('ru-RU')} ta` },
  readers: { label: 'O‘quvchilar', icon: Users, unit: (n) => `${n.toLocaleString('ru-RU')} kishi` },
  revenue: { label: 'Daromad', icon: Wallet, unit: (n) => formatSom(n) },
};
const PERIODS: Record<Period, string> = { '7': '7 kun', '30': '30 kun', '90': '90 kun' };
const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const REFRESH_MS = 60_000;

function dayLabel(iso: string) {
  const [, m, d] = iso.split('-').map(Number);
  return `${d}-${MONTHS[m - 1]}`;
}

function shortNumber(n: number) {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)} mln`;
  if (n >= 1_000) return `${+(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)} ming`;
  return String(n);
}

/** Yaxlit shkala: 0 dan yuqoriga 4 ta teng qadam. */
function niceMax(v: number) {
  if (v <= 4) return 4;
  const raw = v / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * pow).find((s) => s >= raw) ?? 10 * pow;
  return step * 4;
}

export function StudioDailyChart() {
  const [days, setDays] = useState<Day[] | null>(null);
  const [works, setWorks] = useState<Work[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<Metric>('sales');
  const [period, setPeriod] = useState<Period>('30');
  const [workId, setWorkId] = useState('');
  const [showTable, setShowTable] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const load = useCallback(async () => {
    const q = new URLSearchParams({ days: period });
    if (workId) q.set('workId', workId);
    const r = await api<{ days: Day[]; works: Work[] }>(`/api/studio/daily-stats?${q}`);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    setDays(r.data.days);
    setWorks(r.data.works);
    setUpdatedAt(new Date());
  }, [period, workId]);

  useEffect(() => {
    void load();
    // Sahifa ochiq va ko'rinib turgan paytda har daqiqada yangilanadi.
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, REFRESH_MS);
    const onVisible = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  const totals = useMemo(() => {
    const t = { sales: 0, readers: 0, revenue: 0 };
    for (const d of days ?? []) {
      t.sales += d.sales;
      t.readers += d.readers;
      t.revenue += d.revenue;
    }
    return t;
  }, [days]);

  const today = days?.[days.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1">
        <h2 className="section-title">Kunlik hisobot</h2>
        <p className="text-sm text-stone-500">
          Har kuni nechta kitob sotilgani, nechta odam o‘qigani va sizga qancha pul tushgani. Toshkent vaqti bilan.
          {updatedAt && <span className="ml-1 text-stone-400">· {updatedAt.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} da yangilandi</span>}
        </p>
      </div>

      {/* Filtrlar — bitta qatorda, grafikdan yuqorida */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={workId}
          onChange={(e) => setWorkId(e.target.value)}
          aria-label="Kitob"
          className="h-10 max-w-full rounded-xl border border-stone-200 bg-white px-3 text-sm font-medium text-stone-800 focus:border-emerald-500 focus:outline-none sm:max-w-xs"
        >
          <option value="">Barcha kitoblar</option>
          {works.map((w) => (
            <option key={w.id} value={w.id}>{w.title}</option>
          ))}
        </select>
        <Tabs value={period} onChange={setPeriod} items={(Object.keys(PERIODS) as Period[]).map((v) => ({ value: v, label: PERIODS[v] }))} />
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {!days && !error && <div className="flex justify-center py-8"><Spinner /></div>}

      {days && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(Object.keys(METRICS) as Metric[]).map((m) => {
              const Icon = METRICS[m].icon;
              const active = metric === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetric(m)}
                  aria-pressed={active}
                  className={`rounded-2xl border p-4 text-left transition ${active ? 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600' : 'border-stone-200/80 bg-white hover:border-stone-300'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-stone-500">{METRICS[m].label} · {PERIODS[period]}</p>
                    <Icon className={`h-4 w-4 ${active ? 'text-emerald-700' : 'text-stone-400'}`} />
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-stone-900">{METRICS[m].unit(totals[m])}</p>
                  <p className="mt-0.5 text-[11px] text-stone-500">Bugun: {METRICS[m].unit(today?.[m] ?? 0)}</p>
                </button>
              );
            })}
          </div>

          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-stone-700">{METRICS[metric].label} — har kuni</p>
              <button
                type="button"
                onClick={() => setShowTable((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-100"
              >
                {showTable ? <BarChart3 className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}
                {showTable ? 'Grafik' : 'Jadval'}
              </button>
            </div>
            {showTable ? <DayTable days={days} /> : <BarChart days={days} metric={metric} />}
            {metric === 'revenue' && (
              <p className="mt-3 text-[11px] text-stone-500">Daromad — platforma ulushi ayirilgandan keyin sizga tushadigan sof summa.</p>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function BarChart({ days, metric }: { days: Day[]; metric: Metric }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = 200;
  const padL = metric === 'revenue' ? 56 : 32;
  const padB = 22;
  const padT = 8;
  const plotW = width - padL;
  const plotH = H - padB - padT;
  const values = days.map((d) => d[metric]);
  const max = niceMax(Math.max(0, ...values));
  const slot = plotW / days.length;
  const barW = Math.max(2, Math.min(28, slot - 2));
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const labelEvery = Math.ceil(days.length / Math.max(2, Math.floor(plotW / 64)));
  const allZero = values.every((v) => v === 0);

  const h = hover !== null ? days[hover] : null;
  const tipLeft = hover !== null ? Math.min(Math.max(padL + slot * hover + slot / 2, 80), width - 80) : 0;

  return (
    <div ref={wrapRef} className="relative">
      <svg width={width} height={H} role="img" aria-label={`${METRICS[metric].label}, har kuni`} className="block select-none">
        {ticks.map((t) => {
          const y = padT + plotH - (t / max) * plotH;
          return (
            <g key={t}>
              <line x1={padL} x2={width} y1={y} y2={y} className={t === 0 ? 'stroke-stone-300' : 'stroke-stone-100'} strokeWidth={1} />
              <text x={padL - 6} y={y + 3.5} textAnchor="end" className="fill-stone-400 text-[10px]">{shortNumber(t)}</text>
            </g>
          );
        })}
        {days.map((d, i) => {
          const v = d[metric];
          const bh = v > 0 ? Math.max(2, (v / max) * plotH) : 0;
          const x = padL + slot * i + (slot - barW) / 2;
          const y = padT + plotH - bh;
          const r = Math.min(4, barW / 2, bh);
          return (
            <g key={d.day}>
              {bh > 0 && (
                <path
                  d={`M${x},${y + bh} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${y + bh} Z`}
                  className={hover === i ? 'fill-emerald-700' : 'fill-emerald-600'}
                />
              )}
              {i % labelEvery === 0 && (
                <text x={padL + slot * i + slot / 2} y={H - 6} textAnchor="middle" className="fill-stone-400 text-[10px]">{dayLabel(d.day)}</text>
              )}
              {/* Sichqoncha uchun ustundan kattaroq maydon */}
              <rect
                x={padL + slot * i}
                y={padT}
                width={slot}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onTouchStart={() => setHover(i)}
              />
            </g>
          );
        })}
      </svg>
      {allZero && (
        <p className="pointer-events-none absolute inset-x-0 top-[38%] text-center text-sm text-stone-400">Bu davrda hali ma’lumot yo‘q</p>
      )}
      {h && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs shadow-lg"
          style={{ left: tipLeft }}
        >
          <p className="font-semibold text-stone-900">{dayLabel(h.day)}</p>
          <p className="mt-1 flex items-center gap-1.5 text-stone-700">
            <span className="h-2 w-2 rounded-sm bg-emerald-600" />
            {METRICS[metric].label}: <b className="text-stone-900">{METRICS[metric].unit(h[metric])}</b>
          </p>
        </div>
      )}
    </div>
  );
}

function DayTable({ days }: { days: Day[] }) {
  return (
    <div className="max-h-80 overflow-auto rounded-xl border border-stone-100">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
          <tr>
            <th className="px-3 py-2">Sana</th>
            <th className="px-3 py-2 text-right">Sotuvlar</th>
            <th className="px-3 py-2 text-right">O‘quvchilar</th>
            <th className="px-3 py-2 text-right">Daromad</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {[...days].reverse().map((d) => (
            <tr key={d.day}>
              <td className="px-3 py-1.5 text-stone-700">{dayLabel(d.day)}</td>
              <td className="px-3 py-1.5 text-right font-semibold text-stone-900">{d.sales}</td>
              <td className="px-3 py-1.5 text-right text-stone-900">{d.readers}</td>
              <td className="px-3 py-1.5 text-right text-stone-900">{formatSom(d.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
