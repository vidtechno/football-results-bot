import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { readDbQueries } from './helpers/db-source';

const root = process.cwd();
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('TASK A — Work Completion Status & Genre Moderation Pipeline', () => {
  it('migration 029 defines completion_status, genre_ids, and atomic approve_work_revision RPC', () => {
    const mig = read('supabase/migrations/029_completion_revision_and_performance_fixes.sql');
    expect(mig).toContain('ALTER TABLE public.work_revisions');
    expect(mig).toContain('ADD COLUMN IF NOT EXISTS completion_status VARCHAR(20)');
    expect(mig).toContain('ADD COLUMN IF NOT EXISTS genre_ids UUID[]');
    expect(mig).toContain('CREATE OR REPLACE FUNCTION public.approve_work_revision');
    expect(mig).toContain('completion_status = v_new_completion_status');
    expect(mig).toContain('DELETE FROM public.work_genres WHERE work_id = v_rev.work_id');
    expect(mig).toContain('prev_completion_status');
    expect(mig).toContain('new_completion_status');
  });



});

describe('TASK B — Desktop Reader Text Centering & Layout Gutters', () => {
  it('reserves an explicit desktop right-tools gutter on header and main container', () => {
    const reader = read('src/components/reader/ReaderView.tsx');
    expect(reader).toContain('xl:pr-[280px]');
    expect(reader).toContain('max-w-xl');
    expect(reader).toContain('max-w-2xl');
    expect(reader).toContain('max-w-4xl');
  });
});

describe('TASK C — Reader Query Performance & Paid Content Protection', () => {
  it('getChapterForReading only queries chapter_contents.content when reader is authorized', () => {
    const queries = readDbQueries();
    expect(queries).toContain('export async function getChapterForReading');
    expect(queries).toContain('if (accessEval.canRead) {');
    expect(queries).toContain(".from('chapter_contents')");
    expect(queries).toContain("let content = '';");
  });

  it('defers non-critical background analytics and notification fetching', () => {
    const analytics = read('src/components/analytics/AnalyticsTracker.tsx');
    const workAnalytics = read('src/components/analytics/WorkAnalyticsTracker.tsx');
    const notifProvider = read('src/components/providers/NotificationProvider.tsx');

    expect(analytics).toContain('requestIdleCallback');
    expect(workAnalytics).toContain('requestIdleCallback');
    expect(notifProvider).toContain('requestIdleCallback');
  });
});

describe('TASK D — Work Detail Page Performance & Stats Caching', () => {
  it('provides lightweight getWorkMetadataBySlug for generateMetadata', () => {
    const queries = readDbQueries();
    const workPage = read('src/app/asarlar/[slug]/page.tsx');

    expect(queries).toContain('export async function getWorkMetadataBySlug');
    expect(workPage).toContain('getWorkMetadataBySlug(params.slug)');
  });

});

describe('TASK E — SEO Audit, Scalable Sitemap & Private Areas Noindex', () => {
  it('sitemap removes 500 hard limit and omits private author studio /muallif', () => {
    const sitemap = read('src/app/sitemap.ts');
    expect(sitemap).not.toContain('limit: 500');
    expect(sitemap).not.toContain('url: `${baseUrl}/muallif`');
    expect(sitemap).toContain('url: `${baseUrl}/mualliflar`');
  });

  it('robots.txt disallows private studio/admin/auth paths while safeguarding public paths', () => {
    const robots = read('src/app/robots.ts');
    expect(robots).toContain("'/diyoration'");
    expect(robots).toContain("'/kabinet'");
    expect(robots).toContain("'/muallif$'");
    expect(robots).toContain("'/muallif/'");
    expect(robots).toContain("'/mualliflar'");
    expect(robots).toContain("'/asarlar'");
  });

  it('defense-in-depth noindex metadata is applied to admin, author studio, kabinet, and auth layouts', () => {
    const adminLayout = read('src/app/diyoration/layout.tsx');
    const authorLayout = read('src/app/muallif/layout.tsx');
    const kabinetLayout = read('src/app/kabinet/layout.tsx');
    const authLayout = read('src/app/(auth)/layout.tsx');

    expect(adminLayout).toContain('index: false');
    expect(authorLayout).toContain('index: false');
    expect(kabinetLayout).toContain('index: false');
    expect(authLayout).toContain('index: false');
  });

  it('work detail page Book JSON-LD contains rich structured data properties', () => {
    const workPage = read('src/app/asarlar/[slug]/page.tsx');
    expect(workPage).toContain("work.type === 'serialized_story' ? 'ShortStory' : 'Book'");
    expect(workPage).toContain('datePublished');
    expect(workPage).toContain('dateModified');
    expect(workPage).toContain('inLanguage');
    expect(workPage).toContain('genre');
  });
});

describe('TASK F — Production Environment & Auth Robustness', () => {
  it('middleware handles chunked @supabase/ssr auth token cookies', () => {
    const middleware = read('src/middleware.ts');
    expect(middleware).toContain('auth-token');
    expect(middleware).toContain('isProtectedPath');
  });

  it('server client enforces production Supabase environment validation', () => {
    const serverSupabase = read('src/lib/supabase/server.ts');
    expect(serverSupabase).toContain('getValidatedSupabaseEnv');
    expect(serverSupabase).toContain('Ishlab chiqarish (production) muhitida');
  });
});

describe('PRODUCTION OPTIMIZATION SUITE — Tasks 1 to 10', () => {

  it('Task 3: reading progress uses immediate localStorage caching and throttled server persistence', () => {
    const reader = read('src/components/reader/ReaderView.tsx');
    const progressApi = read('src/app/api/library/progress/route.ts');

    expect(reader).toContain('manbora:progress:');
    expect(reader).toContain('timeSinceLast < 45000');
    expect(reader).toContain('sendBeacon');
    expect(reader).toContain('visibilitychange');
    expect(progressApi).toContain('Eski progress e’tiborsiz qoldirildi');
  });

  it('Task 4: analytics avoids presence heartbeats and preserves unique authenticated work views', () => {
    const analytics = read('src/components/analytics/AnalyticsTracker.tsx');
    const trackApi = read('src/app/api/analytics/track/route.ts');

    expect(analytics).not.toContain("send('presence')");
    expect(trackApi).not.toContain("from('analytics_presence')");
    expect(trackApi).toContain("onConflict: 'work_id,user_id'");
  });

  it('Task 10: migration 030 adds high-value indexes on reading_progress and reading_bookmarks', () => {
    const mig030 = read('supabase/migrations/030_performance_indexes.sql');
    expect(mig030).toContain('CREATE INDEX IF NOT EXISTS idx_reading_progress_work_id');
    expect(mig030).toContain('CREATE INDEX IF NOT EXISTS idx_reading_bookmarks_work_id');
  });
});
