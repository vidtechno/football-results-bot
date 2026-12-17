'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MonitorSmartphone } from 'lucide-react';
import { api } from '@/lib/client/api';
import { Alert, Card, Spinner } from '@/components/ui/kit';

type Device = { id: string; label: string; lastActiveAt: string; current: boolean };

function ago(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const min = Math.round(Math.max(0, Date.now() - d.getTime()) / 60000);
  if (min < 2) return 'hozir';
  if (min < 60) return `${min} daqiqa oldin`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} soat oldin`;
  return `${Math.round(h / 24)} kun oldin`;
}

export function DevicesCard() {
  const [data, setData] = useState<{ maxDevices: number; remainingRevokes: number; devices: Device[] } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await api('/api/auth/devices');
    if (res.ok) setData(res.data);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function revoke(id: string) {
    setBusyId(id);
    setMsg(null);
    const res = await api('/api/auth/devices', { method: 'POST', body: { sessionId: id } });
    setBusyId(null);
    if (!res.ok) return setMsg({ tone: 'error', text: res.error });
    setMsg({ tone: 'success', text: 'Qurilma akkauntdan chiqarildi' });
    void load();
  }

  return (
    <Card className="mt-6 space-y-4">
      <h2 className="section-title flex items-center gap-2">
        <MonitorSmartphone className="h-5 w-5 text-stone-400" /> Qurilmalar
      </h2>
      <p className="text-sm text-stone-600">
        Bitta akkauntdan bir vaqtda {data?.maxDevices ?? 2} ta qurilmada foydalanish mumkin. Notanish qurilmani ko‘rsangiz, uni chiqaring va parolingizni almashtiring.
      </p>
      {!data ? (
        <div className="py-4"><Spinner /></div>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200">
          {data.devices.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="min-w-0">
                <span className="block truncate font-semibold text-stone-900">
                  {d.label}
                  {d.current && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Shu qurilma</span>}
                </span>
                <span className="block text-xs text-stone-500">Oxirgi faollik: {ago(d.lastActiveAt)}</span>
              </span>
              {!d.current && (
                <button
                  type="button"
                  disabled={busyId !== null || data.remainingRevokes <= 0}
                  onClick={() => revoke(d.id)}
                  className="btn btn-secondary shrink-0 text-sm"
                >
                  {busyId === d.id && <Spinner />} Chiqarish
                </button>
              )}
            </li>
          ))}
          {data.devices.length === 0 && <li className="px-4 py-3 text-sm text-stone-500">Qurilmalar topilmadi</li>}
        </ul>
      )}
      {data && (
        <p className="text-xs text-stone-500">Bu oy yana {data.remainingRevokes} marta qurilma chiqarishingiz mumkin.</p>
      )}
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
    </Card>
  );
}
