import React from 'react';
import { clsx } from 'clsx';

/** Manbora so'z-belgisi: ochiq kitob ramzi + qalin yozuv. */
export function Logo({ className, size = 'md' }: { className?: string; size?: 'md' | 'lg' }) {
  return (
    <span className={clsx('inline-flex items-center gap-2 text-stone-900', className)}>
      <svg viewBox="0 0 28 28" aria-hidden className={size === 'lg' ? 'h-8 w-8' : 'h-7 w-7'}>
        <rect width="28" height="28" rx="7" fill="#059669" />
        <path d="M7 9.2c2.6-.9 4.9-.6 7 .9v10.3c-2.1-1.5-4.4-1.8-7-.9V9.2Z" fill="#fff" />
        <path d="M21 9.2c-2.6-.9-4.9-.6-7 .9v10.3c2.1-1.5 4.4-1.8 7-.9V9.2Z" fill="#fff" opacity=".72" />
      </svg>
      <span className={clsx('font-display font-extrabold tracking-[-0.03em]', size === 'lg' ? 'text-2xl' : 'text-[22px]')}>manbora</span>
    </span>
  );
}
