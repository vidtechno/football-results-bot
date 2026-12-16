'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Star, Archive, ArchiveRestore, Tags, ExternalLink } from 'lucide-react';
import { api } from '@/lib/client/api';
import { formatSom } from '@/lib/config/platform';
import { Alert, Badge, EmptyBox, Modal, PageHeader, Spinner, StatusBadge } from '@/components/ui/kit';
import type { SectionProps } from '../AdminApp';
import { Cover, FilterChips, LoadingBlock, Pager, SearchBox, useAdminList } from '../shared';

type Status = 'published' | 'pending_review' | 'draft' | 'rejected' | 'archived' | 'all';

export function Works(_: SectionProps) {
  const [status, setStatus] = useState<Status>('published');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAdminList('/api/admin/works', { status, q, page });
  const [editing, setEditing] = useState<any>(null);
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
      <PageHeader title="Kitoblar" subtitle="Barcha kitoblar. Janrlarni tahrirlash, bosh sahifada tavsiya qilish va arxivlash." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
        <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Kitob nomi" />
      </div>
      {(error || msg) && <Alert tone="error">{error || msg}</Alert>}
      {loading && !data ? (
        <LoadingBlock />
      ) : !data?.items.length ? (
        <EmptyBox title="Kitob topilmadi" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <ul className="divide-y divide-stone-100">
            {data.items.map((w: any) => (
              <li key={w.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 gap-3">
                  <Cover src={w.cover_url} title={w.title} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-bold text-stone-900">{w.title}</p>
                      {w.is_archived ? <Badge tone="violet">Arxivda</Badge> : <StatusBadge status={w.status} />}
                      {w.is_featured && <Badge tone="amber">Tavsiya</Badge>}
                    </div>
                    <p className="text-sm text-stone-600">{w.author?.display_name || '—'} · {w.access_type === 'free' ? 'Bepul' : formatSom(w.full_work_price)}</p>
                    <p className="text-xs text-stone-500">
                      {Number(w.sales_count || 0)} sotuv · {Number(w.view_count || 0)} ko‘rish · ★ {Number(w.average_rating || 0).toFixed(1)} ({w.rating_count || 0}) ·{' '}
                      {(w.genre_ids || []).map((g: string) => data.genres.find((x: any) => x.id === g)?.name).filter(Boolean).join(', ') || 'janrsiz'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {w.status === 'published' && (
                    <Link href={`/asarlar/${w.slug}`} target="_blank" className="btn btn-ghost btn-sm" aria-label="Saytda ochish"><ExternalLink className="h-4 w-4" /></Link>
                  )}
                  <button className="btn btn-secondary btn-sm" onClick={() => setEditing(w)}><Tags className="h-4 w-4" /> Janrlar</button>
                  {w.status === 'published' && (
                    <button className="btn btn-secondary btn-sm" onClick={() => patch(w.id, { is_featured: !w.is_featured })}>
                      <Star className={`h-4 w-4 ${w.is_featured ? 'fill-amber-400 text-amber-500' : ''}`} /> {w.is_featured ? 'Tavsiyadan olish' : 'Tavsiya'}
                    </button>
                  )}
                  {w.status === 'published' && (
                    <button className="btn btn-secondary btn-sm" onClick={() => patch(w.id, { archived: !w.is_archived })}>
                      {w.is_archived ? <><ArchiveRestore className="h-4 w-4" /> Arxivdan chiqarish</> : <><Archive className="h-4 w-4" /> Arxivlash</>}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="px-4 pb-4"><Pager page={data.page} size={data.size} total={data.total} onPage={setPage} /></div>
        </div>
      )}
      <GenreModal work={editing} genres={data?.genres || []} onClose={() => setEditing(null)} onSave={(ids) => patch(editing.id, { genre_ids: ids })} />
    </div>
  );
}

function GenreModal({ work, genres, onClose, onSave }: { work: any; genres: any[]; onClose: () => void; onSave: (ids: string[]) => Promise<string | null> }) {
  const [sel, setSel] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  React.useEffect(() => {
    setSel(work?.genre_ids || []);
    setErr(null);
  }, [work]);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 5 ? s : [...s, id]));
  return (
    <Modal
      open={!!work}
      onClose={onClose}
      title={`Janrlar: ${work?.title || ''}`}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn btn-primary" disabled={busy || sel.length < 1} onClick={async () => { setBusy(true); const e = await onSave(sel); setBusy(false); if (e) setErr(e); else onClose(); }}>
            {busy && <Spinner />} Saqlash
          </button>
        </>
      }
    >
      <p className="mb-3 text-sm text-stone-600">Bir kitob bir nechta janrda bo‘lishi mumkin (1–5 ta). Tanlangan: {sel.length}/5</p>
      <div className="flex flex-wrap gap-2">
        {genres.map((g) => (
          <button key={g.id} type="button" onClick={() => toggle(g.id)} className={`chip ${sel.includes(g.id) ? 'chip-on' : 'chip-off'}`}>{g.name}</button>
        ))}
      </div>
      {err && <Alert tone="error" className="mt-3">{err}</Alert>}
    </Modal>
  );
}
