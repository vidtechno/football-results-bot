import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/layout/Logo';

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: 'Kitobxonlarga',
    links: [
      { label: 'Barcha kitoblar', href: '/asarlar' },
      { label: 'Bepul kitoblar', href: '/asarlar?access=free' },
      { label: 'Janrlar', href: '/janrlar' },
      { label: 'Yozuvchilar', href: '/mualliflar' },
      { label: 'Qidiruv', href: '/qidiruv' },
    ],
  },
  {
    title: 'Yozuvchilarga',
    links: [
      { label: 'Yozuvchi bo‘lish', href: '/yozuvchi-bolish' },
      { label: 'Yozuvchi studiyasi', href: '/muallif' },
      { label: 'Daromad: 70% sizga', href: '/yozuvchi-bolish#daromad' },
      { label: 'Manbora taqdimoti', href: '/taqdimot' },
    ],
  },
  {
    title: 'Yordam',
    links: [
      { label: 'Yordam markazi', href: '/yordam' },
      { label: 'Kabinet va hamyon', href: '/kabinet' },
      { label: 'Telegram: @manbora_admin', href: 'https://t.me/manbora_admin' },
      { label: 'Foydalanish shartlari', href: '/foydalanish-shartlari' },
      { label: 'Maxfiylik siyosati', href: '/maxfiylik' },
      { label: 'Yozuvchilar uchun qoidalar', href: '/yozuvchilar-qoidalari' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-12 border-t border-stone-200 bg-white/60 pb-24 lg:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Link href="/" aria-label="Manbora — bosh sahifa"><Logo /></Link>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-stone-500">
            O‘zbek kitoblarini onlayn o‘qish va yozuvchilar o‘z kitoblarini chiqarishi uchun platforma.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">{col.title}</h3>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  {l.href.startsWith('http') ? (
                    <a href={l.href} target="_blank" rel="noreferrer" className="text-sm text-stone-600 hover:text-emerald-800">{l.label}</a>
                  ) : (
                    <Link href={l.href} className="text-sm text-stone-600 hover:text-emerald-800">{l.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-stone-100 py-4 text-center text-xs text-stone-400">
        © {new Date().getFullYear()} Manbora. Barcha huquqlar himoyalangan.
      </div>
    </footer>
  );
}
