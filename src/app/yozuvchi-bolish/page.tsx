import type { Metadata } from 'next';
import { WriterApplyClient } from './WriterApplyClient';

export const metadata: Metadata = {
  title: 'Yozuvchi bo‘lish',
  description: 'Manbora’da kitoblaringizni joylang va har bir sotuvdan 70% daromad oling.',
  alternates: { canonical: 'https://manbora.uz/yozuvchi-bolish' },
};

export default function Page() {
  return <WriterApplyClient />;
}
