-- Muallif kabineti: har kunlik sotuv, o'quvchi va daromad (Asia/Tashkent kunlari).
-- p_work_id berilsa — faqat shu kitob (u muallifniki bo'lishi shart).
create or replace function public.author_daily_stats(p_author_id uuid, p_days int default 30, p_work_id uuid default null)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with params as (
    select greatest(1, least(coalesce(p_days, 30), 365)) as n,
           (now() at time zone 'Asia/Tashkent')::date as today
  ),
  my_works as (
    select w.id from works w
    where w.author_id = p_author_id and (p_work_id is null or w.id = p_work_id)
  ),
  days as (
    select generate_series(p.today - (p.n - 1), p.today, interval '1 day')::date as day from params p
  ),
  since as (
    select ((select min(day) from days)::timestamp at time zone 'Asia/Tashkent') as ts
  ),
  sales as (
    select (pu.created_at at time zone 'Asia/Tashkent')::date as day,
           count(*)::int as sales,
           coalesce(sum(pu.author_net_amount), 0)::bigint as revenue,
           coalesce(sum(pu.gross_amount), 0)::bigint as gross
    from purchases pu
    where pu.work_id in (select id from my_works)
      and pu.status = 'active'
      and pu.created_at >= (select ts from since)
    group by 1
  ),
  reads as (
    select (e.created_at at time zone 'Asia/Tashkent')::date as day,
           count(distinct coalesce(e.user_id::text, e.session_id::text))::int as readers
    from analytics_events e
    where e.work_id in (select id from my_works)
      and e.event_type = 'chapter_start'
      and e.created_at >= (select ts from since)
      and (e.user_id is null or e.user_id <> p_author_id)
    group by 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'day', d.day,
           'sales', coalesce(s.sales, 0),
           'revenue', coalesce(s.revenue, 0),
           'gross', coalesce(s.gross, 0),
           'readers', coalesce(r.readers, 0)
         ) order by d.day), '[]'::jsonb)
  from days d
  left join sales s on s.day = d.day
  left join reads r on r.day = d.day;
$$;

revoke all on function public.author_daily_stats(uuid, int, uuid) from public, anon, authenticated;
grant execute on function public.author_daily_stats(uuid, int, uuid) to service_role;
