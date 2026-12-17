'use client';

import React, { useLayoutEffect, useRef } from 'react';

/** 15000 -> "15 000" (oddiy bo‘sh joy bilan, kursor hisobi uchun) */
export function formatMoneyDigits(digits: string): string {
  const clean = digits.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return clean.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  /** Raqamlar qatori ("15000") yoki son */
  value: string | number;
  /** Faqat raqamlar ("15000"), bo‘sh bo‘lsa "" */
  onDigitsChange: (digits: string) => void;
};

/**
 * Summa kiritish maydoni: raqamlarni 3 tadan ajratib ko‘rsatadi va
 * yozish paytida kursor joyini saqlaydi (telefonda ham sakrab ketmaydi).
 */
export function MoneyInput({ value, onDigitsChange, ...rest }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const caretDigitsFromEnd = useRef<number | null>(null);
  const digits = typeof value === 'number' ? (value > 0 ? String(Math.round(value)) : '') : value.replace(/\D/g, '');
  const display = formatMoneyDigits(digits);

  useLayoutEffect(() => {
    const el = ref.current;
    const fromEnd = caretDigitsFromEnd.current;
    if (!el || fromEnd === null || document.activeElement !== el) return;
    caretDigitsFromEnd.current = null;
    // Kursordan o‘ngda nechta raqam bo‘lsa, formatlangandan keyin ham shuncha qoldiramiz
    let pos = display.length;
    let seen = 0;
    while (pos > 0 && seen < fromEnd) {
      pos -= 1;
      if (/\d/.test(display[pos])) seen += 1;
    }
    // Kursor ajratuvchi bo‘sh joydan keyin emas, raqamdan keyin tursin
    while (pos > 0 && !/\d/.test(display[pos - 1])) pos -= 1;
    el.setSelectionRange(pos, pos);
  }, [display]);

  return (
    <input
      {...rest}
      ref={ref}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={display}
      onChange={(e) => {
        let raw = e.target.value;
        let caret = e.target.selectionStart ?? raw.length;
        // Faqat ajratuvchi bo‘sh joy o‘chirilgan bo‘lsa, undan oldingi raqamni o‘chiramiz
        if (raw.length < display.length && raw.replace(/\D/g, '') === digits && caret > 0) {
          const before = raw.slice(0, caret).replace(/\d(?=\D*$)/, '');
          raw = before + raw.slice(caret);
          caret = before.length;
        }
        caretDigitsFromEnd.current = raw.slice(caret).replace(/\D/g, '').length;
        onDigitsChange(raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12));
      }}
    />
  );
}
