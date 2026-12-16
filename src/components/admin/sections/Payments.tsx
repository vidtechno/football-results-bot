'use client';

import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatSom } from '@/lib/config/platform';
import { Alert, EmptyBox, PageHeader, Spinner, StatusBadge, formatDateTime } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { FilterChips, LoadingBlock, Pager, useAdminList } from '../shared';

type Status = 'all' | 'paid' | 'pending' | 'failed' | 'cancelled' | 'expired';

export function Payments(_: SectionProps) {
  const [status, setStatus] = useState<Status>('all');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAdminList('/api/admin/payments', { status, page });
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(null);

  const recheck = async (id: string) => {
    setBusy(id);
    const res = await api<{ status: string; credited: boolean }>('/api/admin/payments', { method: 'POST', body: { invoiceId: id } });
    setBusy(null);
    if (!res.ok) return setMsg({ tone: 'error', text: res.error });
    setMsg(
      res.data.credited
        ? { tone: 'success', text: 'To‘lov tasdiqlandi va balans to‘ldirildi.' }
        : { tone: 'info', text: `checkout.uz holati: ${res.data.status}` },
    );
    await reload();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="To‘lovlar"
        subtitle="checkout.uz orqali hisob to‘ldirishlar (Payme, Paynet, Uzcard/Humo, Visa/Mastercard). Balans faqat to‘lov tizimi tasdiqlagach avtomatik to‘ldiriladi."
      />
      <FilterChips
        value={status}
        onChange={(v) => { setStatus(v); setPage(1); }}
        items={[
          { value: 'all', label: 'Hammasi' },
          { value: 'paid', label: 'To‘langan' },
          { value: 'pending', label: 'Kutilmoqda' },
          { value: 'failed', label: 'Muvaffaqiyatsiz' },
          { value: 'cancelled', label: 'Bekor qilingan' },
          { value: 'expired', label: 'Muddati o‘tgan' },
        ]}
      />
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {loading && !data ? (
        <LoadingBlock />
      ) : !data?.items.length ? (
        <EmptyBox title="To‘lovlar yo‘q" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Foydalanuvchi</th>
                <th className="px-4 py-3">Summa</th>
                <th className="px-4 py-3">Tizim</th>
                <th className="px-4 py-3">Holat</th>
                <th className="px-4 py-3">Sana</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data.items.map((i: any) => (
                <tr key={i.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{i.user?.display_name || '—'}</p>
                    <p className="text-xs text-stone-500">@{i.user?.username}</p>
                  </td>
                  <td className="px-4 py-3 font-bold">{formatSom(i.amount)}</td>
                  <td className="px-4 py-3">{i.payment_system || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={i.status} /></td>
                  <td className="px-4 py-3 text-xs text-stone-500">{formatDateTime(i.paid_at || i.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    {i.status === 'pending' && (
                      <button className="btn btn-secondary btn-sm" disabled={busy === i.id} onClick={() => recheck(i.id)}>
                        {busy === i.id ? <Spinner /> : <RefreshCw className="h-4 w-4" />} Qayta tekshirish
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 pb-4"><Pager page={data.page} size={data.size} total={data.total} onPage={setPage} /></div>
        </div>
      )}
    </div>
  );
}
