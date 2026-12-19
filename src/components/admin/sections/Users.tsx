'use client';

import React, { useState } from 'react';
import { Download, Eye, KeyRound, Lock, Unlock, Wallet } from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatSom } from '@/lib/config/platform';
import { Alert, Badge, EmptyBox, Field, Modal, PageHeader, Spinner, StatusBadge, formatDate } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { Avatar, ConfirmModal, FilterChips, LoadingBlock, OnlineDot, Pager, SearchBox, timeAgo, useAdminList } from '../shared';
import { UserDetailModal } from './UserDetail';

type UserFilter = 'all' | 'online' | 'active7' | 'new' | 'buyers' | 'writers' | 'blocked' | 'admins';

const FILTERS: Array<{ value: UserFilter; label: string }> = [
  { value: 'all', label: 'Hammasi' },
  { value: 'online', label: '🟢 Hozir onlayn' },
  { value: 'active7', label: '7 kunda faol' },
  { value: 'new', label: 'Yangi (7 kun)' },
  { value: 'buyers', label: 'To‘lov qilganlar' },
  { value: 'writers', label: 'Yozuvchilar' },
  { value: 'blocked', label: 'Bloklanganlar' },
  { value: 'admins', label: 'Adminlar' },
];

function csvCell(v: unknown): string {
  const t = v === null || v === undefined ? '' : String(v);
  return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function UsersSection(_: SectionProps) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<UserFilter>('all');
  const [sort, setSort] = useState<'new' | 'seen'>('new');
  const { data, error, loading, reload } = useAdminList('/api/admin/users', { q, page, filter, sort });
  const [pw, setPw] = useState<any>(null);
  const [adj, setAdj] = useState<any>(null);
  const [block, setBlock] = useState<any>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Onlayn filtri ochiq bo'lsa ro'yxat o'zi yangilanib tursin
  React.useEffect(() => {
    if (filter !== 'online') return;
    const t = setInterval(() => void reload(), 20_000);
    return () => clearInterval(t);
  }, [filter, reload]);

  const post = async (id: string, body: Record<string, unknown>, success: string) => {
    const res = await api(`/api/admin/users/${id}`, { method: 'POST', body });
    if (!res.ok) return res.error;
    setMsg(success);
    setTimeout(() => setMsg(null), 4000);
    await reload();
    return null;
  };

  const exportCsv = async () => {
    setExporting(true);
    const rows: any[] = [];
    for (let p = 1; p <= 100; p++) {
      const qs = new URLSearchParams({ q, filter, sort, page: String(p), size: '100' });
      const res = await api<any>(`/api/admin/users?${qs.toString()}`);
      if (!res.ok) { setMsg(res.error); break; }
      rows.push(...res.data.items);
      if (rows.length >= res.data.total || !res.data.items.length) break;
    }
    const head = ['Ism', 'Username', 'Email', 'Telegram', 'Ro‘yxatdan o‘tgan', 'Oxirgi faollik', 'Balans', 'Jami to‘ldirgan', 'Xaridlar', 'O‘qiyotgan kitoblar', 'Yozuvchi', 'Bloklangan'];
    const lines = [head, ...rows.map((u) => [u.display_name, u.username, u.email, u.telegram_username, u.created_at, u.last_seen_at, u.balance, u.topup_total, u.purchases_count, u.reading_count, u.writer_status || '', u.is_blocked ? 'ha' : ''])];
    const blob = new Blob(['\ufeff' + lines.map((l) => l.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `manbora-foydalanuvchilar-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    setExporting(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Foydalanuvchilar"
        subtitle="Har bir foydalanuvchini bosib, to‘liq ma’lumotini ko‘ring: qurilmalar, o‘qiyotgan kitoblari, to‘lovlari va faolligi."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Ism, username, email yoki telegram" />
            <button className="btn btn-secondary btn-sm" onClick={exportCsv} disabled={exporting}>{exporting ? <Spinner /> : <Download className="h-4 w-4" />} CSV</button>
          </div>
        }
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips value={filter} onChange={(v) => { setFilter(v); setPage(1); }} items={FILTERS} />
        <select className="input w-auto py-1.5 text-sm" value={sort} onChange={(e) => { setSort(e.target.value as 'new' | 'seen'); setPage(1); }}>
          <option value="new">Avval yangi a’zolar</option>
          <option value="seen">Avval oxirgi faollar</option>
        </select>
      </div>
      {msg && <Alert tone="success">{msg}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {loading && !data ? (
        <LoadingBlock />
      ) : !data?.items.length ? (
        <EmptyBox title="Foydalanuvchi topilmadi" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <p className="border-b border-stone-100 px-4 py-2.5 text-xs font-semibold text-stone-500">Topildi: {data.total}</p>
          <ul className="divide-y divide-stone-100">
            {data.items.map((u: any) => (
              <li key={u.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
                <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setDetail(u.id)}>
                  <span className="relative">
                    <Avatar src={u.avatar_url} name={u.display_name} size={42} />
                    <OnlineDot on={u.online} className="absolute -bottom-0.5 -right-0.5 rounded-full ring-2 ring-white" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold text-stone-900 hover:text-emerald-700">{u.display_name || u.username}</p>
                      {u.is_admin && <Badge tone="violet">Admin</Badge>}
                      {u.writer_status && <><span className="text-xs text-stone-400">yozuvchi:</span><StatusBadge status={u.writer_status} /></>}
                      {u.is_blocked && <Badge tone="red">Bloklangan</Badge>}
                      {u.topup_total > 0 && <Badge tone="green">Mijoz</Badge>}
                    </div>
                    <p className="truncate text-sm text-stone-500">@{u.username}{u.email ? ` · ${u.email}` : ''}</p>
                    <p className="text-xs text-stone-400">
                      {u.online ? <span className="font-semibold text-emerald-700">Hozir onlayn</span> : <>Oxirgi faollik: {timeAgo(u.last_seen_at)}</>}
                      {' · '}a’zo: {formatDate(u.created_at)}
                    </p>
                  </div>
                </button>
                <div className="grid shrink-0 grid-cols-2 gap-3 whitespace-nowrap text-sm sm:grid-cols-4 lg:w-[25rem]">
                  <div><p className="text-xs text-stone-500">Balans</p><p className="font-bold">{formatSom(u.balance)}</p></div>
                  <div><p className="text-xs text-stone-500">To‘ldirgan</p><p className="font-bold">{formatSom(u.topup_total)}</p></div>
                  <div><p className="text-xs text-stone-500">Xarid</p><p className="font-bold">{u.purchases_count}</p></div>
                  <div><p className="text-xs text-stone-500">O‘qiyapti</p><p className="font-bold">{u.reading_count}</p></div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 lg:max-w-[13rem] lg:justify-end">
                  <button className="btn btn-primary btn-sm" onClick={() => setDetail(u.id)}><Eye className="h-4 w-4" /> Batafsil</button>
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

      <UserDetailModal userId={detail} onClose={() => setDetail(null)} onAction={post} />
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
