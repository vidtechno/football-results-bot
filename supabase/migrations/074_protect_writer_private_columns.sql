-- 074: Yozuvchi arizasidagi shaxsiy ma'lumotlarni (telefon, F.I.Sh., viloyat, Telegram va h.k.) ommaga yopish.
-- DIQQAT: src/lib/db/publicAuthor.ts dagi ustunlar bilan mos bo'lishi va kod deploy qilingandan KEYIN
-- qo'llanishi kerak (eski kod select('*') ishlatadi). Shaxsiy maydonlar faqat server orqali beriladi.
REVOKE SELECT ON public.author_profiles FROM anon, authenticated;
GRANT SELECT (
  user_id, pen_name, biography, status, hidden_from_directory, created_at, updated_at
) ON public.author_profiles TO anon, authenticated;
