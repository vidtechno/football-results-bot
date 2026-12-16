import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('Public profile and free chapter synchronization', () => {
  it('syncs public author identity and invalidates catalogue caches', () => {
    const route = read('src/app/api/user/profile/route.ts');
    expect(route).toContain("authorUpdates.pen_name = updates.display_name");
    expect(route).toContain("revalidateTag('public-catalogue')");
    expect(route).toContain('revalidatePath(`/mualliflar/${updated.username}`)');
  });

  it('keeps public author names aligned at database level', () => {
    const migration = read('supabase/migrations/038_fix_public_author_and_free_preview.sql');
    expect(migration).toContain('CREATE TRIGGER trg_sync_author_public_name');
    expect(migration).toContain('SET pen_name = NEW.display_name');
  });


});
