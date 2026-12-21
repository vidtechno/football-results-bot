import type { Metadata } from 'next';
import { LegalPage, Ul, type LegalSection } from '@/components/legal/LegalPage';
import { TERMS_UPDATED_LABEL } from '@/lib/legal/version';

export const metadata: Metadata = {
  title: 'Maxfiylik siyosati',
  description: 'Manbora qaysi shaxsiy ma’lumotlarni yig‘adi, ulardan nima uchun foydalanadi, kimga beradi va ularni qanday himoya qiladi.',
  alternates: { canonical: '/maxfiylik' },
};

const sections: LegalSection[] = [
  {
    id: 'kirish',
    title: 'Bu hujjat nima haqida',
    body: (
      <p>
        Ushbu siyosat Manbora (manbora.uz) foydalanuvchilarning shaxsiy ma’lumotlarini qanday yig‘ishi, saqlashi va ishlatishini tushuntiradi.
        Ma’lumotlar O‘zbekiston Respublikasining «Shaxsga doir ma’lumotlar to‘g‘risida»gi qonuniga muvofiq qayta ishlanadi. Ro‘yxatdan
        o‘tish orqali siz ma’lumotlaringiz shu siyosatda yozilgan tartibda qayta ishlanishiga rozilik bildirasiz.
      </p>
    ),
  },
  {
    id: 'yigiladigan',
    title: 'Qanday ma’lumotlar yig‘iladi',
    body: (
      <>
        <p><b>Barcha foydalanuvchilardan:</b></p>
        <Ul>
          <li>username, ism va (xohlasangiz) profil rasmi;</li>
          <li>parol — u shifrlangan holda saqlanadi, uni hech kim, jumladan Manbora xodimlari ham ko‘ra olmaydi;</li>
          <li>balans to‘ldirishlar va xaridlar tarixi: summa, sana, qaysi kitob;</li>
          <li>o‘qish faoliyati: qaysi kitobni qayergacha o‘qiganingiz, xatcho‘plar, iqtiboslar, qaydlar, sharhlar va baholar;</li>
          <li>texnik ma’lumotlar: qurilma turi va brauzer nomi (masalan, «iPhone · Safari»), kirish vaqti, saytga qaysi saytdan kelganingiz.</li>
        </Ul>
        <p><b>Yozuvchilardan qo‘shimcha ravishda:</b></p>
        <Ul>
          <li>ism-familiya, taxallus, yashash hududi, telefon raqami, Telegram username, o‘zingiz haqingizdagi matn;</li>
          <li>pul yechish uchun karta ma’lumotlari va karta egasining ismi.</li>
        </Ul>
        <p>
          <b>Biz yig‘maydigan ma’lumotlar:</b> to‘lov kartangiz raqami va maxfiy kodlari (ularni to‘lov xizmati qayta ishlaydi), pasport
          ma’lumotlari, joylashuvingiz (GPS).
        </p>
      </>
    ),
  },
  {
    id: 'maqsad',
    title: 'Ma’lumotlar nima uchun kerak',
    body: (
      <Ul>
        <li>akkauntingizni yaratish va unga xavfsiz kirishni ta’minlash (jumladan, 2 ta qurilma cheklovi);</li>
        <li>sotib olingan kitoblarni ochish va o‘qishni boshqa qurilmada o‘sha joydan davom ettirish;</li>
        <li>to‘lovlarni hisobga olish, yozuvchilarga daromadni hisoblash va to‘lash;</li>
        <li>pullik kitoblarni noqonuniy tarqatishdan himoya qilish (matn ustidagi xira belgi orqali);</li>
        <li>yangi boblar va javoblar haqida bildirishnoma yuborish;</li>
        <li>Yordam markazidagi murojaatlarga javob berish;</li>
        <li>saytni yaxshilash uchun umumlashgan statistika yuritish.</li>
      </Ul>
    ),
  },
  {
    id: 'kimga',
    title: 'Ma’lumotlar kimga beriladi',
    body: (
      <>
        <p>Manbora shaxsiy ma’lumotlaringizni hech kimga sotmaydi va reklama uchun bermaydi. Ma’lumotlar faqat quyidagi hollarda uzatiladi:</p>
        <Ul>
          <li>
            <b>Xizmat ko‘rsatuvchi hamkorlarga</b> — sayt ishlashi uchun zarur bo‘lgan hajmda: ma’lumotlar bazasi (Supabase), sayt joylashgan
            server (Vercel), to‘lov xizmati (checkout.uz), zaxira nusxalar saqlanadigan bulutli xotira (Google Drive) va saytga tashriflar statistikasi
            xizmati (Google Analytics).
          </li>
          <li>
            <b>Yozuvchilarga</b> — faqat umumlashgan statistika: kitobini nechta odam o‘qigani va sotib olgani. Yozuvchi o‘quvchilarning ismi
            yoki username’ini ko‘rmaydi. Istisno — kitob matni tarqatilgan holat (qarang: «Foydalanish shartlari»).
          </li>
          <li>
            <b>Davlat organlariga</b> — faqat O‘zbekiston Respublikasi qonunchiligida belgilangan tartibda, rasmiy so‘rov asosida.
          </li>
        </Ul>
        <p>Profilingizdagi ism, username, rasm, sharhlaringiz va baholaringiz boshqa foydalanuvchilarga ko‘rinadi. Yozuvchilarning telefon raqami va karta ma’lumotlari ochiq ko‘rsatilmaydi — ularni faqat admin ko‘radi.</p>
      </>
    ),
  },
  {
    id: 'cookie',
    title: 'Cookie va brauzer xotirasi',
    body: (
      <p>
        Sayt akkauntingizga kirgan holatda qolishingiz va o‘qish sozlamalaringiz (shrift o‘lchami, tungi rejim) saqlanishi uchun brauzeringiz
        xotirasidan (cookie va localStorage) foydalanadi. Saytga tashriflarni umumiy hisoblash (nechta odam kirgani, qaysi sahifalar
        ko‘p ochilgani, qaysi qurilma va shahardan kirilgani) uchun Google Analytics cookie’laridan foydalanamiz — u sizning ismingiz,
        username’ingiz yoki o‘qigan matningizni olmaydi, IP manzil esa qisqartirilgan holda yuboriladi. Biz reklama cookie’laridan
        foydalanmaymiz. Brauzer xotirasini tozalasangiz, akkauntdan chiqib ketasiz.
      </p>
    ),
  },
  {
    id: 'saqlash',
    title: 'Saqlash muddati va xavfsizlik',
    body: (
      <Ul>
        <li>Ma’lumotlar akkauntingiz faol bo‘lgan davr davomida saqlanadi.</li>
        <li>Akkaunt o‘chirilganda shaxsiy ma’lumotlar o‘chiriladi. Qonun talab qiladigan to‘lov yozuvlari belgilangan muddat davomida saqlanib qoladi.</li>
        <li>Ma’lumotlar himoyalangan (HTTPS) ulanish orqali uzatiladi, bazaga kirish huquqi cheklangan, har kuni zaxira nusxa olinadi.</li>
        <li>Shunga qaramay, internetda hech bir tizim 100% himoyalangan emas. Ma’lumotlar sizib chiqsa, biz zarar ko‘rgan foydalanuvchilarni xabardor qilamiz.</li>
      </Ul>
    ),
  },
  {
    id: 'huquqlar',
    title: 'Sizning huquqlaringiz',
    body: (
      <>
        <p>Siz istalgan vaqtda:</p>
        <Ul>
          <li>o‘zingiz haqingizda qanday ma’lumot saqlanayotganini so‘rashingiz;</li>
          <li>noto‘g‘ri ma’lumotni tuzatishingiz (ko‘pini «Sozlamalar»da o‘zingiz o‘zgartira olasiz);</li>
          <li>akkauntingiz va ma’lumotlaringizni o‘chirishni talab qilishingiz;</li>
          <li>ma’lumotlarni qayta ishlashga bergan roziligingizni qaytarib olishingiz mumkin — bunda akkauntdan foydalanish to‘xtatiladi.</li>
        </Ul>
        <p>Buning uchun Yordam markazi orqali murojaat qiling. Biz 10 kun ichida javob beramiz.</p>
      </>
    ),
  },
  {
    id: 'bolalar',
    title: 'Bolalar',
    body: (
      <p>
        16 yoshga to‘lmagan bolalar saytdan ota-onasi yoki vasiysining roziligi bilan foydalanadi. Agar bolangiz roziligingizsiz ro‘yxatdan
        o‘tgan bo‘lsa, bizga yozing — akkauntni o‘chiramiz.
      </p>
    ),
  },
  {
    id: 'ozgarish',
    title: 'Siyosatning o‘zgarishi',
    body: (
      <p>
        Ushbu siyosat o‘zgarsa, yangi tahrir shu sahifada e’lon qilinadi va yuqoridagi «Oxirgi yangilanish» sanasi o‘zgaradi. Muhim
        o‘zgarishlar haqida bildirishnoma orqali ham xabar beramiz.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Maxfiylik siyosati"
      updated={TERMS_UPDATED_LABEL}
      current="/maxfiylik"
      intro={<p>Qisqasi: biz faqat sayt ishlashi uchun kerakli ma’lumotlarni yig‘amiz, ularni hech kimga sotmaymiz va himoya qilamiz.</p>}
      sections={sections}
    />
  );
}
