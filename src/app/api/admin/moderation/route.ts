import { revalidateTag } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/server';
import { handle, ok, fail, readJson, requireAdmin, audit, dbErrorMessage } from '@/lib/server/guard';
import { validateRejectReason } from '@/lib/config/platform';
import { notifyUser, profilesMap } from '@/lib/admin/service';
import { revalidateCatalogue, refreshWorkWordCount } from '@/lib/studio/service';
import { dispatchNewChapterPublicationNotifications } from '@/lib/notifications/inSite';
import { notifyIndexNow } from '@/lib/seo/indexNow';

export const dynamic = 'force-dynamic';

const WORK_FIELDS = 'id, title, slug, cover_url, author_id, status, access_type, full_work_price, created_at, updated_at';

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const db = createAdminClient();
  const [works, chapters, wrevs, crevs] = await Promise.all([
    db.from('works').select(`${WORK_FIELDS}, description, age_rating`).eq('status', 'pending_review').order('updated_at', { ascending: true }).limit(100),
    db
      .from('chapters')
      .select(`id, title, chapter_number, work_id, word_count, updated_at, work:works!inner(${WORK_FIELDS})`)
      .eq('status', 'pending_review')
      .eq('work.status', 'published')
      .order('chapter_number', { ascending: true })
      .limit(500),
    db.from('work_revisions').select(`*, work:works(${WORK_FIELDS}, description, type, age_rating)`).eq('status', 'pending_review').order('updated_at', { ascending: true }).limit(100),
    db
      .from('chapter_revisions')
      .select(`id, chapter_id, work_id, author_id, title, updated_at, chapter:chapters(id, title, chapter_number, word_count), work:works(${WORK_FIELDS})`)
      .eq('status', 'pending_review')
      .order('updated_at', { ascending: true })
      .limit(500),
  ]);

  const workIds = (works.data || []).map((w: any) => w.id);
  const { data: chapterCounts } = workIds.length
    ? await db.from('chapters').select('work_id').in('work_id', workIds)
    : { data: [] as any[] };
  const countMap = new Map<string, number>();
  for (const c of chapterCounts || []) countMap.set(c.work_id, (countMap.get(c.work_id) || 0) + 1);

  // Hamma narsa kitob bo'yicha bitta guruhga yig'iladi: yangi kitob, ma'lumot tahriri, yangi boblar, bob tahrirlari.
  type Group = {
    work: any;
    authorId: string;
    newWork: any | null;
    workRevision: any | null;
    newChapters: any[];
    chapterRevisions: any[];
    oldest: string;
    latest: string;
  };
  const groups = new Map<string, Group>();
  const touch = (work: any, at: string) => {
    if (!work?.id) return null;
    let g = groups.get(work.id);
    if (!g) {
      g = { work, authorId: work.author_id, newWork: null, workRevision: null, newChapters: [], chapterRevisions: [], oldest: at, latest: at };
      groups.set(work.id, g);
    }
    if (at < g.oldest) g.oldest = at;
    if (at > g.latest) g.latest = at;
    return g;
  };

  for (const w of works.data || []) {
    const g = touch(w, w.updated_at);
    if (g) {
      g.work = w;
      g.newWork = { ...w, chapter_count: countMap.get(w.id) || 0 };
    }
  }
  for (const r of wrevs.data || []) {
    const g = touch(r.work, r.updated_at);
    if (g && !g.workRevision) g.workRevision = r;
  }
  for (const c of chapters.data || []) {
    const { work, ...rest } = c as any;
    touch(work, c.updated_at)?.newChapters.push(rest);
  }
  for (const r of crevs.data || []) {
    const { work, ...rest } = r as any;
    touch(work, r.updated_at)?.chapterRevisions.push(rest);
  }

  const list = Array.from(groups.values());
  for (const g of list) {
    g.newChapters.sort((a, b) => a.chapter_number - b.chapter_number);
    g.chapterRevisions.sort((a, b) => (a.chapter?.chapter_number ?? 0) - (b.chapter?.chapter_number ?? 0));
  }
  list.sort((a, b) => a.oldest.localeCompare(b.oldest));

  const authors = await profilesMap(list.map((g) => g.authorId));
  return ok({
    groups: list.map((g) => ({ ...g, author: authors.get(g.authorId) || null })),
    totals: {
      works: (works.data || []).length,
      workRevisions: (wrevs.data || []).length,
      chapters: (chapters.data || []).length,
      chapterRevisions: (crevs.data || []).length,
    },
  });
});

type Kind = 'work' | 'chapter' | 'work_revision' | 'chapter_revision' | 'work_all';
type Body = { kind: Kind; id: string; action: 'approve' | 'reject'; reason?: string };

export const POST = handle(async (request: Request) => {
  const admin = await requireAdmin(request);
  const body = await readJson<Body>(request);
  if (!body?.id || !['work', 'chapter', 'work_revision', 'chapter_revision', 'work_all'].includes(body.kind)) return fail('Noto‘g‘ri so‘rov');
  if (body.kind === 'work_all' && body.action !== 'approve') return fail('Hammasini faqat tasdiqlash mumkin');
  if (!['approve', 'reject'].includes(body.action)) return fail('Noma’lum amal');
  const reason = (body.reason || '').trim();
  if (body.action === 'reject') {
    const err = validateRejectReason(reason);
    if (err) return fail(err);
  }
  const db = createAdminClient();
  const now = new Date().toISOString();

  if (body.kind === 'work_all') {
    // Bitta kitobdagi barcha yangi boblar va bob tahrirlarini birdaniga tasdiqlash.
    const { data: work } = await db.from('works').select('id, title, slug, author_id, status').eq('id', body.id).maybeSingle();
    if (!work) return fail('Kitob topilmadi', 404);
    if (work.status !== 'published') return fail('Avval kitobning o‘zini tasdiqlang');
    const [{ data: pending }, { data: revs }] = await Promise.all([
      db.from('chapters').select('id, chapter_number, slug').eq('work_id', work.id).eq('status', 'pending_review').order('chapter_number'),
      db.from('chapter_revisions').select('id').eq('work_id', work.id).eq('status', 'pending_review'),
    ]);
    const chapterIds = (pending || []).map((c: any) => c.id);
    if (!chapterIds.length && !(revs || []).length) return fail('Bu kitobda tasdiqlanadigan bob qolmagan');
    if (chapterIds.length) {
      const { error } = await db
        .from('chapters')
        .update({ status: 'published', published_at: now, rejection_reason: null, updated_at: now })
        .in('id', chapterIds)
        .eq('status', 'pending_review');
      if (error) return fail('Boblarni saqlab bo‘lmadi');
    }
    let revApplied = 0;
    for (const r of revs || []) {
      const { error } = await db.rpc('admin_apply_chapter_revision', { p_revision_id: r.id, p_admin_id: admin.id });
      if (error) return fail(`Tahrirni qo‘llab bo‘lmadi: ${dbErrorMessage(error)}`);
      revApplied += 1;
    }
    await db.from('works').update({ updated_at: now }).eq('id', work.id);
    await refreshWorkWordCount(work.id);
    await audit(admin.id, 'approve_work_all', 'work', work.id, { chapters: chapterIds.length, revisions: revApplied, title: work.title });
    const parts = [chapterIds.length ? `${chapterIds.length} ta yangi bob` : '', revApplied ? `${revApplied} ta bob tahriri` : ''].filter(Boolean).join(' va ');
    await notifyUser(work.author_id, 'moderation_result', `«${work.title}»: ${parts} tasdiqlandi`, 'O‘zgarishlar saytda ko‘rinmoqda.', `/muallif/asar/${work.id}`);
    if (chapterIds.length) {
      await dispatchNewChapterPublicationNotifications(chapterIds);
      await notifyIndexNow([`/asarlar/${work.slug}`, ...(pending || []).map((c: any) => `/asarlar/${work.slug}/${c.slug}`)]);
    }
    revalidateCatalogue([`/asarlar/${work.slug}`]);
    return ok({ chapters: chapterIds.length, revisions: revApplied });
  }

  if (body.kind === 'work') {
    const { data: work } = await db.from('works').select('id, title, slug, author_id, status').eq('id', body.id).maybeSingle();
    if (!work) return fail('Kitob topilmadi', 404);
    if (work.status !== 'pending_review') return fail('Bu kitob allaqachon ko‘rib chiqilgan');
    if (body.action === 'approve') {
      const { error } = await db.rpc('admin_approve_work', { p_work_id: work.id, p_admin_id: admin.id });
      if (error) return fail(dbErrorMessage(error));
      await refreshWorkWordCount(work.id);
      await notifyIndexNow([`/asarlar/${work.slug}`]);
      await notifyUser(work.author_id, 'moderation_result', `«${work.title}» e’lon qilindi`, 'Kitobingiz tasdiqlandi va endi barcha o‘quvchilarga ko‘rinadi.', `/asarlar/${work.slug}`);
    } else {
      await db.from('works').update({ status: 'rejected', rejection_reason: reason, updated_at: now }).eq('id', work.id);
      await db.from('chapters').update({ status: 'draft', updated_at: now }).eq('work_id', work.id).eq('status', 'pending_review');
      await audit(admin.id, 'reject_work', 'work', work.id, { reason, title: work.title });
      await notifyUser(work.author_id, 'moderation_result', `«${work.title}» rad etildi`, `Sabab: ${reason}. Tuzatib qayta yuborishingiz mumkin.`, `/muallif/asar/${work.id}`);
    }
    revalidateCatalogue([`/asarlar/${work.slug}`]);
    return ok();
  }

  if (body.kind === 'chapter') {
    const { data: ch } = await db
      .from('chapters')
      .select('id, title, slug, chapter_number, status, work_id, work:works(id, title, slug, author_id, status)')
      .eq('id', body.id)
      .maybeSingle();
    if (!ch) return fail('Bob topilmadi', 404);
    if (ch.status !== 'pending_review') return fail('Bu bob allaqachon ko‘rib chiqilgan');
    const work: any = ch.work;
    if (body.action === 'approve') {
      const { error } = await db
        .from('chapters')
        .update({ status: 'published', published_at: now, rejection_reason: null, updated_at: now })
        .eq('id', ch.id);
      if (error) return fail('Saqlab bo‘lmadi');
      await db.from('works').update({ updated_at: now }).eq('id', ch.work_id);
      await refreshWorkWordCount(ch.work_id);
      await audit(admin.id, 'approve_chapter', 'chapter', ch.id, { work_id: ch.work_id });
      await notifyUser(work.author_id, 'moderation_result', `${ch.chapter_number}-bob e’lon qilindi`, `«${work.title}» kitobining «${ch.title}» bobi tasdiqlandi.`, `/muallif/asar/${ch.work_id}`);
      // Kitobni o'qiyotgan va sotib olganlarga xabar
      await dispatchNewChapterPublicationNotifications([ch.id]);
      await notifyIndexNow([`/asarlar/${work.slug}`, `/asarlar/${work.slug}/${ch.slug}`]);
    } else {
      await db.from('chapters').update({ status: 'rejected', rejection_reason: reason, updated_at: now }).eq('id', ch.id);
      await audit(admin.id, 'reject_chapter', 'chapter', ch.id, { reason });
      await notifyUser(work.author_id, 'moderation_result', `${ch.chapter_number}-bob rad etildi`, `«${work.title}»: ${reason}`, `/muallif/bob/${ch.id}`);
    }
    revalidateCatalogue([`/asarlar/${work.slug}`]);
    return ok();
  }

  if (body.kind === 'work_revision') {
    const { data: rev } = await db.from('work_revisions').select('id, work_id, author_id, status, work:works(title, slug)').eq('id', body.id).maybeSingle();
    if (!rev) return fail('Tahrir topilmadi', 404);
    if (rev.status !== 'pending_review') return fail('Bu tahrir allaqachon ko‘rib chiqilgan');
    const work: any = rev.work;
    if (body.action === 'approve') {
      const { error } = await db.rpc('admin_apply_work_revision', { p_revision_id: rev.id, p_admin_id: admin.id });
      if (error) return fail(dbErrorMessage(error));
      if (work?.slug) await notifyIndexNow([`/asarlar/${work.slug}`]);
      await notifyUser(rev.author_id, 'moderation_result', `«${work?.title}» o‘zgarishlari tasdiqlandi`, 'Kitob ma’lumotlariga kiritgan o‘zgarishlaringiz saytda ko‘rinmoqda.', `/muallif/asar/${rev.work_id}`);
    } else {
      await db.from('work_revisions').update({ status: 'rejected', rejection_reason: reason, moderator_id: admin.id, reviewed_at: now, updated_at: now }).eq('id', rev.id);
      await db.from('works').update({ pending_revision: null }).eq('id', rev.work_id);
      await audit(admin.id, 'reject_work_revision', 'work', rev.work_id, { reason, revision_id: rev.id });
      await notifyUser(rev.author_id, 'moderation_result', `«${work?.title}» o‘zgarishlari rad etildi`, `Sabab: ${reason}. Eski ma’lumotlar saytda qoldi.`, `/muallif/asar/${rev.work_id}`);
    }
    revalidateTag('public-works');
    revalidateCatalogue(work?.slug ? [`/asarlar/${work.slug}`] : []);
    return ok();
  }

  // chapter_revision
  const { data: rev } = await db
    .from('chapter_revisions')
    .select('id, chapter_id, work_id, author_id, status, chapter:chapters(title, chapter_number), work:works(title, slug)')
    .eq('id', body.id)
    .maybeSingle();
  if (!rev) return fail('Tahrir topilmadi', 404);
  if (rev.status !== 'pending_review') return fail('Bu tahrir allaqachon ko‘rib chiqilgan');
  const chapter: any = rev.chapter;
  const work: any = rev.work;
  if (body.action === 'approve') {
    const { error } = await db.rpc('admin_apply_chapter_revision', { p_revision_id: rev.id, p_admin_id: admin.id });
    if (error) return fail(dbErrorMessage(error));
    await refreshWorkWordCount(rev.work_id);
    await notifyUser(rev.author_id, 'moderation_result', `${chapter?.chapter_number}-bob tahriri tasdiqlandi`, `«${work?.title}»: yangi matn saytda ko‘rinmoqda.`, `/muallif/bob/${rev.chapter_id}`);
  } else {
    await db.from('chapter_revisions').update({ status: 'rejected', rejection_reason: reason, moderator_id: admin.id, reviewed_at: now, updated_at: now }).eq('id', rev.id);
    await audit(admin.id, 'reject_chapter_revision', 'chapter', rev.chapter_id, { reason, revision_id: rev.id });
    await notifyUser(rev.author_id, 'moderation_result', `${chapter?.chapter_number}-bob tahriri rad etildi`, `Sabab: ${reason}. Eski matn saytda qoldi.`, `/muallif/bob/${rev.chapter_id}`);
  }
  revalidateCatalogue(work?.slug ? [`/asarlar/${work.slug}`] : []);
  return ok();
});
