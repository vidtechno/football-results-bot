import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, Ul, type LegalSection } from '@/components/legal/LegalPage';
import { TERMS_UPDATED_LABEL } from '@/lib/legal/version';

export const metadata: Metadata = {
  title: 'Foydalanish shartlari',
  description: 'Manbora platformasidan foydalanish shartlari: akkaunt, balans va to‘lovlar, kitob sotib olish, qaytarish, taqiqlar va javobgarlik.',
  alternates: { canonical: '/foydalanish-shartlari' },
};

const sections: LegalSection[] = [
  {
    id: 'umumiy',
    title: 'Umumiy qoidalar',
    body: (
      <>
        <p>
          Manbora (manbora.uz) — o‘zbek tilidagi kitoblarni onlayn o‘qish va yozuvchilarga o‘z kitoblarini chiqarib sotish imkonini beradigan
          platforma. Ushbu shartlar Manbora bilan saytdan foydalanuvchi har bir shaxs (kitobxon va yozuvchi) o‘rtasidagi munosabatlarni
          belgilaydi.
        </p>
        <p>
          Ushbu hujjat O‘zbekiston Respublikasi Fuqarolik kodeksiga muvofiq ommaviy oferta hisoblanadi. Ro‘yxatdan o‘tishda «Roziman»
          belgisini qo‘yishingiz, hisobingizni to‘ldirishingiz yoki saytdan foydalanishni davom ettirishingiz ushbu shartlarni to‘liq
          qabul qilganingizni bildiradi.
        </p>
        <p>
          Shartlarga rozi bo‘lmasangiz, iltimos, saytdan foydalanmang. Yozuvchilar uchun qo‘shimcha ravishda{' '}
          <Link href="/yozuvchilar-qoidalari" className="font-semibold text-emerald-800 underline">Yozuvchilar uchun qoidalar</Link> amal qiladi,
          shaxsiy ma’lumotlar esa <Link href="/maxfiylik" className="font-semibold text-emerald-800 underline">Maxfiylik siyosati</Link> asosida
          qayta ishlanadi.
        </p>
      </>
    ),
  },
  {
    id: 'atamalar',
    title: 'Atamalar',
    body: (
      <Ul>
        <li><b>Platforma</b> — manbora.uz sayti va uning barcha sahifalari.</li>
        <li><b>Foydalanuvchi</b> — saytda ro‘yxatdan o‘tgan yoki undan foydalanayotgan har qanday shaxs.</li>
        <li><b>Kitobxon</b> — kitoblarni o‘qiydigan va sotib oladigan foydalanuvchi.</li>
        <li><b>Yozuvchi</b> — arizasi admin tomonidan tasdiqlangan va platformada o‘z kitoblarini joylaydigan foydalanuvchi.</li>
        <li><b>Kitob</b> — yozuvchi joylagan matn: roman, qissa, hikoyalar to‘plami, she’rlar va boshqalar.</li>
        <li><b>Balans</b> — foydalanuvchining platformadagi ichki hisobi, kitob sotib olish uchun ishlatiladi.</li>
      </Ul>
    ),
  },
  {
    id: 'akkaunt',
    title: 'Akkaunt',
    body: (
      <>
        <Ul>
          <li>Ro‘yxatdan o‘tish uchun username, ism va parol kifoya. Ma’lumotlaringiz to‘g‘ri bo‘lishi kerak.</li>
          <li>16 yoshga to‘lmagan foydalanuvchilar saytdan ota-onasi yoki vasiysining roziligi bilan foydalanadi. To‘lovlarni ham ular nazorat qiladi.</li>
          <li>Bitta akkaunt bitta shaxsga tegishli. Akkauntni boshqa odamga berish, sotish yoki birgalikda ishlatish taqiqlanadi.</li>
          <li>Bitta akkauntdan bir vaqtda ko‘pi bilan 2 ta qurilmada foydalanish mumkin. Uchinchi qurilmadan kirish uchun avval eski qurilmalardan birini chiqarish kerak (30 kunda ko‘pi bilan 3 marta). Ishlatilmagan qurilma 14 kundan keyin o‘zi chiqib ketadi.</li>
          <li>Parolingiz xavfsizligi uchun o‘zingiz javob berasiz. Parolni hech kimga aytmang: Manbora xodimlari hech qachon parolingizni so‘ramaydi.</li>
          <li>Akkauntingizdan begona odam foydalanayotganini sezsangiz, darhol parolni almashtiring va adminga xabar bering.</li>
        </Ul>
      </>
    ),
  },
  {
    id: 'balans',
    title: 'Balans va to‘lovlar',
    body: (
      <>
        <Ul>
          <li>Balans checkout.uz to‘lov xizmati orqali Payme, Paynet yoki Uzcard/Humo kartalari bilan to‘ldiriladi. Bir martada 5 000 so‘mdan 1 000 000 so‘mgacha.</li>
          <li>Karta ma’lumotlarini to‘lov xizmati qayta ishlaydi. Manbora karta raqamingiz va uning maxfiy kodlarini ko‘rmaydi va saqlamaydi.</li>
          <li>Balans faqat platformadagi kitoblarni sotib olish uchun ishlatiladi. U bank hisobi emas: unga foiz qo‘shilmaydi, uni boshqa foydalanuvchiga o‘tkazib bo‘lmaydi.</li>
          <li>Balansdagi ishlatilmagan pul naqd pulga yoki kartaga qaytarilmaydi. Istisno — texnik xato tufayli ortiqcha yoki ikki marta yechilgan summa: bunday holda pul tekshiruvdan so‘ng qaytariladi.</li>
          <li>Kitob narxi so‘mda ko‘rsatiladi va sotib olish paytidagi narx amal qiladi. Narxni yozuvchi belgilaydi.</li>
        </Ul>
      </>
    ),
  },
  {
    id: 'xarid',
    title: 'Kitob sotib olish va o‘qish',
    body: (
      <>
        <Ul>
          <li>Pullik kitobning boshidan taxminan 5% qismini sotib olmasdan bepul o‘qib ko‘rish mumkin. Qolgan qismi sotib olingandan keyin ochiladi.</li>
          <li>Sotib olingan kitob «Kutubxonam» bo‘limida doim turadi. Yozuvchi kitobni keyinchalik arxivlasa ham, uni sotib olganlar o‘qishda davom etadi.</li>
          <li>
            Kitobni sotib olish — uni shaxsiy o‘qish uchun foydalanish huquqini olish demakdir. Kitobga bo‘lgan mualliflik huquqi yozuvchida qoladi
            va sizga o‘tmaydi.
          </li>
          <li>Kitoblar faqat Manbora sayti orqali o‘qiladi. Yuklab olinadigan fayl berilmaydi.</li>
        </Ul>
      </>
    ),
  },
  {
    id: 'qaytarish',
    title: 'Pulni qaytarish',
    body: (
      <>
        <p>
          Kitob raqamli mahsulot bo‘lgani va sotib olingan zahoti to‘liq ochilgani uchun, sotib olingan kitob uchun pul odatda qaytarilmaydi.
          Shu sababli sotib olishdan oldin bepul namunani o‘qib ko‘rishingizni tavsiya qilamiz.
        </p>
        <p>Quyidagi hollarda pul balansingizga qaytariladi:</p>
        <Ul>
          <li>bitta kitob uchun pul texnik xato tufayli ikki marta yechilgan bo‘lsa;</li>
          <li>kitob ochilmasa yoki matni jiddiy buzilgan bo‘lsa va biz buni tuzata olmasak;</li>
          <li>kitob tavsifi, nomi yoki bob soni haqiqiy mazmunga umuman mos kelmasa;</li>
          <li>kitob boshqa muallifdan ko‘chirilgani (plagiat) aniqlanib, platformadan olib tashlansa.</li>
        </Ul>
        <p>Murojaatni sotib olingan kundan boshlab 14 kun ichida Yordam markazi orqali yuboring. Har bir murojaat alohida ko‘rib chiqiladi.</p>
      </>
    ),
  },
  {
    id: 'taqiqlar',
    title: 'Taqiqlangan harakatlar',
    body: (
      <>
        <p>Platformada quyidagilar qat’iyan taqiqlanadi:</p>
        <Ul>
          <li>pullik kitob matnini nusxalash, suratga (skrinshot) olish yoki yozib olib boshqalarga tarqatish, internetga joylash yoki sotish;</li>
          <li>himoyani chetlab o‘tishga urinish: brauzer konsoli, kengaytmalar, dasturlar yoki botlar orqali matnni ko‘chirib olish;</li>
          <li>saytdan avtomatik dasturlar yordamida ma’lumot yig‘ish (skreyping) yoki saytga ataylab ortiqcha yuklama berish;</li>
          <li>boshqa foydalanuvchi akkauntiga ruxsatsiz kirish yoki kirishga urinish;</li>
          <li>sharhlarda haqorat, tahdid, reklama, spam yoki boshqa odamning shaxsiy ma’lumotlarini joylash;</li>
          <li>O‘zbekiston Respublikasi qonunchiligiga zid har qanday harakat.</li>
        </Ul>
        <p>
          Pullik kitoblar matni ustiga o‘quvchining username va qisqa identifikatori xira belgi (watermark) sifatida tushiriladi. Agar
          kitob matni tarqalib ketsa, shu belgi orqali u qaysi akkauntdan chiqqani aniqlanadi.
        </p>
        <p>
          Qoidabuzarlik aniqlansa, Manbora ogohlantirishsiz akkauntni bloklashi, balansdan foydalanishni to‘xtatishi va zarar ko‘rgan
          yozuvchiga ma’lumotlarni taqdim etishi mumkin. Mualliflik huquqini buzish O‘zbekiston Respublikasi qonunchiligiga muvofiq javobgarlikka
          sabab bo‘ladi.
        </p>
      </>
    ),
  },
  {
    id: 'kontent',
    title: 'Sharhlar, baholar va qaydlar',
    body: (
      <Ul>
        <li>Kitobga qoldirgan sharhingiz va bahongiz boshqa foydalanuvchilarga ko‘rinadi. Ular halol va hurmat doirasida bo‘lishi kerak.</li>
        <li>Matnda belgilagan iqtiboslaringiz, qaydlaringiz va xatcho‘plaringiz shaxsiy: ularni faqat siz ko‘rasiz.</li>
        <li>Iqtibos kartochkasini ijtimoiy tarmoqlarda ulashish mumkin. Ammo kitobning katta qismini iqtibos qilib tarqatish taqiqlanadi.</li>
        <li>Qoidaga zid sharhlarni Manbora ogohlantirishsiz yashirishi yoki o‘chirishi mumkin.</li>
      </Ul>
    ),
  },
  {
    id: 'mulk',
    title: 'Intellektual mulk',
    body: (
      <>
        <p>
          Platformadagi kitoblar ularning mualliflariga tegishli va O‘zbekiston Respublikasining «Mualliflik huquqi va turdosh huquqlar
          to‘g‘risida»gi qonuni bilan himoyalangan. Sayt dizayni, logotipi, nomi va dasturiy ta’minoti Manboraga tegishli.
        </p>
        <p>
          Agar platformada sizning kitobingiz ruxsatingizsiz joylanganini aniqlasangiz, Yordam markazi orqali murojaat qiling: kitob havolasini
          va mualliflik huquqingizni tasdiqlovchi ma’lumotni yuboring. Murojaat tasdiqlansa, kitob platformadan olib tashlanadi.
        </p>
      </>
    ),
  },
  {
    id: 'javobgarlik',
    title: 'Javobgarlik',
    body: (
      <Ul>
        <li>Manbora saytning uzluksiz ishlashi uchun harakat qiladi, lekin texnik ishlar, internet uzilishi yoki boshqa sabablarga ko‘ra qisqa tanaffuslar bo‘lishi mumkin.</li>
        <li>Kitoblar mazmuni va undagi fikrlar uchun ularning mualliflari javob beradi. Manbora kitoblarni joylashdan oldin qoidalarga mosligini tekshiradi.</li>
        <li>Foydalanuvchi o‘z parolini boshqalarga bergani yoki ehtiyotsizligi tufayli yetgan zarar uchun Manbora javob bermaydi.</li>
        <li>Manboraning javobgarligi har qanday holatda ham foydalanuvchi muammo bo‘yicha to‘lagan summadan oshmaydi.</li>
      </Ul>
    ),
  },
  {
    id: 'bloklash',
    title: 'Akkauntni to‘xtatish va o‘chirish',
    body: (
      <Ul>
        <li>Ushbu shartlar buzilsa, Manbora akkauntni vaqtincha yoki butunlay bloklashi mumkin.</li>
        <li>Akkauntingizni o‘chirishni xohlasangiz, Yordam markazi orqali murojaat qiling. O‘chirilgan akkaunt, unga tegishli kutubxona va balans tiklanmaydi.</li>
        <li>Qonun talab qiladigan to‘lov yozuvlari akkaunt o‘chirilgandan keyin ham belgilangan muddat davomida saqlanadi.</li>
      </Ul>
    ),
  },
  {
    id: 'ozgarishlar',
    title: 'Shartlarning o‘zgarishi',
    body: (
      <p>
        Manbora ushbu shartlarni o‘zgartirishi mumkin. Muhim o‘zgarishlar kuchga kirishidan kamida 7 kun oldin saytda yoki bildirishnoma
        orqali e’lon qilinadi. O‘zgarishdan keyin saytdan foydalanishni davom ettirish yangi shartlarga rozilik hisoblanadi.
      </p>
    ),
  },
  {
    id: 'nizolar',
    title: 'Nizolarni hal qilish',
    body: (
      <p>
        Har qanday nizo avvalo muzokara yo‘li bilan hal qilinadi: Yordam markaziga murojaat qiling, biz 3 ish kuni ichida javob beramiz.
        Kelishuvga erishilmasa, nizo O‘zbekiston Respublikasi qonunchiligiga muvofiq sud tartibida ko‘rib chiqiladi.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Foydalanish shartlari"
      updated={TERMS_UPDATED_LABEL}
      current="/foydalanish-shartlari"
      intro={
        <p>
          Bu sahifada Manbora’dan qanday foydalanish mumkinligi, to‘lovlar qanday ishlashi va nimalar taqiqlangani oddiy tilda yozilgan.
          Ro‘yxatdan o‘tishdan oldin o‘qib chiqing.
        </p>
      }
      sections={sections}
    />
  );
}
