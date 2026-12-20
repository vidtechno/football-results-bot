import { describe, expect, it } from 'vitest';
import { diffParagraphs, diffSummary, htmlToParagraphs } from '@/lib/admin/textDiff';

describe('bob tahriri solishtiruvi', () => {
  it('HTML ni xatboshilarga ajratadi', () => {
    expect(htmlToParagraphs('<p>Bir&nbsp;ikki</p><p></p><p>Uch<br>To‘rt</p>')).toEqual(['Bir ikki', 'Uch', 'To‘rt']);
  });

  it('o‘zgarmagan matnda farq yo‘q', () => {
    const rows = diffParagraphs('<p>A</p><p>B</p>', '<p>A</p><p>B</p>');
    expect(diffSummary(rows).total).toBe(0);
  });

  it('qo‘shilgan, o‘chirilgan va o‘zgargan xatboshilarni topadi', () => {
    const rows = diffParagraphs('<p>A</p><p>B</p><p>C</p><p>D</p>', '<p>A</p><p>B2</p><p>C</p><p>E</p><p>F</p>');
    expect(rows).toEqual([
      { type: 'same', text: 'A' },
      { type: 'changed', before: 'B', after: 'B2' },
      { type: 'same', text: 'C' },
      { type: 'changed', before: 'D', after: 'E' },
      { type: 'added', text: 'F' },
    ]);
    expect(diffSummary(rows)).toEqual({ added: 1, removed: 0, changed: 2, total: 3 });
  });

  it('butunlay o‘chirilgan xatboshini ko‘rsatadi', () => {
    const rows = diffParagraphs('<p>A</p><p>B</p>', '<p>A</p>');
    expect(rows).toEqual([{ type: 'same', text: 'A' }, { type: 'removed', text: 'B' }]);
  });
});
