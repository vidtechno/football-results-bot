'use client';

import React, { useMemo } from 'react';
import { Lock } from 'lucide-react';

// Xiralashtirilgan joyda HAQIQIY matn yo'q: bu yerdagi so'zlar soxta to'ldiruvchi.
// Shuning uchun brauzer konsolida blur'ni olib tashlash hech narsa bermaydi.
const FILLER =
  'Kun botib borar, shahar ko‘chalarida chiroqlar birin-ketin yonardi. U deraza oldida turib uzoq o‘yladi, ' +
  'xayollari esa allaqachon boshqa joyda edi. Ertangi kun nima olib kelishini hech kim bilmasdi, lekin ' +
  'yuragida qandaydir umid uchqunlari hamon so‘nmagan edi. Eshik sekin ochildi va xonaga sovuq shamol kirdi. ' +
  'Ular bir-biriga qarab, uzoq jim qolishdi, chunki aytilishi kerak bo‘lgan gaplar juda ko‘p edi.';

/** Yopiq davom: xira soxta matn va ustida sotib olish kartasi. */
export function LockedContinuation({ children }: { children: React.ReactNode }) {
  return (
    <section aria-label="Kitobning davomi yopiq" className="relative mt-2">
      <div aria-hidden className="pointer-events-none select-none space-y-4 blur-[6px]" style={{ maskImage: 'linear-gradient(to bottom, black 0%, black 55%, transparent 100%)' }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <p key={i} className="text-[17px] leading-relaxed text-stone-700 dark:text-stone-300">
            {FILLER.slice(i * 37) + ' ' + FILLER.slice(0, i * 37)}
          </p>
        ))}
      </div>
      <div className="absolute inset-x-0 top-6 flex justify-center px-1 sm:top-10">
        <div className="w-full max-w-xl">
          <div className="mb-3 flex items-center justify-center gap-2 text-center text-sm font-bold text-stone-800 dark:text-stone-100">
            <Lock className="h-4 w-4 text-amber-600" />
            Bepul qism shu yerda tugadi — davomini o‘qish uchun kitobni sotib oling
          </div>
          {children}
        </div>
      </div>
      <div className="h-[34rem] sm:h-[30rem]" aria-hidden />
    </section>
  );
}

/**
 * Pullik matn ustidagi xira suv belgisi: o'quvchining username va qisqa ID si.
 * Skrinshotda ko'rinadi (kim tarqatgani aniqlanadi), o'qishga esa xalaqit bermaydi.
 */
export function ReaderWatermark({ username, id, dark }: { username: string | null; id: string; dark: boolean }) {
  const bg = useMemo(() => {
    const label = `${username ? '@' + username : 'manbora'} · ${id.replace(/-/g, '').slice(0, 8)}`;
    const safe = label.replace(/[<>&"']/g, '');
    const fill = dark ? '#ffffff' : '#1c1917';
    const svg =
      `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='200'>` +
      `<text x='160' y='100' text-anchor='middle' font-family='Arial, sans-serif' font-size='15' fill='${fill}' fill-opacity='0.075' transform='rotate(-24 160 100)'>${safe}</text>` +
      `</svg>`;
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  }, [username, id, dark]);
  return <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] select-none" style={{ backgroundImage: bg, backgroundRepeat: 'repeat' }} />;
}
