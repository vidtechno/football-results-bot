import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight } from 'lucide-react';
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
  const [authors, classicAuthors] = await Promise.all([getApprovedAuthors(40), getClassicAuthors().catch(() => [])]);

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

      {authors.length === 0 ? (
        <p className="mt-8 text-sm text-stone-500">Hozircha yozuvchilar yo‘q.</p>
      ) : (
        <ul className="mt-2 grid sm:grid-cols-2 sm:gap-x-10">
          {authors.map((author) => {
            const profile = author.profile;
            const authorUrl = profile?.username ? `/mualliflar/${profile.username}` : '#';
            return (
              <li key={author.user_id} className="border-b border-stone-200">
                <Link href={authorUrl} className="group flex items-start gap-4 py-5">
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-stone-900 font-display text-xl font-bold text-white">
                    {profile?.avatar_url ? (
                      <Image src={profile.avatar_url} alt={author.pen_name} fill className="object-cover" sizes="56px" />
                    ) : (
                      <span>{author.pen_name.slice(0, 1).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold text-stone-900 group-hover:text-emerald-700">
                      {author.pen_name}
                    </h2>
                    {author.biography && (
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-stone-500">{author.biography}</p>
                    )}
                  </div>
                  <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-stone-300 group-hover:text-stone-500" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {classicAuthors.length > 0 && (
        <section aria-labelledby="mumtoz-adiblar" className="mt-12">
          <h2 id="mumtoz-adiblar" className="border-b border-stone-200 pb-3 font-display text-xl font-extrabold text-stone-900">
            Mumtoz adiblar
          </h2>
          <ul className="grid sm:grid-cols-2 sm:gap-x-10">
            {classicAuthors.map((a) => (
              <li key={a.slug} className="border-b border-stone-200">
                <Link href={`/adiblar/${a.slug}`} className="group flex items-center gap-4 py-5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-amber-100 font-display text-xl font-bold text-amber-800">
                    {a.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-base font-semibold text-stone-900 group-hover:text-emerald-700">{a.name}</span>
                    <span className="mt-1 block truncate text-sm text-stone-500">
                      {a.works.length} ta kitob: {a.works.map((w) => w.title).join(', ')}
                    </span>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-stone-300 group-hover:text-stone-500" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
