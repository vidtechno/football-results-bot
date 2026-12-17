-- Applied to production as "060_cleanup_manbora_account_and_finance" (2026-12-17).
-- 1) author_profiles.hidden_from_directory: profil ochiq, lekin yozuvchilar ro'yxatida ko'rinmaydi.
-- 2) @manbora akkaunti o'chirildi; uning kitoblari admin akkauntiga ("Manbora jamoasi") o'tkazildi.
-- 3) Test mablag'lari teskari (adjustment) yozuv bilan 0 ga tushirildi; tranzaksiyalar tarixi o'zgarmaydi.

alter table public.author_profiles add column if not exists hidden_from_directory boolean not null default false;

do $$
declare
  v_admin uuid := (select id from public.profiles where username = 'admin' and is_admin);
  v_old uuid := (select id from public.profiles where username = 'manbora' and not is_admin);
  v_me uuid := (select id from public.profiles where username = 'diyorbek_anorboyev');
  r record;
begin
  if v_admin is null then raise exception 'admin topilmadi'; end if;

  insert into public.author_profiles (user_id, pen_name, status, hidden_from_directory, terms_accepted_at)
  values (v_admin, 'Manbora jamoasi', 'approved', true, now())
  on conflict (user_id) do update set pen_name = 'Manbora jamoasi', status = 'approved', hidden_from_directory = true;

  if v_old is not null then
    update public.works set author_id = v_admin,
      credited_author_name = coalesce(nullif(trim(credited_author_name), ''), 'Manbora jamoasi')
      where author_id = v_old;
    update public.work_revisions set author_id = v_admin where author_id = v_old;
    update public.chapter_revisions set author_id = v_admin where author_id = v_old;
    update public.chapter_versions set author_id = v_admin where author_id = v_old;
    delete from auth.users where id = v_old;
  end if;

  if v_me is not null then
    update public.author_profiles set hidden_from_directory = true where user_id = v_me;
  end if;

  for r in select id, balance from public.wallet_accounts where balance <> 0 loop
    insert into public.wallet_transactions (account_id, amount, transaction_type, reference_type, reference_id, idempotency_key, description, actor_id, balance_after)
    values (r.id, -r.balance, 'adjustment', 'manual', 'reset_test_funds_2026_12_17', 'reset_test_funds_2026_12_17_' || r.id,
            'Test mablag‘lari nolga tushirildi', v_admin, 0);
    update public.wallet_accounts set balance = 0, updated_at = now() where id = r.id;
  end loop;

  delete from public.payment_invoices where status <> 'paid';
end $$;
