'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Save, Send, Info } from 'lucide-react';
import { RichTextEditor } from '@/components/editor/RichTextEditor';
import { api } from '@/lib/client/api';
import { Alert, Card, Field, PageHeader, Spinner, StatusBadge } from '@/components/ui/kit';

type Loaded = {
  chapter: { id: string; title: string; status: string; chapter_number: number; content: string; rejection_reason: string | null };
  work: { id: string; title: string; slug: string; status: string };
  revision: { title: string; content: string; status: string; rejection_reason: string | null } | null;
};

/** Yangi bob (workId) yoki mavjud bobni (chapterId) tahrirlash. */
export function ChapterEditor({ workId, chapterId }: { workId?: string; chapterId?: string }) {
  const router = useRouter();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [workMeta, setWorkMeta] = useState<{ id: string; title: string; status: string } | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [ready, setReady] = useState(!chapterId);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (chapterId) {
      api<Loaded>(`/api/studio/chapters/${chapterId}`).then((res) => {
        if (!res.ok) return setMsg({ tone: 'error', text: res.error });
        setLoaded(res.data);
        // Ochiq tahrir bo‘lsa — yozuvchi o‘sha joydan davom etadi
        const src = res.data.revision && res.data.revision.status !== 'approved' ? res.data.revision : res.data.chapter;
        setTitle(src.title);
        setContent(src.content || '');
        setReady(true);
      });
    } else if (workId) {
      api<{ work: { id: string; title: string; status: string } }>(`/api/studio/works/${workId}`).then((res) => {
        if (res.ok) setWorkMeta(res.data.work);
      });
    }
  }, [chapterId, workId]);

  const work = loaded?.work || workMeta;
  const backId = loaded?.work.id || workId;
  const published = loaded?.chapter.status === 'published';
  const workPublished = work?.status === 'published';

  async function save(submit: boolean) {
    setBusy(submit ? 'submit' : 'save');
    setMsg(null);
    if (!chapterId && workId) {
      const res = await api<{ chapter: { id: string } }>(`/api/studio/works/${workId}/chapters`, { method: 'POST', body: { title, content, submit } });
      setBusy(null);
      if (!res.ok) return setMsg({ tone: 'error', text: res.error });
      router.push(`/muallif/asar/${workId}`);
      return;
    }
    const res = await api<{ revisionCreated: boolean }>(`/api/studio/chapters/${chapterId}`, { method: 'PATCH', body: { title, content } });
    if (!res.ok) {
      setBusy(null);
      return setMsg({ tone: 'error', text: res.error });
    }
    if (submit && !published) {
      const s = await api(`/api/studio/chapters/${chapterId}/submit`, { method: 'POST' });
      setBusy(null);
      if (!s.ok) return setMsg({ tone: 'error', text: s.error });
      router.push(`/muallif/asar/${backId}`);
      return;
    }
    setBusy(null);
    setMsg({
      tone: 'success',
      text: res.data.revisionCreated ? 'Tahrir admin tekshiruviga yuborildi. O‘quvchilar tasdiqlangunga qadar eski matnni ko‘radi.' : 'Saqlandi',
    });
  }

  if (!ready) return msg ? <Alert tone="error">{msg.text}</Alert> : <div className="flex justify-center py-20"><Spinner className="h-6 w-6" /></div>;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={chapterId ? `${loaded?.chapter.chapter_number}-bob` : 'Yangi bob'}
        subtitle={work?.title}
        back={backId ? { href: `/muallif/asar/${backId}`, label: 'Kitobga qaytish' } : undefined}
        actions={loaded && <StatusBadge status={loaded.chapter.status} />}
      />

      {published && (
        <Alert tone="info" className="mb-4">
          Bu bob saytda e’lon qilingan. O‘zgartirishlar admin tekshiruvidan keyin ko‘rinadi.
        </Alert>
      )}
      {loaded?.revision?.status === 'pending_review' && <Alert tone="warning" className="mb-4">Oldingi tahriringiz tekshiruvda. Yana saqlasangiz, u yangilanadi.</Alert>}
      {loaded?.revision?.status === 'rejected' && <Alert tone="error" className="mb-4">Tahrir rad etildi: {loaded.revision.rejection_reason}</Alert>}
      {loaded?.chapter.status === 'rejected' && <Alert tone="error" className="mb-4">Bob rad etildi: {loaded.chapter.rejection_reason}. Tuzatib, qayta yuboring.</Alert>}
      {loaded?.chapter.status === 'pending_review' && <Alert tone="warning" className="mb-4">Bob tekshiruvda. Tahrir qilsangiz, qoralamaga qaytadi va qayta yuborishingiz kerak bo‘ladi.</Alert>}

      <Card className="space-y-4">
        <Field label="Bob nomi" htmlFor="ch-title" required>
          <input id="ch-title" className="input" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Masalan: Birinchi uchrashuv" />
        </Field>
        <div>
          <p className="field-label mb-1.5">Matn</p>
          <RichTextEditor
            initialContent={content}
            onChange={setContent}
            onManualSave={() => void save(false)}
            placeholder="Bob matnini shu yerga yozing yoki Word’dan nusxalab qo‘ying…"
            storageKey={chapterId ? `studio-chapter-${chapterId}` : `studio-new-chapter-${workId}`}
            workTitle={work?.title}
            chapterTitle={title}
            workId={backId}
          />
        </div>
        {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
        <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-1.5 text-xs text-stone-500">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {workPublished ? 'Yangi bob admin tasdiqlagach saytda chiqadi va o‘quvchilarga xabar boradi.' : 'Kitob hali e’lon qilinmagan: boblar kitob bilan birga tekshiruvga yuboriladi.'}
          </p>
          <div className="flex gap-2">
            {backId && <Link href={`/muallif/asar/${backId}`} className="btn btn-ghost">Bekor</Link>}
            <button type="button" className="btn btn-secondary" disabled={Boolean(busy)} onClick={() => save(false)}>
              {busy === 'save' ? <Spinner /> : <Save className="h-4 w-4" />} {published ? 'Tahrirni yuborish' : 'Saqlash'}
            </button>
            {workPublished && !published && (
              <button type="button" className="btn btn-primary" disabled={Boolean(busy)} onClick={() => save(true)}>
                {busy === 'submit' ? <Spinner /> : <Send className="h-4 w-4" />} Tekshiruvga yuborish
              </button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
