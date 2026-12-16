-- 058: Ma'lumotlarni tozalash (bir martalik, egasining qarori bilan).
-- * oydin va umidjonkholmatov1 akkauntlari va ularning barcha ma'lumotlari o'chiriladi.
-- * Tarjima asarlar, qoralama/arxiv/rad etilgan asarlar o'chiriladi.
-- * Saytdagi kitoblar yangi "Manbora" yozuvchi akkauntiga o'tkaziladi; admin akkaunt endi kitob egasi emas.
-- * Eski tahrir tarixi va eski qo'lda to'ldirish so'rovlari tozalanadi.

DO $$
DECLARE
  v_admin UUID;
  v_writer UUID := gen_random_uuid();
  v_email TEXT := 'manbora@users.manbora.uz';
BEGIN
  -- 1. Tarjima va saytda ko'rinmaydigan asarlar
  DELETE FROM public.works WHERE is_translation = true OR status <> 'published';

  -- 2. Ikki foydalanuvchini o'chirish (ledger yozuvlari bilan birga)
  ALTER TABLE public.wallet_transactions DISABLE TRIGGER trg_prevent_wallet_tx_mutation;
  DELETE FROM public.wallet_transactions
  WHERE account_id IN (
    SELECT wa.id FROM public.wallet_accounts wa JOIN public.profiles p ON p.id = wa.user_id
    WHERE p.username IN ('oydin', 'umidjonkholmatov1gmailcom')
  );
  ALTER TABLE public.wallet_transactions ENABLE TRIGGER trg_prevent_wallet_tx_mutation;

  DELETE FROM public.works WHERE author_id IN (
    SELECT id FROM public.profiles WHERE username IN ('oydin', 'umidjonkholmatov1gmailcom'));
  DELETE FROM auth.users WHERE id IN (
    SELECT id FROM public.profiles WHERE username IN ('oydin', 'umidjonkholmatov1gmailcom'));

  -- 3. Eski tarix
  DELETE FROM public.chapter_versions;
  DELETE FROM public.work_revisions;
  DELETE FROM public.chapter_revisions;
  DELETE FROM public.topup_requests WHERE status = 'pending';
  UPDATE public.works SET pending_revision = NULL WHERE pending_revision IS NOT NULL;

  -- 4. Admin akkaunt: username 'admin', yozuvchi emas
  SELECT id INTO v_admin FROM public.profiles WHERE username = 'manbora' AND is_admin = true;
  IF v_admin IS NOT NULL THEN
    UPDATE public.profiles SET username = 'admin', display_name = 'Manbora admin', updated_at = now() WHERE id = v_admin;
  END IF;

  -- 5. "Manbora" yozuvchi akkaunti (parolni admin paneldan o'rnatiladi)
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = v_email) THEN
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    VALUES ('00000000-0000-0000-0000-000000000000', v_writer, 'authenticated', 'authenticated', v_email,
      extensions.crypt(gen_random_uuid()::text || gen_random_uuid()::text, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('username', 'manbora', 'display_name', 'Manbora'),
      now(), now(), '', '', '', '');

    INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), v_writer, v_writer::text,
      jsonb_build_object('sub', v_writer::text, 'email', v_email, 'email_verified', true),
      'email', now(), now(), now());
  ELSE
    SELECT id INTO v_writer FROM auth.users WHERE email = v_email;
  END IF;

  UPDATE public.profiles SET username = 'manbora', display_name = 'Manbora',
    bio = 'Manbora kutubxonasi: o‘zbek adabiyotining sara asarlari.'
  WHERE id = v_writer;

  INSERT INTO public.author_profiles (user_id, pen_name, biography, status, full_name, terms_accepted_at, reviewed_at)
  VALUES (v_writer, 'Manbora', 'Manbora kutubxonasi: o‘zbek adabiyotining sara asarlari.', 'approved', 'Manbora', now(), now())
  ON CONFLICT (user_id) DO UPDATE SET status = 'approved', pen_name = 'Manbora';

  IF v_admin IS NOT NULL THEN
    UPDATE public.works SET author_id = v_writer, updated_at = now() WHERE author_id = v_admin;
    UPDATE public.author_posts SET author_id = v_writer WHERE author_id = v_admin;
    DELETE FROM public.author_profiles WHERE user_id = v_admin;
  END IF;
END $$;
