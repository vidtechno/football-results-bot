'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client/api';
import { WorkForm, EMPTY_WORK, type WorkFormValue } from '@/components/studio/WorkForm';
import { Alert, Card, PageHeader, Spinner } from '@/components/ui/kit';

export default function NewWorkPage() {
  const router = useRouter();
  const [value, setValue] = useState<WorkFormValue>(EMPTY_WORK);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setSaving(true);
    setError(null);
    const res = await api<{ work: { id: string } }>('/api/studio/works', { method: 'POST', body: value });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    router.push(`/muallif/asar/${res.data.work.id}?yangi=1`);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Yangi kitob" subtitle="1-qadam: kitob haqida ma’lumot. Keyin boblarni qo‘shasiz va tekshiruvga yuborasiz." back={{ href: '/muallif', label: 'Studiya' }} />
      <Card className="space-y-6">
        <WorkForm value={value} onChange={setValue} />
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex justify-end gap-2 border-t border-stone-100 pt-5">
          <button type="button" className="btn btn-ghost" onClick={() => router.back()}>Bekor qilish</button>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={create}>
            {saving && <Spinner />} Saqlash va boblarga o‘tish
          </button>
        </div>
      </Card>
    </div>
  );
}
