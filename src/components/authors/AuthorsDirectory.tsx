'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight, Search, X } from 'lucide-react';

export type DirectoryAuthor = {
  id: string;
  name: string;
  username?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
};

export type DirectoryClassic = {
  slug: string;
  name: string;
  works: string[];
};

/** Qidiruv uchun matnni bir xil ko'rinishga keltiradi: kichik harf, tutuq va o‘/g‘ belgilarini birxillashtiradi. */
export function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‘’ʻʼ`´'"]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function AuthorsDirectory({ authors, classics }: { authors: DirectoryAuthor[]; classics: DirectoryClassic[] }) {
  const [query, setQuery] = useState('');
  const q = normalizeSearch(query);

  const filteredAuthors = useMemo(
    () =>
      q
        ? authors.filter((a) => normalizeSearch(`${a.name} ${a.username || ''}`).includes(q))
        : authors,
    [authors, q],
  );
  const filteredClassics = useMemo(
    () =>
      q
        ? classics.filter((a) => normalizeSearch(`${a.name} ${a.works.join(' ')}`).includes(q))
        : classics,
    [classics, q],
  );
  const nothing = q && filteredAuthors.length === 0 && filteredClassics.length === 0;

  return (
    <>
      <div className="relative mt-6 max-w-xl">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Yozuvchi ismini yozing…"
          aria-label="Yozuvchilarni qidirish"
          className="w-full rounded-2xl border border-stone-200 bg-white py-3 pl-11 pr-11 text-[15px] text-stone-900 shadow-xs outline-none transition placeholder:text-stone-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Qidiruvni tozalash"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {q && !nothing && (
        <p className="mt-3 text-sm text-stone-500">
          {filteredAuthors.length + filteredClassics.length} ta yozuvchi topildi
        </p>
      )}

      {nothing ? (
        <div className="mt-8 rounded-3xl border border-dashed border-stone-300 p-10 text-center">
          <p className="font-semibold text-stone-800">«{query}» bo‘yicha yozuvchi topilmadi</p>
          <p className="mt-1 text-sm text-stone-500">Ismni boshqacha yozib ko‘ring yoki kitob nomi bilan qidiring.</p>
        </div>
      ) : (
        <>
          {filteredAuthors.length === 0 && !q ? (
            <p className="mt-8 text-sm text-stone-500">Hozircha yozuvchilar yo‘q.</p>
          ) : (
            filteredAuthors.length > 0 && (
              <ul className="mt-2 grid sm:grid-cols-2 sm:gap-x-10">
                {filteredAuthors.map((author) => {
                  const authorUrl = author.username ? `/mualliflar/${author.username}` : '#';
                  return (
                    <li key={author.id} className="border-b border-stone-200">
                      <Link href={authorUrl} className="group flex items-start gap-4 py-5">
                        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-stone-900 font-display text-xl font-bold text-white">
                          {author.avatarUrl ? (
                            <Image src={author.avatarUrl} alt={author.name} fill className="object-cover" sizes="56px" />
                          ) : (
                            <span>{author.name.slice(0, 1).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="truncate text-base font-semibold text-stone-900 group-hover:text-emerald-700">
                            {author.name}
                          </h2>
                          {author.bio && (
                            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-stone-500">{author.bio}</p>
                          )}
                        </div>
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-stone-300 group-hover:text-stone-500" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )
          )}

          {filteredClassics.length > 0 && (
            <section aria-labelledby="mumtoz-adiblar" className="mt-12">
              <h2 id="mumtoz-adiblar" className="border-b border-stone-200 pb-3 font-display text-xl font-extrabold text-stone-900">
                Mumtoz adiblar
              </h2>
              <ul className="grid sm:grid-cols-2 sm:gap-x-10">
                {filteredClassics.map((a) => (
                  <li key={a.slug} className="border-b border-stone-200">
                    <Link href={`/adiblar/${a.slug}`} className="group flex items-center gap-4 py-5">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-amber-100 font-display text-xl font-bold text-amber-800">
                        {a.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-base font-semibold text-stone-900 group-hover:text-emerald-700">{a.name}</span>
                        <span className="mt-1 block truncate text-sm text-stone-500">
                          {a.works.length} ta kitob: {a.works.join(', ')}
                        </span>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-stone-300 group-hover:text-stone-500" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}
