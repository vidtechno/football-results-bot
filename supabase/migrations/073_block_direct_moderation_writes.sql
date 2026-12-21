-- 073: Moderatsiyani chetlab o'tishni yopish.
-- RLS siyosatlari kirgan foydalanuvchiga ochiq API orqali o'z arizasini "approved" qilish, kitob/bobni
-- tekshiruvsiz "published" ga o'tkazish, nashr qilingan matnni almashtirish va istalgan odamga
-- bildirishnoma yozishga yo'l qo'yardi. Ilova bu jadvallarga faqat server (service_role) orqali yozadi.
REVOKE INSERT, UPDATE, DELETE ON
  public.author_profiles, public.works, public.work_genres, public.chapters, public.chapter_contents,
  public.work_revisions, public.chapter_revisions, public.chapter_versions, public.in_site_notifications
FROM anon, authenticated;
