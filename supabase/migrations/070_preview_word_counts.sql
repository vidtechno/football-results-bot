-- Pullik kitob namunasi (taxminan 5%) uchun har bobdagi so'zlar soni.
-- "1-bob bepul" modeli bekor qilinadi: pullik kitobda hech bir bob to'liq bepul emas.

ALTER TABLE public.chapters ADD COLUMN IF NOT EXISTS word_count INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.html_word_count(p_html text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(array_length(regexp_split_to_array(
    NULLIF(btrim(regexp_replace(regexp_replace(COALESCE(p_html, ''), '<[^>]*>', ' ', 'g'), '&nbsp;|\s+', ' ', 'g')), ''),
    '\s+'), 1), 0)
$$;

CREATE OR REPLACE FUNCTION public.sync_chapter_word_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.chapters SET word_count = public.html_word_count(NEW.content) WHERE id = NEW.chapter_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_chapter_contents_word_count ON public.chapter_contents;
CREATE TRIGGER trg_chapter_contents_word_count
  AFTER INSERT OR UPDATE OF content ON public.chapter_contents
  FOR EACH ROW EXECUTE FUNCTION public.sync_chapter_word_count();

UPDATE public.chapters c SET word_count = public.html_word_count(cc.content)
FROM public.chapter_contents cc WHERE cc.chapter_id = c.id;

UPDATE public.works SET first_chapter_free = false WHERE first_chapter_free = true;
