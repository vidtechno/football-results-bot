/** Bob nomi o‘z raqami bilan boshlanadimi ("1. RA’NONING EGASI", "12) ..."). */
export function isSelfNumberedTitle(title: string | null | undefined): boolean {
  return /^\d+[.)]\s/.test(title || '');
}

/**
 * Klassik kitoblarda boblar nomida raqam bo‘ladi, so‘zboshi va so‘nggi so‘z esa raqamsiz.
 * Bunday kitobda saytning o‘z "N-bob" raqamlari ikki marta sanoq bo‘lib chalg‘itadi.
 */
export function hasSelfNumberedTitles(chapters: Array<{ title?: string | null }>): boolean {
  return chapters.some((c) => isSelfNumberedTitle(c.title));
}
