'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Search } from 'lucide-react';
import { api } from '@/lib/client/api';
import { countWords, PLATFORM_RULES } from '@/lib/config/platform';
import { Alert, Field, Modal, Spinner, WordCounter } from '@/components/ui/kit';

export type ListResponse<T> = { items: T[]; total: number; page: number; size: number } & Record<string, any>;

/** Sahifalangan ro'yxat yuklash: params o'zgarsa qayta yuklaydi. */
export function useAdminList<T = any>(endpoint: string, params: Record<string, string | number | undefined>) {
  const [data, setData] = useState<ListResponse<T> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(params);
  const reqId = useRef(0);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(JSON.parse(key))) if (v !== undefined && v !== '') qs.set(k, String(v));
    const res = await api<ListResponse<T>>(`${endpoint}?${qs.toString()}`);
    if (id !== reqId.current) return;
    if (res.ok) {
      setData(res.data);
      setError(null);
    } else setError(res.error);
    setLoading(false);
  }, [endpoint, key]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, error, loading, reload: load };
}

export function Pager({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm">
      <span className="text-stone-500">
        Jami: <b className="text-stone-800">{total}</b>
      </span>
      <div className="flex items-center gap-2">
        <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ← Oldingi
        </button>
        <span className="text-stone-600">
          {page} / {pages}
        </span>
        <button className="btn btn-secondary btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Keyingi →
        </button>
      </div>
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [local, setLocal] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => local !== value && onChange(local), 350);
    return () => clearTimeout(t);
  }, [local, value, onChange]);
  return (
    <div className="relative w-full sm:max-w-xs">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
      <input className="input pl-9" value={local} onChange={(e) => setLocal(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function FilterChips<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: Array<{ value: T; label: string }> }) {
  return (
    <div className="scroll-x gap-2">
      {items.map((it) => (
        <button key={it.value} type="button" onClick={() => onChange(it.value)} className={`chip shrink-0 whitespace-nowrap ${value === it.value ? "chip-on" : "chip-off"}`}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

export function Avatar({ src, name, size = 36 }: { src?: string | null; name?: string | null; size?: number }) {
  const letter = (name || '?').trim().charAt(0).toUpperCase() || '?';
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-100 font-bold text-emerald-800"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {src ? <Image src={src} alt="" fill sizes={`${size}px`} className="object-cover" /> : letter}
    </span>
  );
}

export function Cover({ src, title, w = 44 }: { src?: string | null; title?: string; w?: number }) {
  return (
    <span className="relative inline-block shrink-0 overflow-hidden rounded-md bg-stone-200" style={{ width: w, height: Math.round(w * 1.45) }}>
      {src && <Image src={src} alt={title || ''} fill sizes={`${w}px`} className="object-cover" />}
    </span>
  );
}

/** Rad etish / to'xtatish sababi: 3–100 so'z majburiy. */
export function ReasonModal({
  open,
  title,
  description,
  confirmLabel = 'Rad etish',
  onClose,
  onSubmit,
}: {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  onClose: () => void;
  onSubmit: (reason: string) => Promise<string | null>;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setReason('');
      setError(null);
    }
  }, [open]);
  const words = countWords(reason);
  const valid = words >= PLATFORM_RULES.rejectReasonMinWords && words <= PLATFORM_RULES.rejectReasonMaxWords;
  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    const err = await onSubmit(reason.trim());
    setBusy(false);
    if (err) setError(err);
    else onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Bekor qilish
          </button>
          <button className="btn btn-danger" disabled={!valid || busy} onClick={submit}>
            {busy && <Spinner />} {confirmLabel}
          </button>
        </>
      }
    >
      {description && <div className="mb-4 text-sm text-stone-600">{description}</div>}
      <Field
        label="Sabab"
        required
        counter={<WordCounter text={reason} max={PLATFORM_RULES.rejectReasonMaxWords} />}
        hint={`Kamida ${PLATFORM_RULES.rejectReasonMinWords} ta, ko‘pi bilan ${PLATFORM_RULES.rejectReasonMaxWords} ta so‘z. Bu matn foydalanuvchiga ko‘rsatiladi.`}
      >
        <textarea className="input min-h-[120px]" value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
      </Field>
      {error && <Alert tone="error" className="mt-3">{error}</Alert>}
    </Modal>
  );
}

export function ConfirmModal({
  open,
  title,
  children,
  confirmLabel,
  tone = 'primary',
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  children?: React.ReactNode;
  confirmLabel: string;
  tone?: 'primary' | 'danger';
  onClose: () => void;
  onConfirm: () => Promise<string | null>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (open) setError(null);
  }, [open]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Bekor qilish
          </button>
          <button
            className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const err = await onConfirm();
              setBusy(false);
              if (err) setError(err);
              else onClose();
            }}
          >
            {busy && <Spinner />} {confirmLabel}
          </button>
        </>
      }
    >
      {children}
      {error && <Alert tone="error" className="mt-3">{error}</Alert>}
    </Modal>
  );
}

export function LoadingBlock() {
  return (
    <div className="flex justify-center py-16">
      <Spinner className="h-6 w-6 text-stone-400" />
    </div>
  );
}

export function TableWrap({ children }: { children: React.ReactNode }) {
  return <div className="-mx-4 overflow-x-auto sm:mx-0"><div className="min-w-full px-4 sm:px-0">{children}</div></div>;
}

/** "3 daqiqa oldin" ko'rinishidagi nisbiy vaqt. */
export function timeAgo(value?: string | null): string {
  if (!value) return '—';
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const m = Math.floor(diff / 60_000);
  if (m < 1) return 'hozirgina';
  if (m < 60) return `${m} daqiqa oldin`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} soat oldin`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} kun oldin`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo} oy oldin`;
  return `${Math.floor(mo / 12)} yil oldin`;
}

/** Oxirgi faollik 3 daqiqa ichida bo'lsa — onlayn. */
export function isOnline(lastSeen?: string | null): boolean {
  return !!lastSeen && Date.now() - new Date(lastSeen).getTime() < 3 * 60_000;
}

export function OnlineDot({ on, className = '' }: { on: boolean; className?: string }) {
  return (
    <span className={`relative inline-flex h-2.5 w-2.5 shrink-0 ${className}`} title={on ? 'Onlayn' : 'Oflayn'}>
      {on && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
      <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${on ? 'bg-emerald-500' : 'bg-stone-300'}`} />
    </span>
  );
}

export const DEVICE_LABEL: Record<string, string> = { mobile: 'Telefon', tablet: 'Planshet', desktop: 'Kompyuter' };
