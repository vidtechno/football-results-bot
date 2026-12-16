import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { StudioClient } from '@/components/studio/StudioClient';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Yozuvchi studiyasi', robots: { index: false, follow: false } };

export default function StudioPage() {
  return (
    <Suspense fallback={null}>
      <StudioClient />
    </Suspense>
  );
}
