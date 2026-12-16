-- Faol foydalanuvchilar statistikasi: last_seen_at soatiga ko'pi bilan bir marta yangilanadi.
CREATE OR REPLACE FUNCTION public.touch_last_seen(p_user_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  INSERT INTO public.user_admin_state (user_id, last_seen_at, updated_at)
  VALUES (p_user_id, now(), now())
  ON CONFLICT (user_id) DO UPDATE
    SET last_seen_at = now()
    WHERE public.user_admin_state.last_seen_at IS NULL
       OR public.user_admin_state.last_seen_at < now() - interval '1 hour';
$$;
REVOKE ALL ON FUNCTION public.touch_last_seen(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.touch_last_seen(uuid) TO service_role;
CREATE INDEX IF NOT EXISTS idx_user_admin_state_last_seen ON public.user_admin_state (last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles (created_at DESC);
