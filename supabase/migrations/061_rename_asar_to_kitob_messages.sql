-- Foydalanuvchiga ko'rinadigan xabarlarda "asar" o'rniga "kitob".
DO $$
DECLARE
  r record;
  def text;
BEGIN
  FOR r IN
    SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prokind = 'f'
      AND p.proname IN ('purchase_content', 'admin_approve_work', 'reorder_chapters', 'prevent_self_work_follow')
  LOOP
    def := pg_get_functiondef(r.oid);
    def := regexp_replace(def, '\mAsar', 'Kitob', 'g');
    def := regexp_replace(def, '\masar', 'kitob', 'g');
    EXECUTE def;
  END LOOP;
END $$;

UPDATE public.genres
SET description = regexp_replace(regexp_replace(description, '\mAsar', 'Kitob', 'g'), '\masar', 'kitob', 'g')
WHERE description ~ '\m[Aa]sar';

-- Tarjima kitoblar olib tashlangan: janr yashiriladi
UPDATE public.genres SET is_active = false, name = 'Tarjima kitob'
WHERE name = 'Tarjima asar' AND NOT EXISTS (SELECT 1 FROM public.work_genres wg WHERE wg.genre_id = genres.id);
