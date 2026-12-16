import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import KabinetClient from './KabinetClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kabinet',
  description: 'Balans, to‘lovlar va xaridlar.',
  robots: { index: false, follow: false },
};

export default function KabinetPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-stone-400">Yuklanmoqda…</div>}>
      <KabinetClient />
    </Suspense>
  );
}
