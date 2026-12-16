import { createAdminClient } from '@/lib/supabase/server';
import { generateIdempotencyKey } from '@/lib/utils/currency';

export interface PurchaseResult {
  success: boolean;
  purchase_id?: string;
  gross_amount?: number;
  balance_after?: number;
  already_owned?: boolean;
  idempotent?: boolean;
  message?: string;
  error?: string;
}

/**
 * Execute server-side content purchase through PostgreSQL RPC.
 */
export async function executePurchase(
  userId: string,
  workId: string,
  chapterId: string | null = null,
  customIdempotencyKey?: string,
  customClient?: any,
): Promise<PurchaseResult> {
  const supabase = customClient || createAdminClient();

  // Pre-validate work access model to strictly enforce canonical rules
  const { data: work } = await supabase
    .from('works')
    .select('id, access_type, author_id, status, full_work_price')
    .eq('id', workId)
    .maybeSingle();

  if (work) {
    if (work.access_type === 'free') {
      return {
        success: true,
        already_owned: true,
        message: 'Ushbu kitob to‘liq bepul, xarid qilish talab etilmaydi',
      };
    }
    if (work.status !== 'published') {
      return { success: false, error: 'Bu kitob hozir sotuvda emas' };
    }
    if (work.author_id === userId) {
      return {
        success: true,
        already_owned: true,
        message: 'Siz ushbu kitobning muallifisiz',
      };
    }
  }

  const idempotencyKey =
    customIdempotencyKey ||
    generateIdempotencyKey(`buy_${userId.slice(0, 8)}_${workId}`);

  // Books are sold only as a whole: chapter-level purchases no longer exist.
  void chapterId;
  const { data, error } = await supabase.rpc('purchase_content', {
    p_work_id: workId,
    p_chapter_id: null,
    p_idempotency_key: idempotencyKey,
    p_user_id: userId,
  });

  if (error) {
    return {
      success: false,
      error: error.message || 'Xaridni amalga oshirishda xatolik yuz berdi',
    };
  }

  return data as PurchaseResult;
}

/**
 * Author submits payout request through atomic reservation RPC.
 * Raw bank card is encrypted server-side before calling this RPC;
 * only ciphertext and masked format are stored in Postgres.
 */
