import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BookOpenCheck,
  Bookmark,
  Clock,
  CreditCard,
  Eye,
  FileX2,
  Gift,
  Handshake,
  Heart,
  Layers,
  Lock,
  MessageCircle,
  Moon,
  NotebookPen,
  PenLine,
  Percent,
  Rocket,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserRound,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { SlideNav, Reveal } from './TaqdimotClient';

export const metadata: Metadata = {
  title: 'Manbora taqdimoti — yozuvchilar o‘z kitoblarini elektron nashr qiladigan platforma',
  description:
    'Manbora — o‘zbek yozuvchilari o‘z kitoblarini bepul elektron nashr qilib, xohlasa sotadigan, xohlasa bepul joylaydigan platforma. Avtomatik to‘lov, 70% daromad, kitoblar himoyasi.',
  alternates: { canonical: '/taqdimot' },
  openGraph: {
    title: 'Manbora — yozuvchilar uchun elektron nashr platformasi',
    description:
      'Kitobingizni bepul joylang, narxini o‘zingiz belgilang, daromadning 70% sizga. Kitob faqat platformada o‘qiladi — tarqatib yuborib bo‘lmaydi.',
    url: 'https://manbora.uz/taqdimot',
    type: 'website',
  },
};

const SLIDES = [
  { id: 'boshi', label: 'Manbora' },
  { id: 'muammo', label: 'Muammo' },
  { id: 'yechim', label: 'Yechim' },
  { id: 'yozuvchilar', label: 'Yozuvchilarga' },
  { id: 'himoya', label: 'Himoya' },
  { id: 'oquvchilar', label: 'O‘quvchilarga' },
  { id: 'gildirak', label: 'G‘ildirak' },
  { id: 'bozor', label: 'Raqamlar' },
  { id: 'model', label: 'Model' },
  { id: 'hamkorlik', label: 'Hamkorlik' },
];

function Kicker({ n, children, dark }: { n: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <div className={`flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] ${dark ? 'text-emerald-300' : 'text-emerald-700'}`}>
      <span className={`grid h-7 w-7 place-items-center rounded-full text-[11px] ${dark ? 'bg-emerald-400/15' : 'bg-emerald-100'}`}>{n}</span>
      {children}
    </div>
  );
}

function Slide({
  id,
  dark,
  className = '',
  children,
}: {
  id: string;
  dark?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      data-slide
      className={`relative flex min-h-[100svh] scroll-mt-0 items-center overflow-hidden px-5 py-24 sm:px-10 ${
        dark ? 'bg-[#07130F] text-white' : 'bg-[#FAFAF7] text-stone-900'
      } ${className}`}
    >
      <div className="relative z-10 mx-auto w-full max-w-6xl">{children}</div>
    </section>
  );
}

const CHAT: { from: 'reader' | 'writer' | 'time'; text: string }[] = [
  { from: 'reader', text: 'Assalomu alaykum, kitobingiz qancha turadi?' },
  { from: 'time', text: '2 soatdan keyin' },
  { from: 'writer', text: 'Va alaykum assalom, 30 000 so‘m. Karta raqami: 8600 …' },
  { from: 'reader', text: 'To‘ladim, chekni yubordim 🙏' },
  { from: 'time', text: 'Kechqurun' },
  { from: 'reader', text: 'Kitobni qachon yuborasiz? Hali javob yo‘q…' },
];

export default function TaqdimotPage() {
  return (
    <div className="taqdimot bg-[#07130F] font-sans">
      {/* Yuqori panel */}
      <header className="fixed inset-x-0 top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-10">
          <Link href="/" aria-label="Manbora — bosh sahifa" className="rounded-xl bg-white/90 px-3 py-1.5 shadow-sm backdrop-blur">
            <Logo />
          </Link>
          <Link
            href="/yozuvchi-bolish"
            className="hidden items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-sm font-bold text-emerald-950 shadow-lg shadow-emerald-900/20 transition hover:bg-emerald-400 sm:flex"
          >
            Kitob joylash <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>
      <SlideNav slides={SLIDES} />

      {/* 1. MANBORA NIMA */}
      <Slide id="boshi" dark>
        <div className="pointer-events-none absolute -left-40 top-10 h-[34rem] w-[34rem] rounded-full bg-emerald-500/20 blur-[120px]" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-[28rem] w-[28rem] rounded-full bg-teal-400/10 blur-[110px]" />
        <div className="grid items-center gap-14 lg:grid-cols-[1.15fr_0.85fr]">
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-1.5 text-sm font-semibold text-emerald-200">
              <Sparkles className="h-4 w-4" /> O‘zbek yozuvchilari uchun elektron nashr platformasi
            </div>
            <h1 className="mt-7 font-display text-[2.6rem] font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-6xl lg:text-7xl">
              Kitobingiz daftarda emas, <span className="text-emerald-400">o‘quvchi qo‘lida</span> bo‘lsin.
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-emerald-50/75 sm:text-xl">
              Manbora — har bir yozuvchi o‘z kitobini o‘zi elektron nashr qiladigan platforma. Joylash mutlaqo bepul.
              Xohlasangiz sotasiz, xohlasangiz bepul tarqatasiz — tanlov sizda.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <a href="#muammo" className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3.5 font-bold text-emerald-950 transition hover:bg-emerald-400">
                Taqdimotni boshlash <ArrowRight className="h-5 w-5" />
              </a>
              <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10">
                Platformani ko‘rish
              </Link>
            </div>
          </Reveal>
          <Reveal delay={150}>
            <div className="relative mx-auto w-full max-w-sm">
              <div className="absolute inset-0 -rotate-6 rounded-[2rem] bg-emerald-500/20" />
              <div className="relative rounded-[2rem] border border-white/10 bg-white/[0.06] p-6 backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-500 text-emerald-950"><PenLine className="h-6 w-6" /></div>
                  <div>
                    <p className="text-sm text-emerald-100/60">Yozuvchi kabineti</p>
                    <p className="font-bold">Yangi kitob</p>
                  </div>
                </div>
                <div className="mt-6 space-y-3 text-sm">
                  {[
                    ['Joylash narxi', '0 so‘m'],
                    ['Kitob narxi', 'O‘zingiz belgilaysiz'],
                    ['Sizning ulushingiz', '70%'],
                    ['To‘lov', 'Avtomatik, 24/7'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between rounded-xl bg-white/[0.06] px-4 py-3">
                      <span className="text-emerald-50/60">{k}</span>
                      <span className="font-bold text-white">{v}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex items-center gap-2 rounded-xl bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-200">
                  <ShieldCheck className="h-5 w-5 shrink-0" /> Kitob faqat platformada o‘qiladi
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </Slide>

      {/* 2. MUAMMO */}
      <Slide id="muammo">
        <Kicker n="01">Muammo</Kicker>
        <Reveal>
          <h2 className="mt-5 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-[-0.03em] sm:text-5xl">
            Iqtidorli yozuvchilar ko‘p. Lekin kitoblari o‘quvchiga yetib bormaydi.
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_0.9fr]">
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: NotebookPen, t: 'Daftarda qolib ketadi', d: 'Ko‘plab yozuvchilarning yillab yozgan kitoblari daftar va kompyuter papkalarida qolib ketadi — hech kim o‘qimaydi.' },
              { icon: BookOpen, t: 'Nashriyot hammaga ham nasib etmaydi', d: 'Kitobni qog‘ozda chop etish katta xarajat talab qiladi, nashriyotga kirish esa har kimga ham imkoni bo‘lavermaydi.' },
              { icon: Clock, t: 'Telegramda sotish — qiyin', d: 'Xaridor yozadi, javob kutadi, kartaga pul o‘tkazadi, chek yuboradi va yana kutadi. Ko‘pchilik yarim yo‘lda voz kechadi.' },
              { icon: UserRound, t: 'Bitta odam doim band', d: 'Har bir to‘lovni qo‘lda tekshirish, chek tasdiqlash va faylni yuborish uchun kimdir kecha-kunduz telefonda o‘tirishi kerak.' },
            ].map(({ icon: Icon, t, d }, i) => (
              <Reveal key={t} delay={i * 80}>
                <div className="h-full rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
                  <div className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-50 text-rose-600"><Icon className="h-5 w-5" /></div>
                  <h3 className="mt-4 text-lg font-bold">{t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-stone-600">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={200}>
            <div className="flex h-full flex-col gap-4">
              {/* Telegram savdosi namunasi */}
              <div className="rounded-3xl border border-stone-200 bg-[#E7EEF4] p-5 shadow-sm">
                <div className="mb-4 flex items-center gap-3 border-b border-stone-300/60 pb-3">
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-sky-500 text-white"><Send className="h-4 w-4" /></div>
                  <div className="text-sm">
                    <p className="font-bold text-stone-800">Kitob savdosi — Telegram</p>
                    <p className="text-stone-500">odatiy holat</p>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {CHAT.map((m, i) =>
                    m.from === 'time' ? (
                      <p key={i} className="text-center text-[11px] font-semibold text-stone-500">— {m.text} —</p>
                    ) : (
                      <div key={i} className={`flex ${m.from === 'reader' ? 'justify-end' : 'justify-start'}`}>
                        <p className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${m.from === 'reader' ? 'rounded-br-md bg-[#D9FDD3] text-stone-800' : 'rounded-bl-md bg-white text-stone-800'}`}>{m.text}</p>
                      </div>
                    ),
                  )}
                </div>
              </div>
              <div className="flex-1 rounded-3xl bg-rose-600 p-6 text-white shadow-lg shadow-rose-900/10">
                <div className="flex items-center gap-3">
                  <FileX2 className="h-6 w-6" />
                  <h3 className="text-lg font-bold">Eng yomoni — kitob bepul tarqalib ketadi</h3>
                </div>
                <p className="mt-3 leading-relaxed text-rose-50/90">
                  Kitobni sotib olgan bitta odam PDF faylni do‘stlariga, guruhlarga va kanallarga tarqatib yuboradi.
                  Yozuvchi esa mehnati uchun haq ololmay qoladi.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </Slide>

      {/* 3. YECHIM */}
      <Slide id="yechim" dark>
        <div className="pointer-events-none absolute right-0 top-0 h-[30rem] w-[30rem] rounded-full bg-emerald-500/15 blur-[120px]" />
        <Kicker n="02" dark>Yechim</Kicker>
        <Reveal>
          <h2 className="mt-5 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-[-0.03em] sm:text-5xl">
            Manbora: kitob joylashdan to‘lovgacha — hammasi <span className="text-emerald-400">avtomatik</span>.
          </h2>
          <p className="mt-5 max-w-2xl text-lg text-emerald-50/70">
            Yozuvchi faqat yozish bilan shug‘ullanadi. Sotish, to‘lov qabul qilish va kitobni himoya qilishni platforma o‘z zimmasiga oladi.
          </p>
        </Reveal>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {[
            { n: '1', icon: PenLine, t: 'Kitobni joylaysiz', d: 'Ro‘yxatdan o‘tib, kitobingizni bob-bob joylaysiz. Muqova, tavsif, janr — bir necha daqiqada. Mutlaqo bepul.' },
            { n: '2', icon: Gift, t: 'Narxni tanlaysiz', d: 'Kitobni pullik qilib narxini o‘zingiz belgilaysiz (7 000 — 1 000 000 so‘m) yoki bepul joylaysiz. O‘quvchi sotib olishdan oldin kitob boshidan kichik qismini bepul o‘qib ko‘radi.' },
            { n: '3', icon: Wallet, t: 'Daromad olasiz', d: 'O‘quvchi Payme, Uzcard, Humo yoki Paynet orqali to‘laydi va darhol o‘qiydi. Har bir sotuvdan 70% sizning hisobingizga tushadi.' },
          ].map(({ n, icon: Icon, t, d }, i) => (
            <Reveal key={n} delay={i * 120}>
              <div className="relative h-full rounded-3xl border border-white/10 bg-white/[0.05] p-7 backdrop-blur">
                <span className="absolute right-6 top-5 font-display text-6xl font-extrabold text-white/[0.07]">{n}</span>
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-500 text-emerald-950"><Icon className="h-6 w-6" /></div>
                <h3 className="mt-5 text-xl font-bold">{t}</h3>
                <p className="mt-2 leading-relaxed text-emerald-50/70">{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Slide>

      {/* 4. YOZUVCHILARGA IMKONIYATLAR */}
      <Slide id="yozuvchilar">
        <Kicker n="03">Yozuvchilarga imkoniyatlar</Kicker>
        <Reveal>
          <h2 className="mt-5 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-[-0.03em] sm:text-5xl">
            Yozuvchi uchun hamma narsa — bitta joyda.
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Gift, t: 'Joylash — 0 so‘m', d: 'Kitob joylash uchun hech qanday to‘lov yo‘q. Oldindan xarajat ham, xavf ham yo‘q.', hl: true },
            { icon: Layers, t: 'Sotasizmi yoki bepulmi', d: 'Kitobni sotish, bob-bob sotish yoki bepul joylash — qarorni yozuvchining o‘zi qiladi.' },
            { icon: Percent, t: '70% — yozuvchiga', d: 'Har bir sotuvdan tushgan pulning 70% yozuvchi hisobiga avtomatik o‘tadi.', hl: true },
            { icon: Zap, t: 'Avtomatik to‘lov', d: 'Chek tekshirish, karta raqami yuborish, kutish yo‘q. To‘lov 24/7 o‘zi qabul qilinadi.' },
            { icon: ShieldCheck, t: 'Kitob himoyasi', d: 'Kitob fayl sifatida berilmaydi — faqat platformada o‘qiladi. Uni tarqatib yuborib bo‘lmaydi.' },
            { icon: BarChart3, t: 'Statistika', d: 'Necha kishi o‘qidi, qaysi bobgacha yetdi, qancha sotildi — hammasini kabinetda ko‘rasiz.' },
            { icon: Users, t: 'O‘z o‘quvchilaringiz', d: 'Shaxsiy sahifa, obunachilar va izohlar. Yangi bob chiqsa, obunachilarga xabar boradi.' },
            { icon: CreditCard, t: 'Pulni yechib olish', d: 'Yig‘ilgan daromadni o‘z kartangizga yechib olasiz.' },
          ].map(({ icon: Icon, t, d, hl }, i) => (
            <Reveal key={t} delay={(i % 4) * 70}>
              <div className={`h-full rounded-3xl p-6 ${hl ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/15' : 'border border-stone-200 bg-white shadow-sm'}`}>
                <div className={`grid h-11 w-11 place-items-center rounded-2xl ${hl ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'}`}><Icon className="h-5 w-5" /></div>
                <h3 className="mt-4 text-lg font-bold">{t}</h3>
                <p className={`mt-2 text-[15px] leading-relaxed ${hl ? 'text-emerald-50/90' : 'text-stone-600'}`}>{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Slide>

      {/* 5. HIMOYA */}
      <Slide id="himoya" dark>
        <div className="pointer-events-none absolute -left-20 bottom-0 h-[28rem] w-[28rem] rounded-full bg-emerald-500/15 blur-[120px]" />
        <Kicker n="04" dark>Kitob himoyasi</Kicker>
        <Reveal>
          <h2 className="mt-5 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-[-0.03em] sm:text-5xl">
            Bir kishi sotib olib, <span className="text-emerald-400">mingtasiga tarqatib yuborolmaydi</span>.
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-3xl border border-rose-400/25 bg-rose-500/[0.07] p-7">
              <p className="text-sm font-bold uppercase tracking-widest text-rose-300">Telegramda PDF sotish</p>
              <ul className="mt-5 space-y-4">
                {[
                  'Xaridor PDF faylni oladi — fayl endi uning qo‘lida',
                  'Faylni istalgan guruh va kanalga yuborish mumkin',
                  'Bitta sotuvdan keyin kitob bepul tarqalib ketadi',
                  'Yozuvchi kim o‘qiyotganini bilmaydi',
                ].map((x) => (
                  <li key={x} className="flex gap-3 text-emerald-50/80"><FileX2 className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />{x}</li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="h-full rounded-3xl border border-emerald-400/30 bg-emerald-400/[0.08] p-7">
              <p className="text-sm font-bold uppercase tracking-widest text-emerald-300">Manbora’da</p>
              <ul className="mt-5 space-y-4">
                {[
                  { icon: Eye, t: 'Kitob fayl sifatida berilmaydi — faqat platformada o‘qiladi' },
                  { icon: Lock, t: 'Pullik boblarni faqat sotib olgan o‘quvchi ochadi' },
                  { icon: Smartphone, t: 'Bitta akkaunt — ko‘pi bilan 2 ta qurilma' },
                  { icon: ShieldCheck, t: 'Pullik matnni nusxalab olishdan himoya' },
                ].map(({ icon: Icon, t }) => (
                  <li key={t} className="flex gap-3 text-white"><Icon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />{t}</li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
        <Reveal delay={200}>
          <p className="mt-8 max-w-3xl text-lg text-emerald-50/70">
            Natijada har bir o‘quvchi kitobni o‘zi sotib oladi — yozuvchi esa har bir o‘quvchidan haqini oladi.
          </p>
        </Reveal>
      </Slide>

      {/* 6. O'QUVCHILARGA */}
      <Slide id="oquvchilar">
        <Kicker n="05">O‘quvchilarga foydasi</Kicker>
        <div className="mt-5 grid items-start gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <h2 className="font-display text-4xl font-extrabold leading-tight tracking-[-0.03em] sm:text-5xl">
              O‘quvchi uchun ham qulay: to‘ladi — darhol o‘qiydi.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-stone-600">
              Javob kutish, chek yuborish, fayl qidirish yo‘q. Sevimli yozuvchilarining kitoblari bitta joyda, telefonda ham, kompyuterda ham.
            </p>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: Zap, t: 'Kutmasdan o‘qish', d: 'To‘lov bir necha soniyada o‘tadi, kitob darhol ochiladi.' },
              { icon: BookOpenCheck, t: 'Bepul kitoblar', d: 'Ko‘plab kitoblar bepul, pullik kitobning esa boshini sotib olishdan oldin o‘qib ko‘rasiz.' },
              { icon: Moon, t: 'Qulay o‘qish', d: 'Tungi rejim, shrift o‘lchami, qatorlar oralig‘i — o‘zingizga moslaysiz.' },
              { icon: Bookmark, t: 'Qolgan joydan davom', d: 'Kutubxona, xatcho‘plar va qaydlar. Qayerda to‘xtaganingiz saqlanadi.' },
              { icon: Heart, t: 'Yozuvchini qo‘llab-quvvatlash', d: 'Har bir xarid to‘g‘ridan-to‘g‘ri yozuvchining mehnatiga haq bo‘ladi.' },
              { icon: MessageCircle, t: 'Yozuvchi bilan muloqot', d: 'Izoh qoldirish, baho berish va yangi boblardan xabardor bo‘lish.' },
            ].map(({ icon: Icon, t, d }, i) => (
              <Reveal key={t} delay={(i % 2) * 90}>
                <div className="flex h-full gap-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><Icon className="h-5 w-5" /></div>
                  <div>
                    <h3 className="font-bold">{t}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-stone-600">{d}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Slide>

      {/* 7. G'ILDIRAK MODELI */}
      <Slide id="gildirak" dark>
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[36rem] w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-[130px]" />
        <Kicker n="06" dark>O‘sish modeli</Kicker>
        <div className="mt-5 grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <h2 className="font-display text-4xl font-extrabold leading-tight tracking-[-0.03em] sm:text-5xl">
              Manbora <span className="text-emerald-400">g‘ildirak</span> kabi o‘zini o‘zi aylantiradi.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-emerald-50/70">
              Har bir yangi yozuvchi platformaga yangi o‘quvchilarni olib keladi, har bir yangi o‘quvchi esa yozuvchilarga daromad keltiradi.
              G‘ildirak har aylanganda platforma kattalashadi.
            </p>
            <ol className="mt-8 space-y-3">
              {[
                'Joylash bepul — yozuvchilar ko‘payadi',
                'Yozuvchilar ko‘paysa — kitoblar ko‘payadi va xilma-xil bo‘ladi',
                'Kitoblar ko‘paysa — o‘quvchilar ko‘payadi',
                'O‘quvchilar ko‘paysa — yozuvchilar daromadi oshadi',
                'Daromad ko‘rgan yozuvchilar yangi yozuvchilarni olib keladi',
              ].map((x, i) => (
                <li key={x} className="flex items-start gap-3 text-emerald-50/85">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-500 text-sm font-bold text-emerald-950">{i + 1}</span>
                  <span className="pt-0.5">{x}</span>
                </li>
              ))}
            </ol>
          </Reveal>
          <Reveal delay={150}>
            <Flywheel />
          </Reveal>
        </div>
      </Slide>

      {/* 8. BOZOR RAQAMLARI */}
      <Slide id="bozor">
        <Kicker n="07">Imkoniyat raqamlarda</Kicker>
        <Reveal>
          <h2 className="mt-5 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-[-0.03em] sm:text-5xl">
            O‘zbekiston raqamli kitobga tayyor.
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { v: '39 mln', t: 'aholi', d: 'O‘zbekiston aholisi — Markaziy Osiyodagi eng katta kitobxonlar auditoriyasi', s: '1' },
            { v: '9,7 mln', t: 'yoshlar (14–30 yosh)', d: 'Smartfonda o‘qishga o‘rgangan, yozishga intilayotgan avlod', s: '1' },
            { v: '33,9 mln', t: 'internet foydalanuvchisi', d: 'Aholining 89,5% internetdan foydalanadi', s: '2' },
            { v: '75,7 mln', t: 'bank kartasi', d: 'Onlayn to‘lov hamma uchun odatiy holga aylangan', s: '3' },
            { v: '3,5 mln+', t: 'mustaqil nashr qilingan kitob', d: 'Dunyoda 2025-yilda yozuvchilar o‘zlari nashr qilgan kitoblar soni (ISBN bilan), 38,7% o‘sish', s: '4' },
            { v: '$23 mlrd', t: 'elektron kitob bozori', d: 'Jahon elektron kitob bozorining 2025-yildagi taxminiy hajmi', s: '5' },
          ].map(({ v, t, d, s }, i) => (
            <Reveal key={v} delay={(i % 3) * 90}>
              <div className="h-full rounded-3xl border border-stone-200 bg-white p-7 shadow-sm">
                <p className="font-display text-5xl font-extrabold tracking-[-0.04em] text-emerald-700">{v}</p>
                <p className="mt-2 font-bold text-stone-900">{t}<sup className="ml-0.5 text-xs text-stone-400">{s}</sup></p>
                <p className="mt-2 text-[15px] leading-relaxed text-stone-600">{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-8 text-xs leading-relaxed text-stone-400">
          Manbalar: <sup>1</sup> Aholini ro‘yxatga olish dastlabki natijalari, 2026 (Sputnik O‘zbekiston); <sup>2</sup> DataReportal, Digital 2027: Uzbekistan;{' '}
          <sup>3</sup> O‘zbekiston Markaziy banki, 2026-yil 1-avgust holatiga; <sup>4</sup> Bowker ma’lumotlari (Publishers Weekly); <sup>5</sup> Growth Market Reports, Dataintelo baholari.
        </p>
      </Slide>

      {/* 9. BIZNES MODEL */}
      <Slide id="model" dark>
        <div className="pointer-events-none absolute -right-24 top-20 h-[28rem] w-[28rem] rounded-full bg-emerald-500/15 blur-[120px]" />
        <Kicker n="08" dark>Biznes model</Kicker>
        <div className="mt-5 grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 className="font-display text-4xl font-extrabold leading-tight tracking-[-0.03em] sm:text-5xl">
              Platforma faqat yozuvchi ishlaganda ishlaydi.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-emerald-50/70">
              Yozuvchidan oldindan hech qanday to‘lov olinmaydi. Manbora daromadni faqat kitob sotilganda oladi — shuning uchun yozuvchining muvaffaqiyati platformaning ham muvaffaqiyati.
            </p>
          </Reveal>
          <Reveal delay={150}>
            <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-7 backdrop-blur">
              <p className="text-sm font-semibold text-emerald-100/60">Har bir sotuvdan</p>
              <div className="mt-4 flex h-16 overflow-hidden rounded-2xl text-lg font-extrabold">
                <div className="flex w-[70%] items-center justify-center bg-emerald-500 text-emerald-950">70% yozuvchiga</div>
                <div className="flex w-[30%] items-center justify-center bg-white/15 text-white">30%</div>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Kitob joylash', '0 so‘m'],
                  ['Oylik to‘lov', 'Yo‘q'],
                  ['Narxni kim belgilaydi', 'Yozuvchi'],
                  ['Bepul kitoblar', 'Doim bepul'],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-white/[0.06] px-4 py-3">
                    <p className="text-emerald-50/55">{k}</p>
                    <p className="mt-1 font-bold text-white">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </Slide>

      {/* 10. HAMKORLIK */}
      <Slide id="hamkorlik" className="!bg-gradient-to-br from-emerald-600 to-emerald-800 text-white">
        <Kicker n="09" dark>Hamkorlik</Kicker>
        <Reveal>
          <h2 className="mt-5 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-[-0.03em] sm:text-6xl">
            Keling, o‘zbek kitobini birga raqamli qilamiz.
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            { icon: PenLine, t: 'Yozuvchilar', d: 'Kitobingizni bugunoq bepul joylang va birinchi o‘quvchilaringizni toping.' },
            { icon: Handshake, t: 'Hamkorlar', d: 'Ijodiy uyushmalar, ta’lim muassasalari, tashkilotlar — yosh yozuvchilar tanlovlari va loyihalar uchun.' },
            { icon: Rocket, t: 'Investorlar', d: 'O‘zbek tilidagi raqamli kitob bozorini birga quramiz. Taqdimot va raqamlar uchun bog‘laning.' },
          ].map(({ icon: Icon, t, d }, i) => (
            <Reveal key={t} delay={i * 100}>
              <div className="h-full rounded-3xl bg-white/10 p-7 backdrop-blur">
                <Icon className="h-7 w-7 text-emerald-200" />
                <h3 className="mt-4 text-xl font-bold">{t}</h3>
                <p className="mt-2 leading-relaxed text-emerald-50/85">{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={200}>
          <div className="mt-12 flex flex-wrap items-center gap-3">
            <Link href="/yozuvchi-bolish" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-bold text-emerald-800 transition hover:bg-emerald-50">
              Kitob joylash <ArrowRight className="h-5 w-5" />
            </Link>
            <a href="https://t.me/manbora_admin" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/40 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10">
              <Send className="h-5 w-5" /> Telegram: @manbora_admin
            </a>
            <Link href="/" className="inline-flex items-center gap-2 rounded-full px-4 py-3.5 font-semibold text-emerald-50/90 hover:text-white">
              manbora.uz
            </Link>
          </div>
        </Reveal>
      </Slide>
    </div>
  );
}

function Flywheel() {
  const nodes = [
    { icon: Gift, t: 'Bepul joylash' },
    { icon: PenLine, t: 'Ko‘proq yozuvchi' },
    { icon: BookOpen, t: 'Ko‘proq kitob' },
    { icon: Users, t: 'Ko‘proq o‘quvchi' },
    { icon: Wallet, t: 'Ko‘proq daromad' },
  ];
  const R = 42; // foizda
  return (
    <div className="relative mx-auto aspect-square w-[78%] max-w-[30rem] sm:w-full">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#34D399" />
          </marker>
        </defs>
        <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(52,211,153,.18)" strokeWidth="0.6" />
        <g className="origin-center animate-[spin_24s_linear_infinite]" style={{ transformOrigin: '50px 50px' }}>
          {[0, 72, 144, 216, 288].map((a) => {
            const s = ((a + 14) * Math.PI) / 180;
            const e = ((a + 58) * Math.PI) / 180;
            const p = (ang: number) => `${50 + R * Math.sin(ang)} ${50 - R * Math.cos(ang)}`;
            return <path key={a} d={`M ${p(s)} A ${R} ${R} 0 0 1 ${p(e)}`} fill="none" stroke="#34D399" strokeWidth="0.9" strokeLinecap="round" markerEnd="url(#arrow)" />;
          })}
        </g>
      </svg>
      <div className="absolute left-1/2 top-1/2 grid h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-emerald-500 text-center shadow-[0_0_80px_rgba(16,185,129,.45)]">
        <div>
          <BookOpen className="mx-auto h-7 w-7 text-emerald-950" />
          <p className="mt-1 font-display text-lg font-extrabold text-emerald-950 sm:text-xl">Manbora</p>
        </div>
      </div>
      {nodes.map(({ icon: Icon, t }, i) => {
        const ang = (i * 72 * Math.PI) / 180;
        const x = 50 + R * Math.sin(ang);
        const y = 50 - R * Math.cos(ang);
        return (
          <div key={t} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
            <div className="flex w-24 flex-col items-center gap-1.5 text-center sm:w-28">
              <div className="grid h-12 w-12 place-items-center rounded-2xl border border-emerald-400/40 bg-[#0B2019] text-emerald-300 shadow-lg sm:h-14 sm:w-14">
                <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <span className="rounded-full bg-[#07130F]/80 px-2 text-xs font-bold leading-tight text-white sm:text-sm">{t}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
