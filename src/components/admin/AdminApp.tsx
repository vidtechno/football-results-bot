'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import clsx from 'clsx';
import {
  LayoutDashboard,
  ClipboardCheck,
  PenTool,
  BookOpen,
  Users,
  CreditCard,
  Banknote,
  LineChart,
  BarChart3,
  LifeBuoy,
  Settings,
  ArrowLeft,
  ShieldAlert,
  Activity,
  Send,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { api } from '@/lib/client/api';
import { Spinner } from '@/components/ui/kit';
import { Dashboard } from './sections/Dashboard';
import { Live } from './sections/Live';
import { Broadcast } from './sections/Broadcast';
import { Moderation } from './sections/Moderation';
import { Writers } from './sections/Writers';
import { Works } from './sections/Works';
import { UsersSection } from './sections/Users';
import { Payments } from './sections/Payments';
import { Payouts } from './sections/Payouts';
import { Finance } from './sections/Finance';
import { Stats } from './sections/Stats';
import { Support } from './sections/Support';
import { SettingsSection } from './sections/Settings';
import { AdminNotifications } from './AdminNotifications';

export type AdminTab =
  | 'dashboard'
  | 'live'
  | 'stats'
  | 'moderation'
  | 'writers'
  | 'works'
  | 'users'
  | 'payments'
  | 'payouts'
  | 'finance'
  | 'support'
  | 'broadcast'
  | 'settings';

export type Counts = { writers: number; moderation: number; payouts: number; support: number; users: number };

const NAV: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; count?: keyof Counts }> = [
  { id: 'dashboard', label: 'Bosh sahifa', icon: LayoutDashboard },
  { id: 'live', label: 'Jonli (onlayn)', icon: Activity },
  { id: 'stats', label: 'Statistika', icon: BarChart3 },
  { id: 'moderation', label: 'Moderatsiya', icon: ClipboardCheck, count: 'moderation' },
  { id: 'writers', label: 'Yozuvchilar', icon: PenTool, count: 'writers' },
  { id: 'works', label: 'Kitoblar', icon: BookOpen },
  { id: 'users', label: 'Foydalanuvchilar', icon: Users },
  { id: 'payments', label: 'To‘lovlar', icon: CreditCard },
  { id: 'payouts', label: 'Pul yechish', icon: Banknote, count: 'payouts' },
  { id: 'finance', label: 'Moliya hisoboti', icon: LineChart },
  { id: 'support', label: 'Yordam chati', icon: LifeBuoy, count: 'support' },
  { id: 'broadcast', label: 'Xabar yuborish', icon: Send },
  { id: 'settings', label: 'Sozlamalar', icon: Settings },
];

export function AdminApp() {
  const { user, profile, isLoading } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const initial = sp.get('tab') as AdminTab | null;
  const [tab, setTab] = useState<AdminTab>(initial && NAV.some((n) => n.id === initial) ? initial : 'dashboard');
  const [overview, setOverview] = useState<any>(null);
  const [forbidden, setForbidden] = useState(false);

  const refresh = useCallback(async () => {
    const res = await api('/api/admin/overview');
    if (res.ok) setOverview(res.data);
    else if (res.status === 403 || res.status === 401) setForbidden(true);
  }, []);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/kirish?returnUrl=/diyoration');
    if (user) void refresh();
  }, [isLoading, user, router, refresh]);

  // Har daqiqada hisoblagichlarni yangilaymiz
  useEffect(() => {
    if (!user || forbidden) return;
    const t = setInterval(() => void refresh(), 60_000);
    return () => clearInterval(t);
  }, [user, forbidden, refresh]);

  const go = (t: AdminTab, thread?: string) => {
    setTab(t);
    const qs = t === 'dashboard' ? '' : `?tab=${t}${thread ? `&thread=${encodeURIComponent(thread)}` : ''}`;
    router.replace(`/diyoration${qs}`, { scroll: false });
    window.scrollTo({ top: 0 });
  };

  if (isLoading || (!overview && !forbidden)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50">
        <Spinner className="h-6 w-6 text-stone-400" />
      </div>
    );
  }

  if (forbidden || (profile && !profile.is_admin)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-stone-50 p-6 text-center">
        <ShieldAlert className="h-10 w-10 text-rose-500" />
        <h1 className="font-display text-2xl font-bold">Bu bo‘lim faqat administrator uchun</h1>
        <Link href="/" className="btn btn-primary">Bosh sahifaga</Link>
      </div>
    );
  }

  const counts: Counts = overview?.counts || { writers: 0, moderation: 0, payouts: 0, support: 0, users: 0 };
  const props = { counts, onChanged: refresh, go };

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-800 font-display text-sm font-bold text-white">M</span>
            <div className="leading-tight">
              <p className="font-display text-[15px] font-bold text-stone-900">Manbora</p>
              <p className="text-[11px] font-medium text-stone-500">Boshqaruv paneli</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <AdminNotifications go={go} refreshKey={overview} />
            <Link href="/" className="btn btn-ghost btn-sm">
              <ArrowLeft className="h-4 w-4" /> Saytga qaytish
            </Link>
          </div>
        </div>
        {/* Mobil navigatsiya */}
        <nav className="scroll-x gap-1 border-t border-stone-100 px-3 py-2 lg:hidden">
          {NAV.map((n) => {
            const c = n.count ? counts[n.count] : 0;
            return (
              <button
                key={n.id}
                onClick={() => go(n.id)}
                className={clsx(
                  'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold',
                  tab === n.id ? 'bg-emerald-800 text-white' : 'bg-stone-100 text-stone-700',
                )}
              >
                <n.icon className="h-3.5 w-3.5" />
                {n.label}
                {c > 0 && <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">{c}</span>}
              </button>
            );
          })}
        </nav>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        <aside className="hidden w-56 shrink-0 lg:block">
          <nav className="sticky top-20 space-y-0.5">
            {NAV.map((n) => {
              const c = n.count ? counts[n.count] : 0;
              return (
                <button
                  key={n.id}
                  onClick={() => go(n.id)}
                  className={clsx(
                    'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition',
                    tab === n.id ? 'bg-emerald-800 text-white shadow-sm' : 'text-stone-700 hover:bg-white',
                  )}
                >
                  <n.icon className="h-4 w-4" />
                  <span className="flex-1">{n.label}</span>
                  {c > 0 && (
                    <span className={clsx('rounded-full px-2 py-0.5 text-[11px] font-bold', tab === n.id ? 'bg-white/20 text-white' : 'bg-amber-500 text-white')}>
                      {c}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          {tab === 'dashboard' && <Dashboard overview={overview} {...props} />}
          {tab === 'live' && <Live {...props} />}
          {tab === 'stats' && <Stats {...props} />}
          {tab === 'moderation' && <Moderation {...props} />}
          {tab === 'writers' && <Writers {...props} />}
          {tab === 'works' && <Works {...props} />}
          {tab === 'users' && <UsersSection {...props} />}
          {tab === 'payments' && <Payments {...props} />}
          {tab === 'payouts' && <Payouts {...props} />}
          {tab === 'finance' && <Finance {...props} />}
          {tab === 'support' && <Support {...props} initialThread={sp.get('thread')} />}
          {tab === 'broadcast' && <Broadcast {...props} />}
          {tab === 'settings' && <SettingsSection {...props} />}
        </main>
      </div>
    </div>
  );
}

export type SectionProps = { counts: Counts; onChanged: () => void; go: (t: AdminTab) => void };
