'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Wallet, Plus, Library, PenTool, Settings, LifeBuoy, ArrowDownLeft, ArrowUpRight, Receipt } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { TopupModal } from '@/components/wallet/TopupModal';
import { PaymentMethodLogos } from '@/components/wallet/PaymentMethodLogos';
import { api } from '@/lib/client/api';
import { formatSom } from '@/lib/config/platform';
import { Card, EmptyBox, Spinner, StatusBadge, Tabs, formatDateTime, Alert } from '@/components/ui/kit';

type Tx = { id: string; amount: number; transaction_type: string; description: string | null; balance_after: number | null; created_at: string };
type Invoice = { id: string; amount: number; status: string; payment_system: string | null; created_at: string; paid_at: string | null };

import { TX_LABELS } from '@/lib/config/platform';

export default function KabinetClient() {
  const { user, profile, author, balance, isLoading, updateBalance } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const [tab, setTab] = useState<'hamyon' | 'tolovlar'>(sp.get('tab') === 'tolovlar' ? 'tolovlar' : 'hamyon');
  const [topup, setTopup] = useState(false);
  const [data, setData] = useState<{ balance: number; transactions: Tx[]; invoices: Invoice[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/kirish?returnUrl=/kabinet');
  }, [isLoading, user, router]);

  const load = useCallback(async () => {
    const res = await api<{ balance: number; transactions: Tx[]; invoices: Invoice[] }>('/api/wallet/history');
    if (res.ok) {
      setData(res.data);
      updateBalance?.(res.data.balance);
    } else setError(res.error);
  }, [updateBalance]);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  if (isLoading || !user) {
    return <div className="flex justify-center py-20"><Spinner className="h-6 w-6" /></div>;
  }

  const name = profile?.display_name || profile?.username || 'Kitobxon';
  const writer = author?.status;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Profile header */}
      <Card className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-amber-200 to-emerald-200">
            {profile?.avatar_url ? (
              <Image src={profile.avatar_url} alt="" fill sizes="64px" className="object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-display text-2xl font-bold text-emerald-900">{name.charAt(0).toUpperCase()}</span>
            )}
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-bold text-stone-900 sm:text-2xl">{name}</h1>
            <p className="text-sm text-stone-500">@{profile?.username}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Link href="/kutubxona" className="btn btn-secondary btn-sm"><Library className="h-4 w-4" /> Kutubxonam</Link>
          <Link href="/sozlamalar" className="btn btn-secondary btn-sm"><Settings className="h-4 w-4" /> Sozlamalar</Link>
          <Link href="/yordam" className="btn btn-ghost btn-sm"><LifeBuoy className="h-4 w-4" /> Yordam</Link>
        </div>
      </Card>

      {/* Writer status */}
      {writer === 'approved' ? (
        <Alert tone="success" title="Siz yozuvchisiz">
          Kitoblaringiz, sotuvlar va daromad <Link href="/muallif" className="font-semibold underline">Yozuvchi studiyasida</Link>.
        </Alert>
      ) : writer === 'pending' ? (
        <Alert tone="warning" title="Yozuvchilik arizangiz tekshirilmoqda">
          Admin arizangizni ko‘rib chiqmoqda. Holatini <Link href="/yozuvchi-bolish" className="font-semibold underline">bu yerda</Link> kuzatishingiz mumkin.
        </Alert>
      ) : writer === 'rejected' ? (
        <Alert tone="error" title="Arizangiz rad etildi">
          Sababini ko‘rib, qayta topshirishingiz mumkin: <Link href="/yozuvchi-bolish" className="font-semibold underline">ariza sahifasi</Link>.
        </Alert>
      ) : (
        <Link href="/yozuvchi-bolish" className="card card-pad flex items-center gap-4 transition hover:border-amber-300">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700"><PenTool className="h-5 w-5" /></span>
          <span>
            <span className="block font-semibold text-stone-900">Kitob yozasizmi?</span>
            <span className="text-sm text-stone-500">Yozuvchi bo‘lib, kitoblaringizni chiqaring va har sotuvdan 70% oling.</span>
          </span>
        </Link>
      )}

      {/* Balance */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 to-stone-900 p-6 text-white sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm text-emerald-100/80"><Wallet className="h-4 w-4" /> Sayt balansi</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{formatSom(data?.balance ?? balance ?? 0)}</p>
            <p className="mt-1 text-xs text-emerald-100/70">Pullik kitoblar shu balansdan sotib olinadi.</p>
          </div>
          <button type="button" onClick={() => setTopup(true)} className="btn btn-accent btn-lg">
            <Plus className="h-5 w-5" /> Balansni to‘ldirish
          </button>
        </div>
        <div className="mt-5 rounded-2xl bg-white/95 p-3">
          <PaymentMethodLogos />
        </div>
      </section>

      {error && <Alert tone="error">{error}</Alert>}

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'hamyon', label: 'Tranzaksiyalar', count: data?.transactions.length },
          { value: 'tolovlar', label: 'To‘lovlar', count: data?.invoices.length },
        ]}
      />

      {!data ? (
        <div className="flex justify-center py-10"><Spinner className="h-6 w-6" /></div>
      ) : tab === 'hamyon' ? (
        data.transactions.length === 0 ? (
          <EmptyBox icon={Receipt} title="Hali tranzaksiya yo‘q" text="Balansni to‘ldirganingizda va kitob sotib olganingizda shu yerda ko‘rinadi." />
        ) : (
          <Card pad={false} className="divide-y divide-stone-100">
            {data.transactions.map((t) => {
              const income = Number(t.amount) > 0;
              return (
                <div key={t.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${income ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
                    {income ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-stone-900">{t.description || TX_LABELS[t.transaction_type] || t.transaction_type}</p>
                    <p className="text-xs text-stone-500">{formatDateTime(t.created_at)}</p>
                  </div>
                  <span className={`text-sm font-bold ${income ? 'text-emerald-700' : 'text-stone-800'}`}>
                    {income ? '+' : ''}{formatSom(Number(t.amount))}
                  </span>
                </div>
              );
            })}
          </Card>
        )
      ) : data.invoices.length === 0 ? (
        <EmptyBox icon={Wallet} title="To‘lovlar yo‘q" text="Payme, Paynet, Uzcard, Humo yoki Visa/Mastercard orqali qilingan to‘lovlar shu yerda ko‘rinadi." />
      ) : (
        <Card pad={false} className="divide-y divide-stone-100">
          {data.invoices.map((inv) => (
            <div key={inv.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-stone-900">{formatSom(Number(inv.amount))}{inv.payment_system ? ` · ${inv.payment_system}` : ''}</p>
                <p className="text-xs text-stone-500">{formatDateTime(inv.paid_at || inv.created_at)}</p>
              </div>
              <StatusBadge status={inv.status} />
            </div>
          ))}
        </Card>
      )}

      <TopupModal isOpen={topup} onClose={() => { setTopup(false); void load(); }} returnTo="/kabinet" />
    </div>
  );
}
