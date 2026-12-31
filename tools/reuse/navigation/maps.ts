// Experiment D, step 2: the map alone. node … maps.ts <mission> <recast|navcat> [cs] [radius] [error] [pairs]. ONLY=1: without ours
import { Session } from '../../../src/lab/session.ts';
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { both, Cut, MAN, navcat, recast, type P3 } from './candidates.ts';
import { bodyOf, dice, metres, stepOf, Truth, walks } from './judge.ts';
import { ms, open, tiles } from './level.ts';
void Session;
const [id, which = 'recast', cs = '0.1', radius = '0.41', error = '1.1', N = '1000'] = process.argv.slice(2), detail = 6, only = !!process.env.ONLY;
const T0 = performance.now(), g = await open(id), w = g.world, l = g.land, o = { ...MAN, cs: +cs, tile: Math.round(14.88 / +cs), detail, radius: +radius, error: +error };
const say = (k: string, v: unknown) => console.log(`${((performance.now() - T0) / 1000).toFixed(1)}s ${k}`, JSON.stringify(v));
const list = tiles(g, o.tile * o.cs), make1 = which.startsWith('navcat') ? navcat : recast, c = await (which.endsWith('2') ? both(make1, list, o) : make1(list, o));
let cut!: Cut, make = 0, build = 0, worst = 0, tris = 0;
make += ms(() => { cut = new Cut(w, c.size, 1); });
for (const [a, b] of list) { let m!: ReturnType<Cut['mesh']>; make += ms(() => { m = cut.mesh(a, b); }); tris += m.indices.length / 3; const t = c.tile(a, b, m); build += t; worst = Math.max(worst, t); }
say('build', { id, which, cs: o.cs, radius: o.radius, error: o.error, tiles: list.length, triangles: tris, triangles_ms: Math.round(make), library_ms: Math.round(build), worst_tile_ms: +worst.toFixed(1), polys: c.polys(), kB: Math.round(c.bytes() / 1000) });
if (which.startsWith('navcat')) say('gzip', { kB: Math.round(gzipSync(JSON.stringify(c.raw.nm.tiles)).length / 1000) });
else { const s = c.raw.core.exportNavMesh(c.raw.nm); say('gzip', { kB: Math.round(gzipSync(s).length / 1000), raw: Math.round(s.length / 1000) }); }
// Places for the pairs: only where the regions of the acts are, reached by the judge from the start.
const inside = new Set(tiles(g, 4).map((t) => t.join())), start = (g.mission.starts?.[0] ?? g.mission.start) as P3,
  // Every place a mission names, as our map begins at them too.
  seeds = [start, ...g.mission.acts!.flatMap((a) => a.region.map((n) => g.mission.areas[n].center as P3))];
let truth!: Truth;
const flood = ms(() => { truth = new Truth(w, [[...(g.s.players[0].position as P3)] as P3, ...seeds], (x, z) => inside.has(Math.floor(x / 4) + ',' + Math.floor(z / 4)), 1.5e6); });
const sizes: Record<number, number> = {}; for (const p of truth.part) sizes[p] = (sizes[p] ?? 0) + 1;
say('judge', { places: truth.x.length, pieces: Object.values(sizes).sort((a, b) => b - a).slice(0, 6), ms: Math.round(flood) });
const roll = dice(7), pairs: [P3, P3][] = [], n = truth.x.length, pick = (i: number): P3 => [truth.x[i], truth.y[i], truth.z[i]];
for (let k = 0; k < 4e5 && pairs.length < +N; k++) { const a = Math.floor(roll() * n), b = Math.floor(roll() * n), d = Math.hypot(truth.x[a] - truth.x[b], truth.z[a] - truth.z[b]); if (truth.part[a] === truth.part[b] && d > 8 && d < 100) pairs.push([pick(a), pick(b)]); }
type Way = (a: P3, b: P3) => P3[] | null;
const trail = (k: number[], a: P3, b: P3): P3[] => { const out: P3[] = [a]; for (let i = 0; i < k.length; i += 3) out.push([k[i], k[i + 1], k[i + 2]]); out.push(b); return out; };
const ask = (corners: boolean): Way => (a, b) => {
  const s = l.near(a, 2), e = l.near(b, 2);
  if (s < 0 || e < 0) return null;
  l.spread(s, 60000, e);
  if (l.cost(e) < 0) return null;
  return trail(corners ? l.route(e)! : l.trail(e).flatMap((i) => l.point(i)), a, b);
};
const ways: Record<string, Way> = { ...(only ? {} : { 'ours, squares': ask(false), 'ours, corners': ask(true) }), [which]: (a, b) => c.way(a, b) }, found: Record<string, (P3[] | null)[]> = {}, faults: Record<string, unknown[]> = {};
for (const [name, f] of Object.entries(ways)) { found[name] = []; const t = ms(() => { for (const [a, b] of pairs) found[name].push(f(a, b)); }); say(name, { ms_a_way: +(t / pairs.length).toFixed(3) }); }
const body = bodyOf(w), step = stepOf(w), good: Record<string, (number | null)[]> = {};
for (const name of Object.keys(ways)) {
  const sum: Record<string, number> = { found: 0, none: 0, solid: 0, edge: 0, elsewhere: 0, 'solid at an end': 0, 'a step of a soldier refused': 0 };
  faults[name] = []; good[name] = [];
  found[name].forEach((p, i) => {
    if (!p) { sum.none++; good[name].push(null); if (faults[name].length < 60) faults[name].push({ why: 'none', at: pairs[i][0], a: pairs[i][0], b: pairs[i][1] }); return; }
    sum.found++;
    const e = walks(w, p, pairs[i][1], body);
    if (walks(w, p, pairs[i][1], step)?.why === 'solid') sum['a step of a soldier refused']++;
    good[name].push(e ? null : metres(p));
    if (e) { const end = e.why === 'solid' && (e.leg <= 1 || e.leg >= p.length - 1); sum[end ? 'solid at an end' : e.why]++; if (faults[name].length < 60) faults[name].push({ ...e, a: pairs[i][0], b: pairs[i][1] }); }
  });
  say(name, sum);
}
const names = Object.keys(ways), long: Record<string, number[]> = Object.fromEntries(names.map((k) => [k, []]));
pairs.forEach((_, i) => { const best = Math.min(...names.map((k) => good[k][i] ?? Infinity)); if (best < 1e8) for (const k of names) if (good[k][i]) long[k].push(good[k][i]! / best); });
for (const k of names) { const s = long[k].sort((a, b) => a - b); say(k + ' longer', { middle: +s[s.length >> 1]?.toFixed(3), over15: s.filter((v) => v > 1.15).length, of: s.length }); }
writeFileSync(`/tmp/reuse-d/out/faults-${id}-${which}-${cs}-${radius}-${error}.json`, JSON.stringify(faults));
process.exit(0);
