export type Period = { count: number; gross: number; commission: number; net: number };

export type SalesStats = {
  today: Period;
  week: Period;
  month: Period;
  all: Period;
  by_work: Array<{ work_id: string; title: string; slug: string; cover_url: string | null; price: number; access_type: string; count: number; gross: number; commission: number; net: number }>;
  daily: Array<{ day: string; count: number; net: number }>;
  available: number;
  reserved: number;
  paid_out: number;
};

export type StudioWork = {
  id: string;
  title: string;
  slug: string;
  cover_url: string | null;
  status: string;
  is_archived: boolean;
  access_type: string;
  full_work_price: number;
  first_chapter_free: boolean;
  completion_status: string;
  rejection_reason: string | null;
  sales_count: number;
  view_count: number;
  average_rating: number;
  rating_count: number;
  updated_at: string;
  chapter_counts: { total: number; published: number; draft: number; pending: number; rejected: number };
  revision: { status: string; rejection_reason: string | null } | null;
  pending_chapter_edits: number;
};

export type Payout = {
  id: string;
  requested_amount: number;
  masked_card: string;
  full_legal_name: string;
  phone: string | null;
  status: string;
  author_note: string | null;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
  paid_at: string | null;
};

export type Overview = {
  author: { status: string; rejection_reason: string | null; full_name: string | null } | null;
  works: StudioWork[];
  stats: SalesStats | null;
  payouts: Payout[];
  earnings: Array<{ id: string; amount: number; transaction_type: string; description: string | null; created_at: string }>;
  settings?: { minimumPayout: number; commissionPercent: number };
};

/** One plain-language line explaining where a work stands and what to do next. */
export function workStatusLine(w: StudioWork): { tone: 'neutral' | 'amber' | 'green' | 'red' | 'violet'; label: string; hint: string } {
  if (w.is_archived) return { tone: 'violet', label: 'Arxivda', hint: 'Katalogda ko‘rinmaydi. Xaridorlar o‘qiy oladi.' };
  if (w.status === 'draft') {
    return w.chapter_counts.total
      ? { tone: 'neutral', label: 'Qoralama', hint: 'Tayyor bo‘lsa — “Tekshiruvga yuborish”ni bosing.' }
      : { tone: 'neutral', label: 'Qoralama', hint: 'Kamida bitta bob qo‘shing.' };
  }
  if (w.status === 'pending_review') return { tone: 'amber', label: 'Tekshiruvda', hint: 'Admin ko‘rib chiqmoqda. Odatda 1–2 kun.' };
  if (w.status === 'rejected') return { tone: 'red', label: 'Rad etildi', hint: w.rejection_reason || 'Tuzatib, qayta yuboring.' };
  if (w.revision?.status === 'pending_review') return { tone: 'amber', label: 'E’lon qilingan · tahrir tekshiruvda', hint: 'Saytda eski ma’lumot turibdi, tahrir tasdiqlangach yangilanadi.' };
  if (w.revision?.status === 'rejected') return { tone: 'red', label: 'E’lon qilingan · tahrir rad etildi', hint: w.revision.rejection_reason || '' };
  if (w.chapter_counts.pending || w.pending_chapter_edits) return { tone: 'amber', label: 'E’lon qilingan · boblar tekshiruvda', hint: `${w.chapter_counts.pending + w.pending_chapter_edits} ta bob/tahrir admin tekshiruvida.` };
  if (w.chapter_counts.draft) return { tone: 'neutral', label: 'E’lon qilingan · yuborilmagan bob bor', hint: `${w.chapter_counts.draft} ta qoralama bob yuborilmagan.` };
  return { tone: 'green', label: 'E’lon qilingan', hint: 'Saytda ko‘rinmoqda.' };
}
