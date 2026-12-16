import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PaymentResultClient } from './PaymentResultClient';

export const metadata: Metadata = { title: 'To‘lov natijasi', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PaymentResultClient />
    </Suspense>
  );
}
