'use client';

import { MoneyInput } from '@/components/ui/MoneyInput';
import React, { useEffect, useState } from 'react';
import { Info, Lock } from 'lucide-react';
import { api } from '@/lib/client/api';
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
  firstChapterFree: false,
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

  // Bepul kitoblar kvotasi (bitta yozuvchiga ko‘pi bilan 3 ta)
  const [quota, setQuota] = useState<{ used: number; limit: number; exempt: boolean; canAddFree: boolean } | null>(null);
  useEffect(() => {
    if (section === 'content') return;
    api<{ quota: { used: number; limit: number; exempt: boolean; canAddFree: boolean } }>(
      `/api/studio/free-quota${workId ? `?workId=${workId}` : ''}`,
    ).then((r) => {
      if (r.ok) setQuota(r.data.quota);
    });
  }, [workId, section]);
  const [initialAccess] = useState(value.accessType);
  // Allaqachon bepul bo‘lgan kitob bepulligicha qolaveradi; yangi bepul kitob esa kvota tugasa qo‘yilmaydi.
  const freeLocked = Boolean(quota && !quota.canAddFree && !(workId && initialAccess === 'free'));
  useEffect(() => {
    if (freeLocked && value.accessType === 'free') onChange({ ...value, accessType: 'paid' });
  }, [freeLocked]); // eslint-disable-line react-hooks/exhaustive-deps

  const priceTooLow = value.price > 0 && value.price < PLATFORM_RULES.priceMin;
  const priceTooHigh = value.price > PLATFORM_RULES.priceMax;
  const priceEmpty = !value.price;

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
          <Field label="Kitob bepulmi yoki pullikmi?">
            <div className="grid grid-cols-2 gap-2">
              {(['free', 'paid'] as const).map((t) => {
                const disabled = t === 'free' && freeLocked;
                return (
                  <button
                    key={t}
                    type="button"
                    disabled={disabled}
                    onClick={() => set('accessType', t)}
                    className={`rounded-2xl border-2 p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-55 ${value.accessType === t ? 'border-emerald-700 bg-emerald-50' : 'border-stone-200 bg-white hover:border-stone-300'}`}
                  >
                    <span className="flex items-center gap-1.5 font-semibold">
                      {disabled && <Lock className="h-3.5 w-3.5" />}
                      {t === 'free' ? 'Butunlay bepul' : 'Pullik kitob'}
                    </span>
                    <span className="text-xs text-stone-500">{t === 'free' ? 'Hamma bepul o‘qiydi' : 'Kitobxon bir marta sotib oladi'}</span>
                  </button>
                );
              })}
            </div>
          </Field>
          {quota && !quota.exempt && (
            <p className={`flex items-start gap-1.5 rounded-xl px-3 py-2 text-xs ${freeLocked ? 'bg-amber-50 text-amber-900' : 'bg-stone-50 text-stone-600'}`}>
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {freeLocked
                ? `Siz ${quota.limit} ta bepul kitob joylab bo‘lgansiz — bu eng ko‘p miqdor. Keyingi kitoblaringiz pullik bo‘ladi. Bepul joy kerak bo‘lsa, eski bepul kitoblardan birini pullik qiling yoki arxivga oling.`
                : `Har bir yozuvchi ko‘pi bilan ${quota.limit} ta bepul kitob joylay oladi. Hozir sizda: ${quota.used} ta, yana ${quota.limit - quota.used} ta joylashingiz mumkin.`}
            </p>
          )}
          {value.accessType === 'paid' && (
            <>
              <Field label="Kitob narxi" htmlFor="w-price">
                <div className="relative">
                  <MoneyInput
                    id="w-price"
                    className={`input pr-16 text-lg font-semibold tabular-nums tracking-wide ${priceTooLow || priceTooHigh ? 'border-rose-400 focus:border-rose-500' : ''}`}
                    placeholder="Masalan: 20 000"
                    aria-describedby="w-price-help"
                    value={value.price || ''}
                    onDigitsChange={(d) => set('price', Number(d) || 0)}
                  />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone-500">so‘m</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[10_000, 15_000, 20_000, 30_000, 50_000].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => set('price', p)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold tabular-nums transition ${value.price === p ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-stone-200 bg-white text-stone-700 hover:border-emerald-600'}`}
                    >
                      {formatSom(p)}
                    </button>
                  ))}
                </div>
                <p id="w-price-help" className={`mt-2 text-xs ${priceTooLow || priceTooHigh ? 'font-semibold text-rose-700' : 'text-stone-500'}`}>
                  {priceTooLow
                    ? `Narx juda past: eng kami ${formatSom(PLATFORM_RULES.priceMin)}.`
                    : priceTooHigh
                      ? `Narx juda baland: eng ko‘pi ${formatSom(PLATFORM_RULES.priceMax)}.`
                      : priceEmpty
                        ? `Narxni yozing yoki yuqoridan tanlang. Eng kami ${formatSom(PLATFORM_RULES.priceMin)}, eng ko‘pi ${formatSom(PLATFORM_RULES.priceMax)}.`
                        : `Ruxsat etilgan oraliq: ${formatSom(PLATFORM_RULES.priceMin)} — ${formatSom(PLATFORM_RULES.priceMax)}.`}
                </p>
              </Field>
              {value.price >= PLATFORM_RULES.priceMin && !priceTooHigh && (
                <div className="grid grid-cols-3 gap-2 rounded-2xl border border-stone-200 bg-stone-50 p-3 text-center">
                  <div>
                    <p className="text-[11px] text-stone-500">Kitobxon to‘laydi</p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-stone-900">{formatSom(value.price)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-stone-500">Sizga (70%)</p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-800">{formatSom(share.authorNet)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-stone-500">Platforma (30%)</p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-stone-600">{formatSom(share.commission)}</p>
                  </div>
                </div>
              )}
              <p className="flex items-start gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Kitobxon sotib olishdan oldin kitob boshidan kichik qismini (taxminan 5%) bepul o‘qib ko‘radi — qolgani to‘lovdan keyin ochiladi.
              </p>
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
