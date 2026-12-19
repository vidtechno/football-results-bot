'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, LogOut, Mail, MonitorSmartphone, Send } from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatSom, TX_LABELS } from '@/lib/config/platform';
import { Alert, Badge, Field, Modal, Spinner, StatusBadge, Tabs, formatDate, formatDateTime } from '@/components/ui/kit';
import { Avatar, ConfirmModal, Cover, DEVICE_LABEL, LoadingBlock, OnlineDot, timeAgo } from '../shared';

type DetailTab = 'overview' | 'reading' | 'money' | 'devices' | 'log';

const DEVICE_EVENT: Record<string, string> = {
  login: 'Kirdi',
  blocked: 'Qurilma limiti sababli rad etildi',
  revoked_by_user: 'O‘zi qurilmani chiqardi',
  revoked_by_admin: 'Admin qurilmadan chiqardi',
};

const AUDIT_LABEL: Record<string, string> = {
  block_user: 'Bloklandi',
  unblock_user: 'Blokdan chiqarildi',
  set_user_password: 'Parol o‘rnatildi',
  message_user: 'Xabar yuborildi',
  revoke_user_devices: 'Qurilmalardan chiqarildi',
  adjust_wallet: 'Balans tuzatildi',
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 text-sm">
      <span className="text-stone-500">{label}</span>
      <span className="text-right font-medium text-stone-900">{children || '—'}</span>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-stone-50 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-0.5 text-lg font-extrabold text-stone-900">{value}</p>
    </div>
  );
}

export function UserDetailModal({
  userId,
  onClose,
  onAction,
}: {
  userId: string | null;
  onClose: () => void;
  onAction: (id: string, body: Record<string, unknown>, success: string) => Promise<string | null>;
}) {
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<DetailTab>('overview');
  const [msgOpen, setMsgOpen] = useState(false);
  const [revoke, setRevoke] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    const res = await api(`/api/admin/users/${userId}`);
    if (res.ok) { setD(res.data); setErr(null); } else setErr(res.error);
  }, [userId]);

  useEffect(() => {
    setD(null); setErr(null); setTab('overview'); setNotice(null);
    void load();
  }, [load]);

  const act = async (body: Record<string, unknown>, success: string) => {
    if (!userId) return 'Xato';
    const e = await onAction(userId, body, success);
    if (!e) { setNotice(success); await load(); }
    return e;
  };

  const p = d?.profile;
  return (
    <Modal open={!!userId} onClose={onClose} size="xl" title={p ? (p.display_name || p.username) : 'Foydalanuvchi'}>
      {err && <Alert tone="error">{err}</Alert>}
      {!d && !err ? <LoadingBlock /> : d && (
        <div className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-3">
              <span className="relative">
                <Avatar src={p.avatar_url} name={p.display_name || p.username} size={56} />
                <OnlineDot on={d.online} className="absolute bottom-0 right-0 rounded-full ring-2 ring-white" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="font-display text-lg font-bold">@{p.username}</p>
                  {p.is_admin && <Badge tone="violet">Admin</Badge>}
                  {d.author && <StatusBadge status={d.author.status} />}
                  {d.state?.is_blocked && <Badge tone="red">Bloklangan</Badge>}
                </div>
                <p className="text-sm text-stone-500">
                  {d.online ? <span className="font-semibold text-emerald-700">Hozir onlayn{d.presence?.path ? ` · ${d.presence.path}` : ''}</span> : <>Oxirgi faollik: {timeAgo(d.state?.last_seen_at)}</>}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-secondary btn-sm" onClick={() => setMsgOpen(true)}><Send className="h-4 w-4" /> Xabar yuborish</button>
              {!p.is_admin && d.devices.length > 0 && (
                <button className="btn btn-danger-soft btn-sm" onClick={() => setRevoke(true)}><LogOut className="h-4 w-4" /> Qurilmalardan chiqarish</button>
              )}
              {d.author?.status === 'approved' && (
                <Link href={`/mualliflar/${p.username}`} target="_blank" className="btn btn-ghost btn-sm">Profil →</Link>
              )}
            </div>
          </div>
          {notice && <Alert tone="success">{notice}</Alert>}

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Mini label="Balans" value={formatSom(d.wallet.balance)} />
            <Mini label="Jami to‘ldirgan" value={formatSom(d.invoices.filter((i: any) => i.status === 'paid').reduce((s: number, i: any) => s + Number(i.paid_amount || i.amount || 0), 0))} />
            <Mini label="O‘qish (30 kun)" value={`${d.activity.minutes} daq`} />
            <Mini label="Kitoblar" value={d.reading.length} />
          </div>

          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'overview', label: 'Umumiy' },
              { value: 'reading', label: 'O‘qish' },
              { value: 'money', label: 'Moliya' },
              { value: 'devices', label: `Qurilmalar (${d.devices.length})` },
              { value: 'log', label: 'Jurnal' },
            ]}
          />

          {tab === 'overview' && (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="divide-y divide-stone-100">
                <Row label="Ism">{p.display_name}</Row>
                <Row label="Email">{d.auth?.email || p.email ? <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5 text-stone-400" />{d.auth?.email || p.email}</span> : null}</Row>
                <Row label="Email tasdiqlangan">{d.auth?.email_confirmed_at ? formatDate(d.auth.email_confirmed_at) : 'yo‘q'}</Row>
                <Row label="Telefon">{d.auth?.phone || d.author?.phone}</Row>
                <Row label="Telegram">{p.telegram_username || d.author?.telegram_username ? `@${(p.telegram_username || d.author?.telegram_username).replace(/^@/, '')}` : null}</Row>
                <Row label="Kirish usuli">{d.auth?.provider}</Row>
              </div>
              <div className="divide-y divide-stone-100">
                <Row label="Ro‘yxatdan o‘tgan">{formatDateTime(p.created_at)}</Row>
                <Row label="Oxirgi kirish (parol bilan)">{formatDateTime(d.auth?.last_sign_in_at)}</Row>
                <Row label="Oxirgi faollik">{formatDateTime(d.state?.last_seen_at)}</Row>
                <Row label="Kutubxonada">{d.counts.library} ta kitob</Row>
                <Row label="Xatcho‘plar">{d.counts.bookmarks}</Row>
                <Row label="Kuzatayotgan mualliflar">{d.counts.following}</Row>
                {d.state?.is_blocked && <Row label="Bloklash sababi">{d.state.blocked_reason}</Row>}
              </div>
              {d.author && (
                <div className="rounded-2xl border border-stone-200 p-4 md:col-span-2">
                  <p className="mb-2 font-bold">Yozuvchi ma’lumotlari</p>
                  <div className="grid gap-x-6 sm:grid-cols-2">
                    <Row label="Taxallus">{d.author.pen_name}</Row>
                    <Row label="To‘liq ism">{d.author.full_name}</Row>
                    <Row label="Hudud">{d.author.region}</Row>
                    <Row label="Daromad (yechish mumkin)">{formatSom(d.wallet.earnings_available)}</Row>
                  </div>
                  {d.works.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {d.works.map((w: any) => <Badge key={w.id} tone={w.status === 'published' && !w.is_archived ? 'green' : 'neutral'}>{w.title}</Badge>)}
                    </div>
                  )}
                </div>
              )}
              {d.support.length > 0 && (
                <div className="md:col-span-2">
                  <p className="mb-2 font-bold">Yordam murojaatlari</p>
                  <ul className="space-y-1 text-sm">
                    {d.support.map((t: any) => <li key={t.id} className="flex justify-between gap-2"><span className="truncate">{t.subject || 'Murojaat'}</span><span className="flex items-center gap-2 text-stone-500">{formatDate(t.created_at)} <StatusBadge status={t.status} /></span></li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {tab === 'reading' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Mini label="Faol kunlar (30)" value={d.activity.days} />
                <Mini label="Daqiqa" value={d.activity.minutes} />
                <Mini label="Sahifa" value={d.activity.pages} />
                <Mini label="Tugatilgan bob" value={d.activity.chapters} />
              </div>
              {!d.reading.length ? <p className="py-6 text-center text-sm text-stone-500">Hali hech qaysi kitobni o‘qimagan</p> : (
                <ul className="divide-y divide-stone-100">
                  {d.reading.map((r: any) => (
                    <li key={r.work_id} className="flex items-center gap-3 py-2.5">
                      <Cover src={r.work?.cover_url} title={r.work?.title} w={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{r.work?.title || 'Kitob'}</p>
                        <div className="mt-1 h-1.5 max-w-xs overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.min(100, r.percentage || 0)}%` }} /></div>
                      </div>
                      <div className="text-right text-xs text-stone-500">
                        <p className="font-semibold text-stone-800">{r.is_completed ? 'Tugatgan' : `${r.percentage || 0}%`}</p>
                        <p>{timeAgo(r.last_read_at)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === 'money' && (
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <p className="mb-2 font-bold">To‘lovlar (hisob to‘ldirish)</p>
                {!d.invoices.length ? <p className="text-sm text-stone-500">To‘lov yo‘q</p> : (
                  <ul className="divide-y divide-stone-100 text-sm">
                    {d.invoices.map((i: any) => (
                      <li key={i.id} className="flex items-center justify-between gap-2 py-2">
                        <div><p className="font-semibold">{formatSom(i.paid_amount || i.amount)}</p><p className="text-xs text-stone-500">{formatDateTime(i.created_at)}{i.payment_system ? ` · ${i.payment_system}` : ''}</p></div>
                        <StatusBadge status={i.status} />
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mb-2 mt-5 font-bold">Xaridlar</p>
                {!d.purchases.length ? <p className="text-sm text-stone-500">Xarid yo‘q</p> : (
                  <ul className="divide-y divide-stone-100 text-sm">
                    {d.purchases.map((x: any) => (
                      <li key={x.id} className="flex items-center justify-between gap-2 py-2">
                        <div className="min-w-0"><p className="truncate font-semibold"><BookOpen className="mr-1 inline h-3.5 w-3.5 text-stone-400" />{x.work?.title || 'Kitob'}</p><p className="text-xs text-stone-500">{formatDateTime(x.created_at)} · {x.purchase_type === 'chapter' ? 'bob' : 'butun kitob'}</p></div>
                        <span className="font-semibold">{formatSom(x.gross_amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="mb-2 font-bold">Hamyon harakatlari</p>
                {!d.transactions.length ? <p className="text-sm text-stone-500">Harakat yo‘q</p> : (
                  <ul className="divide-y divide-stone-100 text-sm">
                    {d.transactions.map((t: any) => (
                      <li key={t.id} className="flex items-center justify-between gap-2 py-2">
                        <div className="min-w-0"><p className="truncate font-medium">{(TX_LABELS as any)[t.transaction_type] || t.description || t.transaction_type}</p><p className="text-xs text-stone-500">{formatDateTime(t.created_at)}</p></div>
                        <span className={`font-semibold ${Number(t.amount) >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{Number(t.amount) >= 0 ? '+' : ''}{formatSom(t.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {tab === 'devices' && (
            <div className="space-y-5">
              {!d.devices.length ? <p className="text-sm text-stone-500">Faol qurilma yo‘q (hozir hech qayerda kirilmagan)</p> : (
                <ul className="divide-y divide-stone-100">
                  {d.devices.map((v: any) => (
                    <li key={v.id} className="flex items-center gap-3 py-2.5 text-sm">
                      <MonitorSmartphone className="h-5 w-5 text-stone-400" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{v.label}</p>
                        <p className="text-xs text-stone-500">Kirgan: {formatDateTime(v.createdAt)} · faol: {timeAgo(v.lastActiveAt)}{v.ip ? ` · IP ${v.ip}` : ''}</p>
                      </div>
                      {!p.is_admin && (
                        <button className="btn btn-ghost btn-sm" onClick={async () => { const e = await act({ action: 'revoke_devices', sessionIds: [v.id] }, 'Qurilmadan chiqarildi'); if (e) setNotice(e); }}>Chiqarish</button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {d.presence && (
                <p className="text-xs text-stone-500">Oxirgi ko‘rilgan sahifa: {d.presence.path} · {DEVICE_LABEL[d.presence.device_type] || ''} · {timeAgo(d.presence.last_seen_at)}</p>
              )}
              {d.deviceEvents.length > 0 && (
                <div>
                  <p className="mb-2 font-bold">Kirish tarixi</p>
                  <ul className="space-y-1 text-sm">
                    {d.deviceEvents.map((e: any, i: number) => <li key={i} className="flex justify-between gap-2"><span>{DEVICE_EVENT[e.action] || e.action}</span><span className="text-stone-500">{formatDateTime(e.created_at)}</span></li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {tab === 'log' && (
            !d.audit.length ? <p className="text-sm text-stone-500">Bu foydalanuvchi bo‘yicha admin amallari yo‘q</p> : (
              <ul className="divide-y divide-stone-100 text-sm">
                {d.audit.map((a: any) => (
                  <li key={a.id} className="flex justify-between gap-2 py-2">
                    <span>{AUDIT_LABEL[a.action] || a.action}{a.metadata?.reason ? ` — ${a.metadata.reason}` : a.metadata?.title ? ` — ${a.metadata.title}` : ''}</span>
                    <span className="shrink-0 text-stone-500">{formatDateTime(a.created_at)}</span>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      )}

      <MessageModal open={msgOpen} username={p?.username} onClose={() => setMsgOpen(false)} onSubmit={(b) => act({ action: 'message', ...b }, 'Xabar yuborildi — foydalanuvchi bildirishnomalarida ko‘radi')} />
      <ConfirmModal open={revoke} title="Barcha qurilmalardan chiqarish" confirmLabel="Chiqarish" tone="danger" onClose={() => setRevoke(false)} onConfirm={() => act({ action: 'revoke_devices' }, 'Barcha qurilmalardan chiqarildi')}>
        <p className="text-sm text-stone-600">Foydalanuvchi barcha qurilmalarda tizimdan chiqadi va qayta kirishi kerak bo‘ladi. Akkaunt, balans va kitoblari saqlanib qoladi. Bu uning oylik qurilma almashtirish limitiga ta’sir qilmaydi.</p>
      </ConfirmModal>
    </Modal>
  );
}

function MessageModal({ open, username, onClose, onSubmit }: { open: boolean; username?: string; onClose: () => void; onSubmit: (b: { title: string; body: string; link: string }) => Promise<string | null> }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (open) { setTitle(''); setBody(''); setLink(''); setErr(null); } }, [open]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={`Xabar: @${username || ''}`}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Bekor qilish</button><button className="btn btn-primary" disabled={busy || title.trim().length < 2 || body.trim().length < 2} onClick={async () => { setBusy(true); const e = await onSubmit({ title, body, link }); setBusy(false); if (e) setErr(e); else onClose(); }}>{busy && <Spinner />} Yuborish</button></>}
    >
      <div className="space-y-4">
        <p className="text-sm text-stone-600">Xabar foydalanuvchining saytdagi bildirishnomalarida (qo‘ng‘iroqcha) chiqadi.</p>
        <Field label="Sarlavha" required><input className="input" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Matn" required><textarea className="input min-h-[110px]" maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
        <Field label="Havola (ixtiyoriy)" hint="Sayt ichidagi manzil, masalan /asarlar/otkan-kunlar"><input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="/asarlar" /></Field>
        {err && <Alert tone="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
