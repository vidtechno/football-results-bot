import React from 'react';
import Link from 'next/link';

export type LegalSection = { id: string; title: string; body: React.ReactNode };

export const LEGAL_LINKS = [
  { href: '/foydalanish-shartlari', label: 'Foydalanish shartlari' },
  { href: '/maxfiylik', label: 'Maxfiylik siyosati' },
  { href: '/yozuvchilar-qoidalari', label: 'Yozuvchilar uchun qoidalar' },
];

/** Shartlar, maxfiylik va qoidalar sahifalari uchun umumiy ko'rinish. */
export function LegalPage({
  title,
  intro,
  updated,
  current,
  sections,
}: {
  title: string;
  intro: React.ReactNode;
  updated: string;
  current: string;
  sections: LegalSection[];
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Huquqiy hujjatlar" className="mb-6 flex flex-wrap gap-2">
        {LEGAL_LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={l.href === current ? 'page' : undefined}
            className={
              l.href === current
                ? 'rounded-full bg-emerald-700 px-3.5 py-1.5 text-sm font-semibold text-white'
                : 'rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-stone-700 hover:border-stone-300'
            }
          >
            {l.label}
          </Link>
        ))}
      </nav>

      <header className="max-w-3xl">
        <h1 className="font-display text-3xl font-extrabold text-stone-900 sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-stone-500">Oxirgi yangilanish: {updated}</p>
        <div className="mt-4 text-[15px] leading-relaxed text-stone-700">{intro}</div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-stone-200 bg-white p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-400">Mundarija</p>
            <ol className="space-y-1.5 text-sm">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-stone-600 hover:text-emerald-800">
                    {i + 1}. {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </aside>

        <article className="legal-text max-w-3xl space-y-8 text-[15px] leading-relaxed text-stone-700">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="font-display text-xl font-extrabold text-stone-900">
                {i + 1}. {s.title}
              </h2>
              <div className="mt-3 space-y-3">{s.body}</div>
            </section>
          ))}

          <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-950">
            Savolingiz bo‘lsa, <Link href="/yordam" className="font-semibold underline">Yordam markazi</Link> orqali yoki Telegramda{' '}
            <a href="https://t.me/manbora_admin" target="_blank" rel="noreferrer" className="font-semibold underline">@manbora_admin</a> ga yozing.
          </section>
        </article>
      </div>
    </div>
  );
}

export function Ul({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5 marker:text-stone-400">{children}</ul>;
}
