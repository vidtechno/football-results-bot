'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/client/api';
import { Alert, Card, Field, PageHeader, Spinner, Tabs, formatDateTime } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { LoadingBlock, Pager, useAdminList } from '../shared';

const ACTION_LABELS: Record<string, string> = {
  approve_work: 'Kitobni tasdiqladi',
  reject_work: 'Kitobni rad etdi',
  approve_chapter: 'Bobni tasdiqladi',
  reject_chapter: 'Bobni rad etdi',
  approve_work_revision: 'Kitob tahririni tasdiqladi',
  reject_work_revision: 'Kitob tahririni rad etdi',
  approve_chapter_revision: 'Bob tahririni tasdiqladi',
  reject_chapter_revision: 'Bob tahririni rad etdi',
  writer_approve: 'Yozuvchini tasdiqladi',
  writer_reject: 'Yozuvchi arizasini rad etdi',
  writer_suspend: 'Yozuvchini to‘xtatdi',
  writer_restore: 'Yozuvchini qayta faollashtirdi',
  mark_payout_paid: 'Pul yechishni “o‘tkazildi” qildi',
  reveal_payout_card: 'Karta raqamini ko‘rdi',
  block_user: 'Foydalanuvchini blokladi',
  unblock_user: 'Blokdan chiqardi',
  set_user_password: 'Parol o‘rnatdi',
  wallet_adjustment_credit: 'Balansga qo‘shdi',
  wallet_adjustment_debit: 'Balansdan yechdi',
  update_settings: 'Sozlamalarni o‘zgartirdi',
  admin_edit_work: 'Kitobni tahrirladi',
  recheck_invoice: 'To‘lovni qayta tekshirdi',
};

export function SettingsSection(_: SectionProps) {
  const [tab, setTab] = useState<'settings' | 'audit'>('settings');
  return (
    <div className="space-y-5">
      <PageHeader title="Sozlamalar" subtitle="Platforma qoidalari va adminlar amallari jurnali." />
      <Tabs value={tab} onChange={setTab} items={[{ value: 'settings', label: 'Qoidalar' }, { value: 'audit', label: 'Amallar jurnali' }]} />
      {tab === 'settings' ? <RulesForm /> : <AuditLog />}
    </div>
  );
}

function RulesForm() {
  const [form, setForm] = useState<Record<string, string> | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  useEffect(() => {
    void api<any>('/api/admin/settings').then((r) => {
      if (r.ok) {
        const s = r.data.settings;
        setForm({
          commissionPercent: String(s.commissionPercent),
          minimumPayout: String(s.minimumPayout),
          topupMin: String(s.topupMin),
          topupMax: String(s.topupMax),
          telegramSupport: s.telegramSupport || '',
        });
      }
    });
  }, []);
  if (!form) return <LoadingBlock />;
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  const save = async () => {
    setBusy(true);
    const r = await api('/api/admin/settings', {
      method: 'PATCH',
      body: {
        commissionPercent: Number(form.commissionPercent),
        minimumPayout: Number(form.minimumPayout),
        topupMin: Number(form.topupMin),
        topupMax: Number(form.topupMax),
        telegramSupport: form.telegramSupport,
      },
    });
    setBusy(false);
    setMsg(r.ok ? { tone: 'success', text: 'Saqlandi' } : { tone: 'error', text: r.error });
  };
  return (
    <Card className="max-w-2xl space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Platforma komissiyasi (%)" required hint="Qolgan qismi yozuvchiga. Hozir: 30% / 70%.">
          <input className="input" inputMode="numeric" value={form.commissionPercent} onChange={set('commissionPercent')} />
        </Field>
        <Field label="Minimal pul yechish (so‘m)" required>
          <input className="input" inputMode="numeric" value={form.minimumPayout} onChange={set('minimumPayout')} />
        </Field>
        <Field label="Eng kam to‘ldirish (so‘m)" required>
          <input className="input" inputMode="numeric" value={form.topupMin} onChange={set('topupMin')} />
        </Field>
        <Field label="Eng ko‘p to‘ldirish (so‘m)" required>
          <input className="input" inputMode="numeric" value={form.topupMax} onChange={set('topupMax')} />
        </Field>
        <Field label="Telegram yordam username">
          <input className="input" value={form.telegramSupport} onChange={set('telegramSupport')} placeholder="manbora_admin" />
        </Field>
      </div>
      <Alert tone="info">Komissiya o‘zgarishi faqat yangi sotuvlarga ta’sir qiladi. Oldingi sotuvlar o‘zgarmaydi.</Alert>
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <button className="btn btn-primary" disabled={busy} onClick={save}>{busy && <Spinner />} Saqlash</button>
    </Card>
  );
}

function AuditLog() {
  const [page, setPage] = useState(1);
  const { data, loading } = useAdminList('/api/admin/audit', { page });
  if (loading && !data) return <LoadingBlock />;
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
      <ul className="divide-y divide-stone-100">
        {(data?.items || []).map((l: any) => (
          <li key={l.id} className="flex flex-col gap-1 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="font-semibold">{l.admin?.display_name || 'Tizim'}</span>{' '}
              <span className="text-stone-700">{ACTION_LABELS[l.action] || l.action}</span>
              {l.metadata?.title && <span className="text-stone-500"> — «{l.metadata.title}»</span>}
              {l.metadata?.reason && <p className="text-xs text-stone-500">Sabab: {l.metadata.reason}</p>}
            </div>
            <span className="shrink-0 text-xs text-stone-400">{formatDateTime(l.created_at)}</span>
          </li>
        ))}
        {!data?.items?.length && <li className="p-6 text-center text-sm text-stone-500">Jurnal bo‘sh</li>}
      </ul>
      {data && <div className="px-4 pb-4"><Pager page={data.page} size={data.size} total={data.total} onPage={setPage} /></div>}
    </div>
  );
}
