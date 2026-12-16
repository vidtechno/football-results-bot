import { normalizeUzPhone } from '@/lib/config/platform';

export type WriterApplicationInput = {
  fullName?: string;
  penName?: string;
  region?: string;
  phone?: string;
  telegram?: string;
  bio?: string;
  genres?: string[];
  experience?: string;
  sampleUrl?: string;
  acceptTerms?: boolean;
};

export const UZ_REGIONS = [
  'Toshkent shahri',
  'Toshkent viloyati',
  'Andijon viloyati',
  'Buxoro viloyati',
  'Farg‘ona viloyati',
  'Jizzax viloyati',
  'Xorazm viloyati',
  'Namangan viloyati',
  'Navoiy viloyati',
  'Qashqadaryo viloyati',
  'Qoraqalpog‘iston Respublikasi',
  'Samarqand viloyati',
  'Sirdaryo viloyati',
  'Surxondaryo viloyati',
  'Xorijda',
] as const;

const clean = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

/** Yozuvchilik arizasini tekshiradi va bazaga yoziladigan qatorni qaytaradi. */
export function validateWriterApplication(input: WriterApplicationInput):
  | { ok: true; row: Record<string, unknown> }
  | { ok: false; error: string; field?: string } {
  const fullName = clean(input.fullName, 120);
  if (fullName.split(/\s+/).filter(Boolean).length < 2) {
    return { ok: false, field: 'fullName', error: 'Ism va familiyangizni to‘liq yozing' };
  }
  const region = clean(input.region, 80);
  if (!region) return { ok: false, field: 'region', error: 'Qayerda yashashingizni tanlang' };

  const phone = normalizeUzPhone(input.phone);
  if (!phone) return { ok: false, field: 'phone', error: 'Telefon raqamini +998 XX XXX XX XX ko‘rinishida kiriting' };

  let telegram = clean(input.telegram, 40).replace(/^https?:\/\/t\.me\//i, '').replace(/^@+/, '');
  if (telegram && !/^[a-zA-Z0-9_]{5,32}$/.test(telegram)) {
    return { ok: false, field: 'telegram', error: 'Telegram username noto‘g‘ri (masalan: @yozuvchi_uz)' };
  }
  telegram = telegram || '';

  const penName = clean(input.penName, 80) || fullName;
  const bio = clean(input.bio, 1500);
  if (bio.length < 30) {
    return { ok: false, field: 'bio', error: 'O‘zingiz va ijodingiz haqida kamida 30 ta belgida yozing' };
  }

  const genres = Array.isArray(input.genres) ? input.genres.map((g) => clean(g, 60)).filter(Boolean).slice(0, 8) : [];
  if (genres.length === 0) return { ok: false, field: 'genres', error: 'Qaysi janrlarda yozishingizni tanlang' };

  const sampleUrl = clean(input.sampleUrl, 300);
  if (sampleUrl && !/^https?:\/\/\S+\.\S+/.test(sampleUrl)) {
    return { ok: false, field: 'sampleUrl', error: 'Havola http:// yoki https:// bilan boshlansin' };
  }

  if (!input.acceptTerms) {
    return { ok: false, field: 'acceptTerms', error: 'Platforma qoidalariga roziligingizni belgilang' };
  }

  return {
    ok: true,
    row: {
      full_name: fullName,
      pen_name: penName,
      region,
      phone,
      telegram_username: telegram || null,
      biography: bio,
      writing_genres: genres,
      experience: clean(input.experience, 1500) || null,
      sample_url: sampleUrl || null,
      terms_accepted_at: new Date().toISOString(),
      status: 'pending',
      rejection_reason: null,
      updated_at: new Date().toISOString(),
    },
  };
}
