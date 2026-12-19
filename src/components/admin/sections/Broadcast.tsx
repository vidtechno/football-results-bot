'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { api } from '@/lib/client/api';
import { Alert, Card, Field, PageHeader, Spinner, formatDateTime } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { ConfirmModal, LoadingBlock } from '../shared';

const SEGMENTS: Array<{ value: string; label: string; hint: string }> = [
  { value: 'all', label: 'Barcha foydalanuvchilar', hint: 'ro‘yxatdan o‘tgan hamma' },
  { value: 'active30', label: 'Faol (30 kun)', hint: 'oxirgi 30 kunda saytga kirganlar' },
  { value: 'inactive30', label: 'Uzoq kirmaganlar', hint: '30 kundan beri kirmaganlar — qaytarish uchun' },
  { value: 'readers', label: 'Kitobxonlar', hint: 'kamida bitta kitob o‘qishni boshlaganlar' },
  { value: 'buyers', label: 'To‘lov qilganlar', hint: 'hisobini to‘ldirgan mijozlar' },
  { value: 'writers', label: 'Yozuvchilar', hint: 'tasdiqlangan yozuvchilar' },
];

const SEG_LABEL = Object.fromEntries(SEGMENTS.map((s) => [s.value, s.label]));

export function Broadcast(_: SectionProps) {
  const [info, setInfo] = useState<any>(null);
  const [segment, setSegment] = useState('all');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [link, setLink] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await api('/api/admin/broadcast');
    if (res.ok) setInfo(res.data);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const count = info?.counts?.[segment] ?? 0;
  const valid = title.trim().length >= 2 && body.trim().length >= 2;

  return (
    <div className="space-y-5">
      <PageHeader title="Xabar yuborish" subtitle="Foydalanuvchilarga saytdagi bildirishnoma (qo‘ng‘iroqcha) orqali e’lon yuboring: yangi kitob, aksiya, muhim yangilik." />
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      {!info ? <LoadingBlock /> : (
        <div className="grid gap-5 lg:grid-cols-5">
          <Card className="space-y-4 lg:col-span-3">
            <div>
              <p className="mb-2 text-sm font-semibold text-stone-800">Kimga</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {SEGMENTS.map((s) => (
                  <button key={s.value} type="button" onClick={() => setSegment(s.value)} className={`rounded-xl border p-3 text-left transition ${segment === s.value ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600' : 'border-stone-200 hover:bg-stone-50'}`}>
                    <p className="flex items-center justify-between text-sm font-bold">{s.label}<span className="rounded-full bg-stone-100 px-2 text-xs text-stone-700">{info.counts[s.value] ?? 0}</span></p>
                    <p className="text-xs text-stone-500">{s.hint}</p>
                  </button>
                ))}
              </div>
            </div>
            <Field label="Sarlavha" required><input className="input" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Masalan: Yangi kitob qo‘shildi!" /></Field>
            <Field label="Matn" required hint={`${body.length}/1000`}><textarea className="input min-h-[120px]" maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
            <Field label="Havola (ixtiyoriy)" hint="Bosilganda ochiladigan sahifa, masalan /asarlar/otkan-kunlar"><input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="/asarlar" /></Field>
            <div className="flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
              <p className="text-sm text-stone-600"><b>{count}</b> kishiga yuboriladi</p>
              <button className="btn btn-primary" disabled={!valid || !count} onClick={() => setConfirm(true)}><Send className="h-4 w-4" /> Yuborish</button>
            </div>
          </Card>
          <Card className="lg:col-span-2">
            <h2 className="section-title mb-3">Oldin yuborilganlar</h2>
            {!info.history.length ? <p className="text-sm text-stone-500">Hali e’lon yuborilmagan</p> : (
              <ul className="divide-y divide-stone-100">
                {info.history.map((h: any) => (
                  <li key={h.id} className="py-2.5 text-sm">
                    <p className="font-semibold">{h.metadata?.title}</p>
                    <p className="line-clamp-2 text-stone-600">{h.metadata?.body}</p>
                    <p className="mt-0.5 text-xs text-stone-500">{formatDateTime(h.created_at)} · {SEG_LABEL[h.metadata?.segment] || h.metadata?.segment} · {h.metadata?.sent} kishi</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
      <ConfirmModal
        open={confirm}
        title="E’lonni yuborish"
        confirmLabel={`${count} kishiga yuborish`}
        onClose={() => setConfirm(false)}
        onConfirm={async () => {
          const res = await api<any>('/api/admin/broadcast', { method: 'POST', body: { segment, title, body, link } });
          if (!res.ok) return res.error;
          setMsg({ tone: 'success', text: `${res.data.sent} kishiga yuborildi` });
          setTitle(''); setBody(''); setLink('');
          await load();
          return null;
        }}
      >
        <p className="text-sm text-stone-600">«{title}» — {SEG_LABEL[segment]} guruhiga ({count} kishi) yuboriladi. Yuborilgan xabarni qaytarib bo‘lmaydi.</p>
      </ConfirmModal>
    </div>
  );
}
