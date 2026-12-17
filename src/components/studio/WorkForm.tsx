'use client';

import { MoneyInput } from '@/components/ui/MoneyInput';
import React, { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { ImageUploadDropzone } from '@/components/ui/ImageUploadDropzone';
import { PLATFORM_RULES, formatSom, splitSale } from '@/lib/config/platform';
import { Field } from '@/components/ui/kit';

export type WorkFormValue = {
  title: string;
  description: string;
  cover_url: string | null;
  type: 'book' | 'serialized_story';
  age_rating: string;
  genre_ids: string[];
  completion_status: 'ongoing' | 'completed';
  accessType: 'free' | 'paid';
  price: number;
  firstChapterFree: boolean;
};

export const EMPTY_WORK: WorkFormValue = {
  title: '',
  description: '',
  cover_url: null,
  type: 'book',
  age_rating: '0+',
  genre_ids: [],
  completion_status: 'ongoing',
  accessType: 'free',
  price: 20000,
  firstChapterFree: true,
};

type Genre = { id: string; name: string };

/** Kitob ma’lumotlari. `section` bilan faqat bir qismini ko‘rsatish mumkin. */
export function WorkForm({
  value,
  onChange,
  workId,
  section = 'all',
  contentLocked = false,
}: {
  value: WorkFormValue;
  onChange: (v: WorkFormValue) => void;
  workId?: string;
  section?: 'all' | 'content' | 'pricing';
  contentLocked?: boolean;
}) {
  const [genres, setGenres] = useState<Genre[]>([]);
  useEffect(() => {
    supabase
      .from('genres')
      .select('id, name')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .then(({ data }) => setGenres((data as Genre[]) || []));
  }, []);

  const set = <K extends keyof WorkFormValue>(k: K, v: WorkFormValue[K]) => onChange({ ...value, [k]: v });
  const toggleGenre = (id: string) => {
    const has = value.genre_ids.includes(id);
    if (!has && value.genre_ids.length >= 5) return;
    set('genre_ids', has ? value.genre_ids.filter((g) => g !== id) : [...value.genre_ids, id]);
  };
  const share = splitSale(value.price || 0);

  return (
    <div className="space-y-6">
      {section !== 'pricing' && (
        <fieldset disabled={contentLocked} className="space-y-5 disabled:opacity-60">
          <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
            <div>
              <ImageUploadDropzone value={value.cover_url} onChange={(url) => set('cover_url', url)} type="cover" workId={workId} label="Muqova" recommendedRatio="2:3" />
              <p className="mt-2 text-[11px] leading-snug text-stone-500">
                Muqovangiz yo‘qmi? Telegramda{' '}
                <a href="https://t.me/diyorbek_anorboyev" target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-700 underline underline-offset-2">
                  @diyorbek_anorboyev
                </a>{' '}
                ga yozing — muqovani bepul tayyorlab beramiz.
              </p>
            </div>
            <div className="space-y-4">
              <Field label="Kitob nomi" htmlFor="w-title" required counter={`${value.title.length}/160`}>
                <input id="w-title" className="input" maxLength={160} value={value.title} onChange={(e) => set('title', e.target.value)} placeholder="Masalan: Bahor kelganda" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Turi" htmlFor="w-type">
                  <select id="w-type" className="input" value={value.type} onChange={(e) => set('type', e.target.value as WorkFormValue['type'])}>
                    <option value="book">Kitob</option>
                    <option value="serialized_story">Hikoya / davomli kitob</option>
                  </select>
                </Field>
                <Field label="Yosh chegarasi" htmlFor="w-age">
                  <select id="w-age" className="input" value={value.age_rating} onChange={(e) => set('age_rating', e.target.value)}>
                    {['0+', '6+', '12+', '16+', '18+'].map((a) => <option key={a}>{a}</option>)}
                  </select>
                </Field>
              </div>
            </div>
          </div>
          <Field label="Tavsif (annotatsiya)" htmlFor="w-desc" required hint="Kitob nima haqida? Bu matn Google’da ham ko‘rinadi." counter={`${value.description.length}/3000`}>
            <textarea id="w-desc" className="input min-h-[130px]" maxLength={3000} value={value.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
          <Field label="Janr va bo‘limlar" required hint="1 dan 5 tagacha tanlang">
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => (
                <button key={g.id} type="button" onClick={() => toggleGenre(g.id)} className={`chip ${value.genre_ids.includes(g.id) ? 'chip-on' : 'chip-off'}`}>
                  {g.name}
                </button>
              ))}
            </div>
          </Field>
        </fieldset>
      )}

      {section !== 'content' && (
        <div className="space-y-4">
          <Field label="Narx">
            <div className="grid grid-cols-2 gap-2">
              {(['free', 'paid'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => set('accessType', t)}
                  className={`rounded-2xl border-2 p-3 text-left transition ${value.accessType === t ? 'border-emerald-700 bg-emerald-50' : 'border-stone-200 bg-white hover:border-stone-300'}`}
                >
                  <span className="block font-semibold">{t === 'free' ? 'Butunlay bepul' : 'Pullik kitob'}</span>
                  <span className="text-xs text-stone-500">{t === 'free' ? 'Hamma bepul o‘qiydi' : 'Kitobxon bir marta sotib oladi'}</span>
                </button>
              ))}
            </div>
          </Field>
          {value.accessType === 'paid' && (
            <>
              <Field label="Kitob narxi (so‘m)" htmlFor="w-price" hint={`${formatSom(PLATFORM_RULES.priceMin)} dan ${formatSom(PLATFORM_RULES.priceMax)} gacha`}>
                <MoneyInput
                  id="w-price"
                  className="input"
                  value={value.price || ''}
                  onDigitsChange={(d) => set('price', Number(d) || 0)}
                />
              </Field>
              {value.price > 0 && (
                <p className="rounded-xl bg-stone-50 px-3 py-2 text-sm text-stone-600">
                  Har sotuvdan sizga <strong className="text-emerald-800">{formatSom(share.authorNet)}</strong> (70%), sayt komissiyasi {formatSom(share.commission)} (30%).
                </p>
              )}
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-stone-200 bg-white p-3">
                <input type="checkbox" className="mt-1 h-4 w-4 accent-emerald-700" checked={value.firstChapterFree} onChange={(e) => set('firstChapterFree', e.target.checked)} />
                <span>
                  <span className="block font-semibold">1-bobni bepul qilish</span>
                  <span className="flex items-start gap-1 text-xs text-amber-800">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Bepul birinchi bob ko‘proq o‘quvchini jalb qiladi: kitobxon boshlab ko‘radi va yoqsa sotib oladi.
                  </span>
                </span>
              </label>
            </>
          )}
          <Field label="Holati" htmlFor="w-comp">
            <select id="w-comp" className="input" value={value.completion_status} onChange={(e) => set('completion_status', e.target.value as WorkFormValue['completion_status'])}>
              <option value="ongoing">Davom etmoqda (yangi boblar qo‘shiladi)</option>
              <option value="completed">Tugallangan</option>
            </select>
          </Field>
          <p className="text-xs text-stone-500">Narx va holatni istalgan vaqtda o‘zgartirishingiz mumkin — admin tasdig‘i kerak emas.</p>
        </div>
      )}
    </div>
  );
}
