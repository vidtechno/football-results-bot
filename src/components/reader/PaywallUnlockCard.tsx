'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, Wallet, CheckCircle2, AlertCircle, Loader2, ShieldCheck, BookOpen } from 'lucide-react';
import { formatUZS } from '@/lib/utils/currency';
import { useAuth } from '@/components/providers/AuthProvider';
import { TopupModal } from '@/components/wallet/TopupModal';
import { api } from '@/lib/client/api';

interface PaywallUnlockCardProps {
  workId: string;
  /** @deprecated Books are sold only as a whole; ignored. */
  chapterId?: string | null;
  chapterTitle?: string;
  price: number;
  userBalance?: number;
  isLoggedIn: boolean;
  onUnlocked?: () => void;
  /** @deprecated Always a whole-book purchase. */
  isFullWork?: boolean;
  workTitle?: string;
  currentPath?: string;
}

/**
 * Paywall shown on a locked chapter of a paid book. A book is bought as a whole,
 * from the reader's site balance; if the balance is short the reader tops up
 * through checkout.uz and comes straight back to this chapter.
 */
export function PaywallUnlockCard({
  workId,
  price,
  userBalance: initialBalance = 0,
  isLoggedIn,
  onUnlocked,
  workTitle,
  currentPath,
}: PaywallUnlockCardProps) {
  const { balance: authBalance, refreshAuth } = useAuth();
  const currentBalance = typeof authBalance === 'number' ? authBalance : initialBalance;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showTopup, setShowTopup] = useState(false);

  const missing = Math.max(0, price - currentBalance);
  const hasEnough = missing === 0;
  const loginUrl = `/kirish?redirect=${encodeURIComponent(currentPath || '/asarlar')}`;

  async function buy() {
    setLoading(true);
    setError(null);
    const res = await api<{ success: boolean }>('/api/purchases/unlock', {
      method: 'POST',
      body: {
        workId,
        chapterId: null,
        idempotencyKey: `work_${workId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      },
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSuccess(true);
    await refreshAuth();
    if (onUnlocked) setTimeout(onUnlocked, 600);
    else window.location.reload();
  }

  return (
    <>
      <div className="card mx-auto my-8 max-w-xl p-6 text-center sm:p-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50">
          <Lock className="h-7 w-7 text-amber-700" />
        </div>
        <h3 className="font-display text-xl font-bold text-stone-900 sm:text-2xl">Davomini o‘qish uchun kitobni oling</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-500">
          “{workTitle || 'Bu kitob'}” — pullik kitob. Bir marta sotib olasiz va barcha boblarni, keyin qo‘shiladiganlarini ham, umrbod o‘qiysiz.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4 text-left">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wide text-stone-400">Kitob narxi</span>
            <span className="text-lg font-bold text-stone-900">{formatUZS(price)}</span>
          </div>
          {isLoggedIn && (
            <div className="text-right">
              <span className="flex items-center justify-end gap-1 text-[11px] font-bold uppercase tracking-wide text-stone-400">
                <Wallet className="h-3.5 w-3.5" /> Balansingiz
              </span>
              <span className={`text-lg font-bold ${hasEnough ? 'text-emerald-800' : 'text-stone-700'}`}>{formatUZS(currentBalance)}</span>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-left text-sm font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" /> {error}
          </div>
        )}
        {success && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-left text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> Kitob sotib olindi. Barcha boblar ochildi!
          </div>
        )}

        <div className="mt-6">
          {!isLoggedIn ? (
            <Link href={loginUrl} className="btn btn-accent btn-lg w-full sm:w-auto">
              Kirish va sotib olish
            </Link>
          ) : hasEnough ? (
            <button type="button" onClick={buy} disabled={loading || success} className="btn btn-accent btn-lg w-full sm:w-auto">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
              {loading ? 'Sotib olinmoqda…' : `Sotib olish — ${formatUZS(price)}`}
            </button>
          ) : (
            <div className="space-y-3">
              <p className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-left text-sm text-amber-900">
                Balansda <strong>{formatUZS(missing)}</strong> yetishmayapti. Balansni Payme, Paynet, Uzcard, Humo yoki Visa/Mastercard orqali bir zumda to‘ldiring.
              </p>
              <button type="button" onClick={() => setShowTopup(true)} className="btn btn-accent btn-lg w-full sm:w-auto">
                <Wallet className="h-5 w-5" /> Balansni to‘ldirish
              </button>
            </div>
          )}
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-stone-400">
          <BookOpen className="h-3.5 w-3.5" /> Pulning 70% i to‘g‘ridan-to‘g‘ri yozuvchiga boradi
        </p>
      </div>

      <TopupModal isOpen={showTopup} onClose={() => setShowTopup(false)} suggestedAmount={missing} returnTo={currentPath} />
    </>
  );
}
