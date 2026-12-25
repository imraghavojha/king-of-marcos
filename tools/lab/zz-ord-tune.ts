// Scratch, not for the patch: hit rates of several settings of the ordinary player. node … tools/lab/zz-ord-tune.ts 01,06,14 1,2 '{}' '{"wander":0.02}' ...
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { hits, line, shares, type Aim } from './hits.ts';
import { levelFor } from './level.ts';
import { ORDINARY } from './person.ts';
import { pool, worker } from './pool.ts';
import type { Turn } from './curve.ts';

const [ms, ss, ...variants] = process.argv.slice(2);
worker<Turn & { set: string }, Aim>(import.meta.url, async (t) => { Object.assign(ORDINARY, JSON.parse(t.set)); return hits(t, await levelFor(t.mission)); });
if (!process.send) {
  const turns = variants.flatMap((set) => ms.split(',').flatMap((m) => ss.split(',').map((s) => ({ set, mission: CAMPAIGN.find((id) => id.startsWith(m))!, seed: Number(s), crew: 1, minutes: 12, who: 'ordinary' as const })))), got = new Map<string, Aim[]>();
  await pool<Turn & { set: string }, Aim>(fileURLToPath(import.meta.url), turns, '', (t, g) => { const l = got.get(t.set) ?? []; l.push(g); got.set(t.set, l);
    if (l.length === ms.split(',').length * ss.split(',').length) { console.log(`\nSET ${t.set}`); for (const m of new Set(l.map((x) => x.mission))) console.log(line(l.filter((x) => x.mission === m))); const s = shares(l); console.log(`ALL ${s.map((x) => (x * 100).toFixed(1)).join(' / ')} (to 10 m / 10-30 / beyond / all), seconds ${l.map((x) => x.seconds).join(' ')}`); } }, false, 4);
}
