import { describe, expect, it } from 'vitest';
import { superscriptDigitsToSup, sanitizeRichText } from '@/lib/utils/sanitizer';

describe('superscriptDigitsToSup', () => {
  it('turns footnote marks into <sup> outside tags only', () => {
    expect(superscriptDigitsToSup('<p class="text-center">shar’iydir¹ va kamokon⁴, ¹²</p>')).toBe(
      '<p class="text-center">shar’iydir<sup>1</sup> va kamokon<sup>4</sup>, <sup>12</sup></p>',
    );
  });
  it('leaves text without marks untouched', () => {
    const html = '<p>Oddiy matn 2026</p>';
    expect(superscriptDigitsToSup(html)).toBe(html);
  });
  it('sup survives the sanitizer', () => {
    expect(sanitizeRichText('<p>a<sup>3</sup></p>')).toContain('<sup>3</sup>');
  });
});
