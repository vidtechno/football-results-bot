-- Jonli onlayn hisoblagich: har bir ochiq tab daqiqada bir marta "ping" yuboradi.
-- analytics_presence jadvali (session_id PK) qayta ishlatiladi; faqat service_role yozadi (RLS yoqilgan, siyosat yo'q).
ALTER TABLE public.analytics_presence
  ADD COLUMN IF NOT EXISTS device_type text,
  ADD COLUMN IF NOT EXISTS referrer_host text,
  ADD COLUMN IF NOT EXISTS first_seen_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_analytics_presence_user ON public.analytics_presence (user_id) WHERE user_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.presence_ping(
  p_session uuid, p_user uuid, p_path text, p_device text, p_referrer text
) RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  INSERT INTO public.analytics_presence (session_id, user_id, path, last_seen_at, device_type, referrer_host, first_seen_at)
  VALUES (p_session, p_user, left(coalesce(p_path, '/'), 500), now(), p_device, left(p_referrer, 150), now())
  ON CONFLICT (session_id) DO UPDATE
    SET last_seen_at = now(),
        path = excluded.path,
        device_type = coalesce(excluded.device_type, public.analytics_presence.device_type),
        user_id = coalesce(excluded.user_id, public.analytics_presence.user_id);
$$;

REVOKE ALL ON FUNCTION public.presence_ping(uuid, uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.presence_ping(uuid, uuid, text, text, text) TO service_role;
