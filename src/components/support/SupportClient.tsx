'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import clsx from 'clsx';
import { ChevronDown, LifeBuoy, MessageSquarePlus, Send, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { api } from '@/lib/client/api';
import { SUPPORT_CATEGORIES } from '@/lib/admin/supportCategories';
import { Alert, Card, EmptyBox, Field, PageHeader, Spinner, StatusBadge, formatDateTime } from '@/components/ui/kit';
import { FAQ } from './faq';

export function SupportClient() {
  const { user, isLoading } = useAuth();
  const sp = useSearchParams();
  const router = useRouter();
  const [threads, setThreads] = useState<any[] | null>(null);
  const [active, setActive] = useState<string | null>(sp.get('thread'));
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const r = await api<any>('/api/support');
    if (r.ok) setThreads(r.data.threads);
    else setThreads([]);
  }, []);
  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  const open = (id: string | null) => {
    setActive(id);
    setCreating(false);
    router.replace(id ? `/yordam?thread=${id}` : '/yordam', { scroll: false });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <PageHeader title="Yordam" subtitle="Ko‘p beriladigan savollarga javoblar. Javob topmasangiz — adminga to‘g‘ridan-to‘g‘ri yozing." />

      <section>
        <h2 className="section-title mb-3">Ko‘p beriladigan savollar</h2>
        <div className="divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white">
          {FAQ.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-[15px] font-semibold text-stone-900 hover:bg-stone-50">
                {f.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-stone-400 transition group-open:rotate-180" />
              </summary>
              <p className="px-4 pb-4 text-sm leading-relaxed text-stone-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="murojaat">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="section-title">Mening murojaatlarim</h2>
          {user && !creating && (
            <button className="btn btn-primary btn-sm" onClick={() => { setCreating(true); setActive(null); }}>
              <MessageSquarePlus className="h-4 w-4" /> Yangi murojaat
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : !user ? (
          <Card className="text-center">
            <LifeBuoy className="mx-auto h-8 w-8 text-emerald-700" />
            <p className="mt-3 text-sm text-stone-600">Adminga yozish uchun akkauntingizga kiring.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Link href="/kirish?returnUrl=/yordam" className="btn btn-primary">Kirish</Link>
              <Link href="/royxatdan-otish" className="btn btn-secondary">Ro‘yxatdan o‘tish</Link>
            </div>
          </Card>
        ) : creating ? (
          <NewThread onCancel={() => setCreating(false)} onCreated={(id) => { void load(); open(id); }} />
        ) : active ? (
          <ThreadChat id={active} onBack={() => { open(null); void load(); }} />
        ) : threads === null ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : threads.length === 0 ? (
          <EmptyBox icon={LifeBuoy} title="Hali murojaat yo‘q" text="Savolingiz bo‘lsa, yangi murojaat yuboring — admin shu yerda javob beradi." action={<button className="btn btn-primary" onClick={() => setCreating(true)}>Yangi murojaat</button>} />
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            {threads.map((t) => (
              <li key={t.id}>
                <button onClick={() => open(t.id)} className="flex w-full items-center justify-between gap-3 border-b border-stone-100 px-4 py-3 text-left last:border-0 hover:bg-stone-50">
                  <div className="min-w-0">
                    <p className={clsx('truncate text-[15px]', t.user_unread ? 'font-extrabold' : 'font-semibold')}>{t.subject}</p>
                    <p className="text-xs text-stone-500">{SUPPORT_CATEGORIES[t.category] || t.category} · {formatDateTime(t.last_message_at)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {t.user_unread && <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">Yangi javob</span>}
                    <StatusBadge status={t.status} />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function NewThread({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => void }) {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('other');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await api<{ id: string }>('/api/support', { method: 'POST', body: { subject, category, message } });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onCreated(r.data.id);
  };
  return (
    <Card>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Mavzu" required>
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {Object.entries(SUPPORT_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Qisqacha sarlavha" required counter={`${subject.length}/140`}>
          <input className="input" maxLength={140} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Masalan: To‘lov qildim, balans to‘lmadi" />
        </Field>
        <Field label="Xabar" required hint="Muammoni batafsil yozing: qachon, qaysi kitob, qancha summa va h.k.">
          <textarea className="input min-h-[140px]" maxLength={3000} value={message} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        {err && <Alert tone="error">{err}</Alert>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Bekor qilish</button>
          <button className="btn btn-primary" disabled={busy || subject.trim().length < 3 || message.trim().length < 2}>{busy && <Spinner />} Yuborish</button>
        </div>
      </form>
    </Card>
  );
}

function ThreadChat({ id, onBack }: { id: string; onBack: () => void }) {
  const [data, setData] = useState<any>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    void api<any>(`/api/support/${id}`).then((r) => (r.ok ? setData(r.data) : setErr(r.error)));
  }, [id]);
  useEffect(() => endRef.current?.scrollIntoView({ block: 'end' }), [data?.messages?.length]);

  const send = async () => {
    if (!text.trim()) return;
    setBusy(true);
    const r = await api<any>(`/api/support/${id}`, { method: 'POST', body: { message: text } });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setText('');
    setData((d: any) => ({ ...d, messages: r.data.messages, thread: { ...d.thread, status: 'open' } }));
  };

  if (err && !data) return <Alert tone="error">{err}</Alert>;
  if (!data) return <div className="flex justify-center py-10"><Spinner /></div>;
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
      <div className="flex items-center gap-3 border-b border-stone-100 p-4">
        <button className="btn btn-ghost btn-sm" onClick={onBack} aria-label="Orqaga"><ArrowLeft className="h-4 w-4" /></button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{data.thread.subject}</p>
          <p className="text-xs text-stone-500">{SUPPORT_CATEGORIES[data.thread.category]}</p>
        </div>
        <StatusBadge status={data.thread.status} />
      </div>
      <div className="max-h-[55vh] min-h-[240px] space-y-3 overflow-y-auto bg-stone-50/60 p-4">
        {data.messages.map((m: any) => (
          <div key={m.id} className={clsx('flex', m.is_admin ? 'justify-start' : 'justify-end')}>
            <div className={clsx('max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm', m.is_admin ? 'rounded-bl-md border border-stone-200 bg-white' : 'rounded-br-md bg-emerald-800 text-white')}>
              {m.is_admin && <p className="mb-0.5 text-[11px] font-bold text-emerald-700">Manbora yordam</p>}
              <p className="whitespace-pre-line break-words">{m.body}</p>
              <p className={clsx('mt-1 text-[10px]', m.is_admin ? 'text-stone-400' : 'text-emerald-100/80')}>{formatDateTime(m.created_at)}</p>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="border-t border-stone-100 p-3">
        {data.thread.status === 'closed' && <p className="mb-2 text-xs text-stone-500">Murojaat yopilgan. Yangi xabar yozsangiz, u qayta ochiladi.</p>}
        {err && <Alert tone="error" className="mb-2">{err}</Alert>}
        <div className="flex gap-2">
          <textarea className="input min-h-[48px] flex-1" rows={2} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Xabar yozing…" />
          <button className="btn btn-primary self-end" disabled={busy || !text.trim()} onClick={send} aria-label="Yuborish">{busy ? <Spinner /> : <Send className="h-4 w-4" />}</button>
        </div>
      </div>
    </div>
  );
}
