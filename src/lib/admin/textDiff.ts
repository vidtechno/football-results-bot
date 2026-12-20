/** Bob tahririni ko'rib chiqish uchun: HTML ni xatboshilarga bo'lib, eski va yangi matnni solishtiradi. */

export type DiffRow =
  | { type: 'same'; text: string }
  | { type: 'added'; text: string }
  | { type: 'removed'; text: string }
  | { type: 'changed'; before: string; after: string };

const ENTITIES: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': '\'' };

export function htmlToParagraphs(html: string): string[] {
  return (html || '')
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? m)
    .split(/\n+/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/** Xatboshilar bo'yicha LCS. Yonma-yon o'chirilgan + qo'shilgan xatboshi "o'zgargan" deb birlashtiriladi. */
export function diffParagraphs(oldHtml: string, newHtml: string): DiffRow[] {
  const a = htmlToParagraphs(oldHtml);
  const b = htmlToParagraphs(newHtml);
  const n = a.length;
  const m = b.length;
  // Juda katta matnda xotirani tejash uchun chegaralaymiz.
  if (n * m > 4_000_000) {
    return [...a.map((text) => ({ type: 'removed' as const, text })), ...b.map((text) => ({ type: 'added' as const, text }))];
  }
  const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const raw: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      raw.push({ type: 'same', text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: 'removed', text: a[i++] });
    } else {
      raw.push({ type: 'added', text: b[j++] });
    }
  }
  while (i < n) raw.push({ type: 'removed', text: a[i++] });
  while (j < m) raw.push({ type: 'added', text: b[j++] });

  const out: DiffRow[] = [];
  for (let k = 0; k < raw.length; k++) {
    const cur = raw[k];
    const next = raw[k + 1];
    if (cur.type === 'removed' && next?.type === 'added') {
      out.push({ type: 'changed', before: cur.text, after: next.text });
      k++;
    } else {
      out.push(cur);
    }
  }
  return out;
}

export function diffSummary(rows: DiffRow[]) {
  let added = 0;
  let removed = 0;
  let changed = 0;
  for (const r of rows) {
    if (r.type === 'added') added++;
    else if (r.type === 'removed') removed++;
    else if (r.type === 'changed') changed++;
  }
  return { added, removed, changed, total: added + removed + changed };
}
