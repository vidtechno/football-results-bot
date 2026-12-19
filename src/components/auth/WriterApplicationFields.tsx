'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { Check } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Field } from '@/components/ui/kit';
import { UZ_REGIONS, type WriterApplicationInput } from '@/lib/writer/application';

export const EMPTY_WRITER_FORM: Required<Omit<WriterApplicationInput, 'acceptTerms'>> & { acceptTerms: boolean } = {
  fullName: '',
  penName: '',
  region: '',
  phone: '+998 ',
  telegram: '',
  bio: '',
  genres: [],
  experience: '',
  sampleUrl: '',
  acceptTerms: false,
};

export type WriterForm = typeof EMPTY_WRITER_FORM;

function formatPhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('998')) digits = digits.slice(3);
  digits = digits.slice(0, 9);
  const parts = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean);
  return `+998 ${parts.join(' ')}`.trimEnd() + (digits.length === 0 ? ' ' : '');
}

export function WriterApplicationFields({
  value,
  onChange,
  errorField,
}: {
  value: WriterForm;
  onChange: (next: WriterForm) => void;
  errorField?: string | null;
}) {
  const [genres, setGenres] = useState<Array<{ id: string; name: string; slug: string }>>([]);

  useEffect(() => {
    supabase
      .from('genres')
      .select('id, name, slug')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .then(({ data }) => setGenres((data as any[]) || []));
  }, []);

  const set = <K extends keyof WriterForm>(key: K, v: WriterForm[K]) => onChange({ ...value, [key]: v });
  const toggleGenre = (name: string) => {
    const has = value.genres.includes(name);
    set('genres', has ? value.genres.filter((g) => g !== name) : [...value.genres, name].slice(0, 8));
  };
  const errCls = (f: string) => (errorField === f ? 'border-rose-400 ring-4 ring-rose-100' : '');

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ism va familiya" required htmlFor="w-fullname">
          <input
            id="w-fullname"
            className={clsx('input', errCls('fullName'))}
            value={value.fullName}
            onChange={(e) => set('fullName', e.target.value)}
            placeholder="Masalan: Aziza Karimova"
            autoComplete="name"
          />
        </Field>
        <Field label="Taxallus (kitoblarda ko‘rinadigan ism)" htmlFor="w-pen" hint="Bo‘sh qoldirsangiz, ism-familiyangiz ishlatiladi">
          <input id="w-pen" className="input" value={value.penName} onChange={(e) => set('penName', e.target.value)} placeholder="Masalan: Aziza Nur" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Qayerda yashaysiz" required htmlFor="w-region">
          <select id="w-region" className={clsx('input', errCls('region'))} value={value.region} onChange={(e) => set('region', e.target.value)}>
            <option value="">Hududni tanlang</option>
            {UZ_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Telefon raqam" required htmlFor="w-phone" hint="Faqat admin ko‘radi: bog‘lanish va to‘lovlar uchun">
          <input
            id="w-phone"
            className={clsx('input', errCls('phone'))}
            value={value.phone}
            onChange={(e) => set('phone', formatPhoneInput(e.target.value))}
            inputMode="tel"
            autoComplete="tel"
            placeholder="+998 90 123 45 67"
          />
        </Field>
      </div>

      <Field label="Telegram username" htmlFor="w-tg">
        <input
          id="w-tg"
          className={clsx('input', errCls('telegram'))}
          value={value.telegram}
          onChange={(e) => set('telegram', e.target.value)}
          placeholder="@username"
        />
      </Field>

      <Field label="O‘zingiz va ijodingiz haqida" required htmlFor="w-bio" counter={`${value.bio.length}/1500`} hint="Bu matn profilingizda ham ko‘rinadi. Nima haqida yozasiz, qachondan beri yozasiz?">
        <textarea
          id="w-bio"
          className={clsx('input min-h-[110px]', errCls('bio'))}
          value={value.bio}
          maxLength={1500}
          onChange={(e) => set('bio', e.target.value)}
          placeholder="Men 5 yildan beri hikoyalar yozaman..."
        />
      </Field>

      <Field label="Qaysi janrlarda yozasiz" required hint="Bir nechtasini tanlashingiz mumkin">
        <div className={clsx('flex flex-wrap gap-2 rounded-2xl', errorField === 'genres' && 'ring-4 ring-rose-100')}>
          {genres.map((g) => {
            const on = value.genres.includes(g.name);
            return (
              <button key={g.id} type="button" onClick={() => toggleGenre(g.name)} className={clsx('chip', on ? 'chip-on' : 'chip-off')}>
                {on && <Check className="h-3.5 w-3.5" />}
                {g.name}
              </button>
            );
          })}
          {genres.length === 0 && <p className="text-sm text-stone-400">Janrlar yuklanmoqda…</p>}
        </div>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tajriba yoki chop etilgan kitoblar" htmlFor="w-exp">
          <textarea
            id="w-exp"
            className="input min-h-[80px]"
            value={value.experience}
            maxLength={1500}
            onChange={(e) => set('experience', e.target.value)}
            placeholder="Tanlovlar, nashrlar, blog…"
          />
        </Field>
        <Field label="Namuna kitobingizga havola" htmlFor="w-sample" hint="Telegram kanal, blog yoki Google Docs havolasi">
          <input
            id="w-sample"
            className={clsx('input', errCls('sampleUrl'))}
            value={value.sampleUrl}
            onChange={(e) => set('sampleUrl', e.target.value)}
            placeholder="https://"
            inputMode="url"
          />
        </Field>
      </div>

      <label
        className={clsx(
          'flex cursor-pointer items-start gap-3.5 rounded-2xl border-2 p-4 text-[15px] leading-relaxed transition-colors',
          value.acceptTerms
            ? 'border-emerald-600 bg-emerald-50 text-stone-800'
            : errorField === 'acceptTerms'
              ? 'border-rose-400 bg-rose-50 text-stone-800'
              : 'border-stone-300 bg-white text-stone-700 hover:border-stone-400',
        )}
      >
        <input
          type="checkbox"
          className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer rounded-md accent-emerald-700"
          checked={value.acceptTerms}
          onChange={(e) => set('acceptTerms', e.target.checked)}
        />
        <span>
          <span className="block font-semibold text-stone-900">Shartlarga roziman</span>
          <span className="mt-1 block">
            Kitoblar o‘zimga tegishli ekanini tasdiqlayman va{' '}
            <Link href="/yozuvchilar-qoidalari" target="_blank" className="font-semibold text-emerald-800 underline">
              Yozuvchilar uchun qoidalar
            </Link>
            ga roziman. Har bir sotuvdan 70% menga, 30% platformaga tegishli bo‘lishini bilaman.
          </span>
        </span>
      </label>
    </div>
  );
}
