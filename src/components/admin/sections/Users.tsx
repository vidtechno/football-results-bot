'use client';

import React, { useState } from 'react';
import { KeyRound, Lock, Unlock, Wallet } from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatSom } from '@/lib/config/platform';
import { Alert, Badge, EmptyBox, Field, Modal, PageHeader, Spinner, StatusBadge, formatDate } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { Avatar, ConfirmModal, LoadingBlock, Pager, SearchBox, useAdminList } from '../shared';

export function UsersSection(_: SectionProps) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAdminList('/api/admin/users', { q, page });
  const [pw, setPw] = useState<any>(null);
  const [adj, setAdj] = useState<any>(null);
  const [block, setBlock] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const post = async (id: string, body: Record<string, unknown>, success: string) => {
    const res = await api(`/api/admin/users/${id}`, { method: 'POST', body });
    if (!res.ok) return res.error;
    setMsg(success);
    setTimeout(() => setMsg(null), 4000);
    await reload();
    return null;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Foydalanuvchilar"
        subtitle="Bloklash, parol o‘rnatish (masalan, “manbora” yozuvchi akkaunti uchun) va balansni qo‘lda tuzatish."
        actions={<SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Username yoki ism" />}
      />
      {msg && <Alert tone="success">{msg}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {loading && !data ? (
        <LoadingBlock />
      ) : !data?.items.length ? (
        <EmptyBox title="Foydalanuvchi topilmadi" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <ul className="divide-y divide-stone-100">
            {data.items.map((u: any) => (
              <li key={u.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar src={u.avatar_url} name={u.display_name} size={40} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold text-stone-900">{u.display_name || u.username}</p>
                      {u.is_admin && <Badge tone="violet">Admin</Badge>}
                      {u.writer_status && <><span className="text-xs text-stone-400">yozuvchi:</span><StatusBadge status={u.writer_status} /></>}
                      {u.is_blocked && <Badge tone="red">Bloklangan</Badge>}
                    </div>
                    <p className="text-sm text-stone-500">@{u.username} · ro‘yxatdan o‘tgan: {formatDate(u.created_at)}</p>
                  </div>
                </div>
                <div className="flex gap-4 text-sm">
                  <div><p className="text-xs text-stone-500">Balans</p><p className="font-bold">{formatSom(u.balance)}</p></div>
                  {u.writer_status && <div><p className="text-xs text-stone-500">Daromad</p><p className="font-bold">{formatSom(u.earnings)}</p></div>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-secondary btn-sm" onClick={() => setAdj(u)}><Wallet className="h-4 w-4" /> Balans</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => setPw(u)}><KeyRound className="h-4 w-4" /> Parol</button>
                  {!u.is_admin &&
                    (u.is_blocked ? (
                      <button className="btn btn-secondary btn-sm" onClick={async () => { const e = await post(u.id, { action: 'unblock' }, 'Blokdan chiqarildi'); if (e) setMsg(e); }}>
                        <Unlock className="h-4 w-4" /> Blokdan chiqarish
                      </button>
                    ) : (
                      <button className="btn btn-danger-soft btn-sm" onClick={() => setBlock(u)}><Lock className="h-4 w-4" /> Bloklash</button>
                    ))}
                </div>
              </li>
            ))}
          </ul>
          <div className="px-4 pb-4"><Pager page={data.page} size={data.size} total={data.total} onPage={setPage} /></div>
        </div>
      )}

      <PasswordModal user={pw} onClose={() => setPw(null)} onSubmit={(password) => post(pw.id, { action: 'set_password', password }, `@${pw.username} uchun yangi parol o‘rnatildi`)} />
      <AdjustModal user={adj} onClose={() => setAdj(null)} onSubmit={(b) => post(adj.id, { action: 'adjust', ...b }, 'Balans yangilandi')} />
      <BlockModal user={block} onClose={() => setBlock(null)} onSubmit={(reason) => post(block.id, { action: 'block', reason }, 'Foydalanuvchi bloklandi')} />
    </div>
  );
}

function PasswordModal({ user, onClose, onSubmit }: { user: any; onClose: () => void; onSubmit: (pw: string) => Promise<string | null> }) {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  React.useEffect(() => { setPw(''); setErr(null); }, [user]);
  return (
    <Modal
      open={!!user}
      onClose={onClose}
      title={`Yangi parol: @${user?.username || ''}`}
      size="sm"
      footer={<><button className="btn btn-ghost" onClick={onClose}>Bekor qilish</button><button className="btn btn-primary" disabled={busy || pw.length < 8} onClick={async () => { setBusy(true); const e = await onSubmit(pw); setBusy(false); if (e) setErr(e); else onClose(); }}>{busy && <Spinner />} O‘rnatish</button></>}
    >
      <Field label="Yangi parol" required hint="Kamida 8 ta belgi. Foydalanuvchiga parolni xavfsiz yo‘l bilan yetkazing.">
        <input className="input" type="text" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} />
      </Field>
      {err && <Alert tone="error" className="mt-3">{err}</Alert>}
    </Modal>
  );
}

function AdjustModal({ user, onClose, onSubmit }: { user: any; onClose: () => void; onSubmit: (b: { direction: 'credit' | 'debit'; amount: number; reason: string }) => Promise<string | null> }) {
  const [direction, setDirection] = useState<'credit' | 'debit'>('credit');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  React.useEffect(() => { setDirection('credit'); setAmount(''); setReason(''); setErr(null); }, [user]);
  const n = Number(amount.replace(/\s/g, ''));
  return (
    <Modal
      open={!!user}
      onClose={onClose}
      title={`Balansni tuzatish: @${user?.username || ''}`}
      size="sm"
      footer={<><button className="btn btn-ghost" onClick={onClose}>Bekor qilish</button><button className="btn btn-primary" disabled={busy || !(n > 0) || reason.trim().length < 3} onClick={async () => { setBusy(true); const e = await onSubmit({ direction, amount: n, reason }); setBusy(false); if (e) setErr(e); else onClose(); }}>{busy && <Spinner />} Tasdiqlash</button></>}
    >
      <div className="space-y-4">
        <p className="text-sm text-stone-600">Joriy balans: <b>{formatSom(user?.balance)}</b>. Bu faqat istisno holatlar uchun (masalan, to‘lov xatosini tuzatish). Har bir amal jurnalga yoziladi.</p>
        <div className="flex gap-2">
          <button className={`chip ${direction === 'credit' ? 'chip-on' : 'chip-off'}`} onClick={() => setDirection('credit')}>+ Qo‘shish</button>
          <button className={`chip ${direction === 'debit' ? 'chip-on' : 'chip-off'}`} onClick={() => setDirection('debit')}>− Yechish</button>
        </div>
        <Field label="Summa (so‘m)" required><input className="input" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d\s]/g, ''))} /></Field>
        <Field label="Sabab" required><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Masalan: to‘lov tizimi xatosi tuzatildi" /></Field>
        {err && <Alert tone="error">{err}</Alert>}
      </div>
    </Modal>
  );
}

function BlockModal({ user, onClose, onSubmit }: { user: any; onClose: () => void; onSubmit: (reason: string) => Promise<string | null> }) {
  const [reason, setReason] = useState('');
  React.useEffect(() => setReason(''), [user]);
  return (
    <ConfirmModal open={!!user} title={`Bloklash: @${user?.username || ''}`} confirmLabel="Bloklash" tone="danger" onClose={onClose} onConfirm={() => onSubmit(reason)}>
      <p className="mb-3 text-sm text-stone-600">Bloklangan foydalanuvchi saytga kira olmaydi. Sotib olgan kitoblari va balansi saqlanib qoladi.</p>
      <Field label="Sabab (ichki izoh)"><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
    </ConfirmModal>
  );
}
