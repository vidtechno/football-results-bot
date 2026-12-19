import React from 'react';
import { clsx } from 'clsx';

// checkout.uz orqali qabul qilinadigan to'lov tizimlari (Visa/Mastercard o'chirilgan), rasmiy logotiplari bilan.
// Fayllar: public/payments/*
const METHODS: Array<{ name: string; logos: Array<{ src: string; alt: string; w: number }> }> = [
  { name: 'Payme', logos: [{ src: '/payments/payme.svg', alt: 'Payme', w: 58 }] },
  { name: 'Paynet', logos: [{ src: '/payments/paynet.svg', alt: 'Paynet', w: 64 }] },
  {
    name: 'Uzcard / Humo',
    logos: [
      { src: '/payments/uzcard.png', alt: 'Uzcard', w: 18 },
      { src: '/payments/humo.png', alt: 'Humo', w: 36 },
    ],
  },
];

export function PaymentMethodLogos({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div className={clsx('grid grid-cols-3 gap-2', className)}>
      {METHODS.map((m) => (
        <div
          key={m.name}
          title={m.name}
          className={clsx(
            'flex flex-col items-center justify-center gap-1 rounded-xl border border-stone-200 bg-white shadow-sm',
            compact ? 'h-11 px-2' : 'h-16 px-2.5',
          )}
        >
          <div className={clsx('flex items-center justify-center gap-2', compact ? 'h-5' : 'h-7')}>
            {m.logos.map((l) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={l.src}
                src={l.src}
                alt={l.alt}
                width={compact ? Math.round(l.w * 0.72) : l.w}
                className="h-full w-auto object-contain"
                loading="lazy"
              />
            ))}
          </div>
          {!compact && <span className="text-[10px] font-semibold leading-none text-stone-500">{m.name}</span>}
        </div>
      ))}
    </div>
  );
}
