import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import type { ClientContext } from '../../core/context.ts';
import { Damage } from './damage.ts';
import { loadInstances, loadPlants } from './data.ts';
import { nearTrunks, readTrunks } from './trunks.ts';

test('restoring before the courthouse mast gives the trees their crowns back', { skip: !existsSync('assets/built/vegetation/plants.bin') }, async (t) => {
  const assets = {
    buffer: async (file: string) => Uint8Array.from(await readFile('assets/built/' + file)).buffer,
    json: async (file: string) => JSON.parse(await readFile('assets/built/' + file, 'utf8')),
  };
  const ctx = { assets } as unknown as ClientContext, rows = await loadInstances(ctx);
  const trunks = readTrunks(await assets.buffer('vegetation/trunks.bin'));
  const damage = new Damage(await loadPlants(ctx), rows, trunks, {} as never, () => -25);
  const widths = new Map<number, number>();
  damage.onTouched = (tree) => widths.set(tree, 0);
  t.mock.method(Math, 'random', () => 0);
  const drawn = () => { let count = 0; damage.forEachDrawn(() => count++); return count; };
  for (let run = 0; run < 2; run++) {
    for (let i = 0; i <= 9; i++) {
      const z = 676 + 35 * i / 9;
      nearTrunks(trunks, -180.3, z, 7, tree => damage.strip(tree, [-180.3, -13.5 + 4 * i / 9, z], 4.6, 1));
    }
    assert.ok(widths.size > 0 && drawn() > widths.size, 'the mast tore limbs off');
    damage.reset((tree, width) => widths.set(tree, width));
    assert.equal(drawn(), 0);
    for (const [tree, width] of widths) {
      assert.equal(damage.slotOf[tree], 0);
      assert.equal(width, rows.data[tree * 8 + 4]);
    }
  }
});
