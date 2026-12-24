// Asks the ground of the whole city and the one of another checkout for heights: every answer has to be the same bit for bit.
//   node --experimental-strip-types --no-warnings tests/needs/speed/ground.ts <other checkout> [questions]
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Session } from '../../../src/lab/session.ts';
import { HeightField } from '../../../src/shared/height.ts';
import { levelFor } from '../../../tools/lab/level.ts';

const { HeightField: Old } = await import(pathToFileURL(join(process.argv[2], 'src/shared/height.ts')).href) as { HeightField: typeof HeightField };
const most = +(process.argv[3] ?? 2e6), one = new Session({ mission: '07-high-water', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor('07-high-water'))()).game.world.ground!;
const old = Object.assign(Object.create(Old.prototype), one) as HeightField, now = Object.assign(Object.create(HeightField.prototype), one, { over: new Map() }) as HeightField;
let seed = 11;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), { solids } = one, spent = [0, 0];
let on = 0;
for (let k = 0; k < most; k += 200) {
  // Round one of the ramps, stairs, kerbs and dams, on its corners and edges too, and now and then anywhere.
  const p = Math.floor((random() * solids.length) / 16) * 16, c = Math.floor(random() * 4) * 3, e = Math.floor(random() * 4) * 3, y = solids[p + 1];
  const list = Array.from({ length: 200 }, (_, i) => { const t = i % 4 === 0 ? random() : i % 4 === 1 ? 0 : 2, wide = i % 4 < 2 ? 0 : i % 4 === 2 ? 3 : 40; return t <= 1 ? [solids[p + c] + (solids[p + e] - solids[p + c]) * t, solids[p + c + 2] + (solids[p + e + 2] - solids[p + c + 2]) * t] : [solids[p] + (random() - 0.5) * wide, solids[p + 2] + (random() - 0.5) * wide]; });
  const [a, b] = [old, now].map((g, n) => {
    const from = performance.now(), out: (number | string)[] = [];
    for (const [x, z] of list) out.push(g.heightAt(x, z), g.heightAt(x, z, 'ground'), g.heightAt(x, z, y), g.heightAt(x, z, y - 2), g.heightAt(x, z, 'tunnel'), g.surfaceAt(x, z));
    spent[n] += performance.now() - from;
    return out;
  });
  const wrong = a.findIndex((v, i) => !Object.is(v, b[i]));
  if (wrong >= 0) { console.log(`at ${list[Math.floor(wrong / 6)]}, answer ${wrong % 6}: ${b[wrong]}, was ${a[wrong]}`); process.exit(1); }
  for (let i = 0; i < a.length; i += 6) if (a[i] !== one.terrainHeight(list[i / 6][0], list[i / 6][1])) on++;
}
console.log(`${most} points, six answers each, ${on} on something built, every answer the same  ${spent.map((v) => v.toFixed(0)).join(' → ')} ms, the first look at each place included`);
