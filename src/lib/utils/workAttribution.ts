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
