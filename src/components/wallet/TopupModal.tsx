'use client';

import React, { useState } from 'react';
import { clsx } from 'clsx';
import { ShieldCheck, Zap } from 'lucide-react';
import { api } from '@/lib/client/api';
import { Alert, Modal, Spinner } from '@/components/ui/kit';
import { PaymentMethodLogos } from '@/components/wallet/PaymentMethodLogos';
import { PLATFORM_RULES, TOPUP_PRESETS, formatSom } from '@/lib/config/platform';

export function TopupModal({
  isOpen,
  onClose,
  suggestedAmount,
  returnTo,
}: {
  isOpen: boolean;
  onClose: () => void;
  suggestedAmount?: number;
  returnTo?: string;
}) {
  const initial = suggestedAmount ? Math.min(Math.max(Math.ceil(suggestedAmount / 1000) * 1000, PLATFORM_RULES.topupMin), PLATFORM_RULES.topupMax) : 50_000;
  const [amount, setAmount] = useState<string>(String(initial));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const value = Number(amount.replace(/\D/g, '')) || 0;
  const tooLow = value > 0 && value < PLATFORM_RULES.topupMin;
  const tooHigh = value > PLATFORM_RULES.topupMax;

  async function pay() {
    setError(null);
    if (value < PLATFORM_RULES.topupMin || value > PLATFORM_RULES.topupMax) {
      setError(`Summa ${formatSom(PLATFORM_RULES.topupMin)} dan ${formatSom(PLATFORM_RULES.topupMax)} gacha bo‘lishi kerak`);
      return;
    }
    setBusy(true);
    const r = await api<{ paymentUrl: string }>('/api/payments/create', {
      body: { amount: value, returnTo: returnTo || (typeof window !== 'undefined' ? window.location.pathname : '/') },
    });
    if (!r.ok) {
      setError(r.error);
      setBusy(false);
      return;
    }
    window.location.href = r.data.paymentUrl;
  }

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Hisobni to‘ldirish"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={busy}>
            Bekor qilish
          </button>
          <button className="btn btn-primary" onClick={pay} disabled={busy || tooLow || tooHigh || value === 0}>
            {busy && <Spinner />} {value > 0 ? `${formatSom(value)} to‘lash` : 'To‘lash'}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {error && <Alert tone="error">{error}</Alert>}
        <div>
          <p className="field-label">Summani tanlang</p>
          <div className="grid grid-cols-3 gap-2">
            {TOPUP_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(String(p))}
                className={clsx(
                  'rounded-xl border px-2 py-3 text-sm font-bold transition-all',
                  value === p ? 'border-emerald-700 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-200' : 'border-stone-200 bg-white text-stone-800 hover:border-stone-300',
                )}
              >
                {p.toLocaleString('ru-RU')}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="topup-amount" className="field-label">
            Yoki o‘zingiz kiriting
          </label>
          <div className="relative">
            <input
              id="topup-amount"
              inputMode="numeric"
              className={clsx('input pr-16 text-lg font-bold', (tooLow || tooHigh) && 'border-rose-400')}
              value={value ? value.toLocaleString('ru-RU') : ''}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="50 000"
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone-400">so‘m</span>
          </div>
          <p className={clsx('mt-1.5 text-xs', tooLow || tooHigh ? 'font-medium text-rose-600' : 'text-stone-500')}>
            Eng kami {formatSom(PLATFORM_RULES.topupMin)}, eng ko‘pi {formatSom(PLATFORM_RULES.topupMax)}
          </p>
        </div>

        <div className="rounded-2xl bg-stone-50 p-4">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-stone-500">To‘lov usullari</p>
          <PaymentMethodLogos />
          <ul className="mt-3 space-y-1.5 text-xs text-stone-600">
            <li className="flex items-center gap-2"><Zap className="h-3.5 w-3.5 text-amber-500" /> Pul to‘lovdan so‘ng darhol balansga tushadi</li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> To‘lov checkout.uz xavfsiz sahifasida amalga oshiriladi</li>
          </ul>
        </div>
      </div>
    </Modal>
  );
}
