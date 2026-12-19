-- 067: Kunlik zaxira nusxa (backup) uchun eksport funksiyalari.
-- Faqat service_role chaqira oladi (Vercel serverdagi /api/cron/backup).

-- Zaxiralanadigan jadvallar ro'yxati: public sxemadagi barcha jadvallar
-- hamda foydalanuvchilarni tiklash uchun auth.users va auth.identities.
create or replace function public.backup_list_tables()
returns table (schema_name text, table_name text)
language sql
security definer
set search_path = ''
as $$
  select t.table_schema::text, t.table_name::text
  from information_schema.tables t
  where t.table_type = 'BASE TABLE'
    and (
      t.table_schema = 'public'
      or (t.table_schema = 'auth' and t.table_name in ('users', 'identities'))
      or (t.table_schema = 'storage' and t.table_name = 'buckets')
    )
  order by t.table_schema, t.table_name;
$$;

-- Bitta jadvalning bir sahifasini JSON ko'rinishida qaytaradi.
create or replace function public.backup_dump_table(
  p_schema text,
  p_table text,
  p_offset integer default 0,
  p_limit integer default 500
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not exists (
    select 1 from public.backup_list_tables() l
    where l.schema_name = p_schema and l.table_name = p_table
  ) then
    raise exception 'Jadval zaxira ro''yxatida yo''q: %.%', p_schema, p_table;
  end if;

  execute format(
    'select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from (select * from %I.%I order by ctid offset %s limit %s) t',
    p_schema, p_table, greatest(p_offset, 0), least(greatest(p_limit, 1), 2000)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.backup_list_tables() from public, anon, authenticated;
revoke all on function public.backup_dump_table(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.backup_list_tables() to service_role;
grant execute on function public.backup_dump_table(text, text, integer, integer) to service_role;

-- Oxirgi zaxira vaqtincha shu yopiq bucketda turadi (Google Drive skripti olib ketadi).
insert into storage.buckets (id, name, public)
values ('backups', 'backups', false)
on conflict (id) do nothing;
