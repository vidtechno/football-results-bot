'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import {
  ArrowLeft,
  BookOpenCheck,
  BookPlus,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  FilePen,
  FilePlus2,
  Info,
  X,
} from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatSom } from '@/lib/config/platform';
import { diffParagraphs, diffSummary, type DiffRow } from '@/lib/admin/textDiff';
import { Alert, Badge, Card, EmptyBox, PageHeader, Spinner, formatDateTime } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { Cover, LoadingBlock, ReasonModal, timeAgo } from '../shared';

type Kind = 'work' | 'chapter' | 'work_revision' | 'chapter_revision' | 'work_all';
type Group = {
  work: any;
  author: any;
  newWork: any | null;
  workRevision: any | null;
  newChapters: any[];
  chapterRevisions: any[];
  oldest: string;
  latest: string;
};
type QueueData = { groups: Group[]; totals: { works: number; workRevisions: number; chapters: number; chapterRevisions: number } };

const groupCount = (g: Group) => (g.newWork ? 1 : 0) + (g.workRevision ? 1 : 0) + g.newChapters.length + g.chapterRevisions.length;

export function Moderation({ onChanged }: SectionProps) {
  const [data, setData] = useState<QueueData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<{ kind: Kind; id: string; label: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await api<QueueData>('/api/admin/moderation');
    if (res.ok) {
      setData(res.data);
      setError(null);
    } else setError(res.error);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const act = async (kind: Kind, id: string, action: 'approve' | 'reject', reason?: string) => {
    setBusy(`${kind}:${id}`);
    const res = await api('/api/admin/moderation', { method: 'POST', body: { kind, id, action, reason } });
    setBusy(null);
    if (!res.ok) {
      setError(res.error);
      return res.error;
    }
    setFlash(action === 'approve' ? 'Tasdiqlandi. Yozuvchiga xabar yuborildi.' : 'Rad etildi. Yozuvchiga sabab yuborildi.');
    setTimeout(() => setFlash(null), 4000);
    await load();
    onChanged();
    return null;
  };

  const group = useMemo(() => data?.groups.find((g) => g.work.id === openId) || null, [data, openId]);

  // Kitobdagi hamma narsa ko'rib chiqilsa — ro'yxatga qaytamiz.
  useEffect(() => {
    if (openId && data && !group) setOpenId(null);
  }, [openId, data, group]);

  if (!data && error) return <Alert tone="error">{error}</Alert>;
  if (!data) return <LoadingBlock />;

  const t = data.totals;
  const total = t.works + t.workRevisions + t.chapters + t.chapterRevisions;

  return (
    <div className="space-y-5">
      {group ? (
        <GroupView
          group={group}
          busy={busy}
          onBack={() => setOpenId(null)}
          onApprove={(kind, id) => act(kind, id, 'approve')}
          onReject={(kind, id, label) => setRejecting({ kind, id, label })}
        />
      ) : (
        <>
          <PageHeader
            title="Moderatsiya"
            subtitle="Har bir kitob bo‘yicha barcha o‘zgarishlar bir joyda. Kitobni bosing — ichidagi yangi boblar va tahrirlarni ko‘rib, shu yerning o‘zida tasdiqlaysiz."
          />
          {total > 0 && (
            <div className="flex flex-wrap gap-2 text-sm">
              <SummaryChip label="Yangi kitob" n={t.works} />
              <SummaryChip label="Kitob ma’lumoti tahriri" n={t.workRevisions} />
              <SummaryChip label="Yangi bob" n={t.chapters} />
              <SummaryChip label="Bob tahriri" n={t.chapterRevisions} />
            </div>
          )}
        </>
      )}

      {flash && <Alert tone="success">{flash}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      {!group &&
        (data.groups.length === 0 ? (
          <EmptyBox icon={BookOpenCheck} title="Navbat bo‘sh" text="Hozircha ko‘rib chiqiladigan narsa yo‘q." />
        ) : (
          <div className="space-y-3">
            {data.groups.map((g) => (
              <button
                key={g.work.id}
                type="button"
                onClick={() => {
                  setOpenId(g.work.id);
                  window.scrollTo({ top: 0 });
                }}
                className="flex w-full items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 text-left transition hover:border-emerald-300 hover:shadow-sm"
              >
                <Cover src={g.work.cover_url} title={g.work.title} w={52} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-stone-900">{g.work.title}</p>
                  <p className="mt-0.5 text-sm text-stone-600">{g.author?.display_name || '—'}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {g.newWork && <Badge tone="green">Yangi kitob · {g.newWork.chapter_count} bob</Badge>}
                    {g.workRevision && <Badge tone="amber">Ma’lumotlar o‘zgargan</Badge>}
                    {g.newChapters.length > 0 && <Badge tone="blue">{g.newChapters.length} ta yangi bob</Badge>}
                    {g.chapterRevisions.length > 0 && <Badge tone="violet">{g.chapterRevisions.length} ta bob tahriri</Badge>}
                  </div>
                </div>
                <div className="hidden shrink-0 text-right text-xs text-stone-500 sm:block">
                  <p className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {timeAgo(g.oldest)}</p>
                  <p className="mt-1 font-semibold text-stone-700">{groupCount(g)} ta</p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-stone-400" />
              </button>
            ))}
          </div>
        ))}

      <ReasonModal
        open={!!rejecting}
        title={`Rad etish: ${rejecting?.label || ''}`}
        description="Yozuvchi sababni ko‘radi va tuzatib qayta yuborishi mumkin."
        onClose={() => setRejecting(null)}
        onSubmit={(reason) => act(rejecting!.kind, rejecting!.id, 'reject', reason)}
      />
    </div>
  );
}

function SummaryChip({ label, n }: { label: string; n: number }) {
  return (
    <span className={clsx('rounded-full border px-3 py-1', n ? 'border-stone-300 bg-white text-stone-800' : 'border-stone-200 text-stone-400')}>
      {label}: <b>{n}</b>
    </span>
  );
}

type ActProps = {
  busy: string | null;
  onApprove: (kind: Kind, id: string) => Promise<string | null>;
  onReject: (kind: Kind, id: string, label: string) => void;
};

function Actions({ kind, id, label, busy, onApprove, onReject, approveLabel = 'Tasdiqlash' }: ActProps & { kind: Kind; id: string; label: string; approveLabel?: string }) {
  const isBusy = busy === `${kind}:${id}`;
  return (
    <div className="flex shrink-0 flex-wrap gap-2">
      <button className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => void onApprove(kind, id)}>
        {isBusy ? <Spinner /> : <Check className="h-4 w-4" />} {approveLabel}
      </button>
      <button className="btn btn-danger-soft btn-sm" disabled={!!busy} onClick={() => onReject(kind, id, label)}>
        <X className="h-4 w-4" /> Rad etish
      </button>
    </div>
  );
}

function GroupView({ group, onBack, ...act }: ActProps & { group: Group; onBack: () => void }) {
  const w = group.work;
  const bulkCount = group.newChapters.length + group.chapterRevisions.length;
  return (
    <div className="space-y-5">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-stone-900">
        <ArrowLeft className="h-4 w-4" /> Barcha kitoblar
      </button>

      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <Cover src={w.cover_url} title={w.title} w={84} />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl font-extrabold text-stone-900">{w.title}</h2>
            <p className="mt-1 text-sm text-stone-600">
              {group.author?.display_name || '—'}
              {group.author?.username && <span className="text-stone-400"> · @{group.author.username}</span>}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone={w.access_type === 'free' ? 'green' : 'blue'}>{w.access_type === 'free' ? 'Bepul' : formatSom(w.full_work_price)}</Badge>
              <Badge tone={w.status === 'published' ? 'green' : 'amber'}>{w.status === 'published' ? 'Saytda e’lon qilingan' : 'Hali e’lon qilinmagan'}</Badge>
            </div>
            <p className="mt-2 text-xs text-stone-500">Navbatda: {groupCount(group)} ta · birinchisi {timeAgo(group.oldest)} yuborilgan</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {w.status === 'published' && (
              <Link href={`/asarlar/${w.slug}`} target="_blank" className="btn btn-secondary btn-sm">
                <ExternalLink className="h-4 w-4" /> Saytda ochish
              </Link>
            )}
            {w.status === 'published' && bulkCount > 1 && (
              <button className="btn btn-primary btn-sm" disabled={!!act.busy} onClick={() => void act.onApprove('work_all', w.id)}>
                {act.busy === `work_all:${w.id}` ? <Spinner /> : <CheckCheck className="h-4 w-4" />} Hammasini tasdiqlash ({bulkCount})
              </button>
            )}
          </div>
        </div>
      </Card>

      {group.newWork && <NewWorkSection group={group} {...act} />}
      {group.workRevision && <WorkRevisionSection rev={group.workRevision} {...act} />}

      {group.newChapters.length > 0 && (
        <Section icon={FilePlus2} title="Yangi boblar" count={group.newChapters.length} hint="Tasdiqlangan bob darhol saytda chiqadi, kitobni o‘qiyotgan va sotib olganlarga bildirishnoma boradi.">
          {group.newChapters.map((c) => (
            <ItemRow
              key={c.id}
              title={`${c.chapter_number}-bob. ${c.title}`}
              meta={`${c.word_count ? `${Number(c.word_count).toLocaleString('ru-RU')} so‘z · ` : ''}${formatDateTime(c.updated_at)}`}
              actions={<Actions kind="chapter" id={c.id} label={`${c.chapter_number}-bob`} {...act} />}
            >
              <ChapterText chapterId={c.id} />
            </ItemRow>
          ))}
        </Section>
      )}

      {group.chapterRevisions.length > 0 && (
        <Section icon={FilePen} title="Bob tahrirlari" count={group.chapterRevisions.length} hint="Tasdiqlanmaguncha saytda eski matn ko‘rinib turadi. Pastda faqat o‘zgargan joylar ko‘rsatilgan.">
          {group.chapterRevisions.map((r) => (
            <ItemRow
              key={r.id}
              title={`${r.chapter?.chapter_number}-bob. ${r.title || r.chapter?.title}`}
              meta={`Tahrir · ${formatDateTime(r.updated_at)}`}
              actions={<Actions kind="chapter_revision" id={r.id} label={`${r.chapter?.chapter_number}-bob tahriri`} {...act} />}
            >
              <RevisionText revisionId={r.id} />
            </ItemRow>
          ))}
        </Section>
      )}
    </div>
  );
}

function Section({ icon: Icon, title, count, hint, children }: { icon: React.ComponentType<{ className?: string }>; title: string; count?: number; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-stone-500" />
        <h3 className="font-bold text-stone-900">{title}{count !== undefined && <span className="ml-1 text-stone-400">({count})</span>}</h3>
      </div>
      {hint && <p className="text-xs text-stone-500">{hint}</p>}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
        <ul className="divide-y divide-stone-100">{children}</ul>
      </div>
    </section>
  );
}

function ItemRow({ title, meta, actions, children }: { title: string; meta?: string; actions: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="p-3 sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="button" onClick={() => setOpen((v) => !v)} className="flex min-w-0 flex-1 items-start gap-2 text-left">
          <ChevronDown className={clsx('mt-0.5 h-4 w-4 shrink-0 text-stone-400 transition', !open && '-rotate-90')} />
          <span className="min-w-0">
            <span className="block font-semibold text-stone-900">{title}</span>
            {meta && <span className="mt-0.5 block text-xs text-stone-500">{meta} · <span className="text-emerald-700">{open ? 'yopish' : 'matnni ko‘rish'}</span></span>}
          </span>
        </button>
        {actions}
      </div>
      {open && <div className="mt-3">{children}</div>}
    </li>
  );
}

function ChapterText({ chapterId }: { chapterId: string }) {
  const [content, setContent] = useState<string | null>(null);
  useEffect(() => {
    void api<{ content: string }>(`/api/admin/moderation/preview?kind=chapter&id=${chapterId}`).then((r) => setContent(r.ok ? r.data.content : ''));
  }, [chapterId]);
  if (content === null) return <Spinner />;
  return (
    <div
      className="max-h-[480px] overflow-y-auto rounded-xl bg-stone-50 p-4 text-[15px] leading-7 text-stone-800 [&_p]:mb-3"
      dangerouslySetInnerHTML={{ __html: content || '<p>Matn bo‘sh</p>' }}
    />
  );
}

function RevisionText({ revisionId }: { revisionId: string }) {
  const [data, setData] = useState<{ title: string; content: string; previousTitle?: string; previousContent: string } | null>(null);
  const [mode, setMode] = useState<'diff' | 'new' | 'old'>('diff');
  useEffect(() => {
    void api<any>(`/api/admin/moderation/preview?kind=chapter_revision&id=${revisionId}`).then((r) => setData(r.ok ? r.data : { title: '', content: '', previousContent: '' }));
  }, [revisionId]);
  const rows = useMemo(() => (data ? diffParagraphs(data.previousContent, data.content) : []), [data]);
  if (!data) return <Spinner />;
  const sum = diffSummary(rows);
  const titleChanged = data.previousTitle && data.title && !data.title.endsWith(data.previousTitle);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {(['diff', 'new', 'old'] as const).map((m) => (
          <button key={m} type="button" className={`chip ${mode === m ? 'chip-on' : 'chip-off'}`} onClick={() => setMode(m)}>
            {m === 'diff' ? 'Faqat o‘zgarishlar' : m === 'new' ? 'Yangi matn to‘liq' : 'Eski matn'}
          </button>
        ))}
        <span className="text-xs text-stone-500">
          {sum.total === 0 ? 'Matn o‘zgarmagan' : `${sum.changed} ta o‘zgargan, ${sum.added} ta qo‘shilgan, ${sum.removed} ta o‘chirilgan xatboshi`}
        </span>
      </div>
      {titleChanged && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Sarlavha: <s className="text-stone-500">{data.previousTitle}</s> → <b>{data.title}</b>
        </p>
      )}
      {mode === 'diff' ? (
        <DiffView rows={rows} />
      ) : (
        <div
          className="max-h-[480px] overflow-y-auto rounded-xl bg-stone-50 p-4 text-[15px] leading-7 text-stone-800 [&_p]:mb-3"
          dangerouslySetInnerHTML={{ __html: (mode === 'new' ? data.content : data.previousContent) || '<p>Matn bo‘sh</p>' }}
        />
      )}
    </div>
  );
}

/** O'zgargan xatboshilar va ularning atrofidagi 1 ta xatboshi; qolgan bir xil joylar yig'ilib turadi. */
function DiffView({ rows }: { rows: DiffRow[] }) {
  const items = useMemo(() => {
    const changed = (k: number) => k >= 0 && k < rows.length && rows[k].type !== 'same';
    const keep = rows.map((_, i) => changed(i) || changed(i - 1) || changed(i + 1));
    const out: Array<{ row?: DiffRow; skipped?: number }> = [];
    let skipped = 0;
    rows.forEach((r, i) => {
      if (keep[i]) {
        if (skipped) out.push({ skipped });
        skipped = 0;
        out.push({ row: r });
      } else skipped++;
    });
    if (skipped) out.push({ skipped });
    return out;
  }, [rows]);

  if (!rows.some((r) => r.type !== 'same')) return <p className="rounded-xl bg-stone-50 p-4 text-sm text-stone-500">Matnda o‘zgarish yo‘q (faqat sarlavha yoki formatlash o‘zgargan bo‘lishi mumkin).</p>;

  return (
    <div className="max-h-[520px] space-y-2 overflow-y-auto rounded-xl bg-stone-50 p-3 text-[15px] leading-7">
      {items.map((it, i) =>
        it.skipped ? (
          <p key={i} className="text-center text-xs text-stone-400">… {it.skipped} ta o‘zgarmagan xatboshi …</p>
        ) : it.row!.type === 'same' ? (
          <p key={i} className="px-3 text-stone-500">{(it.row as any).text}</p>
        ) : it.row!.type === 'added' ? (
          <p key={i} className="rounded-lg border-l-4 border-emerald-500 bg-emerald-50 px-3 py-1 text-stone-900"><span className="mr-1 text-xs font-bold text-emerald-700">+ Qo‘shildi</span>{(it.row as any).text}</p>
        ) : it.row!.type === 'removed' ? (
          <p key={i} className="rounded-lg border-l-4 border-rose-400 bg-rose-50 px-3 py-1 text-stone-500"><span className="mr-1 text-xs font-bold text-rose-700">− O‘chirildi</span><span className="line-through decoration-rose-300">{(it.row as any).text}</span></p>
        ) : (
          <div key={i} className="space-y-1 rounded-lg border-l-4 border-amber-400 bg-amber-50 px-3 py-1">
            <p className="text-stone-500 line-through decoration-rose-300">{(it.row as any).before}</p>
            <p className="text-stone-900">{(it.row as any).after}</p>
          </div>
        ),
      )}
    </div>
  );
}

function NewWorkSection({ group, ...act }: ActProps & { group: Group }) {
  const w = group.newWork;
  const [info, setInfo] = useState<any>(null);
  useEffect(() => {
    void api<any>(`/api/admin/moderation/preview?kind=work&id=${w.id}`).then((r) => setInfo(r.ok ? r.data : null));
  }, [w.id]);
  return (
    <Section icon={BookPlus} title="Yangi kitob" hint="Kitob tasdiqlansa, u barcha boblari bilan birga saytda e’lon qilinadi.">
      <li className="space-y-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1 text-sm text-stone-700">
            <p>Janrlar: <b>{info?.genres?.join(', ') || '—'}</b></p>
            <p>Yosh chegarasi: <b>{w.age_rating || '—'}</b> · Boblar: <b>{w.chapter_count}</b></p>
          </div>
          <Actions kind="work" id={w.id} label={w.title} approveLabel="Kitobni tasdiqlash" {...act} />
        </div>
        {w.description && <p className="whitespace-pre-line rounded-xl bg-stone-50 p-3 text-sm leading-relaxed text-stone-700">{w.description}</p>}
      </li>
      {!info ? (
        <li className="p-4"><Spinner /></li>
      ) : (
        info.chapters.map((c: any) => (
          <ItemRow key={c.id} title={`${c.chapter_number}-bob. ${c.title}`} meta="Bob" actions={null}>
            <ChapterText chapterId={c.id} />
          </ItemRow>
        ))
      )}
    </Section>
  );
}

const FIELD_LABELS: Array<[string, string]> = [
  ['title', 'Nomi'],
  ['description', 'Tavsif'],
  ['type', 'Turi'],
  ['age_rating', 'Yosh chegarasi'],
];

function WorkRevisionSection({ rev, ...act }: ActProps & { rev: any }) {
  const rows: Array<[string, React.ReactNode, React.ReactNode]> = [];
  for (const [k, label] of FIELD_LABELS) {
    if (rev[k] != null && rev[k] !== rev.work?.[k]) rows.push([label, rev.work?.[k], rev[k]]);
  }
  if (rev.cover_url && rev.cover_url !== rev.work?.cover_url) rows.push(['Muqova', <Cover key="o" src={rev.work?.cover_url} w={90} />, <Cover key="n" src={rev.cover_url} w={90} />]);
  if (Array.isArray(rev.genre_ids) && rev.genre_ids.length) rows.push(['Janrlar', '—', `${rev.genre_ids.length} ta janr tanlangan`]);
  return (
    <Section icon={Info} title="Kitob ma’lumotlari o‘zgargan" hint="Tasdiqlanmaguncha saytda eski ma’lumotlar ko‘rinadi.">
      <li className="space-y-4 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-stone-500">Yuborilgan: {formatDateTime(rev.updated_at)}</p>
          <Actions kind="work_revision" id={rev.id} label={`${rev.work?.title} ma’lumotlari`} {...act} />
        </div>
        {rows.length === 0 ? (
          <p className="text-sm text-stone-500">O‘zgarish topilmadi.</p>
        ) : (
          rows.map(([label, oldV, newV]) => (
            <div key={label}>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-stone-500">{label}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="whitespace-pre-line rounded-xl border border-rose-100 bg-rose-50/60 p-3 text-sm"><p className="mb-1 text-[11px] font-bold text-rose-700">Hozirgi</p>{oldV || '—'}</div>
                <div className="whitespace-pre-line rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-sm"><p className="mb-1 text-[11px] font-bold text-emerald-700">Yangi</p>{newV || '—'}</div>
              </div>
            </div>
          ))
        )}
      </li>
    </Section>
  );
}
