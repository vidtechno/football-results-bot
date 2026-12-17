-- Applied to production as "061_transfer_admin_to_diyorbek" (2026-12-17).
-- Admin huquqi diyorbek_anorboyev akkauntiga o'tkazildi, eski "admin" akkaunti o'chirildi.
-- Kitoblar, hamyonlar (tarixi bilan) va admin yozuvlari yangi akkauntga ko'chirildi.
do $$
declare
  v_old uuid := (select id from public.profiles where username = 'admin' and is_admin);
  v_new uuid := (select id from public.profiles where username = 'diyorbek_anorboyev');
begin
  if v_new is null or v_old is null then return; end if;
  update public.profiles set is_admin = true where id = v_new;
  update public.works set author_id = v_new where author_id = v_old;
  update public.work_revisions set author_id = v_new where author_id = v_old;
  update public.chapter_revisions set author_id = v_new where author_id = v_old;
  update public.chapter_versions set author_id = v_new where author_id = v_old;
  delete from public.wallet_accounts w
   where w.user_id = v_new
     and exists (select 1 from public.wallet_accounts o where o.user_id = v_old and o.account_type = w.account_type)
     and not exists (select 1 from public.wallet_transactions t where t.account_id = w.id);
  update public.wallet_accounts set user_id = v_new where user_id = v_old;
  alter table public.wallet_transactions disable trigger trg_prevent_wallet_tx_mutation;
  update public.wallet_transactions set actor_id = v_new where actor_id = v_old;
  alter table public.wallet_transactions enable trigger trg_prevent_wallet_tx_mutation;
  update public.admin_audit_logs set admin_id = v_new where admin_id = v_old;
  update public.support_messages set sender_id = v_new where sender_id = v_old;
  delete from auth.users where id = v_old;
end $$;
