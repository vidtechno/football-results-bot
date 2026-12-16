-- 057: Yozuvchilar platformasi — soddalashtirilgan model.
-- * Komissiya 30%, minimal pul yechish 200 000, hisob to'ldirish 5 000 – 1 000 000 so'm.
-- * Asar yo butunlay bepul, yo butunlay pullik (bitta narx). Pullik asarda 1-bob ixtiyoriy bepul.
-- * Boblar ham moderatsiyadan o'tadi (pending_review / rejected).
-- * Yozuvchilik arizasi uchun qo'shimcha maydonlar.
-- * checkout.uz orqali avtomatik to'lov (payment_invoices) va yordam chati (support_*).
-- Bu migratsiya eski kod bilan ham ishlay oladi (ustunlar o'chirilmaydi). O'chirishlar: 058.

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Platforma sozlamalari
-- ---------------------------------------------------------------------------
INSERT INTO public.platform_settings (key, value, updated_at) VALUES
  ('commission_percentage', '30'::jsonb, now()),
  ('minimum_payout', '200000'::jsonb, now()),
  ('topup_min', '5000'::jsonb, now()),
  ('topup_max', '1000000'::jsonb, now())
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();

DELETE FROM public.platform_settings WHERE key IN ('plus_monthly_price', 'allowed_topup_amounts');

-- ---------------------------------------------------------------------------
-- 2. Asar narxlash modeli: free | paid_full_work (+ first_chapter_free)
-- ---------------------------------------------------------------------------
ALTER TABLE public.works ADD COLUMN IF NOT EXISTS first_chapter_free BOOLEAN NOT NULL DEFAULT false;

UPDATE public.works SET access_type = 'free', full_work_price = 0
WHERE access_type = 'paid_by_chapter' OR (access_type = 'paid_full_work' AND COALESCE(full_work_price, 0) <= 0);

UPDATE public.works SET is_plus = false WHERE is_plus = true;

ALTER TABLE public.works DROP CONSTRAINT IF EXISTS check_canonical_pricing_modes;
ALTER TABLE public.works DROP CONSTRAINT IF EXISTS works_access_type_check;
ALTER TABLE public.works DROP CONSTRAINT IF EXISTS works_pricing_check;
ALTER TABLE public.works ADD CONSTRAINT works_access_type_check
  CHECK (access_type IN ('free', 'paid_full_work'));
ALTER TABLE public.works ADD CONSTRAINT works_pricing_check CHECK (
  (access_type = 'free' AND COALESCE(full_work_price, 0) = 0)
  OR (access_type = 'paid_full_work' AND full_work_price BETWEEN 1000 AND 10000000)
);

-- ---------------------------------------------------------------------------
-- 3. Boblar: moderatsiya holatlari va bepullik avtomatik hisoblanadi
-- ---------------------------------------------------------------------------
ALTER TABLE public.chapters DROP CONSTRAINT IF EXISTS chapters_status_check;
ALTER TABLE public.chapters ADD CONSTRAINT chapters_status_check
  CHECK (status IN ('draft', 'pending_review', 'scheduled', 'published', 'rejected', 'archived'));
ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

CREATE OR REPLACE FUNCTION public.enforce_chapter_free_under_free_work()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_access TEXT;
  v_first_free BOOLEAN;
BEGIN
  SELECT access_type, first_chapter_free INTO v_access, v_first_free
  FROM public.works WHERE id = NEW.work_id;

  NEW.price := 0;
  NEW.is_free := (v_access = 'free') OR (COALESCE(v_first_free, false) AND NEW.chapter_number = 1);
  NEW.is_preview_free := NEW.is_free;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_work_chapters_free_access()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.chapters c
  SET is_free = (NEW.access_type = 'free') OR (NEW.first_chapter_free AND c.chapter_number = 1),
      is_preview_free = (NEW.access_type = 'free') OR (NEW.first_chapter_free AND c.chapter_number = 1),
      price = 0,
      updated_at = now()
  WHERE c.work_id = NEW.id
    AND (
      c.is_free IS DISTINCT FROM ((NEW.access_type = 'free') OR (NEW.first_chapter_free AND c.chapter_number = 1))
      OR c.is_preview_free IS DISTINCT FROM ((NEW.access_type = 'free') OR (NEW.first_chapter_free AND c.chapter_number = 1))
      OR c.price <> 0
    );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_chapter_free_under_free_work ON public.chapters;
CREATE TRIGGER trg_enforce_chapter_free_under_free_work
  BEFORE INSERT OR UPDATE ON public.chapters
  FOR EACH ROW EXECUTE FUNCTION public.enforce_chapter_free_under_free_work();

DROP TRIGGER IF EXISTS trg_sync_work_chapters_free_access ON public.works;
CREATE TRIGGER trg_sync_work_chapters_free_access
  AFTER INSERT OR UPDATE OF access_type, first_chapter_free ON public.works
  FOR EACH ROW EXECUTE FUNCTION public.sync_work_chapters_free_access();

-- Mavjud boblarni yangi qoidaga keltirish
UPDATE public.chapters c
SET is_free = (w.access_type = 'free') OR (w.first_chapter_free AND c.chapter_number = 1),
    is_preview_free = (w.access_type = 'free') OR (w.first_chapter_free AND c.chapter_number = 1),
    price = 0
FROM public.works w WHERE w.id = c.work_id;

-- Bob matnini o'qish: bepul bob, sotib olingan asar, muallif yoki admin
DROP POLICY IF EXISTS "Read chapter content if free, purchased, author, or admin" ON public.chapter_contents;
DROP POLICY IF EXISTS "chapter_contents_read" ON public.chapter_contents;
CREATE POLICY "chapter_contents_read" ON public.chapter_contents FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.chapters c JOIN public.works w ON w.id = c.work_id
    WHERE c.id = chapter_contents.chapter_id
      AND c.status = 'published' AND w.status = 'published' AND c.is_free = true
  )
  OR (auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.chapters c
    JOIN public.purchases p ON p.work_id = c.work_id AND p.buyer_id = auth.uid() AND p.status = 'active'
    WHERE c.id = chapter_contents.chapter_id AND c.status = 'published'
  ))
  OR (auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.chapters c
    JOIN public.entitlements e ON e.work_id = c.work_id AND e.user_id = auth.uid() AND e.entitlement_type = 'full_work'
    WHERE c.id = chapter_contents.chapter_id AND c.status = 'published'
  ))
  OR (auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.chapters c JOIN public.works w ON w.id = c.work_id
    WHERE c.id = chapter_contents.chapter_id AND w.author_id = auth.uid()
  ))
  OR (auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  ))
);

-- ---------------------------------------------------------------------------
-- 4. Plus: triggerlar va funksiyalar o'chiriladi (jadval 058 da)
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_enforce_work_plus_admin_only ON public.works;
DROP TRIGGER IF EXISTS trg_clear_plus_when_admin_removed ON public.profiles;

DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('enforce_work_plus_admin_only', 'clear_plus_when_admin_removed', 'set_work_plus',
                        'purchase_manbora_plus', 'get_admin_plus_stats', 'expire_manbora_plus',
                        'import_docx_chapters', 'cleanup_expired_document_import_sessions')
  LOOP
    EXECUTE 'DROP FUNCTION IF EXISTS ' || r.sig || ' CASCADE';
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 5. Yozuvchilik arizasi
-- ---------------------------------------------------------------------------
ALTER TABLE public.author_profiles
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS region TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS telegram_username TEXT,
  ADD COLUMN IF NOT EXISTS writing_genres TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS experience TEXT,
  ADD COLUMN IF NOT EXISTS sample_url TEXT,
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

-- ---------------------------------------------------------------------------
-- 6. Pul yechish: telefon, minimal summa sozlamadan olinadi
-- ---------------------------------------------------------------------------
ALTER TABLE public.payout_requests ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.payout_requests DROP CONSTRAINT IF EXISTS payout_requests_requested_amount_check;
ALTER TABLE public.payout_requests ADD CONSTRAINT payout_requests_requested_amount_check CHECK (requested_amount > 0);

CREATE OR REPLACE FUNCTION public.admin_mark_payout_paid(
  p_request_id UUID,
  p_admin_id UUID,
  p_admin_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payout RECORD;
  v_res RECORD;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND is_admin = true) THEN
    RAISE EXCEPTION 'Faqat administrator tasdiqlay oladi';
  END IF;

  SELECT * INTO v_payout FROM public.payout_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'So‘rov topilmadi'; END IF;
  IF v_payout.status NOT IN ('pending', 'under_review', 'approved') THEN
    RAISE EXCEPTION 'So‘rov allaqachon yakunlangan';
  END IF;

  SELECT id, balance INTO v_res FROM public.wallet_accounts
  WHERE user_id = v_payout.author_id AND account_type = 'author_earnings_reserved' FOR UPDATE;
  IF NOT FOUND OR v_res.balance < v_payout.requested_amount THEN
    RAISE EXCEPTION 'Band qilingan mablag‘ yetarli emas';
  END IF;

  UPDATE public.wallet_accounts SET balance = balance - v_payout.requested_amount, updated_at = now()
  WHERE id = v_res.id;

  INSERT INTO public.wallet_transactions (account_id, amount, transaction_type, reference_type, reference_id,
    idempotency_key, description, actor_id, balance_after)
  VALUES (v_res.id, -v_payout.requested_amount, 'payout_paid', 'payout_request', v_payout.id::text,
    'payout_paid_' || v_payout.id::text, 'Kartaga o‘tkazildi: ' || COALESCE(v_payout.masked_card, ''),
    p_admin_id, v_res.balance - v_payout.requested_amount);

  UPDATE public.payout_requests
  SET status = 'paid', admin_note = NULLIF(TRIM(p_admin_note), ''), reviewed_by = p_admin_id,
      reviewed_at = now(), paid_at = now(), updated_at = now()
  WHERE id = p_request_id;

  INSERT INTO public.admin_audit_logs (admin_id, action, entity_type, entity_id, metadata)
  VALUES (p_admin_id, 'mark_payout_paid', 'payout_request', p_request_id::text,
    jsonb_build_object('amount', v_payout.requested_amount, 'author_id', v_payout.author_id));

  RETURN jsonb_build_object('success', true, 'payout_id', p_request_id, 'paid_amount', v_payout.requested_amount);
END;
$$;

-- ---------------------------------------------------------------------------
-- 7. checkout.uz to'lovlari
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount BIGINT NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'cancelled', 'expired')),
  provider TEXT NOT NULL DEFAULT 'checkout_uz',
  provider_order_id TEXT UNIQUE,
  provider_uuid TEXT,
  payment_url TEXT,
  payment_system TEXT,
  paid_amount BIGINT,
  paid_at TIMESTAMPTZ,
  raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payment_invoices_user ON public.payment_invoices (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_invoices_status ON public.payment_invoices (status, created_at DESC);
ALTER TABLE public.payment_invoices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own invoices" ON public.payment_invoices;
CREATE POLICY "Users read own invoices" ON public.payment_invoices FOR SELECT USING (auth.uid() = user_id);

ALTER TABLE public.wallet_transactions DROP CONSTRAINT IF EXISTS wallet_transactions_reference_type_check;
ALTER TABLE public.wallet_transactions ADD CONSTRAINT wallet_transactions_reference_type_check
  CHECK (reference_type IN ('topup_request', 'purchase', 'payout_request', 'manual', 'payment_invoice'));

-- To'lov tasdiqlangach balansni bir marta (idempotent) to'ldiradi.
CREATE OR REPLACE FUNCTION public.credit_payment_invoice(
  p_invoice_id UUID,
  p_paid_amount BIGINT,
  p_payment_system TEXT DEFAULT NULL,
  p_raw JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv RECORD;
  v_acc RECORD;
BEGIN
  SELECT * INTO v_inv FROM public.payment_invoices WHERE id = p_invoice_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invoys topilmadi'; END IF;

  IF v_inv.status = 'paid' THEN
    RETURN jsonb_build_object('success', true, 'already_paid', true, 'invoice_id', v_inv.id);
  END IF;

  IF p_paid_amount IS NULL OR p_paid_amount < v_inv.amount THEN
    UPDATE public.payment_invoices SET raw = raw || jsonb_build_object('amount_mismatch', p_raw), updated_at = now()
    WHERE id = v_inv.id;
    RAISE EXCEPTION 'To‘langan summa invoys summasiga mos emas';
  END IF;

  SELECT id, balance INTO v_acc FROM public.wallet_accounts
  WHERE user_id = v_inv.user_id AND account_type = 'reader_credit' FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.wallet_accounts (user_id, account_type, balance)
    VALUES (v_inv.user_id, 'reader_credit', 0) RETURNING id, balance INTO v_acc;
  END IF;

  UPDATE public.wallet_accounts SET balance = v_acc.balance + v_inv.amount, updated_at = now() WHERE id = v_acc.id;

  INSERT INTO public.wallet_transactions (account_id, amount, transaction_type, reference_type, reference_id,
    idempotency_key, description, actor_id, balance_after)
  VALUES (v_acc.id, v_inv.amount, 'topup', 'payment_invoice', v_inv.id::text, 'invoice_' || v_inv.id::text,
    'Hisob to‘ldirildi' || COALESCE(' (' || p_payment_system || ')', ''), v_inv.user_id, v_acc.balance + v_inv.amount);

  UPDATE public.payment_invoices
  SET status = 'paid', paid_amount = p_paid_amount, payment_system = COALESCE(p_payment_system, payment_system),
      paid_at = now(), raw = raw || jsonb_build_object('confirmation', p_raw), updated_at = now()
  WHERE id = v_inv.id;

  RETURN jsonb_build_object('success', true, 'invoice_id', v_inv.id, 'credited', v_inv.amount,
    'balance_after', v_acc.balance + v_inv.amount, 'user_id', v_inv.user_id);
END;
$$;

-- ---------------------------------------------------------------------------
-- 8. Yordam (support) chati
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.support_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (char_length(btrim(subject)) BETWEEN 3 AND 140),
  category TEXT NOT NULL DEFAULT 'general',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'answered', 'closed')),
  admin_unread BOOLEAN NOT NULL DEFAULT true,
  user_unread BOOLEAN NOT NULL DEFAULT false,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_support_threads_user ON public.support_threads (user_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_threads_status ON public.support_threads (status, last_message_at DESC);

CREATE TABLE IF NOT EXISTS public.support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES public.support_threads(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_admin BOOLEAN NOT NULL DEFAULT false,
  body TEXT NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 4000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_support_messages_thread ON public.support_messages (thread_id, created_at);

ALTER TABLE public.support_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
-- Siyosat yo'q: faqat server (service_role) orqali ishlaydi.

-- ---------------------------------------------------------------------------
-- 9. Moderatsiya va studiya funksiyalari
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_approve_work(p_work_id UUID, p_admin_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_work RECORD;
  v_count INT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND is_admin = true) THEN
    RAISE EXCEPTION 'Faqat administrator tasdiqlay oladi';
  END IF;
  SELECT * INTO v_work FROM public.works WHERE id = p_work_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Asar topilmadi'; END IF;

  UPDATE public.chapters
  SET status = 'published', published_at = COALESCE(published_at, now()), rejection_reason = NULL, updated_at = now()
  WHERE work_id = p_work_id AND status IN ('pending_review', 'draft');
  GET DIAGNOSTICS v_count = ROW_COUNT;

  UPDATE public.works
  SET status = 'published', is_archived = false, rejection_reason = NULL,
      published_at = COALESCE(published_at, now()), updated_at = now()
  WHERE id = p_work_id;

  INSERT INTO public.admin_audit_logs (admin_id, action, entity_type, entity_id, metadata)
  VALUES (p_admin_id, 'approve_work', 'work', p_work_id::text,
    jsonb_build_object('title', v_work.title, 'chapters_published', v_count));

  RETURN jsonb_build_object('success', true, 'chapters_published', v_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_apply_work_revision(p_revision_id UUID, p_admin_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rev RECORD;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND is_admin = true) THEN
    RAISE EXCEPTION 'Faqat administrator tasdiqlay oladi';
  END IF;
  SELECT * INTO v_rev FROM public.work_revisions WHERE id = p_revision_id FOR UPDATE;
  IF NOT FOUND OR v_rev.status <> 'pending_review' THEN
    RAISE EXCEPTION 'Tahrir topilmadi yoki allaqachon ko‘rib chiqilgan';
  END IF;

  UPDATE public.works SET
    title = COALESCE(NULLIF(TRIM(v_rev.title), ''), title),
    description = COALESCE(v_rev.description, description),
    cover_url = COALESCE(v_rev.cover_url, cover_url),
    type = COALESCE(v_rev.type, type),
    age_rating = COALESCE(v_rev.age_rating, age_rating),
    pending_revision = NULL,
    updated_at = now()
  WHERE id = v_rev.work_id;

  IF v_rev.genre_ids IS NOT NULL AND array_length(v_rev.genre_ids, 1) > 0 THEN
    DELETE FROM public.work_genres WHERE work_id = v_rev.work_id;
    INSERT INTO public.work_genres (work_id, genre_id)
    SELECT v_rev.work_id, g FROM unnest(v_rev.genre_ids) AS g
    WHERE EXISTS (SELECT 1 FROM public.genres WHERE id = g)
    ON CONFLICT DO NOTHING;
  END IF;

  UPDATE public.work_revisions SET status = 'approved', moderator_id = p_admin_id, reviewed_at = now(), updated_at = now()
  WHERE id = p_revision_id;

  INSERT INTO public.admin_audit_logs (admin_id, action, entity_type, entity_id, metadata)
  VALUES (p_admin_id, 'approve_work_revision', 'work', v_rev.work_id::text, jsonb_build_object('revision_id', p_revision_id));

  RETURN jsonb_build_object('success', true, 'work_id', v_rev.work_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_apply_chapter_revision(p_revision_id UUID, p_admin_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rev RECORD;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND is_admin = true) THEN
    RAISE EXCEPTION 'Faqat administrator tasdiqlay oladi';
  END IF;
  SELECT * INTO v_rev FROM public.chapter_revisions WHERE id = p_revision_id FOR UPDATE;
  IF NOT FOUND OR v_rev.status <> 'pending_review' THEN
    RAISE EXCEPTION 'Tahrir topilmadi yoki allaqachon ko‘rib chiqilgan';
  END IF;

  UPDATE public.chapters SET title = COALESCE(NULLIF(TRIM(v_rev.title), ''), title), updated_at = now()
  WHERE id = v_rev.chapter_id;

  IF v_rev.content IS NOT NULL THEN
    INSERT INTO public.chapter_contents (chapter_id, content, updated_at)
    VALUES (v_rev.chapter_id, v_rev.content, now())
    ON CONFLICT (chapter_id) DO UPDATE SET content = EXCLUDED.content, updated_at = now();
  END IF;

  UPDATE public.chapter_revisions SET status = 'approved', moderator_id = p_admin_id, reviewed_at = now(), updated_at = now()
  WHERE id = p_revision_id;

  INSERT INTO public.admin_audit_logs (admin_id, action, entity_type, entity_id, metadata)
  VALUES (p_admin_id, 'approve_chapter_revision', 'chapter', v_rev.chapter_id::text, jsonb_build_object('revision_id', p_revision_id));

  RETURN jsonb_build_object('success', true, 'chapter_id', v_rev.chapter_id);
END;
$$;

-- Bobni o'chiradi va keyingi boblar raqamini bittaga suradi.
CREATE OR REPLACE FUNCTION public.studio_delete_chapter(p_chapter_id UUID, p_author_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ch RECORD;
  v_max INT;
BEGIN
  SELECT c.*, w.author_id INTO v_ch
  FROM public.chapters c JOIN public.works w ON w.id = c.work_id
  WHERE c.id = p_chapter_id FOR UPDATE OF c;
  IF NOT FOUND THEN RAISE EXCEPTION 'Bob topilmadi'; END IF;
  IF v_ch.author_id <> p_author_id THEN RAISE EXCEPTION 'Bu bob sizga tegishli emas'; END IF;

  DELETE FROM public.chapters WHERE id = p_chapter_id;

  -- Raqamlarni vaqtincha manfiy qilib, keyin bittaga kamaytiramiz (unique cheklov uchun)
  UPDATE public.chapters SET chapter_number = -chapter_number
  WHERE work_id = v_ch.work_id AND chapter_number > v_ch.chapter_number;
  UPDATE public.chapters SET chapter_number = (-chapter_number) - 1, updated_at = now()
  WHERE work_id = v_ch.work_id AND chapter_number < 0;

  SELECT COALESCE(MAX(chapter_number), 0) INTO v_max FROM public.chapters WHERE work_id = v_ch.work_id;
  RETURN jsonb_build_object('success', true, 'work_id', v_ch.work_id, 'chapters_left', v_max);
END;
$$;

-- Yozuvchi sotuv statistikasi (Toshkent vaqti bo'yicha)
CREATE OR REPLACE FUNCTION public.author_sales_stats(p_author_id UUID)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH p AS (
    SELECT pu.*, (pu.created_at AT TIME ZONE 'Asia/Tashkent') AS local_ts
    FROM public.purchases pu
    WHERE pu.author_id = p_author_id AND pu.status = 'active'
  ),
  now_local AS (SELECT (now() AT TIME ZONE 'Asia/Tashkent') AS ts)
  SELECT jsonb_build_object(
    'today', (SELECT jsonb_build_object('count', count(*), 'gross', COALESCE(sum(gross_amount),0),
               'commission', COALESCE(sum(commission_amount),0), 'net', COALESCE(sum(author_net_amount),0))
              FROM p, now_local WHERE p.local_ts >= date_trunc('day', now_local.ts)),
    'week', (SELECT jsonb_build_object('count', count(*), 'gross', COALESCE(sum(gross_amount),0),
               'commission', COALESCE(sum(commission_amount),0), 'net', COALESCE(sum(author_net_amount),0))
              FROM p, now_local WHERE p.local_ts >= now_local.ts - interval '7 days'),
    'month', (SELECT jsonb_build_object('count', count(*), 'gross', COALESCE(sum(gross_amount),0),
               'commission', COALESCE(sum(commission_amount),0), 'net', COALESCE(sum(author_net_amount),0))
              FROM p, now_local WHERE p.local_ts >= now_local.ts - interval '30 days'),
    'all', (SELECT jsonb_build_object('count', count(*), 'gross', COALESCE(sum(gross_amount),0),
               'commission', COALESCE(sum(commission_amount),0), 'net', COALESCE(sum(author_net_amount),0))
              FROM p),
    'by_work', COALESCE((SELECT jsonb_agg(x ORDER BY x.gross DESC) FROM (
               SELECT w.id AS work_id, w.title, w.slug, w.cover_url, w.full_work_price AS price, w.access_type,
                      count(p.id) AS count, COALESCE(sum(p.gross_amount),0) AS gross,
                      COALESCE(sum(p.commission_amount),0) AS commission, COALESCE(sum(p.author_net_amount),0) AS net
               FROM public.works w LEFT JOIN p ON p.work_id = w.id
               WHERE w.author_id = p_author_id
               GROUP BY w.id) x), '[]'::jsonb),
    'daily', COALESCE((SELECT jsonb_agg(d ORDER BY d.day) FROM (
               SELECT to_char(gs.day, 'YYYY-MM-DD') AS day,
                      (SELECT count(*) FROM p WHERE p.local_ts::date = gs.day) AS count,
                      (SELECT COALESCE(sum(author_net_amount),0) FROM p WHERE p.local_ts::date = gs.day) AS net
               FROM generate_series((SELECT ts FROM now_local)::date - 29, (SELECT ts FROM now_local)::date, interval '1 day') AS gs(day)) d), '[]'::jsonb),
    'available', COALESCE((SELECT balance FROM public.wallet_accounts WHERE user_id = p_author_id AND account_type = 'author_earnings_available'), 0),
    'reserved', COALESCE((SELECT balance FROM public.wallet_accounts WHERE user_id = p_author_id AND account_type = 'author_earnings_reserved'), 0),
    'paid_out', COALESCE((SELECT sum(requested_amount) FROM public.payout_requests WHERE author_id = p_author_id AND status = 'paid'), 0)
  );
$$;

-- Admin moliya hisoboti
CREATE OR REPLACE FUNCTION public.admin_finance_summary(p_days INT DEFAULT 30)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH since AS (SELECT now() - make_interval(days => GREATEST(p_days, 1)) AS ts)
  SELECT jsonb_build_object(
    'topups_total', COALESCE((SELECT sum(amount) FROM public.payment_invoices WHERE status = 'paid'), 0),
    'topups_period', COALESCE((SELECT sum(amount) FROM public.payment_invoices, since WHERE status = 'paid' AND paid_at >= since.ts), 0),
    'topups_count_period', (SELECT count(*) FROM public.payment_invoices, since WHERE status = 'paid' AND paid_at >= since.ts),
    'sales_gross_total', COALESCE((SELECT sum(gross_amount) FROM public.purchases WHERE status = 'active'), 0),
    'sales_gross_period', COALESCE((SELECT sum(gross_amount) FROM public.purchases, since WHERE status = 'active' AND created_at >= since.ts), 0),
    'sales_count_period', (SELECT count(*) FROM public.purchases, since WHERE status = 'active' AND created_at >= since.ts),
    'commission_total', COALESCE((SELECT sum(commission_amount) FROM public.purchases WHERE status = 'active'), 0),
    'commission_period', COALESCE((SELECT sum(commission_amount) FROM public.purchases, since WHERE status = 'active' AND created_at >= since.ts), 0),
    'author_net_total', COALESCE((SELECT sum(author_net_amount) FROM public.purchases WHERE status = 'active'), 0),
    'reader_balances', COALESCE((SELECT sum(balance) FROM public.wallet_accounts WHERE account_type = 'reader_credit'), 0),
    'author_available', COALESCE((SELECT sum(balance) FROM public.wallet_accounts WHERE account_type = 'author_earnings_available'), 0),
    'author_reserved', COALESCE((SELECT sum(balance) FROM public.wallet_accounts WHERE account_type = 'author_earnings_reserved'), 0),
    'platform_revenue_balance', COALESCE((SELECT sum(balance) FROM public.wallet_accounts WHERE account_type = 'platform_revenue'), 0),
    'payouts_paid_total', COALESCE((SELECT sum(requested_amount) FROM public.payout_requests WHERE status = 'paid'), 0),
    'payouts_paid_period', COALESCE((SELECT sum(requested_amount) FROM public.payout_requests, since WHERE status = 'paid' AND paid_at >= since.ts), 0),
    'payouts_pending', COALESCE((SELECT sum(requested_amount) FROM public.payout_requests WHERE status IN ('pending','under_review','approved')), 0),
    'payouts_pending_count', (SELECT count(*) FROM public.payout_requests WHERE status IN ('pending','under_review','approved')),
    'daily', COALESCE((SELECT jsonb_agg(d ORDER BY d.day) FROM (
        SELECT to_char(gs.day, 'YYYY-MM-DD') AS day,
          COALESCE((SELECT sum(amount) FROM public.payment_invoices pi WHERE pi.status = 'paid' AND (pi.paid_at AT TIME ZONE 'Asia/Tashkent')::date = gs.day), 0) AS topups,
          COALESCE((SELECT sum(gross_amount) FROM public.purchases pu WHERE pu.status = 'active' AND (pu.created_at AT TIME ZONE 'Asia/Tashkent')::date = gs.day), 0) AS sales,
          COALESCE((SELECT sum(commission_amount) FROM public.purchases pu WHERE pu.status = 'active' AND (pu.created_at AT TIME ZONE 'Asia/Tashkent')::date = gs.day), 0) AS commission
        FROM generate_series((now() AT TIME ZONE 'Asia/Tashkent')::date - (GREATEST(p_days, 1) - 1), (now() AT TIME ZONE 'Asia/Tashkent')::date, interval '1 day') AS gs(day)
      ) d), '[]'::jsonb)
  );
$$;

-- ---------------------------------------------------------------------------
-- 10. Funksiyalar faqat server (service_role) uchun
-- ---------------------------------------------------------------------------
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('admin_mark_payout_paid', 'credit_payment_invoice', 'admin_approve_work',
                        'admin_apply_work_revision', 'admin_apply_chapter_revision', 'studio_delete_chapter',
                        'author_sales_stats', 'admin_finance_summary')
  LOOP
    EXECUTE 'REVOKE ALL ON FUNCTION ' || r.sig || ' FROM PUBLIC, anon, authenticated';
    EXECUTE 'GRANT EXECUTE ON FUNCTION ' || r.sig || ' TO service_role';
  END LOOP;
END $$;

COMMIT;
