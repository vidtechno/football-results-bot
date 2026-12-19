import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthorsDirectory } from '@/components/authors/AuthorsDirectory';
import { getApprovedAuthors } from '@/lib/db/queries';
import { getClassicAuthors } from '@/lib/db/classicAuthors';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Yozuvchilar — o‘zbek yozuvchilari va ularning kitoblari',
  description: 'O‘zbek yozuvchilari va shoirlari: ular haqida ma’lumot, kitoblari va yangi kitoblari. Sevimli yozuvchingiz kitoblarini onlayn o‘qing.',
  keywords: ['o‘zbek yozuvchilari', 'yozuvchilar', 'zamonaviy o‘zbek yozuvchilari', 'yozuvchi kitoblari'],
  alternates: {
    canonical: 'https://manbora.uz/mualliflar',
  },
  openGraph: {
    images: ['/opengraph-image'],
    title: 'Mualliflar',
    description: 'Manbora platformasidagi o‘zbek mualliflari, ularning kitoblari va davomli kitoblarini kashf eting.',
    url: 'https://manbora.uz/mualliflar',
    siteName: 'Manbora',
    locale: 'uz_UZ',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mualliflar',
    description: 'Manbora platformasidagi o‘zbek mualliflari, ularning kitoblari va davomli kitoblarini kashf eting.',
  },
};

export default async function AuthorsDirectoryPage() {
  const [authors, classicAuthors] = await Promise.all([getApprovedAuthors(300), getClassicAuthors().catch(() => [])]);

  return (
    <div className="pb-16">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <h1 className="page-title">Yozuvchilar</h1>
          <p className="mt-2 max-w-2xl text-[15px] text-stone-500">
            Manbora’da kitob chiqarayotgan o‘zbek yozuvchilari.
          </p>
        </div>
        <Link href="/yozuvchi-bolish" className="text-sm font-semibold text-emerald-700 hover:underline underline-offset-4">
          Yozuvchi bo‘lish →
        </Link>
      </header>

      <AuthorsDirectory
        authors={authors.map((a) => ({
          id: a.user_id,
          name: a.pen_name,
          username: a.profile?.username ?? null,
          avatarUrl: a.profile?.avatar_url ?? null,
          bio: a.biography ?? null,
        }))}
        classics={classicAuthors.map((a) => ({ slug: a.slug, name: a.name, works: a.works.map((w) => w.title) }))}
      />
    </div>
  );
}
