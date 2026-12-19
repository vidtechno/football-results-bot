'use client';

import React from 'react';
import { ClipboardCheck, PenTool, Banknote, LifeBuoy, Wallet, TrendingUp, Percent, Users } from 'lucide-react';
import { formatSom } from '@/lib/config/platform';
import { Card, PageHeader, StatCard, StatusBadge, formatDateTime } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { MiniBars } from './Finance';
import { LiveMini } from './Live';

export function Dashboard({ overview, counts, go }: SectionProps & { overview: any }) {
  const f = overview?.finance || {};
  const todo = [
    { label: 'Moderatsiya navbati', value: counts.moderation, icon: ClipboardCheck, tab: 'moderation' as const, hint: 'yangi kitob, bob va tahrirlar' },
    { label: 'Yozuvchi arizalari', value: counts.writers, icon: PenTool, tab: 'writers' as const, hint: 'tasdiq kutmoqda' },
    { label: 'Pul yechish so‘rovlari', value: counts.payouts, icon: Banknote, tab: 'payouts' as const, hint: 'kartaga o‘tkazish kerak' },
    { label: 'Yangi murojaatlar', value: counts.support, icon: LifeBuoy, tab: 'support' as const, hint: 'javob kutmoqda' },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Bosh sahifa" subtitle="Bugun nima qilish kerak va oxirgi 30 kunlik ko‘rsatkichlar." />

      <LiveMini go={go} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {todo.map((t) => (
          <button
            key={t.tab}
            onClick={() => go(t.tab)}
            className={`rounded-2xl border p-4 text-left transition hover:shadow-md ${t.value > 0 ? 'border-amber-200 bg-amber-50' : 'border-stone-200 bg-white'}`}
          >
            <div className="flex items-center justify-between">
              <t.icon className={`h-5 w-5 ${t.value > 0 ? 'text-amber-700' : 'text-stone-400'}`} />
              <span className={`text-2xl font-extrabold ${t.value > 0 ? 'text-amber-800' : 'text-stone-300'}`}>{t.value}</span>
            </div>
            <p className="mt-3 text-sm font-bold text-stone-900">{t.label}</p>
            <p className="text-xs text-stone-500">{t.hint}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard tone="dark" label="Platforma daromadi (30 kun)" value={formatSom(f.commission_period)} icon={Percent} hint={`Jami: ${formatSom(f.commission_total)}`} />
        <StatCard label="Hisob to‘ldirishlar (30 kun)" value={formatSom(f.topups_period)} icon={Wallet} hint={`${f.topups_count_period || 0} ta to‘lov`} />
        <StatCard label="Sotuvlar (30 kun)" value={formatSom(f.sales_gross_period)} icon={TrendingUp} hint={`${f.sales_count_period || 0} ta kitob sotildi`} />
        <StatCard label="Foydalanuvchilar" value={counts.users} icon={Users} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="section-title mb-4">Kunlik to‘ldirish va sotuvlar</h2>
          <MiniBars daily={f.daily || []} />
        </Card>
        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="section-title">Oxirgi to‘lovlar</h2>
            <button className="text-sm font-semibold text-emerald-700" onClick={() => go('payments')}>Hammasi →</button>
          </div>
          <ul className="divide-y divide-stone-100">
            {(overview?.recentInvoices || []).map((i: any) => (
              <li key={i.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div>
                  <p className="font-semibold">{formatSom(i.amount)}</p>
                  <p className="text-xs text-stone-500">{formatDateTime(i.created_at)} {i.payment_system ? `· ${i.payment_system}` : ''}</p>
                </div>
                <StatusBadge status={i.status} />
              </li>
            ))}
            {!overview?.recentInvoices?.length && <li className="py-6 text-center text-sm text-stone-500">Hali to‘lovlar yo‘q</li>}
          </ul>
        </Card>
      </div>

      <Card>
        <h2 className="section-title mb-3">Pul qayerda turibdi</h2>
        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <Money label="O‘quvchilar balansida" value={f.reader_balances} />
          <Money label="Yozuvchilar (yechish mumkin)" value={f.author_available} />
          <Money label="Yechishga band qilingan" value={f.author_reserved} />
          <Money label="Yozuvchilarga to‘langan (jami)" value={f.payouts_paid_total} />
        </div>
      </Card>
    </div>
  );
}

function Money({ label, value }: { label: string; value: any }) {
  return (
    <div className="rounded-xl bg-stone-50 p-3">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="mt-1 font-bold text-stone-900">{formatSom(value)}</p>
    </div>
  );
}
