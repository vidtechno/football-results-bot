# Manbora — kunlik zaxira nusxa (backup)

## Qanday ishlaydi
- Har kuni Toshkent vaqti 03:00 da Google Apps Script (`ManboraZaxira.gs`) `https://manbora.uz/api/cron/backup` ga murojaat qiladi.
- Sayt butun bazani (barcha `public` jadvallar, `auth.users`, `auth.identities`, `storage.buckets`) va Storage'dagi barcha fayllarni (muqovalar, avatarlar va h.k.) bitta `.json.gz` faylga yig'adi.
- Fayl Google Drive'dagi **"Manbora zaxira"** papkasiga oldingi kun sanasi bilan tushadi: 20-dekabr saharda `manbora-zaxira-2026-12-19.json.gz`.
- Har bir fayl 7 kun saqlanadi, keyin avtomatik o'chiriladi.
- Xato bo'lsa, Google akkaunt egasiga email keladi.
- Kalit: Vercel'da `BACKUP_SECRET` (sensitive). Kalit yo'q yoki noto'g'ri bo'lsa endpoint 401 qaytaradi.

## Tiklash (sayt yiqilsa)
1. Drive'dan kerakli kunning faylini yuklab oling.
2. Ichini ko'rish: `node scripts/zaxira-tiklash.mjs info manbora-zaxira-YYYY-MM-DD.json.gz`
3. Yangi (yoki tozalangan) Supabase loyihada `supabase/migrations` dagi migratsiyalarni tartib bilan qo'llang.
4. Ma'lumotlarni tiklash:
   ```
   node scripts/zaxira-tiklash.mjs sql manbora-zaxira-YYYY-MM-DD.json.gz > tiklash.sql
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f tiklash.sql
   ```
   Foydalanuvchilar parollari bilan birga tiklanadi — hamma eski login/parol bilan kira oladi.
5. Fayllarni tiklash:
   ```
   SUPABASE_URL=https://xxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... \
   node scripts/zaxira-tiklash.mjs fayllar manbora-zaxira-YYYY-MM-DD.json.gz
   ```
6. Agar yangi loyiha bo'lsa, Vercel'dagi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` ni yangilang.

Diqqat: zaxira faylida parol xeshlari va shaxsiy ma'lumotlar bor — faylni hech kimga ulashmang.
