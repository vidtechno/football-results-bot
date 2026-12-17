type PublicWork = {
  original_author_name?: string | null;
  credited_author_name?: string | null;
  author?: { pen_name?: string | null; profile?: { display_name?: string | null; username?: string | null } | null } | null;
};

export function getPublicWorkAuthorName(work: PublicWork): string {
  if (work.credited_author_name?.trim()) return work.credited_author_name.trim();

  return work.author?.profile?.display_name?.trim() || work.author?.pen_name?.trim() || 'Muallif';
}

export function getPublicWorkAuthorUsername(work: PublicWork): string | null {
  if (work.credited_author_name?.trim()) return null;
  return work.author?.profile?.username?.trim() || null;
}

/** Klassik (credited) muallif sahifasining manzil qismi: "Abdulla Qodiriy" → "abdulla-qodiriy". */
export function classicAuthorSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[gG][‘’'`ʻʼ]/g, 'g')
    .replace(/[oO][‘’'`ʻʼ]/g, 'o')
    .replace(/[‘’'`ʻʼ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Kitob sahifasidan muallifga havola: o'z yozuvchisi bo'lsa profili, klassik bo'lsa adib sahifasi. */
export function getPublicWorkAuthorHref(work: PublicWork): string | null {
  const credited = work.credited_author_name?.trim();
  if (credited && !/manbora/i.test(credited)) {
    const slug = classicAuthorSlug(credited);
    return slug ? `/adiblar/${slug}` : null;
  }
  if (credited) return null;
  const username = getPublicWorkAuthorUsername(work);
  return username ? `/mualliflar/${username}` : null;
}
