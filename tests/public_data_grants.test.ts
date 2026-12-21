import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PUBLIC_AUTHOR_COLUMNS } from '@/lib/db/publicAuthor';

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const columns = (list: string) => list.split(',').map((c) => c.trim()).filter(Boolean).sort();

describe('yozuvchining shaxsiy ma’lumotlari', () => {
  it('kod so‘raydigan ustunlar bazadagi ruxsat bilan bir xil', () => {
    const sql = read('supabase/migrations/074_protect_writer_private_columns.sql');
    const granted = sql.match(/GRANT SELECT \(([^)]+)\)/)![1];
    expect(columns(PUBLIC_AUTHOR_COLUMNS)).toEqual(columns(granted));
  });

  it('ariza ma’lumotlari ochiq ustunlar qatorida yo‘q', () => {
    for (const secret of ['phone', 'full_name', 'region', 'telegram_username', 'experience', 'rejection_reason']) {
      expect(columns(PUBLIC_AUTHOR_COLUMNS)).not.toContain(secret);
    }
  });
});
