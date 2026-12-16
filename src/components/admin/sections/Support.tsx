'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send, CheckCircle2, RotateCcw } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/client/api';
import { Alert, Badge, EmptyBox, PageHeader, Spinner, StatusBadge, formatDateTime } from '@/components/ui/kit';
import { SUPPORT_CATEGORIES } from '@/lib/admin/supportCategories';
import type { SectionProps } from '../AdminApp';
import { Avatar, FilterChips, LoadingBlock, useAdminList } from '../shared';

export function Support({ onChanged, initialThread }: SectionProps & { initialThread?: string | null }) {
  const [status, setStatus] = useState<'active' | 'closed' | 'all'>('active');
  const { data, loading, reload } = useAdminList('/api/admin/support', { status });
  const [active, setActive] = useState<string | null>(initialThread || null);

  return (
    <div className="space-y-5">
      <PageHeader title="Yordam chati" subtitle="Foydalanuvchilar “Yordam” bo‘limidan yozgan murojaatlar. Javobingiz ularga bildirishnoma bo‘lib boradi." />
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className={clsx('space-y-3', active && 'hidden lg:block')}>
          <FilterChips value={status} onChange={setStatus} items={[{ value: 'active', label: 'Ochiq' }, { value: 'closed', label: 'Yopilgan' }, { value: 'all', label: 'Hammasi' }]} />
          {loading && !data ? (
            <LoadingBlock />
          ) : !data?.items.length ? (
            <EmptyBox title="Murojaatlar yo‘q" />
          ) : (
            <ul className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
              {data.items.map((t: any) => (
                <li key={t.id}>
                  <button
                    onClick={() => setActive(t.id)}
                    className={clsx('flex w-full gap-3 border-b border-stone-100 p-3 text-left last:border-0 hover:bg-stone-50', active === t.id && 'bg-emerald-50')}
                  >
                    <Avatar src={t.user?.avatar_url} name={t.user?.display_name} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={clsx('truncate text-sm', t.admin_unread ? 'font-extrabold' : 'font-semibold')}>{t.subject}</p>
                        {t.admin_unread && <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" />}
                      </div>
                      <p className="truncate text-xs text-stone-500">{t.user?.display_name} · {SUPPORT_CATEGORIES[t.category] || t.category}</p>
                      <p className="text-[11px] text-stone-400">{formatDateTime(t.last_message_at)}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={clsx(!active && 'hidden lg:block')}>
          {active ? (
            <ThreadView id={active} onBack={() => setActive(null)} onChanged={() => { void reload(); onChanged(); }} />
          ) : (
            <EmptyBox title="Murojaatni tanlang" text="Chapdagi ro‘yxatdan murojaatni oching." />
          )}
        </div>
      </div>
    </div>
  );
}

function ThreadView({ id, onBack, onChanged }: { id: string; onBack: () => void; onChanged: () => void }) {
  const [data, setData] = useState<any>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setData(null);
    void api(`/api/admin/support/${id}`).then((r) => {
      if (r.ok) {
        setData(r.data);
        onChanged();
      } else setErr(r.error);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => endRef.current?.scrollIntoView({ block: 'end' }), [data?.messages?.length]);

  const send = async (close = false) => {
    if (!text.trim()) return;
    setBusy(true);
    const r = await api<any>(`/api/admin/support/${id}`, { method: 'POST', body: { message: text, status: close ? 'closed' : undefined } });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setText('');
    setData((d: any) => ({ ...d, messages: r.data.messages, thread: { ...d.thread, status: close ? 'closed' : 'answered' } }));
    onChanged();
  };
  const setStatus = async (status: 'open' | 'closed') => {
    const r = await api(`/api/admin/support/${id}`, { method: 'POST', body: { status } });
    if (r.ok) {
      setData((d: any) => ({ ...d, thread: { ...d.thread, status } }));
      onChanged();
    }
  };

  if (err && !data) return <Alert tone="error">{err}</Alert>;
  if (!data) return <LoadingBlock />;
  const t = data.thread;
  return (
    <div className="flex h-[calc(100vh-220px)] min-h-[480px] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white">
      <div className="flex items-start gap-3 border-b border-stone-100 p-4">
        <button className="btn btn-ghost btn-sm lg:hidden" onClick={onBack} aria-label="Orqaga"><ArrowLeft className="h-4 w-4" /></button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold">{t.subject}</h3>
            <StatusBadge status={t.status} />
            <Badge>{SUPPORT_CATEGORIES[t.category] || t.category}</Badge>
          </div>
          <p className="text-xs text-stone-500">
            {t.user?.display_name} (@{t.user?.username}){t.writer ? ` · yozuvchi: ${t.writer.status}` : ''} · {formatDateTime(t.created_at)}
          </p>
        </div>
        {t.status === 'closed' ? (
          <button className="btn btn-secondary btn-sm" onClick={() => setStatus('open')}><RotateCcw className="h-4 w-4" /> Qayta ochish</button>
        ) : (
          <button className="btn btn-secondary btn-sm" onClick={() => setStatus('closed')}><CheckCircle2 className="h-4 w-4" /> Yopish</button>
        )}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto bg-stone-50/60 p-4">
        {data.messages.map((m: any) => (
          <div key={m.id} className={clsx('flex', m.is_admin ? 'justify-end' : 'justify-start')}>
            <div className={clsx('max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm', m.is_admin ? 'rounded-br-md bg-emerald-800 text-white' : 'rounded-bl-md border border-stone-200 bg-white')}>
              <p className="whitespace-pre-line break-words">{m.body}</p>
              <p className={clsx('mt-1 text-[10px]', m.is_admin ? 'text-emerald-100/80' : 'text-stone-400')}>{m.is_admin ? 'Admin · ' : ''}{formatDateTime(m.created_at)}</p>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="border-t border-stone-100 p-3">
        {err && <Alert tone="error" className="mb-2">{err}</Alert>}
        <textarea
          className="input min-h-[72px]"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Javob yozing…"
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void send(); }}
        />
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <button className="btn btn-secondary btn-sm" disabled={busy || !text.trim()} onClick={() => send(true)}>Javob berib yopish</button>
          <button className="btn btn-primary btn-sm" disabled={busy || !text.trim()} onClick={() => send()}>{busy ? <Spinner /> : <Send className="h-4 w-4" />} Yuborish</button>
        </div>
      </div>
    </div>
  );
}
