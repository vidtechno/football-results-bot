/**
 * Saqlangan iqtibos (quote) matnini sahifa DOM'ida topib, unga mos Range qaytaradi.
 * Bo'shliqlar (probel, yangi qator) e'tiborga olinmaydi — shuning uchun paragraflar
 * orasidagi farqlar iqtibosni topishga xalaqit bermaydi.
 */
export function findQuoteRange(root: Node, quote: string, occupied?: Set<number>): Range | null {
  const target = quote.replace(/\s+/g, '');
  if (target.length < 2) return null;
  const doc = root.ownerDocument || (root as Document);
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const chars: string[] = [];
  const map: { node: Text; offset: number }[] = [];
  let n = walker.nextNode() as Text | null;
  while (n) {
    const text = n.data;
    for (let i = 0; i < text.length; i++) {
      if (!/\s/.test(text[i])) {
        chars.push(text[i]);
        map.push({ node: n, offset: i });
      }
    }
    n = walker.nextNode() as Text | null;
  }
  const flat = chars.join('');
  let from = 0;
  let idx = flat.indexOf(target, from);
  // Bir xil iqtibos bir sahifada bir necha marta bo'lsa, band bo'lmagan birinchisini olamiz
  while (idx !== -1 && occupied?.has(idx)) {
    from = idx + 1;
    idx = flat.indexOf(target, from);
  }
  if (idx === -1) return null;
  occupied?.add(idx);
  const start = map[idx];
  const end = map[idx + target.length - 1];
  const range = doc.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset + 1);
  return range;
}

/** Brauzer CSS Custom Highlight API'ni qo'llab-quvvatlaydimi. */
export function supportsCssHighlights(): boolean {
  return typeof window !== 'undefined' && typeof CSS !== 'undefined' && 'highlights' in CSS && typeof (window as any).Highlight === 'function';
}
