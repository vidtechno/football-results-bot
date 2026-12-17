'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Bell, Check } from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatDateTime } from '@/components/ui/kit';
import type { AdminTab } from './AdminApp';

type Item = { id: string; title: string; body: string | null; link_url: string | null; is_read: boolean; created_at: string };

/** Xabar havolasidan admin paneldagi kerakli bo‘limni aniqlaydi. */
function tabFromLink(link: string | null): { tab: AdminTab; thread?: string } {
  if (!link) return { tab: 'dashboard' };
  try {
    const u = new URL(link, 'https://manbora.uz');
    const t = u.searchParams.get('tab');
    if (t === 'support') return { tab: 'support', thread: u.searchParams.get('thread') || undefined };
    if (t) return { tab: t as AdminTab };
    if (u.pathname.includes('moderatsiya')) return { tab: 'moderation' };
    if (u.pathname.includes('pul-yechish')) return { tab: 'payouts' };
    if (u.pathname.includes('yozuvchi')) return { tab: 'writers' };
  } catch {
    // ignore
  }
  return { tab: 'dashboard' };
}

export function AdminNotifications({ go, refreshKey }: { go: (t: AdminTab, thread?: string) => void; refreshKey?: unknown }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    const res = await api<{ notifications: Item[]; unread: number }>('/api/admin/notifications');
    if (res.ok) {
      setItems(res.data.notifications || []);
      setUnread(res.data.unread || 0);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const markAll = async () => {
    setItems((prev) => prev.map((i) => ({ ...i, is_read: true })));
    setUnread(0);
    await api('/api/admin/notifications', { method: 'POST', body: {} });
  };

  const openItem = (item: Item) => {
    if (!item.is_read) {
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, is_read: true } : i)));
      setUnread((n) => Math.max(0, n - 1));
      void api('/api/admin/notifications', { method: 'POST', body: { id: item.id } });
    }
    const target = tabFromLink(item.link_url);
    setOpen(false);
    go(target.tab, target.thread);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) void load();
        }}
        className={clsx('relative flex h-9 w-9 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100', open && 'bg-stone-100')}
        aria-label={`Admin xabarlari (${unread} ta yangi)`}
        title="Admin xabarlari"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[400px]">
          <div className="flex items-center justify-between gap-3 border-b border-stone-100 bg-stone-50 px-4 py-3">
            <p className="text-sm font-bold text-stone-900">
              Admin xabarlari {unread > 0 && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">{unread} yangi</span>}
            </p>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900">
                <Check className="h-3.5 w-3.5" /> Hammasi o‘qildi
              </button>
            )}
          </div>
          <ul className="max-h-[60vh] divide-y divide-stone-100 overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-stone-500">Hozircha xabar yo‘q</li>}
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => openItem(item)}
                  className={clsx('block w-full px-4 py-3 text-left transition hover:bg-stone-50', !item.is_read && 'bg-amber-50/50')}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-stone-900">{item.title}</p>
                    {!item.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />}
                  </div>
                  {item.body && <p className="mt-0.5 text-[13px] leading-snug text-stone-600">{item.body}</p>}
                  <p className="mt-1 text-[11px] text-stone-400">{formatDateTime(item.created_at)}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
