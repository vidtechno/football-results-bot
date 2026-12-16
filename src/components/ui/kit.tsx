'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { X, Loader2, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { clsx } from 'clsx';

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx('h-4 w-4 animate-spin', className)} aria-hidden />;
}

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link
            href={back.href}
            className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-900"
          >
            ← {back.label}
          </Link>
        )}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-stone-600 sm:text-[15px]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  children,
  className,
  pad = true,
}: {
  children: React.ReactNode;
  className?: string;
  pad?: boolean;
}) {
  return <div className={clsx('card', pad && 'card-pad', className)}>{children}</div>;
}

export function Field({
  label,
  hint,
  error,
  required,
  children,
  htmlFor,
  counter,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string | null;
  required?: boolean;
  children: React.ReactNode;
  htmlFor?: string;
  counter?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="field-label">
          {label}
          {required ? <span className="ml-0.5 text-rose-600">*</span> : <span className="ml-1.5 text-xs font-normal text-stone-400">(ixtiyoriy)</span>}
        </label>
        {counter && <span className="text-xs text-stone-400">{counter}</span>}
      </div>
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

const TONES = {
  neutral: 'bg-stone-100 text-stone-700',
  green: 'bg-emerald-100 text-emerald-800',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-rose-100 text-rose-700',
  blue: 'bg-sky-100 text-sky-800',
  violet: 'bg-violet-100 text-violet-800',
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={clsx('badge', TONES[tone], className)}>{children}</span>;
}

/** Kitob/bob/so'rov holatlari uchun yagona belgilar. */
export const STATUS_META: Record<string, { label: string; tone: Tone }> = {
  draft: { label: 'Qoralama', tone: 'neutral' },
  pending_review: { label: 'Tekshiruvda', tone: 'amber' },
  pending: { label: 'Kutilmoqda', tone: 'amber' },
  under_review: { label: 'Ko‘rib chiqilmoqda', tone: 'amber' },
  published: { label: 'E’lon qilingan', tone: 'green' },
  approved: { label: 'Tasdiqlangan', tone: 'green' },
  paid: { label: 'O‘tkazildi', tone: 'green' },
  rejected: { label: 'Rad etilgan', tone: 'red' },
  archived: { label: 'Arxivda', tone: 'violet' },
  cancelled: { label: 'Bekor qilingan', tone: 'neutral' },
  suspended: { label: 'To‘xtatilgan', tone: 'red' },
  failed: { label: 'Muvaffaqiyatsiz', tone: 'red' },
  expired: { label: 'Muddati o‘tgan', tone: 'neutral' },
  open: { label: 'Ochiq', tone: 'amber' },
  answered: { label: 'Javob berildi', tone: 'green' },
  closed: { label: 'Yopilgan', tone: 'neutral' },
};

export function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] || { label: status, tone: 'neutral' as Tone };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function Alert({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: 'info' | 'success' | 'warning' | 'error';
  title?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const styles = {
    info: 'border-sky-200 bg-sky-50 text-sky-900',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    error: 'border-rose-200 bg-rose-50 text-rose-900',
  }[tone];
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : AlertCircle;
  return (
    <div className={clsx('flex gap-3 rounded-2xl border px-4 py-3 text-sm', styles, className)} role={tone === 'error' ? 'alert' : undefined}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={clsx(title && 'mt-0.5 opacity-90')}>{children}</div>}
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'neutral',
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: 'neutral' | 'green' | 'amber' | 'red' | 'dark';
}) {
  const toneCls = {
    neutral: 'bg-white border-stone-200/80',
    green: 'bg-emerald-50/70 border-emerald-200/70',
    amber: 'bg-amber-50/70 border-amber-200/70',
    red: 'bg-rose-50/70 border-rose-200/70',
    dark: 'bg-gradient-to-br from-emerald-900 to-stone-900 border-emerald-950 text-white',
  }[tone];
  return (
    <div className={clsx('rounded-2xl border p-4 sm:p-5', toneCls)}>
      <div className="flex items-start justify-between gap-2">
        <p className={clsx('text-xs font-semibold uppercase tracking-wide', tone === 'dark' ? 'text-emerald-100/80' : 'text-stone-500')}>
          {label}
        </p>
        {Icon && <Icon className={clsx('h-4 w-4', tone === 'dark' ? 'text-emerald-200' : 'text-stone-400')} />}
      </div>
      <p className={clsx('mt-2 text-xl font-extrabold tracking-tight sm:text-2xl', tone === 'dark' ? 'text-white' : 'text-stone-900')}>
        {value}
      </p>
      {hint && <p className={clsx('mt-1 text-xs', tone === 'dark' ? 'text-emerald-100/70' : 'text-stone-500')}>{hint}</p>}
    </div>
  );
}

export function EmptyBox({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: React.ReactNode;
  text?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-stone-300 bg-white/60 px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-500">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <p className="font-display text-lg font-bold text-stone-900">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm leading-relaxed text-stone-600">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  // Modal body'ga portal orqali chiqariladi: aks holda header kabi backdrop-blur/transform'li
  // ota element ichida `fixed` o'sha elementga nisbatan joylashib, oyna kesilib qoladi.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!open || !mounted) return null;
  const width = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' }[size];
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <button aria-label="Yopish" className="absolute inset-0 bg-stone-950/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={clsx('relative flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl', width)}>
        <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
          <h2 className="font-display text-lg font-bold text-stone-900">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100" aria-label="Yopish">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-stone-100 px-5 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: Array<{ value: T; label: React.ReactNode; count?: number }>;
}) {
  return (
    <div className="scroll-x rounded-2xl bg-stone-100/80 p-1">
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          onClick={() => onChange(it.value)}
          className={clsx('tab', value === it.value && 'tab-active')}
        >
          {it.label}
          {typeof it.count === 'number' && it.count > 0 && (
            <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{it.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function WordCounter({ text, max }: { text: string; max: number }) {
  const n = text.trim() ? text.trim().split(/\s+/u).length : 0;
  return <span className={clsx(n > max && 'font-semibold text-rose-600')}>{n}/{max} so‘z</span>;
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return d.toLocaleString('uz-UZ', {
    timeZone: 'Asia/Tashkent',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('uz-UZ', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', year: 'numeric' });
}
