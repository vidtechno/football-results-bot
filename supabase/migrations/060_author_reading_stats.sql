-- Yozuvchi statistikasi: kitoblarni bugun / hafta / oy davomida nechta odam o'qigani va ko'rgani.
-- Manba: analytics_events (page_view, chapter_start; mehmonlar session_id bo'yicha), work_read_completions, work_reviews.
CREATE INDEX IF NOT EXISTS idx_analytics_events_work_created ON public.analytics_events (work_id, created_at DESC) WHERE work_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_work_read_completions_work ON public.work_read_completions (work_id, completed_at DESC);

CREATE OR REPLACE FUNCTION public.author_reading_stats(p_author_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH b AS (
    SELECT
      ((now() AT TIME ZONE 'Asia/Tashkent')::date)::timestamp AT TIME ZONE 'Asia/Tashkent' AS d0,
      (((now() AT TIME ZONE 'Asia/Tashkent')::date - 6)::timestamp) AT TIME ZONE 'Asia/Tashkent' AS d7,
      (((now() AT TIME ZONE 'Asia/Tashkent')::date - 29)::timestamp) AT TIME ZONE 'Asia/Tashkent' AS d30
  ),
  w AS (
    SELECT id, title, slug, cover_url, unique_readers_count, view_count, average_rating, rating_count
    FROM public.works WHERE author_id = p_author_id AND status = 'published'
  ),
  ev AS (
    SELECT e.work_id, e.event_type, e.created_at,
           COALESCE(e.user_id::text, e.session_id::text) AS visitor
    FROM public.analytics_events e, b
    WHERE e.work_id IN (SELECT id FROM w) AND e.created_at >= b.d30
      AND e.event_type IN ('page_view', 'chapter_start')
      AND (e.user_id IS NULL OR e.user_id <> p_author_id)
  ),
  per AS (
    SELECT w.id,
      (SELECT count(DISTINCT visitor) FROM ev, b WHERE ev.work_id = w.id AND event_type = 'chapter_start' AND ev.created_at >= b.d0) AS readers_today,
      (SELECT count(DISTINCT visitor) FROM ev, b WHERE ev.work_id = w.id AND event_type = 'chapter_start' AND ev.created_at >= b.d7) AS readers_week,
      (SELECT count(DISTINCT visitor) FROM ev WHERE ev.work_id = w.id AND event_type = 'chapter_start') AS readers_month,
      (SELECT count(*) FROM ev, b WHERE ev.work_id = w.id AND event_type = 'page_view' AND ev.created_at >= b.d0) AS views_today,
      (SELECT count(*) FROM ev, b WHERE ev.work_id = w.id AND event_type = 'page_view' AND ev.created_at >= b.d7) AS views_week,
      (SELECT count(*) FROM ev WHERE ev.work_id = w.id AND event_type = 'page_view') AS views_month,
      (SELECT count(*) FROM public.work_read_completions c, b WHERE c.work_id = w.id AND c.completed_at >= b.d30) AS completed_month,
      (SELECT count(*) FROM public.work_read_completions c WHERE c.work_id = w.id) AS completed_total,
      (SELECT count(*) FROM public.work_reviews r, b WHERE r.work_id = w.id AND NOT r.is_hidden AND r.created_at >= b.d30) AS reviews_month
    FROM w
  )
  SELECT jsonb_build_object(
    'totals', jsonb_build_object(
      'readers_today', (SELECT count(DISTINCT visitor) FROM ev, b WHERE event_type = 'chapter_start' AND ev.created_at >= b.d0),
      'readers_week', (SELECT count(DISTINCT visitor) FROM ev, b WHERE event_type = 'chapter_start' AND ev.created_at >= b.d7),
      'readers_month', (SELECT count(DISTINCT visitor) FROM ev WHERE event_type = 'chapter_start'),
      'views_today', (SELECT count(*) FROM ev, b WHERE event_type = 'page_view' AND ev.created_at >= b.d0),
      'views_week', (SELECT count(*) FROM ev, b WHERE event_type = 'page_view' AND ev.created_at >= b.d7),
      'views_month', (SELECT count(*) FROM ev WHERE event_type = 'page_view'),
      'readers_all', COALESCE((SELECT sum(unique_readers_count) FROM w), 0),
      'completed_total', COALESCE((SELECT sum(completed_total) FROM per), 0)
    ),
    'by_work', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'work_id', w.id, 'title', w.title, 'slug', w.slug, 'cover_url', w.cover_url,
        'readers_all', w.unique_readers_count, 'rating', w.average_rating, 'rating_count', w.rating_count,
        'readers_today', per.readers_today, 'readers_week', per.readers_week, 'readers_month', per.readers_month,
        'views_today', per.views_today, 'views_week', per.views_week, 'views_month', per.views_month,
        'completed_month', per.completed_month, 'completed_total', per.completed_total, 'reviews_month', per.reviews_month
      ) ORDER BY per.readers_month DESC, w.unique_readers_count DESC)
      FROM w JOIN per ON per.id = w.id
    ), '[]'::jsonb),
    'daily', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('day', to_char(gs.day, 'YYYY-MM-DD'),
        'readers', (SELECT count(DISTINCT visitor) FROM ev WHERE event_type = 'chapter_start' AND (ev.created_at AT TIME ZONE 'Asia/Tashkent')::date = gs.day),
        'views', (SELECT count(*) FROM ev WHERE event_type = 'page_view' AND (ev.created_at AT TIME ZONE 'Asia/Tashkent')::date = gs.day)
      ) ORDER BY gs.day)
      FROM generate_series((now() AT TIME ZONE 'Asia/Tashkent')::date - 29, (now() AT TIME ZONE 'Asia/Tashkent')::date, interval '1 day') AS gs(day)
    ), '[]'::jsonb)
  );
$$;
REVOKE ALL ON FUNCTION public.author_reading_stats(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.author_reading_stats(uuid) TO service_role;
