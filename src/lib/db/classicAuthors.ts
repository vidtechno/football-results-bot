import { getPublishedWorks } from './works';
import { classicAuthorSlug } from '@/lib/utils/workAttribution';
import type { Work } from '@/lib/types/platform';

export interface ClassicAuthor {
  name: string;
  slug: string;
  works: Work[];
}

/**
 * Saytdagi klassik (mualliflik huquqi o'tgan, `credited_author_name` bilan joylangan) kitoblar
 * mualliflari. Alohida jadval yo'q — kitoblardan yig'iladi, shuning uchun yangi kitob qo'shilsa
 * adib sahifasi o'zi paydo bo'ladi.
 */
export async function getClassicAuthors(): Promise<ClassicAuthor[]> {
  const works = await getPublishedWorks({ sortBy: 'newest', limit: 1000 });
  const bySlug = new Map<string, ClassicAuthor>();
  for (const work of works) {
    const name = work.credited_author_name?.trim();
    // "Manbora jamoasi" kabi platformaning o'z nomi adib emas.
    if (!name || /manbora/i.test(name)) continue;
    const slug = classicAuthorSlug(name);
    if (!slug) continue;
    const entry = bySlug.get(slug) || { name, slug, works: [] };
    entry.works.push(work);
    bySlug.set(slug, entry);
  }
  return [...bySlug.values()].sort((a, b) => b.works.length - a.works.length || a.name.localeCompare(b.name));
}

export async function getClassicAuthor(slug: string): Promise<ClassicAuthor | null> {
  const authors = await getClassicAuthors();
  return authors.find((a) => a.slug === slug) || null;
}
