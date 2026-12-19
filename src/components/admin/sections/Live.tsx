'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Globe, Monitor, Smartphone, Tablet, UserCheck, Users, Eye } from 'lucide-react';
import { api } from '@/lib/client/api';
import { Alert, Badge, Card, EmptyBox, PageHeader, StatCard } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { Avatar, DEVICE_LABEL, LoadingBlock, OnlineDot, timeAgo } from '../shared';

const REFRESH_MS = 15_000;

export function useLive(enabled = true) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const res = await api('/api/admin/live');
    if (res.ok) { setData(res.data); setError(null); } else setError(res.error);
  }, []);
  useEffect(() => {
    if (!enabled) return;
    void load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, REFRESH_MS);
    return () => clearInterval(t);
  }, [enabled, load]);
  return { data, error, reload: load };
}

const DeviceIcon = ({ d, className }: { d: string; className?: string }) =>
  d === 'mobile' ? <Smartphone className={className} /> : d === 'tablet' ? <Tablet className={className} /> : <Monitor className={className} />;

export function Live({ go }: SectionProps) {
  const { data, error } = useLive();
  if (error && !data) return <Alert tone="error">{error}</Alert>;
  if (!data) return <LoadingBlock />;
  const totalDev = Math.max(1, data.devices.mobile + data.devices.tablet + data.devices.desktop);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jonli"
        subtitle={`Hozir saytda kimlar bor. Har ${REFRESH_MS / 1000} soniyada o‘zi yangilanadi; oxirgi ${data.windowMinutes} daqiqada faol bo‘lganlar onlayn hisoblanadi.`}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard tone="dark" label="Hozir onlayn" value={<span className="flex items-center gap-2"><OnlineDot on={data.online > 0} />{data.online}</span>} icon={Activity} hint={`${data.registered} ro‘yxatdan o‘tgan · ${data.guests} mehmon`} />
        <StatCard label="So‘nggi 30 daqiqa" value={data.last30} icon={Eye} hint="tashrifchi" />
        <StatCard label="Bugun tashrif" value={data.todayVisitors} icon={Users} hint="Toshkent vaqti bilan" />
        <StatCard label="Bugun kirgan a’zolar" value={data.todayRegistered} icon={UserCheck} hint="ro‘yxatdan o‘tganlar" />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="section-title mb-3">Onlayn a’zolar</h2>
          {!data.users.length ? (
            <EmptyBox title="Hozir ro‘yxatdan o‘tgan foydalanuvchi onlayn emas" text={data.guests ? `${data.guests} ta mehmon saytni ko‘ryapti.` : undefined} />
          ) : (
            <ul className="divide-y divide-stone-100">
              {data.users.map((u: any) => (
                <li key={u.id} className="flex items-center gap-3 py-2.5">
                  <Avatar src={u.profile?.avatar_url} name={u.profile?.display_name || u.profile?.username} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 font-semibold text-stone-900">
                      <OnlineDot on />
                      <span className="truncate">{u.profile?.display_name || u.profile?.username || 'Foydalanuvchi'}</span>
                      {u.profile?.username && <span className="truncate text-xs font-normal text-stone-500">@{u.profile.username}</span>}
                    </p>
                    <p className="truncate text-xs text-stone-500">{u.page} · saytda {timeAgo(u.since).replace(' oldin', '')}dan beri</p>
                  </div>
                  <DeviceIcon d={u.device} className="h-4 w-4 shrink-0 text-stone-400" />
                </li>
              ))}
            </ul>
          )}
          <button className="mt-3 text-sm font-semibold text-emerald-700" onClick={() => go('users')}>Barcha foydalanuvchilar →</button>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <h2 className="section-title mb-3">Hozir ochiq sahifalar</h2>
            {!data.pages.length ? <p className="text-sm text-stone-500">Hozir hech kim yo‘q</p> : (
              <ul className="space-y-2">
                {data.pages.map((p: any) => (
                  <li key={p.label} className="flex items-center justify-between gap-2 text-sm">
                    <a href={p.path} target="_blank" rel="noreferrer" className="truncate text-stone-800 hover:text-emerald-700">{p.label}</a>
                    <Badge tone="green">{p.count}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <h2 className="section-title mb-3">Qurilmalar</h2>
            <div className="space-y-2">
              {(['mobile', 'desktop', 'tablet'] as const).map((d) => (
                <div key={d} className="text-sm">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-stone-700"><DeviceIcon d={d} className="h-4 w-4" />{DEVICE_LABEL[d]}</span>
                    <span className="font-semibold">{data.devices[d] || 0}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${((data.devices[d] || 0) / totalDev) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </Card>
          {data.referrers.length > 0 && (
            <Card>
              <h2 className="section-title mb-3 flex items-center gap-2"><Globe className="h-4 w-4" /> Qayerdan kelishgan</h2>
              <ul className="space-y-1.5 text-sm">
                {data.referrers.map((r: any) => (
                  <li key={r.host} className="flex justify-between"><span className="truncate text-stone-700">{r.host}</span><span className="font-semibold">{r.count}</span></li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

/** Bosh sahifadagi kichik jonli karta. */
export function LiveMini({ go }: { go: SectionProps['go'] }) {
  const { data } = useLive();
  return (
    <button onClick={() => go('live')} className="flex w-full items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-left transition hover:shadow-md">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white"><Activity className="h-5 w-5" /></span>
      <div className="flex-1">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-800"><OnlineDot on={(data?.online || 0) > 0} /> Hozir saytda</p>
        <p className="text-2xl font-extrabold text-stone-900">{data ? data.online : '…'} <span className="text-sm font-medium text-stone-500">kishi</span></p>
      </div>
      {data && (
        <div className="hidden text-right text-xs text-stone-600 sm:block">
          <p>{data.registered} a’zo · {data.guests} mehmon</p>
          <p>Bugun: {data.todayVisitors} tashrif</p>
        </div>
      )}
    </button>
  );
}
