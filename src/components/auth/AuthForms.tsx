'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { Eye, EyeOff, BookOpen, PenTool, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Alert, Field, Spinner } from '@/components/ui/kit';
import { WriterApplicationFields, EMPTY_WRITER_FORM, type WriterForm } from '@/components/auth/WriterApplicationFields';
import { normalizeUsername, validateUsername } from '@/lib/config/platform';

type LimitDevice = { id: string; label: string; lastActiveAt: string };

function formatDeviceTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const diff = Math.max(0, Date.now() - d.getTime());
  const min = Math.round(diff / 60000);
  if (min < 2) return 'hozir';
  if (min < 60) return `${min} daqiqa oldin`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} soat oldin`;
  return `${Math.round(h / 24)} kun oldin`;
}

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.error || 'Xatolik yuz berdi');
  return json;
}

async function applySession(session: { access_token: string; refresh_token: string }) {
  await supabase.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token });
}

function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        className="input pr-11"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-stone-400 hover:text-stone-700"
        aria-label={show ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
  wide,
  tab,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  wide?: boolean;
  tab?: 'login' | 'register';
}) {
  return (
    <div className={clsx('mx-auto my-6 w-full px-1 sm:my-12', wide ? 'max-w-2xl' : 'max-w-md')}>
      <div className="mb-6 text-center">
        <Link href="/" className="font-display text-3xl font-bold italic tracking-tight text-stone-900">
          Manbora
        </Link>
        <h1 className="mt-4 font-display text-2xl font-bold text-stone-900">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-stone-600">{subtitle}</p>}
      </div>
      <div className="card overflow-hidden">
        {tab && (
          <nav aria-label="Kirish yoki ro‘yxatdan o‘tish" className="grid grid-cols-2 border-b border-stone-200 text-center text-[15px] font-semibold">
            {([
              { v: 'login', href: '/kirish', label: 'Kirish' },
              { v: 'register', href: '/royxatdan-otish', label: 'Ro‘yxatdan o‘tish' },
            ] as const).map((t) => (
              <Link
                key={t.v}
                href={t.href}
                aria-current={tab === t.v ? 'page' : undefined}
                className={clsx(
                  'relative py-3.5 transition-colors',
                  tab === t.v
                    ? 'text-stone-900 after:absolute after:inset-x-6 after:bottom-0 after:h-[3px] after:rounded-full after:bg-emerald-600'
                    : 'bg-stone-50 text-stone-500 hover:bg-stone-100 hover:text-stone-800',
                )}
              >
                {t.label}
              </Link>
            ))}
          </nav>
        )}
        <div className="card-pad">{children}</div>
      </div>
    </div>
  );
}

export function LoginForm({ redirectTo, notice }: { redirectTo: string; notice?: string }) {
  const router = useRouter();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  const [deviceLimit, setDeviceLimit] = useState<{ message: string; devices: LimitDevice[]; canReplace: boolean } | null>(null);

  async function doLogin(replaceSessionIds?: string[]) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password, replaceSessionIds }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 409 && json.code === 'DEVICE_LIMIT') {
        setDeviceLimit({ message: json.error, devices: json.devices || [], canReplace: Boolean(json.canReplace) });
        setBusy(false);
        return;
      }
      if (!res.ok || !json.success) throw new Error(json.error || 'Xatolik yuz berdi');
      await applySession(json.session);
      setDeviceLimit(null);
      router.replace(redirectTo);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!login.trim() || !password) {
      setError('Username va parolni kiriting');
      return;
    }
    await doLogin();
  }

  return (
    <AuthShell tab="login" title="Xush kelibsiz!" subtitle="Akkauntingizga username va parol bilan kiring">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {notice && !error && !deviceLimit && <Alert tone="info">{notice}</Alert>}
        {error && <Alert tone="error">{error}</Alert>}
        {deviceLimit && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950" role="alert">
            <p className="font-semibold">{deviceLimit.message}</p>
            <ul className="mt-3 space-y-2">
              {deviceLimit.devices.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 ring-amber-200">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-stone-900">{d.label}</span>
                    <span className="block text-xs text-stone-500">Oxirgi faollik: {formatDeviceTime(d.lastActiveAt)}</span>
                  </span>
                  {deviceLimit.canReplace && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => doLogin([d.id])}
                      className="shrink-0 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-700 disabled:opacity-50"
                    >
                      Chiqarish
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-amber-900/80">
              Bitta akkauntdan bir vaqtda faqat 2 ta qurilmada foydalanish mumkin. Chiqarilgan qurilmada akkauntdan avtomatik chiqiladi.
            </p>
          </div>
        )}
        <Field label="Username" required htmlFor="login">
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400">@</span>
            <input
              id="login"
              className="input pl-8"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
          </div>
        </Field>
        <Field label="Parol" required htmlFor="password">
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" placeholder="••••••••" />
          <div className="mt-2 text-right">
            <button type="button" onClick={() => setShowForgot((s) => !s)} className="text-sm font-medium text-stone-500 hover:text-stone-800">
              Parolni unutdingizmi?
            </button>
          </div>
        </Field>
        {showForgot && (
          <Alert tone="info" title="Parolni tiklash">
            Telegram orqali <a className="font-semibold underline" href="https://t.me/manbora_admin" target="_blank" rel="noreferrer">@manbora_admin</a> ga
            username’ingizni yozing. Shaxsingiz tasdiqlangach, yangi parol o‘rnatib beramiz.
          </Alert>
        )}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? <Spinner /> : null} Kirish
        </button>

        <div className="relative py-1 text-center">
          <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-stone-200" />
          <span className="relative bg-white px-3 text-sm text-stone-500">Manbora’da yangimisiz?</span>
        </div>
        <Link
          href="/royxatdan-otish"
          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-emerald-600 px-4 py-3 text-[15px] font-semibold text-emerald-800 transition hover:bg-emerald-50"
        >
          Ro‘yxatdan o‘tish — bepul <ArrowRight className="h-4 w-4" />
        </Link>
        <p className="text-center text-xs text-stone-500">Kitobxon yoki yozuvchi sifatida bir daqiqada akkaunt oching.</p>
      </form>
    </AuthShell>
  );
}

type Role = 'reader' | 'writer';

export function RegisterForm({ initialRole = 'reader', redirectTo }: { initialRole?: Role; redirectTo: string }) {
  const router = useRouter();
  const [role, setRole] = useState<Role>(initialRole);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [writer, setWriter] = useState<WriterForm>(EMPTY_WRITER_FORM);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const usernameHint = username ? validateUsername(username) : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const uErr = validateUsername(username);
    if (uErr) return setError(uErr);
    if (displayName.trim().length < 2) return setError('Ismingizni yozing');
    if (password.length < 8) return setError('Parol kamida 8 ta belgidan iborat bo‘lsin');
    if (password !== password2) return setError('Parollar bir xil emas');
    if (!acceptTerms) {
      setTermsError(true);
      return setError('Ro‘yxatdan o‘tish uchun Foydalanish shartlari va Maxfiylik siyosatiga roziligingizni belgilang');
    }

    setBusy(true);
    try {
      const json = await postJson('/api/auth/register', {
        username: normalizeUsername(username),
        displayName,
        password,
        passwordConfirm: password2,
        acceptTerms,
        asWriter: role === 'writer',
        writer: role === 'writer' ? writer : undefined,
      });
      await applySession(json.session);
      router.replace(role === 'writer' ? '/muallif' : redirectTo);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <AuthShell
      tab="register"
      wide={role === 'writer'}
      title={role === 'writer' ? 'Yozuvchi sifatida ro‘yxatdan o‘tish' : 'Ro‘yxatdan o‘tish'}
      subtitle={role === 'writer' ? 'Akkaunt yarating va yozuvchilikka ariza topshiring' : 'Bir daqiqada akkaunt yarating va o‘qishni boshlang'}
    >
      <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-stone-100 p-1">
        {([
          { v: 'reader', label: 'Kitobxon', icon: BookOpen },
          { v: 'writer', label: 'Yozuvchi', icon: PenTool },
        ] as const).map((r) => (
          <button
            key={r.v}
            type="button"
            onClick={() => {
              setRole(r.v);
              setError(null);
            }}
            className={clsx(
              'flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all',
              role === r.v ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-800',
            )}
          >
            <r.icon className="h-4 w-4" /> {r.label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && <Alert tone="error">{error}</Alert>}

        {role === 'writer' && (
          <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm leading-relaxed text-emerald-900">
            Arizangizni admin tekshiradi (odatda 1–2 kun). Tasdiqlangach, kitoblaringizni joylab, sotuvlardan <b>70%</b> daromad
            olasiz.
          </p>
        )}

        <div className={clsx('grid gap-4', role === 'writer' && 'sm:grid-cols-2')}>
          <Field label="Username" required htmlFor="r-username" error={usernameHint} hint="Kirishda shu username ishlatiladi. Lotin harflari, raqam, _ va .">
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400">@</span>
              <input
                id="r-username"
                className="input pl-8"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))}
                placeholder="masalan: aziza_k"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={24}
              />
            </div>
          </Field>
          <Field label="Ismingiz" required htmlFor="r-name">
            <input
              id="r-name"
              className="input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Aziza"
              autoComplete="given-name"
              maxLength={60}
            />
          </Field>
        </div>

        <div className={clsx('grid gap-4', role === 'writer' && 'sm:grid-cols-2')}>
          <Field label="Parol" required htmlFor="r-pass" hint="Kamida 8 ta belgi">
            <PasswordInput id="r-pass" value={password} onChange={setPassword} autoComplete="new-password" placeholder="••••••••" />
          </Field>
          <Field
            label="Parolni takrorlang"
            required
            htmlFor="r-pass2"
            error={password2 && password !== password2 ? 'Parollar bir xil emas' : null}
          >
            <PasswordInput id="r-pass2" value={password2} onChange={setPassword2} autoComplete="new-password" placeholder="••••••••" />
          </Field>
        </div>

        {role === 'writer' && (
          <div className="border-t border-stone-100 pt-5">
            <h2 className="mb-4 font-display text-lg font-bold text-stone-900">Yozuvchilik arizasi</h2>
            <WriterApplicationFields value={writer} onChange={setWriter} />
          </div>
        )}

        <label
          className={clsx(
            'flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-sm leading-relaxed transition-colors',
            acceptTerms ? 'border-emerald-600 bg-emerald-50' : termsError ? 'border-rose-400 bg-rose-50' : 'border-stone-200 bg-white hover:border-stone-300',
          )}
        >
          <input
            type="checkbox"
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded accent-emerald-700"
            checked={acceptTerms}
            onChange={(e) => {
              setAcceptTerms(e.target.checked);
              if (e.target.checked) setTermsError(false);
            }}
          />
          <span className="text-stone-700">
            <Link href="/foydalanish-shartlari" target="_blank" className="font-semibold text-emerald-800 underline">
              Foydalanish shartlari
            </Link>{' '}
            va{' '}
            <Link href="/maxfiylik" target="_blank" className="font-semibold text-emerald-800 underline">
              Maxfiylik siyosati
            </Link>
            ni o‘qidim va roziman.
          </span>
        </label>

        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? <Spinner /> : null}
          {role === 'writer' ? 'Ro‘yxatdan o‘tish va ariza yuborish' : 'Ro‘yxatdan o‘tish'}
        </button>

        {role === 'reader' && (
          <button
            type="button"
            onClick={() => setRole('writer')}
            className="flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-950 hover:bg-amber-100/70"
          >
            <span>
              <b>Siz yozuvchimisiz?</b> Kitoblaringizni joylab daromad qiling
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        )}

        <p className="text-center text-sm text-stone-600">
          Akkauntingiz bormi?{' '}
          <Link href="/kirish" className="font-semibold text-emerald-800 hover:underline">
            Kirish →
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
