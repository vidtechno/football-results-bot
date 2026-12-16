'use client';

import React, { useEffect, useState } from 'react';
import { clsx } from 'clsx';

type Method = { key: string; name: string; logo: string | null };

// Ko'rsatiladigan tizimlar tartibi. Logotiplar checkout.uz kassasidan (rasmiy) olinadi;
// yuklanmasa, nomi brend rangida ko'rsatiladi.
const WANTED: Array<{ match: RegExp; name: string; color: string }> = [
  { match: /payme/i, name: 'Payme', color: 'text-[#00b3c7]' },
  { match: /paynet/i, name: 'Paynet', color: 'text-[#0f9d58]' },
  { match: /uzcard/i, name: 'Uzcard', color: 'text-[#1b4b9b]' },
  { match: /humo/i, name: 'Humo', color: 'text-[#e2001a]' },
  { match: /visa/i, name: 'Visa', color: 'text-[#1a1f71] italic' },
  { match: /master/i, name: 'Mastercard', color: 'text-[#eb001b]' },
];

let cache: Method[] | null = null;

export function PaymentMethodLogos({ className, compact }: { className?: string; compact?: boolean }) {
  const [methods, setMethods] = useState<Method[]>(cache || []);

  useEffect(() => {
    if (cache) return;
    fetch('/api/payments/methods')
      .then((r) => r.json())
      .then((j) => {
        cache = Array.isArray(j.methods) ? j.methods : [];
        setMethods(cache!);
      })
      .catch(() => {
        cache = [];
      });
  }, []);

  const items = WANTED.map((w) => {
    const found = methods.find((m) => w.match.test(m.key) || w.match.test(m.name));
    return { ...w, logo: found?.logo || null };
  });

  return (
    <div className={clsx('flex flex-wrap items-center gap-2', className)}>
      {items.map((it) => (
        <span
          key={it.name}
          title={it.name}
          className={clsx(
            'inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white shadow-sm',
            compact ? 'h-7 min-w-[52px] px-2' : 'h-9 min-w-[68px] px-2.5',
          )}
        >
          {it.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={it.logo} alt={it.name} className={clsx('w-auto object-contain', compact ? 'h-4' : 'h-5')} loading="lazy" />
          ) : (
            <span className={clsx('font-extrabold tracking-tight', compact ? 'text-[11px]' : 'text-xs', it.color)}>{it.name}</span>
          )}
        </span>
      ))}
    </div>
  );
}
