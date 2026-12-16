'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, X, Ban, RotateCcw, Phone, MapPin, Send, ExternalLink } from 'lucide-react';
import { api } from '@/lib/client/api';
import { Alert, Card, EmptyBox, PageHeader, Spinner, StatusBadge, formatDateTime } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { Avatar, FilterChips, LoadingBlock, Pager, ReasonModal, SearchBox, useAdminList } from '../shared';

type Status = 'pending' | 'approved' | 'rejected' | 'suspended' | 'all';

export function Writers({ onChanged }: SectionProps) {
  const [status, setStatus] = useState<Status>('pending');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAdminList('/api/admin/writers', { status, q, page });
  const [modal, setModal] = useState<{ id: string; action: 'reject' | 'suspend'; name: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const act = async (id: string, action: string, reason?: string) => {
    setBusy(id);
    const res = await api(`/api/admin/writers/${id}`, { method: 'POST', body: { action, reason } });
    setBusy(null);
    if (!res.ok) return res.error;
    setMsg({ tone: 'success', text: action === 'approve' || action === 'restore' ? 'Yozuvchi tasdiqlandi va xabardor qilindi.' : 'Saqlandi. Yozuvchiga sabab yuborildi.' });
    await reload();
    onChanged();
    return null;
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Yozuvchilar" subtitle="Faqat tasdiqlangan yozuvchilar kitob joylay oladi. Tasdiqlanmaguncha yozuvchi “tekshirilmoqda” holatini ko‘radi." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips
          value={status}
          onChange={(v) => { setStatus(v); setPage(1); }}
          items={[
            { value: 'pending', label: 'Arizalar' },
            { value: 'approved', label: 'Tasdiqlangan' },
            { value: 'rejected', label: 'Rad etilgan' },
            { value: 'suspended', label: 'To‘xtatilgan' },
            { value: 'all', label: 'Hammasi' },
          ]}
        />
        <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Ism, taxallus yoki telefon" />
      </div>
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {loading && !data ? (
        <LoadingBlock />
      ) : !data?.items.length ? (
        <EmptyBox title={status === 'pending' ? 'Yangi arizalar yo‘q' : 'Hech narsa topilmadi'} />
      ) : (
        <div className="space-y-3">
          {data.items.map((a: any) => (
            <Card key={a.user_id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar src={a.profile?.avatar_url} name={a.full_name || a.pen_name} size={48} />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-stone-900">{a.full_name || a.pen_name}</h3>
                    {a.pen_name && a.full_name && a.pen_name !== a.full_name && <span className="text-sm text-stone-500">({a.pen_name})</span>}
                    <StatusBadge status={a.status} />
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
                    {a.profile?.username && <span>@{a.profile.username}</span>}
                    {a.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{a.phone}</span>}
                    {a.region && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{a.region}</span>}
                    {a.telegram_username && (
                      <a href={`https://t.me/${a.telegram_username.replace(/^@/, '')}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sky-700 hover:underline">
                        <Send className="h-3.5 w-3.5" />@{a.telegram_username.replace(/^@/, '')}
                      </a>
                    )}
                    <span>Ariza: {formatDateTime(a.created_at)}</span>
                    {a.status === 'approved' && <span>{a.published_works} ta kitob</span>}
                  </div>
                  {Array.isArray(a.writing_genres) && a.writing_genres.length > 0 && (
                    <p className="text-sm"><b>Janrlar:</b> {a.writing_genres.join(', ')}</p>
                  )}
                  {a.experience && <p className="whitespace-pre-line text-sm text-stone-700"><b>Tajriba:</b> {a.experience}</p>}
                  {a.biography && <p className="whitespace-pre-line text-sm text-stone-700"><b>O‘zi haqida:</b> {a.biography}</p>}
                  {a.sample_url && (
                    <a href={a.sample_url} target="_blank" rel="noreferrer nofollow" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
                      Namuna ishi <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {a.rejection_reason && a.status !== 'approved' && <Alert tone="warning">Sabab: {a.rejection_reason}</Alert>}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                  {(a.status === 'pending' || a.status === 'rejected') && (
                    <button className="btn btn-primary btn-sm" disabled={busy === a.user_id} onClick={async () => { const e = await act(a.user_id, 'approve'); if (e) setMsg({ tone: 'error', text: e }); }}>
                      {busy === a.user_id ? <Spinner /> : <Check className="h-4 w-4" />} Tasdiqlash
                    </button>
                  )}
                  {a.status === 'pending' && (
                    <button className="btn btn-danger-soft btn-sm" onClick={() => setModal({ id: a.user_id, action: 'reject', name: a.full_name || a.pen_name })}>
                      <X className="h-4 w-4" /> Rad etish
                    </button>
                  )}
                  {a.status === 'approved' && (
                    <>
                      {a.profile?.username && <Link href={`/mualliflar/${a.profile.username}`} target="_blank" className="btn btn-secondary btn-sm">Profil</Link>}
                      <button className="btn btn-danger-soft btn-sm" onClick={() => setModal({ id: a.user_id, action: 'suspend', name: a.full_name || a.pen_name })}>
                        <Ban className="h-4 w-4" /> To‘xtatish
                      </button>
                    </>
                  )}
                  {a.status === 'suspended' && (
                    <button className="btn btn-secondary btn-sm" disabled={busy === a.user_id} onClick={async () => { const e = await act(a.user_id, 'restore'); if (e) setMsg({ tone: 'error', text: e }); }}>
                      <RotateCcw className="h-4 w-4" /> Qayta faollashtirish
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
          <Pager page={data.page} size={data.size} total={data.total} onPage={setPage} />
        </div>
      )}
      <ReasonModal
        open={!!modal}
        title={modal?.action === 'reject' ? `Arizani rad etish: ${modal?.name}` : `Yozuvchini to‘xtatish: ${modal?.name}`}
        confirmLabel={modal?.action === 'reject' ? 'Rad etish' : 'To‘xtatish'}
        description={modal?.action === 'suspend' ? 'To‘xtatilgan yozuvchi yangi kitob yoki bob joylay olmaydi. Mavjud kitoblari saytda qoladi.' : undefined}
        onClose={() => setModal(null)}
        onSubmit={(reason) => act(modal!.id, modal!.action, reason)}
      />
    </div>
  );
}
