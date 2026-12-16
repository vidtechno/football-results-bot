'use client';

import { supabase } from '@/lib/supabase/client';

export type ApiResult<T = any> = { ok: true; data: T } | { ok: false; error: string; status: number };

/** Joriy sessiya tokeni bilan API chaqiradi va JSON javobni qaytaradi. */
export async function api<T = any>(
  url: string,
  options: { method?: string; body?: unknown; formData?: FormData } = {},
): Promise<ApiResult<T>> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const headers: Record<string, string> = {};
    if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
    let body: BodyInit | undefined;
    if (options.formData) {
      body = options.formData;
    } else if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.body);
    }
    const res = await fetch(url, {
      method: options.method || (body ? 'POST' : 'GET'),
      headers,
      body,
      cache: 'no-store',
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json?.success === false) {
      return { ok: false, error: json?.error || 'So‘rovni bajarib bo‘lmadi', status: res.status };
    }
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, error: 'Internet aloqasini tekshiring va qayta urinib ko‘ring', status: 0 };
  }
}
