import { describe, expect, it } from 'vitest';
import { chapterPreviewWords, countHtmlWords, previewBudget, truncateHtmlWords } from '@/lib/reader/preview';

describe('pullik kitob namunasi', () => {
  it('5% hajm, qisqa kitobda ham kamida 200 so‘z (10% dan oshmasdan)', () => {
    expect(previewBudget(100_000)).toBe(5000);
    expect(previewBudget(3000)).toBe(200);
    expect(previewBudget(1000)).toBe(100);
    expect(previewBudget(0)).toBe(0);
  });

  it('namuna kitob boshidan boshlanadi va keyingi bobga o‘tadi', () => {
    const chapters = [
      { id: 'a', word_count: 3000 },
      { id: 'b', word_count: 50_000 },
      { id: 'c', word_count: 47_000 },
    ];
    expect(chapterPreviewWords(chapters, 'a')).toBe(3000);
    expect(chapterPreviewWords(chapters, 'b')).toBe(2000);
    expect(chapterPreviewWords(chapters, 'c')).toBe(0);
  });

  it('bitta bobli katta kitobda bobning 5% i ochiladi', () => {
    expect(chapterPreviewWords([{ id: 'x', word_count: 40_000 }], 'x')).toBe(2000);
  });

  it('HTML ni so‘z bo‘yicha kesadi va teglarni yopadi', () => {
    const html = '<p>Bir ikki <b>uch to‘rt</b> besh</p><p>olti yetti</p>';
    const r = truncateHtmlWords(html, 3);
    expect(r.truncated).toBe(true);
    expect(r.html).toBe('<p>Bir ikki <b>uch…</b></p>');
    expect(countHtmlWords(r.html)).toBe(3);
    expect(r.html).not.toContain('besh');
    expect(r.html).not.toContain('olti');
  });

  it('chegaradan qisqa matn o‘zgarmaydi', () => {
    const html = '<p>Bir ikki</p><img src="a.png">';
    expect(truncateHtmlWords(html, 10)).toEqual({ html, truncated: false });
  });

  it('0 so‘z — hech narsa yuborilmaydi', () => {
    expect(truncateHtmlWords('<p>maxfiy matn</p>', 0).html).toBe('');
  });
});
