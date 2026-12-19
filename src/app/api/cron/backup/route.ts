import { NextRequest, NextResponse } from "next/server";
import { gzipSync } from "node:zlib";
import { timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PAGE = 500;
const BUCKET = "backups";
const LATEST = "latest.json.gz";

function authorized(req: NextRequest): boolean {
  const secret = process.env.BACKUP_SECRET;
  if (!secret || secret.length < 24) return false; // sozlanmagan bo'lsa yopiq
  const auth = req.headers.get("authorization");
  const given = auth?.startsWith("Bearer ") ? auth.slice(7).trim() : req.headers.get("x-backup-secret")?.trim();
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

type StorageFile = { bucket: string; path: string; contentType: string | null; size: number; base64: string };

async function listAll(admin: ReturnType<typeof getSupabaseAdmin>, bucket: string, prefix = ""): Promise<string[]> {
  const out: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw new Error(`storage list ${bucket}/${prefix}: ${error.message}`);
    if (!data?.length) break;
    for (const item of data) {
      const full = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) out.push(...(await listAll(admin, bucket, full)));
      else out.push(full);
    }
    if (data.length < 1000) break;
  }
  return out;
}

async function run() {
  const admin = getSupabaseAdmin();
  const startedAt = new Date();

  const { data: tables, error: tErr } = await admin.rpc("backup_list_tables");
  if (tErr) throw new Error(`backup_list_tables: ${tErr.message}`);

  const data: Record<string, unknown[]> = {};
  const counts: Record<string, number> = {};
  for (const t of (tables ?? []) as { schema_name: string; table_name: string }[]) {
    const key = `${t.schema_name}.${t.table_name}`;
    const rows: unknown[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const { data: page, error } = await admin.rpc("backup_dump_table", {
        p_schema: t.schema_name,
        p_table: t.table_name,
        p_offset: offset,
        p_limit: PAGE,
      });
      if (error) throw new Error(`${key}: ${error.message}`);
      const arr = (page ?? []) as unknown[];
      rows.push(...arr);
      if (arr.length < PAGE) break;
    }
    data[key] = rows;
    counts[key] = rows.length;
  }

  // Storage fayllari (muqovalar, avatarlar va h.k.) — "backups" bucketining o'zidan tashqari.
  const { data: buckets, error: bErr } = await admin.storage.listBuckets();
  if (bErr) throw new Error(`listBuckets: ${bErr.message}`);
  const files: StorageFile[] = [];
  for (const b of buckets ?? []) {
    if (b.id === BUCKET) continue;
    for (const path of await listAll(admin, b.id)) {
      const { data: blob, error } = await admin.storage.from(b.id).download(path);
      if (error || !blob) throw new Error(`download ${b.id}/${path}: ${error?.message ?? "bo'sh"}`);
      const buf = Buffer.from(await blob.arrayBuffer());
      files.push({ bucket: b.id, path, contentType: blob.type || null, size: buf.length, base64: buf.toString("base64") });
    }
  }

  const payload = {
    format: "manbora-backup",
    version: 1,
    created_at: startedAt.toISOString(),
    counts,
    tables: data,
    storage: files,
  };
  const gz = gzipSync(Buffer.from(JSON.stringify(payload)), { level: 9 });

  const { error: upErr } = await admin.storage
    .from(BUCKET)
    .upload(LATEST, gz, { contentType: "application/gzip", upsert: true });
  if (upErr) throw new Error(`upload: ${upErr.message}`);

  const { data: signed, error: sErr } = await admin.storage.from(BUCKET).createSignedUrl(LATEST, 15 * 60);
  if (sErr || !signed) throw new Error(`signed url: ${sErr?.message}`);

  return {
    ok: true,
    createdAt: startedAt.toISOString(),
    url: signed.signedUrl,
    bytes: gz.length,
    tables: Object.keys(counts).length,
    rows: Object.values(counts).reduce((s, n) => s + n, 0),
    files: files.length,
    tookMs: Date.now() - startedAt.getTime(),
  };
}

async function handler(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "Ruxsat berilmadi" }, { status: 401 });
  try {
    return NextResponse.json(await run());
  } catch (e) {
    console.error("backup failed", e);
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

export const GET = handler;
export const POST = handler;
