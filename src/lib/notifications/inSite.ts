import { createAdminClient } from '@/lib/supabase/server';

export interface InSiteNotificationPayload {
  userId: string;
  type: string;
  title: string;
  body: string;
  linkUrl?: string;
  sourceType?: string;
  sourceId?: string;
  data?: Record<string, any>;
}

/**
 * Creates an in-site notification for a single user.
 * Guaranteed never to throw or crash caller action.
 * Supports source-level deduplication to prevent duplicate alerts.
 */
export async function createInSiteNotification(payload: InSiteNotificationPayload): Promise<boolean> {
  try {
    const admin = createAdminClient();

    // Prevent duplicate event alerts if source information is provided
    if (payload.sourceType && payload.sourceId) {
      try {
        const { data: existing } = await admin
          .from('in_site_notifications')
          .select('id')
          .eq('user_id', payload.userId)
          .eq('source_type', payload.sourceType)
          .eq('source_id', payload.sourceId)
          .maybeSingle();

        if (existing) {
          return true; // Already processed
        }
      } catch {
        // Continue
      }
    }

    const insertData: Record<string, any> = {
      user_id: payload.userId,
      type: payload.type,
      title: payload.title,
      body: payload.body,
      link_url: payload.linkUrl || null,
      data: payload.data || {},
      is_read: false,
      source_type: payload.sourceType || null,
      source_id: payload.sourceId || null,
    };

    const { error } = await admin.from('in_site_notifications').insert(insertData);

    if (error) {
      console.warn('Failed to insert in_site_notification:', error.message);
      return false;
    }
    return true;
  } catch (err: any) {
    console.warn('Exception in createInSiteNotification:', err?.message || err);
    return false;
  }
}

/**
 * Yangi bob(lar) e’lon qilinganda xabar beradi.
 *
 * Kimga: shu kitobni o‘qishni boshlaganlar (reading_progress), sotib olganlar va
 * kitobni kuzatayotganlar — muallifning o‘zidan tashqari. Bir vaqtda bir nechta bob
 * tasdiqlansa, har bir kitobxonga bitta umumlashgan xabar boradi.
 */
export async function dispatchNewChapterPublicationNotifications(chapterIdOrIds: string | string[]): Promise<number> {
  try {
    const ids = Array.from(new Set(Array.isArray(chapterIdOrIds) ? chapterIdOrIds : [chapterIdOrIds])).filter(Boolean);
    if (!ids.length) return 0;
    const admin = createAdminClient();

    const { data: chapters } = await admin
      .from('chapters')
      .select('id, work_id, chapter_number, title, slug, status')
      .in('id', ids)
      .eq('status', 'published')
      .order('chapter_number', { ascending: true });
    if (!chapters || chapters.length === 0) return 0;

    let total = 0;
    const byWork = new Map<string, typeof chapters>();
    for (const c of chapters) byWork.set(c.work_id, [...(byWork.get(c.work_id) || []), c]);

    for (const [workId, list] of byWork) {
      const { data: work } = await admin
        .from('works')
        .select('id, title, slug, author_id, status, is_archived, credited_author_name, author:author_profiles(pen_name)')
        .eq('id', workId)
        .maybeSingle();
      if (!work || work.status !== 'published' || work.is_archived) continue;

      const [readersRes, buyersRes, followsRes] = await Promise.all([
        admin.from('reading_progress').select('user_id').eq('work_id', workId).limit(20000),
        admin.from('purchases').select('buyer_id').eq('work_id', workId).in('status', ['active', 'completed', 'paid']).limit(20000),
        admin.from('work_follows').select('user_id').eq('work_id', workId).limit(20000),
      ]);
      const recipients = new Set<string>();
      for (const r of readersRes.data || []) if (r.user_id) recipients.add(r.user_id);
      for (const r of buyersRes.data || []) if ((r as any).buyer_id) recipients.add((r as any).buyer_id);
      for (const r of followsRes.data || []) if (r.user_id) recipients.add(r.user_id);
      recipients.delete(work.author_id);
      if (recipients.size === 0) continue;

      const authorName = work.credited_author_name || (work.author as any)?.pen_name || 'Yozuvchi';
      const first = list[0];
      const title = list.length === 1 ? `Yangi bob: «${work.title}»` : `«${work.title}»: ${list.length} ta yangi bob`;
      const body =
        list.length === 1
          ? `${authorName} ${first.chapter_number}-bobni chiqardi: «${first.title}». O‘qishni davom ettiring!`
          : `${authorName} ${first.chapter_number}–${list[list.length - 1].chapter_number}-boblarni chiqardi. O‘qishni davom ettiring!`;
      const linkUrl = `/asarlar/${work.slug}/${first.slug}`;
      const sourceId = list.map((c) => c.id).join(',');

      const all = Array.from(recipients);
      for (let i = 0; i < all.length; i += 200) {
        const rows = all.slice(i, i + 200).map((userId) => ({
          user_id: userId,
          type: 'new_chapter',
          title,
          body,
          link_url: linkUrl,
          source_type: 'chapter',
          source_id: sourceId.slice(0, 500),
          data: { workId, chapterIds: list.map((c) => c.id) },
          is_read: false,
        }));
        const { error } = await admin.from('in_site_notifications').insert(rows);
        if (!error) total += rows.length;
        else console.warn('new chapter notification insert failed:', error.message);
      }
    }
    return total;
  } catch (err: any) {
    console.warn('Exception in dispatchNewChapterPublicationNotifications:', err?.message || err);
    return 0;
  }
}

/**
 * Dispatches notifications when an ongoing work is marked as completed.
 * Notifies work followers, author followers, and active readers.
 */
export async function dispatchWorkCompletionNotifications(workId: string): Promise<number> {
  try {
    const admin = createAdminClient();

    // 1. Fetch work details
    const { data: work, error: workErr } = await admin
      .from('works')
      .select(`
        id, title, slug, author_id, status, completion_status, credited_author_name,
        author:author_profiles(user_id, pen_name)
      `)
      .eq('id', workId)
      .single();

    if (workErr || !work || work.status !== 'published' || work.completion_status !== 'completed') {
      return 0;
    }

    const authorUserId = work.author_id;
    const authorPenName = work.credited_author_name || (work.author as any)?.pen_name || 'Muallif';

    // 2. Concurrently fetch followers and readers
    const [workFollowsRes, authorFollowsRes, libraryItemsRes] = await Promise.all([
      admin.from('work_follows').select('user_id').eq('work_id', work.id),
      admin.from('reading_progress').select('user_id').eq('work_id', work.id),
      admin.from('library_items').select('user_id').eq('work_id', work.id),
    ]);

    const recipientIds = new Set<string>();

    (workFollowsRes.data || []).forEach((f: any) => {
      if (f.user_id && f.user_id !== authorUserId) recipientIds.add(f.user_id);
    });

    (authorFollowsRes.data || []).forEach((f: any) => {
      if (f.user_id && f.user_id !== authorUserId) recipientIds.add(f.user_id);
    });

    (libraryItemsRes.data || []).forEach((f: any) => {
      if (f.user_id && f.user_id !== authorUserId) recipientIds.add(f.user_id);
    });

    if (recipientIds.size === 0) return 0;

    const linkUrl = `/asarlar/${work.slug}`;
    const title = `Kitob yakunlandi: «${work.title}»`;
    const body = `${authorPenName} «${work.title}» kitobini to‘liq yakunladi. Endi kitobni boshidan oxirigacha mutolaa qilishingiz mumkin!`;

    const recipients = Array.from(recipientIds);
    let insertedCount = 0;
    const chunkSize = 50;

    for (let i = 0; i < recipients.length; i += chunkSize) {
      const chunk = recipients.slice(i, i + chunkSize);
      const rows = chunk.map((uId) => ({
        user_id: uId,
        type: 'work_completed',
        title,
        body,
        link_url: linkUrl,
        source_type: 'work_completion',
        source_id: work.id,
        data: { workId: work.id },
        is_read: false,
      }));

      const { error: insertErr } = await admin.from('in_site_notifications').insert(rows);
      if (!insertErr) {
        insertedCount += rows.length;
      }
    }

    return insertedCount;
  } catch (err: any) {
    console.warn('Exception in dispatchWorkCompletionNotifications:', err?.message || err);
    return 0;
  }
}
