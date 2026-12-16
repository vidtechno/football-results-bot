import { createAdminClient } from '@/lib/supabase/server';

export { SUPPORT_CATEGORIES } from './supportCategories';

export const SUPPORT_LIMITS = { subjectMin: 3, subjectMax: 140, bodyMin: 2, bodyMax: 3000 };

export function cleanMessage(raw: unknown): string | null {
  const t = String(raw ?? '').replace(/\r\n/g, '\n').trim();
  if (t.length < SUPPORT_LIMITS.bodyMin || t.length > SUPPORT_LIMITS.bodyMax) return null;
  return t;
}

export async function loadThreadMessages(threadId: string) {
  const { data } = await createAdminClient()
    .from('support_messages')
    .select('id, sender_id, is_admin, body, created_at')
    .eq('thread_id', threadId)
    .order('created_at', { ascending: true })
    .limit(500);
  return data || [];
}
