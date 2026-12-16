import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('Kitob va hikoya turlari', () => {

  it('/hikoyalar qisqa manzili hikoyalar katalogiga yo‘naltiriladi', async () => {
    const config = require('../next.config.js');
    const redirects = await config.redirects();
    const hikoyalar = redirects.find((r: any) => r.source === '/hikoyalar');
    expect(hikoyalar.destination).toBe('/asarlar?type=serialized_story');
  });


  it('kitob kartochkasida hikoyalar alohida belgilanadi', () => {
    const card = read('src/components/work/WorkCard.tsx');
    expect(card).toContain("work.type === 'serialized_story'");
    expect(card).toContain('{isStory && <span className="font-semibold text-amber-700">Hikoya</span>}');
  });

});
