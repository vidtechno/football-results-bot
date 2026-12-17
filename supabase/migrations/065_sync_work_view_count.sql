-- Kitob sahifasini ko'rishlar `work_views` jadvaliga yoziladi (bitta akkaunt — bitta ko'rish),
-- ammo `works.view_count` hech qachon yangilanmas edi va doim 0 bo'lib qolardi.
-- Trigger hisoblagichni `work_views` bilan bir xil ushlab turadi.

CREATE OR REPLACE FUNCTION public.refresh_work_view_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE v_work_id UUID;
BEGIN
  v_work_id := COALESCE(NEW.work_id, OLD.work_id);
  UPDATE public.works
     SET view_count = (SELECT COUNT(*) FROM public.work_views WHERE work_id = v_work_id)
   WHERE id = v_work_id;
  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION public.refresh_work_view_count() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_refresh_work_view_count ON public.work_views;
CREATE TRIGGER trg_refresh_work_view_count
AFTER INSERT OR DELETE ON public.work_views
FOR EACH ROW EXECUTE FUNCTION public.refresh_work_view_count();

-- Mavjud ko'rishlarni hisoblagichga o'tkazish
UPDATE public.works w
   SET view_count = COALESCE((SELECT COUNT(*) FROM public.work_views v WHERE v.work_id = w.id), 0);
