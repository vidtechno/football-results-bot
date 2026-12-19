// Manbora platforma qoidalari — kodda yagona manba.
// Bazada ham shu qiymatlar platform_settings jadvalida turadi (admin o'zgartira oladi);
// bu yerdagi qiymatlar zaxira (fallback) sifatida ishlatiladi.

export const PLATFORM_RULES = {
  /** Har bir sotuvdan platforma oladigan ulush (foizda). */
  commissionPercent: 30,
  /** Yozuvchi pul yechishi uchun minimal summa (so'm). */
  minimumPayout: 200_000,
  /** Hisob to'ldirish chegaralari (so'm). */
  topupMin: 5_000,
  topupMax: 1_000_000,
  /** Pullik kitob narxi chegaralari (so'm). */
  priceMin: 7_000,
  priceMax: 1_000_000,
  /** Bitta yozuvchi joylay oladigan bepul kitoblar soni (keyingilari pullik bo'lishi shart). */
  maxFreeWorks: 3,
  /** Pul yechish so'rovidagi ixtiyoriy xabar uchun so'z chegarasi. */
  payoutNoteMaxWords: 50,
  /** Admin rad etish sababi: so'z chegarasi. */
  rejectReasonMinWords: 3,
  rejectReasonMaxWords: 100,
} as const;

export const TOPUP_PRESETS = [10_000, 25_000, 50_000, 100_000, 200_000, 500_000] as const;

/** Matndagi so'zlar soni (bo'sh joy bo'yicha). */
export function countWords(text: string | null | undefined): number {
  if (!text) return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/u).length;
}

/** Rad etish sababi talablarini tekshiradi. Xato bo'lsa matn, aks holda null qaytaradi. */
export function validateRejectReason(reason: string | null | undefined): string | null {
  const words = countWords(reason);
  if (words < PLATFORM_RULES.rejectReasonMinWords) {
    return `Rad etish sababini kamida ${PLATFORM_RULES.rejectReasonMinWords} ta so‘z bilan yozing`;
  }
  if (words > PLATFORM_RULES.rejectReasonMaxWords) {
    return `Rad etish sababi ${PLATFORM_RULES.rejectReasonMaxWords} ta so‘zdan oshmasligi kerak`;
  }
  return null;
}

/** Sotuv summasini yozuvchi va platforma ulushiga ajratadi (bazadagi FLOOR bilan bir xil). */
export function splitSale(gross: number, commissionPercent: number = PLATFORM_RULES.commissionPercent) {
  const commission = Math.floor((gross * commissionPercent) / 100);
  return { gross, commission, authorNet: gross - commission };
}

/** Kitob narxlash qoidasi: yo bepul, yo butunlay pullik. */
export type PricingInput = {
  accessType: 'free' | 'paid';
  price?: number | null;
  firstChapterFree?: boolean;
};

export function normalizePricing(input: PricingInput):
  | { ok: true; access_type: 'free' | 'paid_full_work'; full_work_price: number; first_chapter_free: boolean }
  | { ok: false; error: string } {
  if (input.accessType === 'free') {
    return { ok: true, access_type: 'free', full_work_price: 0, first_chapter_free: false };
  }
  const price = Math.round(Number(input.price || 0));
  if (!Number.isFinite(price) || price < PLATFORM_RULES.priceMin) {
    return { ok: false, error: `Narx kamida ${PLATFORM_RULES.priceMin.toLocaleString('ru-RU')} so‘m bo‘lishi kerak` };
  }
  if (price > PLATFORM_RULES.priceMax) {
    return { ok: false, error: `Narx ${PLATFORM_RULES.priceMax.toLocaleString('ru-RU')} so‘mdan oshmasligi kerak` };
  }
  return {
    ok: true,
    access_type: 'paid_full_work',
    full_work_price: price,
    // "1-bob bepul" modeli bekor qilingan: pullik kitobda kitob boshidan ~5% namuna ochiq turadi.
    first_chapter_free: false,
  };
}

/** Bob to'liq bepulmi: faqat bepul kitobda. Pullik kitobda hech bir bob to'liq bepul emas (~5% namuna alohida). */
export function isChapterFree(
  work: { access_type?: string | null; first_chapter_free?: boolean | null },
  chapterNumber: number | string | null | undefined,
): boolean {
  if (work.access_type === 'free') return true;
  void chapterNumber;
  return false;
}

/** Username qoidasi: 3–24 belgi, lotin harflari, raqam, _ va . */
export const USERNAME_RE = /^[a-z0-9](?:[a-z0-9_.]{1,22})[a-z0-9]$/;
export const RESERVED_USERNAMES = new Set([
  'admin', 'administrator', 'manbora', 'support', 'yordam', 'diyoration', 'muallif', 'mualliflar',
  'kabinet', 'kirish', 'api', 'root', 'system', 'moderator',
]);

export function normalizeUsername(raw: string): string {
  return String(raw || '').trim().toLowerCase().replace(/^@+/, '');
}

export function validateUsername(raw: string): string | null {
  const u = normalizeUsername(raw);
  if (u.length < 3) return 'Username kamida 3 ta belgidan iborat bo‘lsin';
  if (u.length > 24) return 'Username 24 ta belgidan oshmasin';
  if (!USERNAME_RE.test(u)) {
    return 'Username faqat lotin harflari, raqamlar, “_” va “.” dan iborat bo‘lsin';
  }
  if (RESERVED_USERNAMES.has(u)) return 'Bu username band. Boshqasini tanlang';
  return null;
}

/** Username akkauntlar uchun ichki (ko'rinmaydigan) email. */
export function usernameToAuthEmail(username: string): string {
  return `${normalizeUsername(username)}@users.manbora.uz`;
}

/** O'zbekiston telefon raqamini +998XXXXXXXXX ko'rinishiga keltiradi. */
export function normalizeUzPhone(raw: string | null | undefined): string | null {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 9) return `+998${digits}`;
  if (digits.length === 12 && digits.startsWith('998')) return `+${digits}`;
  return null;
}

export function formatSom(amount: number | string | null | undefined): string {
  const n = Math.round(Number(amount || 0));
  // Oddiy bo‘sh joy kengligidagi bo‘linmas bo‘shliq: raqamlar yopishib qolmaydi va qatorga bo‘linmaydi.
  const grouped = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
  return `${n < 0 ? '−' : ''}${grouped}\u00A0so‘m`;
}

/** Human labels for wallet_transactions.transaction_type (amounts are signed). */
export const TX_LABELS: Record<string, string> = {
  topup: 'Balans to‘ldirildi',
  purchase_debit: 'Kitob sotib olindi',
  author_sale_credit: 'Kitob sotuvidan daromad (70%)',
  platform_fee_credit: 'Platforma komissiyasi',
  payout_reserve: 'Pul yechish so‘rovi (band qilindi)',
  payout_paid: 'Kartaga o‘tkazildi',
  payout_cancel_reversal: 'So‘rov rad etildi — pul qaytarildi',
  adjustment: 'Admin tuzatishi',
};
