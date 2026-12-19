import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, Ul, type LegalSection } from '@/components/legal/LegalPage';
import { TERMS_UPDATED_LABEL } from '@/lib/legal/version';

export const metadata: Metadata = {
  title: 'Yozuvchilar uchun qoidalar',
  description: 'Manbora’da kitob joylash qoidalari: mualliflik huquqi, taqiqlangan mazmun, narx, 70% daromad, pul yechish va moderatsiya.',
  alternates: { canonical: '/yozuvchilar-qoidalari' },
};

const sections: LegalSection[] = [
  {
    id: 'kim',
    title: 'Kim yozuvchi bo‘la oladi',
    body: (
      <Ul>
        <li>Manbora’da kitob joylash bepul. Buning uchun «Yozuvchi bo‘lish» sahifasida ariza to‘ldirasiz.</li>
        <li>Arizani admin odatda 1–2 kun ichida ko‘rib chiqadi. Tasdiqlangach, studiyada kitob joylay olasiz.</li>
        <li>Arizadagi ma’lumotlar (ism-familiya, telefon, hudud) haqiqiy bo‘lishi kerak: ular daromadni to‘lash va siz bilan bog‘lanish uchun kerak.</li>
        <li>Manbora arizani sababini ko‘rsatgan holda rad etishi mumkin.</li>
        <li>Yozuvchilarga <Link href="/foydalanish-shartlari" className="font-semibold text-emerald-800 underline">Foydalanish shartlari</Link> ham to‘liq amal qiladi.</li>
      </Ul>
    ),
  },
  {
    id: 'huquq',
    title: 'Mualliflik huquqi',
    body: (
      <>
        <Ul>
          <li>Siz faqat o‘zingiz yozgan yoki nashr qilishga yozma ruxsatingiz bor kitoblarni joylay olasiz.</li>
          <li>Boshqa muallifning kitobini, uning tarjimasini yoki katta qismini ruxsatsiz joylash (plagiat) qat’iyan taqiqlanadi.</li>
          <li>Muqova rasmi ham sizga tegishli bo‘lishi yoki undan foydalanishga huquqingiz bo‘lishi kerak.</li>
          <li>Kitobga bo‘lgan mualliflik huquqi to‘liq sizda qoladi. Manbora uni o‘ziniki qilib olmaydi.</li>
        </Ul>
        <p>
          Kitob joylash orqali siz Manboraga kitobni saytda saqlash, o‘quvchilarga ko‘rsatish va sotish, shuningdek muqova, nom va qisqa
          parchalarni platformani reklama qilishda ishlatish uchun eksklyuziv bo‘lmagan huquq berasiz. Eksklyuziv emas — demak, kitobingizni
          boshqa joyda ham bemalol nashr qila olasiz.
        </p>
      </>
    ),
  },
  {
    id: 'mazmun',
    title: 'Taqiqlangan mazmun',
    body: (
      <>
        <p>Quyidagi mazmundagi kitoblar platformaga qabul qilinmaydi:</p>
        <Ul>
          <li>O‘zbekiston Respublikasi qonunchiligiga zid materiallar: ekstremizm, terrorizm, millatlararo va diniy adovatni qo‘zg‘atish;</li>
          <li>pornografiya va voyaga yetmaganlarga oid har qanday nomaqbul mazmun;</li>
          <li>zo‘ravonlik, giyohvandlik yoki o‘z joniga qasd qilishni targ‘ib qilish;</li>
          <li>real shaxslarni haqorat qilish, tuhmat yoki ularning shaxsiy ma’lumotlarini oshkor qilish;</li>
          <li>reklama, spam, boshqa saytlarga yo‘naltiruvchi havolalar yoki to‘lovni platformadan tashqarida so‘rash;</li>
          <li>mazmunsiz, bir xil takrorlanuvchi yoki faqat hajm uchun yozilgan matnlar.</li>
        </Ul>
      </>
    ),
  },
  {
    id: 'sifat',
    title: 'Kitob sifati',
    body: (
      <Ul>
        <li>Kitob boblarga to‘g‘ri bo‘lingan, har bir bob o‘z sarlavhasi bilan bo‘lishi kerak.</li>
        <li>Matn o‘zbek tilining amaldagi imlo qoidalariga iloji boricha mos bo‘lsin. Lotin yozuvida o‘ va g‘ harflari to‘g‘ri yozilishi tavsiya etiladi.</li>
        <li>Kitob nomi, tavsifi, janri va muqovasi mazmunga mos bo‘lishi kerak. O‘quvchini aldaydigan tavsif taqiqlanadi.</li>
        <li>Har bir kitob va bob e’lon qilinishidan oldin moderatsiyadan o‘tadi. Moderator kamchilik topsa, sababini yozib qaytaradi.</li>
      </Ul>
    ),
  },
  {
    id: 'narx',
    title: 'Narx va bepul kitoblar',
    body: (
      <Ul>
        <li>Kitobni bepul yoki pullik qilishni o‘zingiz tanlaysiz.</li>
        <li>Pullik kitob narxi 7 000 so‘mdan 1 000 000 so‘mgacha bo‘lishi mumkin.</li>
        <li>Bitta yozuvchi ko‘pi bilan 3 ta bepul kitob joylay oladi. Keyingi kitoblar pullik bo‘lishi shart.</li>
        <li>Pullik kitobning boshidan taxminan 5% qismi o‘quvchilarga bepul namuna sifatida avtomatik ochiq bo‘ladi. Bu sotuvni oshirish uchun kerak.</li>
        <li>Narxni istalgan vaqtda o‘zgartirishingiz mumkin. Kitobni avval sotib olganlar uchun narx o‘zgarishi hech narsani o‘zgartirmaydi.</li>
      </Ul>
    ),
  },
  {
    id: 'daromad',
    title: 'Daromad va pul yechish',
    body: (
      <>
        <Ul>
          <li>Har bir sotuvdan <b>70%</b> sizga, 30% platformaga tegishli. Sizning ulushingiz sotuv bo‘lishi bilan hamyoningizga avtomatik yoziladi.</li>
          <li>Hamyoningizda 200 000 so‘m va undan ko‘p pul yig‘ilganda studiyadagi «Hamyon» bo‘limidan kartaga yechish so‘rovini yuborasiz.</li>
          <li>Pul so‘rov tasdiqlangandan keyin 1–5 ish kuni ichida kartangizga o‘tkaziladi.</li>
          <li>Pul faqat yozuvchining o‘z nomidagi kartaga o‘tkaziladi. Karta ma’lumotlari noto‘g‘ri bo‘lsa, so‘rov qaytariladi.</li>
          <li>Daromadingizdan qonunchilikda belgilangan soliqlarni to‘lash uchun o‘zingiz javob berasiz.</li>
          <li>Har kuni qaysi kitobingiz nechta sotilgani, nechta odam o‘qigani va qancha daromad tushgani studiyadagi «Statistika» bo‘limida ko‘rinadi.</li>
        </Ul>
      </>
    ),
  },
  {
    id: 'tahrir',
    title: 'Kitobni tahrirlash, arxivlash va o‘chirish',
    body: (
      <Ul>
        <li>E’lon qilingan kitobga yangi bob qo‘shishingiz va matnni tahrirlashingiz mumkin. O‘zgarishlar qayta moderatsiyadan o‘tadi.</li>
        <li>Hech kim sotib olmagan kitobni butunlay o‘chira olasiz.</li>
        <li>Kamida bir marta sotilgan kitobni o‘chirib bo‘lmaydi, faqat arxivlash mumkin. Arxivdagi kitob katalogdan yo‘qoladi va sotilmaydi, ammo uni sotib olganlar o‘qishda davom etadi.</li>
      </Ul>
    ),
  },
  {
    id: 'buzish',
    title: 'Qoidabuzarlik oqibatlari',
    body: (
      <>
        <Ul>
          <li>Birinchi marta yengil qoidabuzarlikda — ogohlantirish va kitobni tuzatish uchun qaytarish.</li>
          <li>Takroriy yoki jiddiy qoidabuzarlikda — kitobni yashirish, yozuvchi akkauntini vaqtincha yoki butunlay bloklash.</li>
          <li>
            Plagiat yoki o‘zganing kitobini sotish aniqlansa, kitob olib tashlanadi, xaridorlarga pul qaytariladi va bu summa yozuvchi hamyonidan
            ushlab qolinadi. Haqiqiy muallif so‘rasa, uning ma’lumotlari unga taqdim etiladi.
          </li>
        </Ul>
        <p>Qaror bilan rozi bo‘lmasangiz, Yordam markazi orqali e’tiroz yuborishingiz mumkin — u qayta ko‘rib chiqiladi.</p>
      </>
    ),
  },
  {
    id: 'himoya',
    title: 'Kitobingiz qanday himoyalanadi',
    body: (
      <Ul>
        <li>Pullik kitob matni server tomonda yopiq turadi: sotib olmagan odam brauzer orqali ham uni ocha olmaydi.</li>
        <li>Pullik matnni nusxalash va sudrab ko‘chirish bloklangan.</li>
        <li>Har bir o‘quvchi ekranida uning username va qisqa ID raqami xira belgi bo‘lib turadi — matn skrinshot qilib tarqatilsa, kimdan chiqqani aniqlanadi.</li>
        <li>Kitobingiz boshqa joyda ruxsatsiz tarqalayotganini ko‘rsangiz, bizga xabar bering — chora ko‘ramiz.</li>
      </Ul>
    ),
  },
];

export default function WriterRulesPage() {
  return (
    <LegalPage
      title="Yozuvchilar uchun qoidalar"
      updated={TERMS_UPDATED_LABEL}
      current="/yozuvchilar-qoidalari"
      intro={
        <p>
          Manbora — yozuvchilar o‘z kitoblarini bepul joylab, sotuvdan 70% daromad oladigan platforma. Quyidagi qoidalar o‘quvchilar ishonchini
          va har bir yozuvchining mehnatini himoya qilish uchun kerak.
        </p>
      }
      sections={sections}
    />
  );
}
