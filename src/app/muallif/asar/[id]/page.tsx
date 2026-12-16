'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Plus, Send, Archive, ArchiveRestore, Trash2, ExternalLink, Pencil, FileText, Save, Info } from 'lucide-react';
import { api } from '@/lib/client/api';
import { WorkForm, type WorkFormValue } from '@/components/studio/WorkForm';
import { Alert, Badge, Card, Modal, PageHeader, Spinner, StatusBadge, Tabs, formatDate } from '@/components/ui/kit';

type Chapter = {
  id: string;
  chapter_number: number;
  title: string;
  status: string;
  is_free: boolean;
  rejection_reason: string | null;
  updated_at: string;
  revision: { status: string; rejection_reason: string | null } | null;
};

type Data = {
  work: any;
  chapters: Chapter[];
  revision: { status: string; rejection_reason: string | null; updated_at: string } | null;
  hasSales: boolean;
};

function toForm(w: any): WorkFormValue {
  return {
    title: w.title || '',
    description: w.description || '',
    cover_url: w.cover_url || null,
    type: w.type || 'book',
    age_rating: w.age_rating || '0+',
    genre_ids: w.genre_ids || [],
    completion_status: w.completion_status || 'ongoing',
    accessType: w.access_type === 'free' ? 'free' : 'paid',
    price: Number(w.full_work_price || 0) || 20000,
    firstChapterFree: Boolean(w.first_chapter_free),
  };
}

export default function WorkManagePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const sp = useSearchParams();
  const [data, setData] = useState<Data | null>(null);
  const [form, setForm] = useState<WorkFormValue | null>(null);
  const [tab, setTab] = useState<'boblar' | 'malumot' | 'narx'>('boblar');
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error' | 'info' | 'warning'; text: string } | null>(
    sp.get('yangi') ? { tone: 'success', text: 'Kitob yaratildi. Endi boblarni qo‘shing, so‘ng “Tekshiruvga yuborish”ni bosing.' } : null,
  );
  const [confirm, setConfirm] = useState<null | { kind: 'delete-work' } | { kind: 'delete-chapter'; chapter: Chapter }>(null);

  const load = useCallback(async () => {
    const res = await api<Data>(`/api/studio/works/${id}`);
    if (!res.ok) return setMsg({ tone: 'error', text: res.error });
    setData(res.data);
    setForm(toForm(res.data.work));
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!data || !form) {
    return msg?.tone === 'error' ? <Alert tone="error">{msg.text}</Alert> : <div className="flex justify-center py-20"><Spinner className="h-6 w-6" /></div>;
  }

  const w = data.work;
  const published = w.status === 'published';
  const draftChapters = data.chapters.filter((c) => c.status === 'draft' || c.status === 'rejected');
  const canSubmitWork = !published && (w.status === 'draft' || w.status === 'rejected');
  const canSubmitChapters = published && draftChapters.length > 0;

  async function run(key: string, fn: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    setBusy(key);
    setMsg(null);
    const res = await fn();
    setBusy(null);
    if (!res.ok) return setMsg({ tone: 'error', text: res.error || 'Xatolik' });
    setMsg({ tone: 'success', text: success });
    await load();
  }

  const saveContent = () =>
    run(
      'content',
      async () => {
        const r = await api<{ revisionCreated: boolean }>(`/api/studio/works/${id}`, {
          method: 'PATCH',
          body: { title: form.title, description: form.description, cover_url: form.cover_url, type: form.type, age_rating: form.age_rating, genre_ids: form.genre_ids },
        });
        return r.ok ? { ok: true } : { ok: false, error: r.error };
      },
      published ? 'O‘zgarishlar admin tekshiruviga yuborildi. Tasdiqlangach saytda yangilanadi.' : 'Saqlandi',
    );

  const savePricing = () =>
    run(
      'pricing',
      async () => {
        const r = await api(`/api/studio/works/${id}`, {
          method: 'PATCH',
          body: { accessType: form.accessType, price: form.price, firstChapterFree: form.firstChapterFree, completion_status: form.completion_status },
        });
        return r.ok ? { ok: true } : { ok: false, error: r.error };
      },
      'Narx va holat darhol yangilandi',
    );

  const submit = () =>
    run(
      'submit',
      async () => {
        const r = await api(`/api/studio/works/${id}/submit`, { method: 'POST' });
        return r.ok ? { ok: true } : { ok: false, error: r.error };
      },
      published ? 'Yangi boblar tekshiruvga yuborildi.' : 'Kitob tekshiruvga yuborildi. Admin tasdiqlagach saytda chiqadi.',
    );

  const toggleArchive = () =>
    run(
      'archive',
      async () => {
        const r = await api(`/api/studio/works/${id}/archive`, { method: 'POST', body: { archived: !w.is_archived } });
        return r.ok ? { ok: true } : { ok: false, error: r.error };
      },
      w.is_archived ? 'Kitob arxivdan qaytarildi' : 'Kitob arxivga olindi',
    );

  async function doConfirm() {
    if (!confirm) return;
    if (confirm.kind === 'delete-work') {
      setBusy('delete');
      const r = await api(`/api/studio/works/${id}`, { method: 'DELETE' });
      setBusy(null);
      setConfirm(null);
      if (!r.ok) return setMsg({ tone: 'error', text: r.error });
      router.push('/muallif');
      return;
    }
    const ch = confirm.chapter;
    setConfirm(null);
    await run(
      'del-' + ch.id,
      async () => {
        const r = await api(`/api/studio/chapters/${ch.id}`, { method: 'DELETE' });
        return r.ok ? { ok: true } : { ok: false, error: r.error };
      },
      'Bob o‘chirildi',
    );
  }

  // One clear banner explaining the current state
  const banner = w.is_archived
    ? { tone: 'info' as const, title: 'Kitob arxivda', text: 'Katalogda va qidiruvda ko‘rinmaydi. Sotib olganlar o‘qishda davom etadi.' }
    : w.status === 'draft'
      ? { tone: 'info' as const, title: 'Qoralama', text: 'Kitob faqat sizga ko‘rinadi. Boblarni qo‘shib, “Tekshiruvga yuborish”ni bosing.' }
      : w.status === 'pending_review'
        ? { tone: 'warning' as const, title: 'Tekshiruvda', text: 'Admin kitobingizni ko‘rib chiqmoqda. Bu vaqtda tahrir qilsangiz, kitob qoralamaga qaytadi.' }
        : w.status === 'rejected'
          ? { tone: 'error' as const, title: 'Rad etildi', text: `Sabab: ${w.rejection_reason || '—'}. Tuzatib, qayta yuboring.` }
          : data.revision?.status === 'pending_review'
            ? { tone: 'warning' as const, title: 'Tahriringiz tekshiruvda', text: 'Saytda hozircha eski nom/tavsif/muqova turibdi. Admin tasdiqlagach yangilanadi.' }
            : data.revision?.status === 'rejected'
              ? { tone: 'error' as const, title: 'Tahriringiz rad etildi', text: `Sabab: ${data.revision.rejection_reason || '—'}` }
              : { tone: 'success' as const, title: 'Saytda e’lon qilingan', text: 'Yangi bob qo‘shsangiz — uni tekshiruvga yuboring.' };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={w.title}
        back={{ href: '/muallif', label: 'Studiya' }}
        actions={
          <>
            {published && (
              <Link href={`/asarlar/${w.slug}`} target="_blank" className="btn btn-secondary btn-sm">
                <ExternalLink className="h-4 w-4" /> Saytda ko‘rish
              </Link>
            )}
            {(canSubmitWork || canSubmitChapters) && (
              <button type="button" onClick={submit} disabled={busy === 'submit'} className="btn btn-primary">
                {busy === 'submit' ? <Spinner /> : <Send className="h-4 w-4" />}
                {canSubmitWork ? 'Tekshiruvga yuborish' : `${draftChapters.length} ta bobni yuborish`}
              </button>
            )}
          </>
        }
      />

      <Alert tone={banner.tone} title={banner.title} className="mb-4">{banner.text}</Alert>
      {msg && <Alert tone={msg.tone} className="mb-4">{msg.text}</Alert>}

      <div className="mb-5">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'boblar', label: 'Boblar', count: data.chapters.length },
            { value: 'malumot', label: 'Ma’lumot va muqova' },
            { value: 'narx', label: 'Narx' },
          ]}
        />
      </div>

      {tab === 'boblar' && (
        <Card pad={false}>
          <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-4 py-3 sm:px-5">
            <p className="text-sm text-stone-500">{data.chapters.length ? 'Bobni bosib tahrirlang' : 'Hali bob yo‘q'}</p>
            <Link href={`/muallif/asar/${id}/bob/yangi`} className="btn btn-primary btn-sm"><Plus className="h-4 w-4" /> Bob qo‘shish</Link>
          </div>
          {data.chapters.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-stone-500">
              <FileText className="mx-auto mb-2 h-8 w-8 text-stone-300" /> Birinchi bobni qo‘shing — matnni yozing yoki Word’dan nusxalab qo‘ying.
            </div>
          ) : (
            <ul className="divide-y divide-stone-100">
              {data.chapters.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-sm font-bold text-stone-600">{c.chapter_number}</span>
                  <Link href={`/muallif/bob/${c.id}`} className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-stone-900 hover:underline">{c.title}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={c.status} />
                      {c.revision?.status === 'pending_review' && <Badge tone="amber">Tahrir tekshiruvda</Badge>}
                      {c.revision?.status === 'rejected' && <Badge tone="red">Tahrir rad etildi</Badge>}
                      {c.is_free && w.access_type !== 'free' && <Badge tone="green">Bepul bob</Badge>}
                      <span className="text-xs text-stone-400">{formatDate(c.updated_at)}</span>
                    </span>
                    {(c.status === 'rejected' && c.rejection_reason) || (c.revision?.status === 'rejected' && c.revision.rejection_reason) ? (
                      <span className="mt-1 block text-xs text-rose-700">Sabab: {c.rejection_reason || c.revision?.rejection_reason}</span>
                    ) : null}
                  </Link>
                  <Link href={`/muallif/bob/${c.id}`} className="btn btn-ghost btn-sm" aria-label="Tahrirlash"><Pencil className="h-4 w-4" /></Link>
                  <button type="button" className="btn btn-ghost btn-sm text-rose-700" aria-label="O‘chirish" onClick={() => setConfirm({ kind: 'delete-chapter', chapter: c })}>
                    {busy === 'del-' + c.id ? <Spinner /> : <Trash2 className="h-4 w-4" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {tab === 'malumot' && (
        <Card className="space-y-5">
          {published && (
            <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0" /> Kitob e’lon qilingan: nom, tavsif, muqova va janr o‘zgarishlari admin tekshiruvidan keyin saytda yangilanadi.
            </p>
          )}
          <WorkForm value={form} onChange={setForm} workId={id} section="content" />
          <div className="flex justify-end border-t border-stone-100 pt-4">
            <button type="button" className="btn btn-primary" onClick={saveContent} disabled={busy === 'content'}>
              {busy === 'content' ? <Spinner /> : <Save className="h-4 w-4" />} {published ? 'Tekshiruvga yuborish' : 'Saqlash'}
            </button>
          </div>
        </Card>
      )}

      {tab === 'narx' && (
        <Card className="space-y-5">
          <WorkForm value={form} onChange={setForm} workId={id} section="pricing" />
          <div className="flex justify-end border-t border-stone-100 pt-4">
            <button type="button" className="btn btn-primary" onClick={savePricing} disabled={busy === 'pricing'}>
              {busy === 'pricing' ? <Spinner /> : <Save className="h-4 w-4" />} Saqlash
            </button>
          </div>
        </Card>
      )}

      <Card className="mt-6 space-y-3">
        <h3 className="section-title">Boshqarish</h3>
        <div className="flex flex-wrap gap-2">
          {published && (
            <button type="button" className="btn btn-secondary" onClick={toggleArchive} disabled={busy === 'archive'}>
              {w.is_archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
              {w.is_archived ? 'Arxivdan qaytarish' : 'Arxivga olish'}
            </button>
          )}
          <button type="button" className="btn btn-danger-soft" onClick={() => setConfirm({ kind: 'delete-work' })}>
            <Trash2 className="h-4 w-4" /> Kitobni o‘chirish
          </button>
        </div>
        <p className="text-xs text-stone-500">
          Arxivlangan kitob katalogdan yo‘qoladi, lekin sotib olganlar o‘qishda davom etadi. {data.hasSales ? 'Bu kitob sotilgan, shuning uchun uni faqat arxivlash mumkin.' : 'O‘chirish qaytarib bo‘lmaydi.'}
        </p>
      </Card>

      <Modal
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === 'delete-work' ? 'Kitobni o‘chirasizmi?' : 'Bobni o‘chirasizmi?'}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirm(null)}>Yo‘q</button>
            <button type="button" className="btn btn-danger" onClick={doConfirm} disabled={busy === 'delete'}>
              {busy === 'delete' && <Spinner />} Ha, o‘chirish
            </button>
          </>
        }
      >
        <p className="text-sm text-stone-600">
          {confirm?.kind === 'delete-work'
            ? `«${w.title}» va uning barcha boblari butunlay o‘chiriladi.`
            : confirm?.kind === 'delete-chapter'
              ? `«${confirm.chapter.title}» bobi o‘chiriladi, keyingi boblar raqami bittaga suriladi.`
              : ''}
        </p>
      </Modal>
    </div>
  );
}
