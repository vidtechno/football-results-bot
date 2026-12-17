'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Bell, Check, ExternalLink, Loader2, Sparkles, BookOpen, AlertCircle } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '@/components/providers/AuthProvider';
import { formatUzbekDate } from '@/lib/utils/formatters';
import { useNotifications, type NotificationItem } from '@/components/providers/NotificationProvider';
import { NOTIFICATIONS_ENABLED } from '@/lib/config/features';

export function NotificationBell({ isMobile = false }: { isMobile?: boolean }) {
  const { user, isAdmin } = useAuth();
  const { notifications, unreadCount, loading, markAllAsRead, markItemAsRead, refreshNotifications } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Click outside listener to close dropdown
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  if (!NOTIFICATIONS_ENABLED || !user) return null;

  return (
    <div className="relative shrink-0" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          if (!isOpen) refreshNotifications();
        }}
        className={clsx(
          'relative p-2 rounded-xl text-[#71717A] hover:text-[#18181B] hover:bg-[#F4F4F5] transition-colors shrink-0 min-h-[36px] min-w-[36px] flex items-center justify-center',
          isOpen && 'bg-[#F4F4F5] text-[#18181B]',
        )}
        aria-label={`Bildirishnomalar (${unreadCount} ta o‘qilmagan)`}
        title="Bildirishnomalar"
      >
        <Bell className={clsx(isMobile ? 'w-4.5 h-4.5' : 'w-4 h-4')} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[9px] font-black text-white shadow-xs animate-in zoom-in">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popup */}
      {isOpen && (
        <div
          className={clsx(
            'bg-white rounded-2xl border border-[#E4E4E7] shadow-xl z-50 overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-2 duration-150',
            // Telefonda ekran bo‘yicha deyarli to‘liq kenglik, kompyuterda 400px
            'fixed inset-x-3 top-[68px] sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-[400px]',
          )}
        >
          {/* Header */}
          <div className="p-3.5 border-b border-[#F4F4F5] bg-[#FAFAFA] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-[#18181B]">
                Bildirishnomalar
              </span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                  {unreadCount} yangi
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                disabled={loading}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 transition-colors flex items-center gap-1 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                <span>O‘qildi deb belgilash</span>
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[min(60vh,440px)] overflow-y-auto divide-y divide-[#F4F4F5] text-xs">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-[#A1A1AA] font-medium text-xs">
                Hozircha yangi bildirishnomalar yo‘q
              </div>
            ) : (
              notifications.map((item) => {
                const isUnread = !item.is_read;
                const link = item.link_url || '/bildirishnomalar';

                return (
                  <Link
                    key={item.id}
                    href={link}
                    onClick={() => {
                      if (isUnread) void markItemAsRead(item.id);
                      setIsOpen(false);
                    }}
                    className={clsx(
                      'px-4 py-3 block transition-colors hover:bg-[#FAFAFA]',
                      isUnread && 'bg-emerald-50/40',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-[#18181B] text-[13px] leading-snug line-clamp-2">
                        {item.title}
                      </p>
                      {isUnread && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-xs leading-snug text-[#71717A] mt-1 line-clamp-3">
                      {item.body || item.message || item.summary || ''}
                    </p>
                    <span className="text-[10px] text-[#A1A1AA] block mt-1">
                      {formatUzbekDate(item.created_at)}
                    </span>
                  </Link>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 border-t border-[#F4F4F5] bg-[#FAFAFA] text-center">
            <Link
              href="/bildirishnomalar"
              onClick={() => setIsOpen(false)}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-900 transition-colors inline-flex items-center gap-1"
            >
              <span>Barcha bildirishnomalarni ko‘rish</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
