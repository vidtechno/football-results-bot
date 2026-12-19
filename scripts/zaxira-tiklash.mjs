#!/usr/bin/env node
// Manbora zaxira nusxasidan (manbora-zaxira-YYYY-MM-DD.json.gz) tiklash.
//
// 1) SQL fayl yaratish (foydalanuvchilar, kitoblar, boblar, hamyonlar — hammasi):
//      node scripts/zaxira-tiklash.mjs sql manbora-zaxira-2026-12-20.json.gz > tiklash.sql
//    Keyin yangi Supabase loyihada avval supabase/migrations dagi migratsiyalarni qo'llang,
//    so'ng tiklash.sql ni psql orqali ishga tushiring:
//      psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f tiklash.sql
//
// 2) Fayllarni (muqovalar, avatarlar) qayta yuklash:
//      SUPABASE_URL=https://xxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... \
//      node scripts/zaxira-tiklash.mjs fayllar manbora-zaxira-2026-12-20.json.gz
//
// 3) Faqat ichidagini ko'rish:
//      node scripts/zaxira-tiklash.mjs info manbora-zaxira-2026-12-20.json.gz

import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { randomBytes } from "node:crypto";

const [mode, file] = process.argv.slice(2);
if (!mode || !file) {
  console.error("Foydalanish: node scripts/zaxira-tiklash.mjs <info|sql|fayllar> <zaxira.json.gz>");
  process.exit(1);
}

const backup = JSON.parse(gunzipSync(readFileSync(file)).toString("utf8"));
if (backup.format !== "manbora-backup") {
  console.error("Bu Manbora zaxira fayli emas.");
  process.exit(1);
}

// Tiklash tartibi: avval auth, keyin storage.buckets, keyin public jadvallar.
const ORDER = (key) => (key.startsWith("auth.users") ? 0 : key.startsWith("auth.") ? 1 : key.startsWith("storage.") ? 2 : 3);
const tableKeys = Object.keys(backup.tables).sort((a, b) => ORDER(a) - ORDER(b) || a.localeCompare(b));

function ident(s) {
  return '"' + String(s).replace(/"/g, '""') + '"';
}
function lit(s) {
  return "'" + String(s).replace(/'/g, "''") + "'";
}

if (mode === "info") {
  console.log(`Zaxira sanasi: ${backup.created_at}`);
  for (const k of tableKeys) console.log(`${k.padEnd(45)} ${backup.tables[k].length}`);
  const bytes = backup.storage.reduce((s, f) => s + f.size, 0);
  console.log(`Fayllar: ${backup.storage.length} ta, ${(bytes / 1024 / 1024).toFixed(2)} MB`);
} else if (mode === "sql") {
  const out = [];
  out.push(`-- Manbora zaxirasi: ${backup.created_at}`);
  out.push("begin;");
  // Triggerlar va tashqi kalit tekshiruvlarini vaqtincha o'chirish (tartibdan qat'i nazar yuklash uchun)
  out.push("set local session_replication_role = replica;");
  for (const key of tableKeys) {
    const rows = backup.tables[key];
    if (!rows.length) continue;
    const [schema, table] = key.split(".");
    for (let i = 0; i < rows.length; i += 200) {
      const json = JSON.stringify(rows.slice(i, i + 200));
      let tag;
      do tag = "zx" + randomBytes(6).toString("hex");
      while (json.includes(tag));
      out.push(`do $blk$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ',' order by ordinal_position) into cols
  from information_schema.columns
  where table_schema = ${lit(schema)} and table_name = ${lit(table)} and is_generated = 'NEVER';
  if cols is null then raise notice 'Jadval topilmadi: %', ${lit(key)}; return; end if;
  execute format('insert into %s (%s) overriding system value select %s from jsonb_populate_recordset(null::%s, $1) on conflict do nothing',
    ${lit(ident(schema) + "." + ident(table))}, cols, cols, ${lit(ident(schema) + "." + ident(table))})
  using $${tag}$${json}$${tag}$::jsonb;
end $blk$;`);
    }
  }
  // Identity ketma-ketliklarini (analytics_events.id va h.k.) eng katta qiymatga moslash
  out.push(`do $seq$
declare r record;
begin
  for r in select table_schema, table_name, column_name from information_schema.columns
           where table_schema = 'public' and is_identity = 'YES' loop
    execute format('select setval(pg_get_serial_sequence(%L, %L), coalesce((select max(%I) from %I.%I), 1))',
      r.table_schema || '.' || r.table_name, r.column_name, r.column_name, r.table_schema, r.table_name);
  end loop;
end $seq$;`);
  out.push("commit;");
  process.stdout.write(out.join("\n") + "\n");
} else if (mode === "fayllar") {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("SUPABASE_URL va SUPABASE_SERVICE_ROLE_KEY kerak.");
    process.exit(1);
  }
  let ok = 0;
  for (const f of backup.storage) {
    const path = f.path.split("/").map(encodeURIComponent).join("/");
    const res = await fetch(`${url}/storage/v1/object/${f.bucket}/${path}`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        apikey: key,
        "content-type": f.contentType || "application/octet-stream",
        "x-upsert": "true",
      },
      body: Buffer.from(f.base64, "base64"),
    });
    if (res.ok) ok++;
    else console.error(`Xato: ${f.bucket}/${f.path} — ${res.status} ${await res.text()}`);
  }
  console.log(`Yuklandi: ${ok}/${backup.storage.length}`);
} else {
  console.error("Noma'lum rejim:", mode);
  process.exit(1);
}
