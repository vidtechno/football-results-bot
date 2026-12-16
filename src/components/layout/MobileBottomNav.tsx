'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { User, PenTool } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '@/components/providers/AuthProvider';
import { MOBILE_NAV, isActive } from '@/components/layout/navConfig';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { user, author } = useAuth();
  if (pathname.startsWith('/diyoration')) return null;

  const isWriter = author?.status === 'approved';
  const tabs = [
    ...MOBILE_NAV.map((t) => (t.href === '/kutubxona' && !user ? { ...t, href: '/kirish?returnUrl=/kutubxona' } : t)),
    user
      ? isWriter
        ? { label: 'Studiya', href: '/muallif', icon: PenTool }
        : { label: 'Kabinet', href: '/kabinet', icon: User }
      : { label: 'Kirish', href: '/kirish', icon: User },
  ];

  return (
    <nav
      aria-label="Mobil menyu"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
        {tabs.map((tab) => {
          const active = isActive(pathname, { href: tab.href.split('?')[0], exact: 'exact' in tab ? tab.exact : false });
          const Icon = tab.icon;
          return (
            <li key={tab.label}>
              <Link
                href={tab.href}
                className={clsx(
                  'flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors',
                  active ? 'text-emerald-800' : 'text-stone-500',
                )}
              >
                <span className={clsx('flex h-7 w-12 items-center justify-center rounded-full transition-colors', active && 'bg-emerald-50')}>
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
