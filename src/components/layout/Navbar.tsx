'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Plus, LogOut, ChevronDown, PenTool } from 'lucide-react';
import { clsx } from 'clsx';
import { formatUZS } from '@/lib/utils/currency';
import { useAuth } from '@/components/providers/AuthProvider';
import { TopupModal } from '@/components/wallet/TopupModal';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { MAIN_NAV, LIBRARY_NAV, accountMenu, isActive } from '@/components/layout/navConfig';

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, profile, author, balance, isAdmin, isLoading, signOut } = useAuth();
  const [topup, setTopup] = useState(false);
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menu]);

  useEffect(() => setMenu(false), [pathname]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(q.trim() ? `/qidiruv?q=${encodeURIComponent(q.trim())}` : '/qidiruv');
  };

  const name = profile?.display_name || profile?.username || 'Profil';
  const groups = accountMenu({ isAdmin, writerStatus: author?.status, username: profile?.username });

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#FAF8F5]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:gap-6 lg:px-8">
        <Link href="/" aria-label="Manbora — bosh sahifa" className="shrink-0 font-display text-2xl font-bold italic tracking-tight text-stone-900">
          Manbora
        </Link>

        <nav aria-label="Asosiy menyu" className="hidden items-center gap-1 lg:flex">
          {MAIN_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
                isActive(pathname, item) ? 'bg-emerald-50 text-emerald-900' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900',
              )}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href={user ? LIBRARY_NAV.href : `/kirish?returnUrl=${LIBRARY_NAV.href}`}
            className={clsx(
              'flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
              isActive(pathname, LIBRARY_NAV) ? 'bg-emerald-50 text-emerald-900' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900',
            )}
          >
            <LIBRARY_NAV.icon className="h-4 w-4" />
            {LIBRARY_NAV.label}
          </Link>
        </nav>

        <form onSubmit={submit} role="search" className="relative hidden flex-1 md:block md:max-w-sm lg:ml-auto lg:max-w-[220px] xl:max-w-sm">
          <label htmlFor="nav-search" className="sr-only">Qidirish</label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            id="nav-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Kitob yoki yozuvchi…"
            className="input h-10 pl-10"
          />
        </form>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {isLoading ? (
            <div className="h-9 w-24 animate-pulse rounded-xl bg-stone-200/70" />
          ) : user ? (
            <>
              <button
                type="button"
                onClick={() => setTopup(true)}
                className="flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-white pl-3 pr-1 text-xs font-bold text-emerald-900 hover:border-emerald-400"
                aria-label="Balansni to‘ldirish"
              >
                <span>{formatUZS(balance || 0)}</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-800 text-white">
                  <Plus className="h-4 w-4" />
                </span>
              </button>
              <div className="hidden sm:block">
                <NotificationBell />
              </div>
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenu((v) => !v)}
                  aria-expanded={menu}
                  aria-haspopup="menu"
                  className="flex h-9 items-center gap-1 rounded-xl pl-1 pr-1.5 hover:bg-stone-100"
                >
                  <span className="relative h-8 w-8 overflow-hidden rounded-full bg-gradient-to-br from-amber-200 to-emerald-200">
                    {profile?.avatar_url ? (
                      <Image src={profile.avatar_url} alt="" fill sizes="32px" className="object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-sm font-bold text-emerald-900">{name.charAt(0).toUpperCase()}</span>
                    )}
                  </span>
                  <ChevronDown className="hidden h-4 w-4 text-stone-500 sm:block" />
                </button>
                {menu && (
                  <div role="menu" className="absolute right-0 top-11 w-64 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl">
                    <div className="border-b border-stone-100 px-4 py-3">
                      <p className="truncate text-sm font-bold text-stone-900">{name}</p>
                      {profile?.username && <p className="truncate text-xs text-stone-500">@{profile.username}</p>}
                    </div>
                    {groups.map((group, gi) => (
                      <div key={gi} className="border-b border-stone-100 py-1.5 last:border-0">
                        {group.map((item) => (
                          <Link key={item.href} href={item.href} role="menuitem" className="flex items-center gap-3 px-4 py-2 text-sm text-stone-700 hover:bg-stone-50">
                            <item.icon className="h-4 w-4 text-stone-400" /> {item.label}
                          </Link>
                        ))}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={async () => {
                        await signOut();
                        router.push('/');
                      }}
                      className="flex w-full items-center gap-3 border-t border-stone-100 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" /> Chiqish
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/yozuvchi-bolish" className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100 xl:flex">
                <PenTool className="h-4 w-4" /> Yozuvchilarga
              </Link>
              <Link href="/royxatdan-otish" className="btn btn-secondary btn-sm hidden sm:inline-flex">Ro‘yxatdan o‘tish</Link>
              <Link href="/kirish" className="btn btn-primary btn-sm">Kirish</Link>
            </>
          )}
        </div>
      </div>
      {topup && <TopupModal isOpen={topup} onClose={() => setTopup(false)} />}
    </header>
  );
}
