'use client';

import React, { useState } from 'react';
import { Eye, CheckCircle2, X, Copy, Phone } from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatSom } from '@/lib/config/platform';
import { Alert, Card, EmptyBox, Field, PageHeader, Spinner, StatusBadge, formatDateTime } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { ConfirmModal, FilterChips, LoadingBlock, Pager, ReasonModal, useAdminList } from '../shared';

type Status = 'open' | 'paid' | 'rejected' | 'all';

export function Payouts({ onChanged }: SectionProps) {
  const [status, setStatus] = useState<Status>('open');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAdminList('/api/admin/payouts', { status, page });
  const [cards, setCards] = useState<Record<string, string>>({});
  const [revealing, setRevealing] = useState<string | null>(null);
  const [paying, setPaying] = useState<any>(null);
  const [rejecting, setRejecting] = useState<any>(null);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const reveal = async (id: string) => {
    setRevealing(id);
    const res = await api<{ card: string }>(`/api/admin/payouts/${id}`, { method: 'POST', body: { action: 'reveal' } });
    setRevealing(null);
    if (res.ok) setCards((c) => ({ ...c, [id]: res.data.card }));
    else setMsg({ tone: 'error', text: res.error });
  };

  const act = async (id: string, body: Record<string, unknown>, success: string) => {
    const res = await api(`/api/admin/payouts/${id}`, { method: 'POST', body });
    if (!res.ok) return res.error;
    setMsg({ tone: 'success', text: success });
    await reload();
    onChanged();
    return null;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pul yechish so‘rovlari"
        subtitle="Yozuvchilar daromadini kartaga yechish uchun so‘rov yuboradi. Pulni bank ilovasi orqali o‘tkazing, keyin “O‘tkazildi” tugmasini bosing."
      />
      <FilterChips
        value={status}
        onChange={(v) => { setStatus(v); setPage(1); }}
        items={[
          { value: 'open', label: 'Kutilayotgan' },
          { value: 'paid', label: 'O‘tkazilgan' },
          { value: 'rejected', label: 'Rad etilgan' },
          { value: 'all', label: 'Hammasi' },
        ]}
      />
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {loading && !data ? (
        <LoadingBlock />
      ) : !data?.items.length ? (
        <EmptyBox title={status === 'open' ? 'Kutilayotgan so‘rovlar yo‘q' : 'So‘rovlar yo‘q'} />
      ) : (
        <div className="space-y-3">
          {data.items.map((p: any) => {
            const open = ['pending', 'under_review', 'approved'].includes(p.status);
            const card = cards[p.id];
            return (
              <Card key={p.id}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xl font-extrabold text-stone-900">{formatSom(p.requested_amount)}</span>
                      <StatusBadge status={p.status} />
                    </div>
                    <p><b>Yozuvchi:</b> {p.author?.display_name} (@{p.author?.username})</p>
                    <p><b>Karta egasi:</b> {p.full_legal_name}</p>
                    <p className="flex flex-wrap items-center gap-2">
                      <b>Karta:</b>
                      <span className="font-mono tracking-wider">{card || p.masked_card}</span>
                      {open && !card && (
                        <button className="text-xs font-semibold text-emerald-700 hover:underline" disabled={revealing === p.id} onClick={() => reveal(p.id)}>
                          {revealing === p.id ? <Spinner /> : <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" />To‘liq ko‘rsatish</span>}
                        </button>
                      )}
                      {card && (
                        <button className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700" onClick={() => navigator.clipboard?.writeText(card.replace(/\s/g, ''))}>
                          <Copy className="h-3.5 w-3.5" /> Nusxa
                        </button>
                      )}
                    </p>
                    {p.phone && <p className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> <a href={`tel:${p.phone}`} className="hover:underline">{p.phone}</a></p>}
                    {p.author_note && <p className="rounded-lg bg-stone-50 p-2 text-stone-700"><b>Xabar:</b> {p.author_note}</p>}
                    {p.admin_note && <p className="text-stone-600"><b>Admin izohi:</b> {p.admin_note}</p>}
                    <p className="text-xs text-stone-500">So‘rov: {formatDateTime(p.created_at)}{p.paid_at ? ` · O‘tkazildi: ${formatDateTime(p.paid_at)}` : ''}</p>
                  </div>
                  {open && (
                    <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                      <button className="btn btn-primary btn-sm" onClick={() => { setNote(''); setPaying(p); }}>
                        <CheckCircle2 className="h-4 w-4" /> O‘tkazildi
                      </button>
                      <button className="btn btn-danger-soft btn-sm" onClick={() => setRejecting(p)}>
                        <X className="h-4 w-4" /> Rad etish
                      </button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
          <Pager page={data.page} size={data.size} total={data.total} onPage={setPage} />
        </div>
      )}

      <ConfirmModal
        open={!!paying}
        title="Pul o‘tkazildimi?"
        confirmLabel="Ha, o‘tkazildi"
        onClose={() => setPaying(null)}
        onConfirm={() => act(paying.id, { action: 'paid', note }, 'So‘rov “o‘tkazildi” deb belgilandi. Yozuvchiga xabar yuborildi.')}
      >
        <p className="mb-3 text-sm text-stone-600">
          <b>{formatSom(paying?.requested_amount)}</b> — {paying?.full_legal_name} kartasiga o‘tkazganingizni tasdiqlang. Bu amalni qaytarib bo‘lmaydi.
        </p>
        <Field label="Izoh (masalan, tranzaksiya raqami)">
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </ConfirmModal>
      <ReasonModal
        open={!!rejecting}
        title="So‘rovni rad etish"
        description="Mablag‘ yozuvchining hisobiga qaytariladi va u sababni ko‘radi."
        onClose={() => setRejecting(null)}
        onSubmit={(reason) => act(rejecting.id, { action: 'reject', reason }, 'So‘rov rad etildi, mablag‘ yozuvchiga qaytarildi.')}
      />
    </div>
  );
}
