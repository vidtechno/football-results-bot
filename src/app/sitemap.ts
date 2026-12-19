import { MetadataRoute } from 'next';
import { getActiveGenres, getApprovedAuthors } from '@/lib/db/queries';
import { getAllPublishedSitemapWorks } from '@/lib/seo/sitemapData';
import { getClassicAuthors } from '@/lib/db/classicAuthors';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://manbora.uz';

  const [works, genres, authors, classicAuthors] = await Promise.all([
    getAllPublishedSitemapWorks(),
    getActiveGenres(),
    getApprovedAuthors(500),
    getClassicAuthors().catch(() => []),
  ]);
  const latestContentDate = works[0]
    ? new Date(works[0].updated_at || works[0].published_at || works[0].created_at)
    : undefined;

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: latestContentDate, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/asarlar`, lastModified: latestContentDate, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/mualliflar`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/janrlar`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/yozuvchi-bolish`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/taqdimot`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/yordam`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${baseUrl}/foydalanish-shartlari`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/maxfiylik`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/yozuvchilar-qoidalari`, changeFrequency: 'yearly', priority: 0.3 },
  ];

  const workRoutes: MetadataRoute.Sitemap = works.map((w) => ({
    url: `${baseUrl}/asarlar/${w.slug}`,
    lastModified: new Date(w.updated_at || w.created_at),
    changeFrequency: 'weekly',
    priority: 0.9,
    images: w.cover_url ? [w.cover_url] : undefined,
  }));

  const genreRoutes: MetadataRoute.Sitemap = genres.map((g) => ({
    url: `${baseUrl}/janrlar/${g.slug}`,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const authorRoutes: MetadataRoute.Sitemap = authors
    .filter((a): a is typeof a & { profile: NonNullable<typeof a.profile> } =>
      Boolean(a.profile?.username),
    )
    .map((a) => ({
      url: `${baseUrl}/mualliflar/${a.profile.username}`,
      lastModified: a.updated_at ? new Date(a.updated_at) : undefined,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

  const classicAuthorRoutes: MetadataRoute.Sitemap = classicAuthors.map((a) => ({
    url: `${baseUrl}/adiblar/${a.slug}`,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...workRoutes, ...genreRoutes, ...authorRoutes, ...classicAuthorRoutes];
}
