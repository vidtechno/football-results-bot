'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, X, Eye, BookPlus, FilePlus2, FilePen, BookOpenCheck } from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatSom } from '@/lib/config/platform';
import { Alert, Badge, Card, EmptyBox, Modal, PageHeader, Spinner, Tabs, formatDateTime } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { Cover, LoadingBlock, ReasonModal } from '../shared';

type Kind = 'work' | 'chapter' | 'work_revision' | 'chapter_revision';
type Queue = { works: any[]; chapters: any[]; workRevisions: any[]; chapterRevisions: any[] };

const FIELD_LABELS: Record<string, string> = {
  title: 'Nomi',
  description: 'Tavsif',
  cover_url: 'Muqova',
  type: 'Turi',
  age_rating: 'Yosh chegarasi',
  genre_ids: 'Janrlar',
};

export function Moderation({ onChanged }: SectionProps) {
  const [tab, setTab] = useState<Kind>('work');
  const [queue, setQueue] = useState<Queue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<{ kind: Kind; id: string; label: string } | null>(null);
  const [preview, setPreview] = useState<{ kind: Kind; id: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await api<Queue>('/api/admin/moderation');
    if (res.ok) setQueue(res.data);
    else setError(res.error);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const act = async (kind: Kind, id: string, action: 'approve' | 'reject', reason?: string) => {
    setBusy(id);
    const res = await api('/api/admin/moderation', { method: 'POST', body: { kind, id, action, reason } });
    setBusy(null);
    if (!res.ok) return res.error;
    setFlash(action === 'approve' ? 'Tasdiqlandi. Yozuvchiga xabar yuborildi.' : 'Rad etildi. Yozuvchiga sabab yuborildi.');
    setTimeout(() => setFlash(null), 4000);
    await load();
    onChanged();
    return null;
  };

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!queue) return <LoadingBlock />;

  const items = { work: queue.works, chapter: queue.chapters, work_revision: queue.workRevisions, chapter_revision: queue.chapterRevisions }[tab];

  const Actions = ({ kind, id, label }: { kind: Kind; id: string; label: string }) => (
    <div className="flex flex-wrap gap-2">
      <button className="btn btn-secondary btn-sm" onClick={() => setPreview({ kind, id })}>
        <Eye className="h-4 w-4" /> Ko‘rish
      </button>
      <button className="btn btn-primary btn-sm" disabled={busy === id} onClick={async () => { const e = await act(kind, id, 'approve'); if (e) setError(e); }}>
        {busy === id ? <Spinner /> : <Check className="h-4 w-4" />} Tasdiqlash
      </button>
      <button className="btn btn-danger-soft btn-sm" onClick={() => setRejecting({ kind, id, label })}>
        <X className="h-4 w-4" /> Rad etish
      </button>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Moderatsiya"
        subtitle="Yangi kitoblar, yangi boblar va e’lon qilingan kitoblardagi o‘zgarishlar. Tahrirlar tasdiqlanmaguncha saytda eski variant ko‘rinib turadi."
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'work', label: 'Yangi kitoblar', count: queue.works.length },
          { value: 'chapter', label: 'Yangi boblar', count: queue.chapters.length },
          { value: 'work_revision', label: 'Kitob tahrirlari', count: queue.workRevisions.length },
          { value: 'chapter_revision', label: 'Bob tahrirlari', count: queue.chapterRevisions.length },
        ]}
      />
      {flash && <Alert tone="success">{flash}</Alert>}

      {items.length === 0 ? (
        <EmptyBox icon={BookOpenCheck} title="Navbat bo‘sh" text="Hozircha ko‘rib chiqiladigan narsa yo‘q." />
      ) : (
        <div className="space-y-3">
          {tab === 'work' &&
            queue.works.map((w) => (
              <Card key={w.id}>
                <div className="flex gap-4">
                  <Cover src={w.cover_url} title={w.title} w={64} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <BookPlus className="h-4 w-4 text-emerald-700" />
                      <h3 className="font-bold text-stone-900">{w.title}</h3>
                      <Badge tone={w.access_type === 'free' ? 'green' : 'blue'}>{w.access_type === 'free' ? 'Bepul' : formatSom(w.full_work_price)}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">
                      {w.author?.display_name || '—'} · {w.chapter_count} ta bob · {formatDateTime(w.updated_at)}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm text-stone-500">{w.description}</p>
                    <div className="mt-3"><Actions kind="work" id={w.id} label={w.title} /></div>
                  </div>
                </div>
              </Card>
            ))}

          {tab === 'chapter' &&
            queue.chapters.map((c) => (
              <Card key={c.id}>
                <div className="flex gap-4">
                  <Cover src={c.work?.cover_url} title={c.work?.title} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <FilePlus2 className="h-4 w-4 text-emerald-700" />
                      <h3 className="font-bold">{c.chapter_number}-bob. {c.title}</h3>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">
                      <Link href={`/asarlar/${c.work?.slug}`} target="_blank" className="font-semibold hover:underline">{c.work?.title}</Link> · {c.author?.display_name} · {formatDateTime(c.updated_at)}
                    </p>
                    <p className="mt-1 text-xs text-stone-500">Tasdiqlansa, kitobni o‘qiyotgan va sotib olganlarga bildirishnoma boradi.</p>
                    <div className="mt-3"><Actions kind="chapter" id={c.id} label={`${c.chapter_number}-bob`} /></div>
                  </div>
                </div>
              </Card>
            ))}

          {tab === 'work_revision' &&
            queue.workRevisions.map((r) => {
              const changed = Object.keys(FIELD_LABELS).filter((k) => {
                if (k === 'genre_ids') return Array.isArray(r.genre_ids) && r.genre_ids.length > 0;
                return r[k] != null && r[k] !== r.work?.[k];
              });
              return (
                <Card key={r.id}>
                  <div className="flex gap-4">
                    <Cover src={r.cover_url || r.work?.cover_url} title={r.work?.title} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <FilePen className="h-4 w-4 text-amber-700" />
                        <h3 className="font-bold">{r.work?.title}</h3>
                      </div>
                      <p className="mt-1 text-sm text-stone-600">{r.author?.display_name} · {formatDateTime(r.updated_at)}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {changed.map((k) => <Badge key={k} tone="amber">{FIELD_LABELS[k]}</Badge>)}
                      </div>
                      <div className="mt-3"><Actions kind="work_revision" id={r.id} label={r.work?.title} /></div>
                    </div>
                  </div>
                </Card>
              );
            })}

          {tab === 'chapter_revision' &&
            queue.chapterRevisions.map((r) => (
              <Card key={r.id}>
                <div className="flex gap-4">
                  <Cover src={r.work?.cover_url} title={r.work?.title} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <FilePen className="h-4 w-4 text-amber-700" />
                      <h3 className="font-bold">{r.chapter?.chapter_number}-bob. {r.title || r.chapter?.title}</h3>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">{r.work?.title} · {r.author?.display_name} · {formatDateTime(r.updated_at)}</p>
                    <div className="mt-3"><Actions kind="chapter_revision" id={r.id} label={`${r.chapter?.chapter_number}-bob tahriri`} /></div>
                  </div>
                </div>
              </Card>
            ))}
        </div>
      )}

      <ReasonModal
        open={!!rejecting}
        title={`Rad etish: ${rejecting?.label || ''}`}
        description="Yozuvchi sababni ko‘radi va tuzatib qayta yuborishi mumkin."
        onClose={() => setRejecting(null)}
        onSubmit={(reason) => act(rejecting!.kind, rejecting!.id, 'reject', reason)}
      />
      <PreviewModal target={preview} queue={queue} onClose={() => setPreview(null)} />
    </div>
  );
}

function PreviewModal({ target, queue, onClose }: { target: { kind: Kind; id: string } | null; queue: Queue; onClose: () => void }) {
  const [data, setData] = useState<any>(null);
  const [showOld, setShowOld] = useState(false);
  useEffect(() => {
    setData(null);
    setShowOld(false);
    if (!target) return;
    if (target.kind === 'work_revision') {
      setData({ revision: queue.workRevisions.find((r) => r.id === target.id) });
      return;
    }
    void api(`/api/admin/moderation/preview?kind=${target.kind}&id=${target.id}`).then((res) => setData(res.ok ? res.data : { error: res.error }));
  }, [target, queue]);

  return (
    <Modal open={!!target} onClose={onClose} title="Ko‘rib chiqish" size="xl">
      {!data ? (
        <LoadingBlock />
      ) : data.error ? (
        <Alert tone="error">{data.error}</Alert>
      ) : target?.kind === 'work' ? (
        <div className="space-y-4">
          <div className="flex gap-4">
            <Cover src={data.work.cover_url} title={data.work.title} w={110} />
            <div className="space-y-1 text-sm">
              <h3 className="font-display text-xl font-bold">{data.work.title}</h3>
              <p>Janrlar: {data.genres.join(', ') || '—'}</p>
              <p>Narx: {data.work.access_type === 'free' ? 'Bepul' : `${formatSom(data.work.full_work_price)}${data.work.first_chapter_free ? ' · 1-bob bepul' : ''}`}</p>
              <p>Yosh chegarasi: {data.work.age_rating || '—'}</p>
            </div>
          </div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-stone-700">{data.work.description}</p>
          <div>
            <h4 className="mb-2 font-bold">Boblar</h4>
            <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200">
              {data.chapters.map((c: any) => (
                <ChapterRow key={c.id} chapter={c} />
              ))}
            </ul>
          </div>
        </div>
      ) : target?.kind === 'work_revision' ? (
        <RevisionDiff rev={data.revision} />
      ) : (
        <div>
          {data.previousContent !== undefined && (
            <div className="mb-3 flex gap-2">
              <button className={`chip ${!showOld ? 'chip-on' : 'chip-off'}`} onClick={() => setShowOld(false)}>Yangi matn</button>
              <button className={`chip ${showOld ? 'chip-on' : 'chip-off'}`} onClick={() => setShowOld(true)}>Hozirgi (eski) matn</button>
            </div>
          )}
          <h3 className="mb-3 font-display text-xl font-bold">{showOld ? data.previousTitle : data.title}</h3>
          <div className="reader-content max-w-none text-[15px] leading-7 text-stone-800 [&_p]:mb-4" dangerouslySetInnerHTML={{ __html: showOld ? data.previousContent : data.content }} />
        </div>
      )}
    </Modal>
  );
}

function ChapterRow({ chapter }: { chapter: any }) {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState<string | null>(null);
  return (
    <li className="px-3 py-2 text-sm">
      <button
        className="flex w-full items-center justify-between text-left"
        onClick={async () => {
          setOpen(!open);
          if (content === null) {
            const res = await api(`/api/admin/moderation/preview?kind=chapter&id=${chapter.id}`);
            setContent(res.ok ? (res.data as any).content : '');
          }
        }}
      >
        <span className="font-semibold">{chapter.chapter_number}. {chapter.title}</span>
        <span className="text-xs text-emerald-700">{open ? 'Yopish' : 'O‘qish'}</span>
      </button>
      {open && (
        <div className="mt-2 max-h-96 overflow-y-auto rounded-lg bg-stone-50 p-3 leading-7 [&_p]:mb-3">
          {content === null ? <Spinner /> : <div dangerouslySetInnerHTML={{ __html: content }} />}
        </div>
      )}
    </li>
  );
}

function RevisionDiff({ rev }: { rev: any }) {
  const rows: Array<[string, React.ReactNode, React.ReactNode]> = [];
  if (rev.title && rev.title !== rev.work?.title) rows.push(['Nomi', rev.work?.title, rev.title]);
  if (rev.description != null && rev.description !== rev.work?.description) rows.push(['Tavsif', rev.work?.description, rev.description]);
  if (rev.type && rev.type !== rev.work?.type) rows.push(['Turi', rev.work?.type, rev.type]);
  if (rev.age_rating && rev.age_rating !== rev.work?.age_rating) rows.push(['Yosh chegarasi', rev.work?.age_rating, rev.age_rating]);
  if (rev.cover_url && rev.cover_url !== rev.work?.cover_url)
    rows.push(['Muqova', <Cover key="o" src={rev.work?.cover_url} w={90} />, <Cover key="n" src={rev.cover_url} w={90} />]);
  if (Array.isArray(rev.genre_ids) && rev.genre_ids.length) rows.push(['Janrlar', '—', `${rev.genre_ids.length} ta janr tanlangan`]);
  if (!rows.length) return <p className="text-sm text-stone-500">O‘zgarish topilmadi.</p>;
  return (
    <div className="space-y-4">
      {rows.map(([label, oldV, newV]) => (
        <div key={label}>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-stone-500">{label}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-3 text-sm whitespace-pre-line"><p className="mb-1 text-[11px] font-bold text-rose-700">Hozirgi</p>{oldV || '—'}</div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-sm whitespace-pre-line"><p className="mb-1 text-[11px] font-bold text-emerald-700">Yangi</p>{newV || '—'}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
