import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { SupportClient } from '@/components/support/SupportClient';
import { FAQ } from '@/components/support/faq';

export const metadata: Metadata = {
  title: 'Yordam — savollar va murojaat',
  description: 'Manbora bo‘yicha ko‘p beriladigan savollar: hisobni to‘ldirish, kitob sotib olish, yozuvchi bo‘lish va pul yechish. Savolingiz bo‘lsa, adminga yozing.',
  alternates: { canonical: '/yordam' },
};

export default function HelpPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <Suspense fallback={null}>
        <SupportClient />
      </Suspense>
    </>
  );
}
