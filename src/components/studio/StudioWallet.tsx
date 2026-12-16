'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Banknote, Info, ArrowDownLeft, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatSom, countWords, PLATFORM_RULES, TX_LABELS } from '@/lib/config/platform';
import { Alert, Card, EmptyBox, Field, Modal, Spinner, StatusBadge, formatDateTime } from '@/components/ui/kit';
import type { Overview } from './types';

function formatCard(v: string) {
  return v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatPhone(v: string) {
  const d = v.replace(/\D/g, '').replace(/^998/, '').slice(0, 9);
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
  return parts.length ? `+998 ${parts.join(' ')}` : '';
}

const PAYOUT_STEP: Record<string, string> = {
  pending: 'So‘rov qabul qilindi, admin ko‘rib chiqadi',
  under_review: 'Admin ko‘rib chiqmoqda',
  approved: 'Tasdiqlandi, o‘tkazilmoqda',
  paid: 'Pul kartangizga o‘tkazildi',
  rejected: 'Rad etildi — summa balansingizga qaytdi',
  cancelled: 'Bekor qilindi — summa balansingizga qaytdi',
};

export function StudioWallet({ data, onChanged }: { data: Overview; onChanged: () => void }) {
  const min = data.settings?.minimumPayout || PLATFORM_RULES.minimumPayout;
  const available = Number(data.stats?.available || 0);
  const reserved = Number(data.stats?.reserved || 0);
  const paidOut = Number(data.stats?.paid_out || 0);
  const hasOpen = data.payouts.some((p) => ['pending', 'under_review', 'approved'].includes(p.status));
  const canWithdraw = available >= min && !hasOpen;

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ amount: '', cardNumber: '', cardHolder: '', phone: '', note: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const words = countWords(form.note);
  const amountNum = Number(form.amount.replace(/\D/g, '') || 0);

  async function submit() {
    setSaving(true);
    setError(null);
    const res = await api('/api/studio/payouts', {
      method: 'POST',
      body: { ...form, amount: amountNum, cardNumber: form.cardNumber.replace(/\D/g, '') },
    });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setOpen(false);
    setDone(true);
    setForm({ amount: '', cardNumber: '', cardHolder: '', phone: '', note: '' });
    onChanged();
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-950 bg-gradient-to-br from-emerald-900 to-stone-900 p-5 text-white sm:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-100/80">Yechish mumkin</p>
          <p className="mt-1 text-3xl font-extrabold">{formatSom(available)}</p>
          <button
            type="button"
            disabled={!canWithdraw}
            onClick={() => {
              setForm((f) => ({ ...f, amount: String(available) }));
              setOpen(true);
            }}
            className="btn btn-accent mt-4 w-full disabled:opacity-50"
          >
            <Banknote className="h-4 w-4" /> Pulni yechish
          </button>
          {!canWithdraw && (
            <p className="mt-2 text-xs text-emerald-100/80">
              {hasOpen ? 'Ochiq so‘rovingiz bor — u yakunlanishini kuting.' : `Eng kam yechish summasi — ${formatSom(min)}. Yana ${formatSom(Math.max(0, min - available))} kerak.`}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">So‘rovda (band)</p>
          <p className="mt-1 text-2xl font-extrabold">{formatSom(reserved)}</p>
          <p className="mt-1 text-xs text-stone-500">Admin o‘tkazgach shu yerdan chiqadi</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Jami yechib olingan</p>
          <p className="mt-1 text-2xl font-extrabold">{formatSom(paidOut)}</p>
        </div>
      </div>

      {done && <Alert tone="success" title="So‘rov yuborildi">Pul 1–5 ish kuni ichida kartangizga tushadi. Holatini quyida kuzatib boring.</Alert>}

      <Card pad={false}>
        <h3 className="section-title px-5 pt-5">Pul yechish so‘rovlari</h3>
        {data.payouts.length === 0 ? (
          <p className="px-5 pb-5 pt-2 text-sm text-stone-500">Hali so‘rov yubormagansiz.</p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-100">
            {data.payouts.map((p) => (
              <li key={p.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-lg font-bold">{formatSom(p.requested_amount)}</span>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-1 text-sm text-stone-600">{p.masked_card} · {p.full_legal_name}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-stone-700">
                  {p.status === 'paid' && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                  {PAYOUT_STEP[p.status] || p.status}
                  {p.paid_at ? ` · ${formatDateTime(p.paid_at)}` : ''}
                </p>
                {p.admin_note && (
                  <p className={`mt-2 rounded-xl px-3 py-2 text-sm ${p.status === 'rejected' ? 'bg-rose-50 text-rose-800' : 'bg-stone-50 text-stone-700'}`}>
                    <strong>Admin izohi:</strong> {p.admin_note}
                  </p>
                )}
                <p className="mt-1 text-xs text-stone-400">Yuborilgan: {formatDateTime(p.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card pad={false}>
        <h3 className="section-title px-5 pt-5">Tranzaksiyalar tarixi</h3>
        {data.earnings.length === 0 ? (
          <div className="p-5"><EmptyBox title="Hali tranzaksiya yo‘q" text="Kitobingiz sotilganda daromad shu yerda ko‘rinadi." /></div>
        ) : (
          <ul className="mt-3 divide-y divide-stone-100">
            {data.earnings.map((t) => {
              const plus = Number(t.amount) > 0;
              return (
                <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${plus ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
                    {plus ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{TX_LABELS[t.transaction_type] || t.description || t.transaction_type}</span>
                    <span className="text-xs text-stone-500">{formatDateTime(t.created_at)}</span>
                  </span>
                  <span className={`text-sm font-bold ${plus ? 'text-emerald-700' : 'text-stone-700'}`}>{plus ? '+' : ''}{formatSom(t.amount)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Pulni kartaga yechish"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Bekor qilish</button>
            <button type="button" className="btn btn-primary" disabled={saving || words > PLATFORM_RULES.payoutNoteMaxWords} onClick={submit}>
              {saving && <Spinner />} So‘rov yuborish
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Summa" htmlFor="po-amount" required hint={`Kamida ${formatSom(min)}, ko‘pi bilan ${formatSom(available)}`}>
            <input id="po-amount" inputMode="numeric" className="input" value={amountNum ? amountNum.toLocaleString('ru-RU') : ''} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/\D/g, '') })} />
          </Field>
          <Field label="Karta raqami" htmlFor="po-card" required hint="Uzcard, Humo, Visa yoki Mastercard">
            <input id="po-card" inputMode="numeric" autoComplete="cc-number" className="input font-mono tracking-wider" placeholder="8600 0000 0000 0000" value={formatCard(form.cardNumber)} onChange={(e) => setForm({ ...form, cardNumber: e.target.value })} />
          </Field>
          <Field label="Karta egasining ism-familiyasi" htmlFor="po-holder" required>
            <input id="po-holder" autoComplete="cc-name" className="input" placeholder="Ism Familiya" value={form.cardHolder} onChange={(e) => setForm({ ...form, cardHolder: e.target.value })} />
          </Field>
          <Field label="Bog‘lanish uchun telefon" htmlFor="po-phone" required>
            <input id="po-phone" inputMode="tel" autoComplete="tel" className="input" placeholder="+998 90 123 45 67" value={formatPhone(form.phone)} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label="Xabar (ixtiyoriy)" htmlFor="po-note" counter={`${words}/${PLATFORM_RULES.payoutNoteMaxWords} so‘z`} error={words > PLATFORM_RULES.payoutNoteMaxWords ? 'Xabar 50 so‘zdan oshmasin' : null}>
            <textarea id="po-note" className="input min-h-[80px]" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </Field>
          <div className="flex gap-2.5 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Pul 1–5 ish kuni ichida kartangizga tushadi. Muammo bo‘lsa, saytning <Link href="/yordam" className="font-semibold underline">Yordam</Link> bo‘limiga yozing.
            </p>
          </div>
          {error && <Alert tone="error">{error}</Alert>}
        </div>
      </Modal>
    </div>
  );
}
