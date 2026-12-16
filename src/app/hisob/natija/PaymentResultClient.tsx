'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { api } from '@/lib/client/api';
import { useAuth } from '@/components/providers/AuthProvider';
import { Card, Spinner } from '@/components/ui/kit';
import { formatSom } from '@/lib/config/platform';

export function PaymentResultClient() {
  const params = useSearchParams();
  const invoice = params.get('invoice') || '';
  const next = params.get('next');
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/kabinet?tab=wallet';
  const { updateBalance, user, isLoading } = useAuth();
  const [state, setState] = useState<{ status: string; amount?: number; balance?: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tries = useRef(0);

  useEffect(() => {
    if (isLoading || !user || !invoice) return;
    let stop = false;
    async function poll() {
      const r = await api<{ status: string; amount: number; balance: number }>(`/api/payments/status?invoice=${invoice}`);
      if (stop) return;
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setState(r.data);
      if (r.data.status === 'paid') {
        updateBalance(r.data.balance);
        return;
      }
      if (r.data.status === 'pending' && tries.current < 20) {
        tries.current += 1;
        setTimeout(poll, 3000);
      }
    }
    poll();
    return () => {
      stop = true;
    };
  }, [invoice, user, isLoading, updateBalance]);

  const status = state?.status;
  return (
    <div className="mx-auto my-10 max-w-md">
      <Card className="text-center">
        {!isLoading && !user ? (
          <>
            <Clock className="mx-auto h-14 w-14 text-amber-500" />
            <h1 className="mt-3 section-title">Natijani ko‘rish uchun kiring</h1>
            <Link href={`/kirish?returnUrl=${encodeURIComponent(`/hisob/natija?invoice=${invoice}`)}`} className="btn btn-primary mt-4">Kirish</Link>
          </>
        ) : !invoice || error ? (
          <>
            <XCircle className="mx-auto h-14 w-14 text-rose-500" />
            <h1 className="mt-3 section-title">To‘lov topilmadi</h1>
            <p className="mt-1 text-sm text-stone-600">{error || 'Havola noto‘g‘ri.'}</p>
          </>
        ) : !state ? (
          <>
            <Spinner className="mx-auto h-10 w-10 text-emerald-700" />
            <h1 className="mt-4 section-title">To‘lov tekshirilmoqda…</h1>
          </>
        ) : status === 'paid' ? (
          <>
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
            <h1 className="mt-3 section-title">Hisobingiz to‘ldirildi!</h1>
            <p className="mt-1 text-sm text-stone-600">
              {formatSom(state.amount)} balansingizga qo‘shildi. Joriy balans: <b>{formatSom(state.balance)}</b>
            </p>
          </>
        ) : status === 'pending' ? (
          <>
            <Clock className="mx-auto h-14 w-14 text-amber-500" />
            <h1 className="mt-3 section-title">To‘lov kutilmoqda</h1>
            <p className="mt-1 text-sm text-stone-600">
              To‘lovni yakunlagan bo‘lsangiz, bir necha soniyada balansga tushadi. Muammo bo‘lsa{' '}
              <Link href="/yordam" className="font-semibold underline">yordam</Link> bo‘limiga yozing.
            </p>
          </>
        ) : (
          <>
            <XCircle className="mx-auto h-14 w-14 text-rose-500" />
            <h1 className="mt-3 section-title">To‘lov amalga oshmadi</h1>
            <p className="mt-1 text-sm text-stone-600">Hisobingizdan pul yechilmagan. Qayta urinib ko‘ring.</p>
          </>
        )}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href={safeNext} className="btn btn-primary">Davom etish</Link>
          <Link href="/kabinet?tab=wallet" className="btn btn-secondary">Hamyonim</Link>
        </div>
      </Card>
    </div>
  );
}
