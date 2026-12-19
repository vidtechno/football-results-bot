-- Pullik kitob narxi: kamida 7 000, ko'pi bilan 1 000 000 so'm.
-- (Bepul kitoblar soni — bitta yozuvchiga 3 ta — server kodida tekshiriladi, administrator cheklanmaydi.)
ALTER TABLE public.works DROP CONSTRAINT IF EXISTS works_pricing_check;
ALTER TABLE public.works ADD CONSTRAINT works_pricing_check CHECK (
  (access_type = 'free' AND COALESCE(full_work_price, 0) = 0)
  OR (access_type = 'paid_full_work' AND full_work_price BETWEEN 7000 AND 1000000)
);
