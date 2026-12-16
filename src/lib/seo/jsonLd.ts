/**
 * Serializes JSON-LD without allowing user-controlled text to terminate the
 * script element. Keep structured data server-rendered and safe for crawlers.
 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function seoDescription(value: string | null | undefined, fallback: string): string {
  const normalized = (value || fallback)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return normalized.length <= 160 ? normalized : `${normalized.slice(0, 157).trimEnd()}…`;
}

export const SITE_URL = 'https://manbora.uz';
export const SITE_NAME = 'Manbora';

/** Generic discovery phrases Uzbek readers actually type into Google. */
export const SITE_KEYWORDS = [
  'Manbora',
  'o‘zbek kitoblari',
  'o‘zbekcha kitoblar',
  'kitoblar onlayn o‘qish',
  'onlayn kitob o‘qish',
  'bepul kitoblar',
  'elektron kitoblar',
  'o‘zbek adabiyoti',
  'romanlar',
  'hikoyalar',
  'qissalar',
  'she’rlar',
  'yangi kitoblar',
  'eng yaxshi kitoblar',
  'kitob sotib olish',
  'o‘zbek yozuvchilari',
  'yosh yozuvchilar',
  'kitob yozish va sotish',
  'uzbek books online',
  'kitob o‘qish sayti',
];

/** Uzbek apostrophe variants so a query typed with ', ʻ, ’ or ` still matches. */
function apostropheVariants(text: string): string[] {
  const base = text.trim();
  if (!/[‘’ʻʼ'`]/.test(base)) return [base];
  return Array.from(
    new Set([base, base.replace(/[‘’ʻʼ`]/g, "'"), base.replace(/[‘’ʻʼ'`]/g, 'ʻ'), base.replace(/[‘’ʻʼ'`]/g, '')]),
  );
}

export function workKeywords(input: {
  title: string;
  authorName: string;
  genres?: string[];
  isFree?: boolean;
  kind?: string;
}): string[] {
  const kind = input.kind || 'kitob';
  const out: string[] = [];
  for (const t of apostropheVariants(input.title)) {
    // “asari” faqat ko‘rinmas kalit so‘zlarda: odamlar Google’da shunday ham qidiradi
    out.push(t, `${t} ${kind}i`, `${t} asari`, `${t} o‘qish`, `${t} onlayn o‘qish`, `${t} ${input.authorName}`);
    if (input.isFree) out.push(`${t} bepul o‘qish`);
  }
  for (const a of apostropheVariants(input.authorName)) {
    out.push(a, `${a} kitoblari`, `${a} asarlari`);
  }
  for (const g of input.genres || []) out.push(g, `${g} kitoblar`);
  out.push('o‘zbek kitoblari', 'onlayn kitob o‘qish', SITE_NAME);
  return Array.from(new Set(out.filter(Boolean))).slice(0, 40);
}

export function authorKeywords(input: { name: string; username?: string | null; genres?: string[]; workTitles?: string[] }): string[] {
  const out: string[] = [];
  for (const n of apostropheVariants(input.name)) {
    out.push(n, `${n} kitoblari`, `${n} asarlari`, `${n} yozuvchi`, `${n} biografiyasi`, `${n} kitoblarini o‘qish`);
  }
  if (input.username) out.push(input.username);
  for (const t of (input.workTitles || []).slice(0, 10)) out.push(t);
  for (const g of input.genres || []) out.push(g);
  out.push('o‘zbek yozuvchilari', SITE_NAME);
  return Array.from(new Set(out.filter(Boolean))).slice(0, 40);
}

export const ORGANIZATION_JSON_LD = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  alternateName: ['Manbora.uz', 'Manbora kitoblar'],
  url: SITE_URL,
  logo: `${SITE_URL}/favicon.svg`,
  sameAs: ['https://t.me/manbora_admin'],
};
