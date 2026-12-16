# Manbora — o‘zbek kitoblari platformasi (`https://manbora.uz`)

**Manbora** — o‘zbek yozuvchilari va kitobxonlari platformasi. Tasdiqlangan yozuvchilar kitoblarini joylaydi, kitobxonlar bepul kitoblarni o‘qiydi yoki balansi orqali pullik kitoblarni sotib oladi.

Texnologiyalar: **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase PostgreSQL (RLS + SECURITY DEFINER RPC)**, **Vitest**.

---

## 🌟 Asosiy imkoniyatlar

1. **Kitobxonlar uchun**
   - Ro‘yxatdan o‘tish: username, ism, parol (ikki marta). Kirish: username + parol.
   - Bosh sahifa: eng yaxshi kitoblar (reyting algoritmi), yangi kitoblar, bepul kitoblar.
   - Balansni checkout.uz orqali to‘ldirish (Payme, Paynet, Uzcard/Humo, Visa/Mastercard), 5 000 – 1 000 000 so‘m.
   - Kitobni balansdan sotib olish; sotib olingan kitoblar “Kutubxonam”da doim turadi (yozuvchi arxivlasa ham).
   - Sharhlar va baholar, yangi bob chiqqanda bildirishnoma, Yordam chati (`/yordam`).

2. **Yozuvchilar uchun (`/muallif`)**
   - Alohida ariza (`/yozuvchi-bolish`): F.I.Sh., viloyat, telefon, Telegram va h.k. Admin tasdiqlaguncha “tekshirilmoqda”.
   - Kitob: to‘liq bepul yoki to‘liq pullik (1-bobni bepul qilish mumkin). Narx istalgan payt, tasdiqsiz o‘zgaradi.
   - Yangi kitob/bob va e’lon qilingan kitobdagi tahrirlar admin tekshiruvidan o‘tadi (eski variant saytda qoladi).
   - Arxivlash va o‘chirish tasdiqsiz (sotilgan kitobni faqat arxivlash mumkin).
   - Statistika: o‘quvchilar (bugun/hafta/oy), sotuvlar, 30% komissiya va 70% yozuvchi ulushi.
   - Pul yechish: 200 000 so‘mdan, karta, karta egasi, telefon, ixtiyoriy xabar (≤ 50 so‘z). 1–5 ish kuni.

3. **Administrator uchun (`/diyoration`)**
   - Bosh sahifa va to‘liq statistika (foydalanuvchilar, kitoblar, eng ko‘p o‘qilgan/sotilgan).
   - Yozuvchi arizalari, moderatsiya navbati, janrlarni tahrirlash.
   - To‘lovlar (qayta tekshirish), pul yechish (“o‘tkazildi” / sabab bilan rad etish 3–100 so‘z), moliya hisoboti.
   - Foydalanuvchilar (bloklash, parol, balansni tuzatish), Yordam chati, sozlamalar va amallar jurnali.

---

## 🗄️ Ma’lumotlar bazasi va migratsiya

Baza — Supabase loyihasi **Manbora** (Postgres 17, 40+ jadval, hammasida RLS yoqilgan). Sxema `supabase/migrations/` ichidagi **011 dan 051 gacha** fayllar ketma-ketligi bilan hosil bo‘ladi (011 — asosiy sxema, qolganlari — keyingi o‘zgarishlar). Fayllarni raqam tartibida qo‘llang.

- Migratsiyalar hozircha Supabase SQL Editor orqali qo‘lda qo‘llangan, shuning uchun Supabase'dagi `supabase_migrations` tarixi bu fayllarni aks ettirmaydi. Batafsil: [`supabase/README.md`](supabase/README.md).
- `supabase/legacy/` — boshqa loyihadan ("Bog‘lanish" katalogi) qolgan eski fayllar. Manbora uchun **qo‘llanmaydi**.
- Asosiy atomik funksiyalar: `handle_new_user`, `purchase_content`, `admin_approve_topup`, `author_create_payout_request`, `admin_approve_payout_paid`, `admin_reject_payout`, `admin_adjust_wallet_balance`, `approve_work_revision`, `approve_chapter_revision` va boshqalar.

## 🛡️ Birinchi administratorni xavfsiz tayinlash

Foydalanuvchilar o‘zlariga o‘zlari admin maqomini bera olmaydi (triggerlar va RLS orqali bloklangan). Birinchi adminni tayinlash faqat auth foydalanuvchisining aniq UUID identifikatori orqali amalga oshiriladi:

1. Foydalanuvchi saytda (`/royxatdan-otish`) yoki Supabase Auth orqali ro‘yxatdan o‘tadi.
2. Supabase SQL Editor orqali quyidagi xavfsiz SQL buyrug‘ini bajaring (UUID ni foydalanuvchining haqiqiy `auth.users.id` qiymati bilan almashtiring):

```sql
UPDATE public.profiles
SET is_admin = true
WHERE id = '00000000-0000-0000-0000-000000000000'::uuid;
```

---

## ⚙️ Talab qilinadigan muhit o‘zgaruvchilari (Environment Variables)

`.env.local` faylida quyidagi kalitlar o‘rnatilgan bo‘lishi lozim:

```env
# Supabase Client (Public)
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Supabase Server-Side Service Role Key (Faqat server tomonida - brauzerga hech qachon chiqmasligi shart)
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key-here

# Bank kartalari shifrlash kaliti (AES-256-GCM uchun 32-baytlik kalit)
# Generatsiya qilish: openssl rand -hex 32
CARD_ENCRYPTION_KEY=your_64_hex_character_or_32_byte_secret_here

# checkout.uz kassa kaliti — faqat Vercel muhit o‘zgaruvchilarida, git'ga hech qachon qo‘shilmaydi
CHECKOUT_UZ_API_KEY=

# Qolganlari (to‘liq ro‘yxat va izohlar — .env.example): NEXT_PUBLIC_SITE_URL,
# CHECKOUT_UZ_WEBHOOK_SECRET, ADMIN_EMAILS, NEXT_PUBLIC_NOTIFICATIONS_ENABLED,
# CRON_SECRET, INDEXNOW_KEY, GOOGLE_SITE_VERIFICATION, YANDEX_SITE_VERIFICATION
```

checkout.uz kabinetida webhook manzili: `https://manbora.uz/api/payments/webhook`

---

## 🧪 Sinov va tekshiruv buyruqlari

```bash
# Testlarni ishga tushirish (Vitest)
npm run test

# TypeScript tur tekshiruvi
npm run typecheck

# ESLint tekshiruvi
npm run lint

# Ishchi build yaratish
npm run build
```
