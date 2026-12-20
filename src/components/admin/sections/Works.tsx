'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Star, Archive, ArchiveRestore, ExternalLink, Settings2, EyeOff, Eye, Save } from 'lucide-react';
import { api } from '@/lib/client/api';
import { PLATFORM_RULES, formatSom } from '@/lib/config/platform';
import { Alert, Badge, EmptyBox, Modal, PageHeader, Spinner, StatusBadge, Tabs, formatDateTime } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { Cover, FilterChips, LoadingBlock, Pager, ReasonModal, SearchBox, useAdminList } from '../shared';

type Status = 'published' | 'pending_review' | 'draft' | 'rejected' | 'archived' | 'all';
type Sort = 'new' | 'updated' | 'sales' | 'readers' | 'rating' | 'title';

const SORTS: Array<{ value: Sort; label: string }> = [
  { value: 'new', label: 'Eng yangi' },
  { value: 'updated', label: 'Oxirgi o‘zgargan' },
  { value: 'sales', label: 'Ko‘p sotilgan' },
  { value: 'readers', label: 'Ko‘p o‘qilgan' },
  { value: 'rating', label: 'Yuqori baholangan' },
  { value: 'title', label: 'Nomi (A–Z)' },
];

const n = (v: unknown) => Number(v || 0).toLocaleString('ru-RU');

export function Works(_: SectionProps) {
  const [status, setStatus] = useState<Status>('published');
  const [sort, setSort] = useState<Sort>('new');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAdminList('/api/admin/works', { status, q, page, sort });
  const [managing, setManaging] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const patch = async (id: string, body: Record<string, unknown>) => {
    const res = await api(`/api/admin/works/${id}`, { method: 'PATCH', body });
    if (!res.ok) {
      setMsg(res.error);
      return res.error;
    }
    setMsg(null);
    await reload();
    return null;
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Kitoblar" subtitle="Barcha kitoblar. «Boshqarish» tugmasi orqali kitob ma’lumotlari, narxi, janrlari, boblari va statistikasini boshqarasiz." />
      <div className="flex flex-col gap-3">
        <FilterChips
          value={status}
          onChange={(v) => { setStatus(v); setPage(1); }}
          items={[
            { value: 'published', label: 'E’lon qilingan' },
            { value: 'pending_review', label: 'Tekshiruvda' },
            { value: 'draft', label: 'Qoralama' },
            { value: 'rejected', label: 'Rad etilgan' },
            { value: 'archived', label: 'Arxiv' },
            { value: 'all', label: 'Hammasi' },
          ]}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select className="input h-10 sm:w-56" value={sort} onChange={(e) => { setSort(e.target.value as Sort); setPage(1); }} aria-label="Saralash">
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Kitob nomi yoki muallif" />
        </div>
      </div>
      {(error || msg) && <Alert tone="error">{error || msg}</Alert>}
      {loading && !data ? (
        <LoadingBlock />
      ) : !data?.items.length ? (
        <EmptyBox title="Kitob topilmadi" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <p className="border-b border-stone-100 px-4 py-2.5 text-xs text-stone-500">Jami: {n(data.total)} ta kitob</p>
          <ul className="divide-y divide-stone-100">
            {data.items.map((w: any) => (
              <li key={w.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <button type="button" onClick={() => setManaging(w.id)} className="flex min-w-0 flex-1 gap-3 text-left">
                  <Cover src={w.cover_url} title={w.title} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold text-stone-900 hover:underline">{w.title}</p>
                      {w.is_archived ? <Badge tone="violet">Arxivda</Badge> : <StatusBadge status={w.status} />}
                      {w.is_featured && <Badge tone="amber">Tavsiya</Badge>}
                    </div>
                    <p className="text-sm text-stone-600">{w.author?.display_name || '—'} · {w.access_type === 'free' ? 'Bepul' : formatSom(w.full_work_price)}</p>
                    <p className="text-xs text-stone-500">
                      {n(w.sales_count)} sotuv · {n(w.unique_readers_count)} o‘quvchi · ★ {Number(w.average_rating || 0).toFixed(1)} ({w.rating_count || 0}) · {n(w.total_words)} so‘z ·{' '}
                      {(w.genre_ids || []).map((g: string) => data.genres.find((x: any) => x.id === g)?.name).filter(Boolean).join(', ') || 'janrsiz'}
                    </p>
                  </div>
                </button>
                <div className="flex flex-wrap gap-2">
                  {w.status === 'published' && (
                    <Link href={`/asarlar/${w.slug}`} target="_blank" className="btn btn-ghost btn-sm" aria-label="Saytda ochish"><ExternalLink className="h-4 w-4" /></Link>
                  )}
                  {w.status === 'published' && (
                    <button className="btn btn-secondary btn-sm" onClick={() => patch(w.id, { is_featured: !w.is_featured })} aria-label={w.is_featured ? 'Tavsiyadan olish' : 'Tavsiya qilish'}>
                      <Star className={`h-4 w-4 ${w.is_featured ? 'fill-amber-400 text-amber-500' : ''}`} />
                    </button>
                  )}
                  <button className="btn btn-primary btn-sm" onClick={() => setManaging(w.id)}><Settings2 className="h-4 w-4" /> Boshqarish</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="px-4 pb-4"><Pager page={data.page} size={data.size} total={data.total} onPage={setPage} /></div>
        </div>
      )}
      <WorkManager id={managing} genres={data?.genres || []} onClose={() => setManaging(null)} onChanged={reload} />
    </div>
  );
}

type Detail = { work: any; author: any; chapters: any[]; stats: Record<string, number> };
type Tab = 'info' | 'chapters' | 'stats';

function WorkManager({ id, genres, onClose, onChanged }: { id: string | null; genres: any[]; onClose: () => void; onChanged: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('info');

  const load = useCallback(async () => {
    if (!id) return;
    const r = await api<Detail>(`/api/admin/works/${id}`);
    if (r.ok) setD(r.data);
    else setErr(r.error);
  }, [id]);

  useEffect(() => {
    setD(null);
    setErr(null);
    setOk(null);
    setTab('info');
    void load();
  }, [load]);

  const patch = async (body: Record<string, unknown>, success: string) => {
    setErr(null);
    const r = await api(`/api/admin/works/${id}`, { method: 'PATCH', body });
    if (!r.ok) {
      setErr(r.error);
      return false;
    }
    setOk(success);
    setTimeout(() => setOk(null), 3500);
    await load();
    onChanged();
    return true;
  };

  const w = d?.work;
  return (
    <Modal open={!!id} onClose={onClose} title={w ? w.title : 'Kitob'} size="xl">
      {!d ? (
        err ? <Alert tone="error">{err}</Alert> : <LoadingBlock />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Cover src={w.cover_url} title={w.title} w={56} />
            <div className="min-w-0 flex-1 text-sm">
              <div className="flex flex-wrap items-center gap-1.5">
                {w.is_archived ? <Badge tone="violet">Arxivda</Badge> : <StatusBadge status={w.status} />}
                {w.is_featured && <Badge tone="amber">Tavsiya</Badge>}
                <Badge tone={w.access_type === 'free' ? 'green' : 'blue'}>{w.access_type === 'free' ? 'Bepul' : formatSom(w.full_work_price)}</Badge>
              </div>
              <p className="mt-1 text-stone-600">
                {d.author?.display_name || '—'} {d.author?.username && <span className="text-stone-400">@{d.author.username}</span>} · yaratilgan {formatDateTime(w.created_at)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {w.status === 'published' && (
                <Link href={`/asarlar/${w.slug}`} target="_blank" className="btn btn-secondary btn-sm"><ExternalLink className="h-4 w-4" /> Saytda</Link>
              )}
              {w.status === 'published' && (
                <button className="btn btn-secondary btn-sm" onClick={() => patch({ is_featured: !w.is_featured }, w.is_featured ? 'Tavsiyadan olindi' : 'Bosh sahifada tavsiya qilindi')}>
                  <Star className={`h-4 w-4 ${w.is_featured ? 'fill-amber-400 text-amber-500' : ''}`} /> {w.is_featured ? 'Tavsiyadan olish' : 'Tavsiya'}
                </button>
              )}
              {w.status === 'published' && (
                <button className="btn btn-secondary btn-sm" onClick={() => patch({ archived: !w.is_archived }, w.is_archived ? 'Arxivdan chiqarildi' : 'Arxivlandi: katalogdan yashirildi, xaridorlar o‘qishda davom etadi')}>
                  {w.is_archived ? <><ArchiveRestore className="h-4 w-4" /> Arxivdan chiqarish</> : <><Archive className="h-4 w-4" /> Arxivlash</>}
                </button>
              )}
            </div>
          </div>

          {ok && <Alert tone="success">{ok}</Alert>}
          {err && <Alert tone="error">{err}</Alert>}

          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'info', label: 'Ma’lumotlar' },
              { value: 'chapters', label: 'Boblar', count: d.chapters.length },
              { value: 'stats', label: 'Statistika' },
            ]}
          />

          {tab === 'info' && <InfoForm work={w} genres={genres} onSave={patch} />}
          {tab === 'chapters' && <ChaptersTab chapters={d.chapters} workSlug={w.slug} workPublished={w.status === 'published'} onChanged={async () => { await load(); onChanged(); }} />}
          {tab === 'stats' && <StatsTab stats={d.stats} work={w} />}
        </div>
      )}
    </Modal>
  );
}

function InfoForm({ work, genres, onSave }: { work: any; genres: any[]; onSave: (body: Record<string, unknown>, success: string) => Promise<boolean> }) {
  const [f, setF] = useState(() => ({
    title: work.title || '',
    description: work.description || '',
    age_rating: work.age_rating || '0+',
    completion_status: work.completion_status || 'ongoing',
    access_type: work.access_type || 'free',
    price: String(work.full_work_price || ''),
    genre_ids: (work.genre_ids || []) as string[],
  }));
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: any) => setF((s) => ({ ...s, [k]: v }));
  const toggleGenre = (gid: string) => set('genre_ids', f.genre_ids.includes(gid) ? f.genre_ids.filter((x) => x !== gid) : f.genre_ids.length >= 5 ? f.genre_ids : [...f.genre_ids, gid]);
  const priceNum = Number(f.price.replace(/\D/g, '')) || 0;

  const save = async () => {
    setBusy(true);
    const body: Record<string, unknown> = {};
    if (f.title !== work.title) body.title = f.title;
    if (f.description !== (work.description || '')) body.description = f.description;
    if (f.age_rating !== work.age_rating) body.age_rating = f.age_rating;
    if (f.completion_status !== work.completion_status) body.completion_status = f.completion_status;
    if (f.access_type !== work.access_type || (f.access_type !== 'free' && priceNum !== Number(work.full_work_price))) {
      body.access_type = f.access_type;
      body.full_work_price = priceNum;
    }
    const sortIds = (a: string[]) => [...a].sort().join(',');
    if (sortIds(f.genre_ids) !== sortIds(work.genre_ids || [])) body.genre_ids = f.genre_ids;
    if (!Object.keys(body).length) {
      setBusy(false);
      return;
    }
    await onSave(body, 'Saqlandi. Yozuvchiga xabar yuborildi.');
    setBusy(false);
  };

  const ages = ['0+', '6+', '12+', '16+', '18+'];
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-stone-700">Kitob nomi</span>
        <input className="input" value={f.title} maxLength={200} onChange={(e) => set('title', e.target.value)} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-stone-700">Tavsif</span>
        <textarea className="input min-h-[120px]" value={f.description} maxLength={5000} onChange={(e) => set('description', e.target.value)} />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-stone-700">Yosh chegarasi</span>
          <select className="input" value={f.age_rating} onChange={(e) => set('age_rating', e.target.value)}>
            {(ages.includes(f.age_rating) ? ages : [f.age_rating, ...ages]).map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-stone-700">Holati</span>
          <select className="input" value={f.completion_status} onChange={(e) => set('completion_status', e.target.value)}>
            <option value="ongoing">Davom etmoqda</option>
            <option value="completed">Tugallangan</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-stone-700">Kirish</span>
          <select className="input" value={f.access_type} onChange={(e) => set('access_type', e.target.value)}>
            <option value="free">Bepul</option>
            <option value="paid_full_work">Pullik</option>
          </select>
        </label>
      </div>
      {f.access_type !== 'free' && (
        <label className="block sm:w-1/2">
          <span className="mb-1 block text-sm font-semibold text-stone-700">Narx</span>
          <div className="relative">
            <input
              className="input pr-14"
              inputMode="numeric"
              value={priceNum ? priceNum.toLocaleString('ru-RU') : ''}
              onChange={(e) => set('price', e.target.value.replace(/\D/g, '').slice(0, 7))}
              placeholder="20 000"
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-stone-500">so‘m</span>
          </div>
          <span className="mt-1 block text-xs text-stone-500">
            {PLATFORM_RULES.priceMin.toLocaleString('ru-RU')} – {PLATFORM_RULES.priceMax.toLocaleString('ru-RU')} so‘m. Admin uchun 3 ta bepul kitob cheklovi amal qilmaydi.
          </span>
        </label>
      )}
      <div>
        <p className="mb-1.5 text-sm font-semibold text-stone-700">Janrlar <span className="font-normal text-stone-400">({f.genre_ids.length}/5)</span></p>
        <div className="flex flex-wrap gap-2">
          {genres.map((g) => (
            <button key={g.id} type="button" onClick={() => toggleGenre(g.id)} className={`chip ${f.genre_ids.includes(g.id) ? 'chip-on' : 'chip-off'}`}>{g.name}</button>
          ))}
        </div>
      </div>
      <div className="flex justify-end border-t border-stone-100 pt-4">
        <button className="btn btn-primary" disabled={busy || f.genre_ids.length < 1} onClick={() => void save()}>
          {busy ? <Spinner /> : <Save className="h-4 w-4" />} Saqlash
        </button>
      </div>
    </div>
  );
}

function ChaptersTab({ chapters, workSlug, workPublished, onChanged }: { chapters: any[]; workSlug: string; workPublished: boolean; onChanged: () => Promise<void> }) {
  const [hiding, setHiding] = useState<any>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const run = async (chId: string, action: 'hide' | 'publish', reason?: string) => {
    setBusy(chId);
    setErr(null);
    const r = await api(`/api/admin/chapters/${chId}`, { method: 'PATCH', body: { action, reason } });
    setBusy(null);
    if (!r.ok) {
      setErr(r.error);
      return r.error;
    }
    await onChanged();
    return null;
  };

  if (!chapters.length) return <p className="text-sm text-stone-500">Bu kitobda hali bob yo‘q.</p>;
  return (
    <div className="space-y-3">
      {err && <Alert tone="error">{err}</Alert>}
      <p className="text-xs text-stone-500">Yashirilgan bob saytda ko‘rinmaydi. Yangi boblar va tahrirlarni Moderatsiya bo‘limida tasdiqlaysiz.</p>
      <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200">
        {chapters.map((c) => (
          <li key={c.id} className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-stone-900">{c.chapter_number}. {c.title}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                {c.status === 'archived' ? <Badge tone="red">Yashirilgan</Badge> : <StatusBadge status={c.status} />}
                {c.has_pending_revision && <Badge tone="violet">Tahriri kutilmoqda</Badge>}
                <span>{n(c.word_count)} so‘z</span>
                {c.published_at && <span>· {formatDateTime(c.published_at)}</span>}
              </p>
              {c.rejection_reason && <p className="mt-0.5 text-xs text-rose-700">{c.rejection_reason}</p>}
            </div>
            <div className="flex gap-2">
              {c.status === 'published' && workPublished && (
                <Link href={`/asarlar/${workSlug}/${c.slug}`} target="_blank" className="btn btn-ghost btn-sm" aria-label="O‘qish"><ExternalLink className="h-4 w-4" /></Link>
              )}
              {c.status === 'published' ? (
                <button className="btn btn-secondary btn-sm" disabled={!!busy} onClick={() => setHiding(c)}>
                  <EyeOff className="h-4 w-4" /> Yashirish
                </button>
              ) : c.status === 'archived' && workPublished ? (
                <button className="btn btn-secondary btn-sm" disabled={!!busy} onClick={() => void run(c.id, 'publish')}>
                  {busy === c.id ? <Spinner /> : <Eye className="h-4 w-4" />} Qayta e’lon qilish
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <ReasonModal
        open={!!hiding}
        title={`Bobni yashirish: ${hiding?.chapter_number || ''}-bob`}
        description="Bob saytdan yashiriladi. Sababni yozuvchi ko‘radi."
        confirmLabel="Yashirish"
        onClose={() => setHiding(null)}
        onSubmit={(reason) => run(hiding.id, 'hide', reason)}
      />
    </div>
  );
}

function StatsTab({ stats, work }: { stats: Record<string, number>; work: any }) {
  const items: Array<[string, string]> = [
    ['Sotuvlar', `${n(stats.sales)} ta`],
    ['Jami tushum', formatSom(stats.gross)],
    ['Yozuvchiga', formatSom(stats.authorNet)],
    ['Platformaga', formatSom(stats.platform)],
    ['O‘quvchilar', `${n(stats.readers)} kishi`],
    ['Kitob sahifasi ko‘rildi', `${n(stats.views)} marta`],
    ['Oxirigacha o‘qiganlar', `${n(stats.completions)} kishi`],
    ['Baho', work.rating_count ? `★ ${Number(work.average_rating).toFixed(1)} (${work.rating_count})` : '—'],
    ['Sharhlar', `${n(stats.reviews)} ta`],
    ['Hajmi', `${n(work.total_words)} so‘z`],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-xl border border-stone-200 bg-white p-3">
          <p className="text-xs font-semibold text-stone-500">{label}</p>
          <p className="mt-1 text-lg font-extrabold text-stone-900">{value}</p>
        </div>
      ))}
    </div>
  );
}
