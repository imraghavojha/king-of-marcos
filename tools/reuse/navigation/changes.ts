// Experiment D: a wall breaks. What each map needs until the way through it is known, and whether it is. Also: one field for everybody instead of a way for each.
// node … changes.ts <mission> <metres a tile>
import { Cut, MAN, navcat, recast, type P3 } from './candidates.ts';
import { bodyOf, metres, walks } from './judge.ts';
import { ms, open, tiles } from './level.ts';
const [id, side = '14.9', which = 'recast'] = process.argv.slice(2), g = await open(id), w = g.world, l = g.land, o = { ...MAN, radius: 0.3, tile: Math.round(+side / MAN.cs) }, size = o.tile * o.cs;
const list = tiles(g, size), c = await (which === 'navcat' ? navcat : recast)(list, o), known = new Set(list.map(String)), body = bodyOf(w), q = (v: number[], p: number) => +[...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * p))]?.toFixed(2);
let cut = new Cut(w, size, 1), whole = 0;
const one: number[] = [];
for (const [a, b] of list) { const t = c.tile(a, b, cut.mesh(a, b)); one.push(t); whole += t; }
console.log(JSON.stringify({ id, which, tile_m: +size.toFixed(1), tiles: list.length, whole_ms: Math.round(whole), tile_ms: { middle: q(one, 0.5), p99: q(one, 0.99), worst: q(one, 1) }, polys: c.polys() }));
// Our way there, as in maps.ts.
const ours = (a: P3, b: P3) => { const s = l.near(a, 1), e = l.near(b, 1); if (s < 0 || e < 0) return null; l.spread(s, 400, e); const r = l.cost(e) < 0 ? null : l.route(e)!; if (!r) return null; const out: P3[] = []; for (let i = 0; i < r.length; i += 3) out.push([r[i], r[i + 1], r[i + 2]]); return out; };
// Walls with floor on both sides, that both maps know no short way through.
const fx: any = { events: [], random: () => 0.5, crush: () => {} }, T: Record<string, number[]> = { 'ours, first tick': [], 'ours, ticks till done': [], 'ours, all of it': [], 'library, mesh': [], 'library, tiles': [], 'tiles a wall': [] };
const got = { walls: 0, 'really open': 0, 'ours open': 0, 'library open': 0 };
for (let i = 0; i < w.boxes.length && got.walls < 40; i += 5) {
  const { panel: p, c: C, s: S } = w.boxes[i];
  if (!w.active(i) || p.furnishing || !['wall', 'partition'].includes(p.kind) || p.half[0] < 0.6 || p.half[1] < 0.9 || Math.abs(p.pitch) > 0.01) continue;
  const foot = p.center[1] - p.half[1], place = (d: number): P3 => { const x = p.center[0] + S * d, z = p.center[2] + C * d; return [x, w.groundHeight(x, z, foot + 0.6), z]; }, a = place(1.6), b = place(-1.6);
  if (Math.abs(a[1] - foot) > 0.4 || Math.abs(b[1] - foot) > 0.4 || body(...a) || body(...b) || !known.has([Math.floor(a[0] / size), Math.floor(a[2] / size)].join())) continue;
  // Only where our map has ground on both sides: tiles reach further than the regions of the acts.
  if (l.near(a, 1) < 0 || l.near(b, 1) < 0) continue;
  const o0 = ours(a, b), c0 = c.way(a, b);
  if (!walks(w, [a, b], b, body) || (o0 && metres(o0) < 6) || (c0 && metres(c0) < 6)) continue;
  got.walls++;
  w.stale.length = 0;
  w.damage(fx, i, Infinity, [0, 0, 0], p.center);
  T['ours, first tick'].push(ms(() => { l.refresh(w.stale); l.settle(250); }));
  const rects = w.stale.map((r) => [...r]);
  w.stale.length = 0;
  let n = 1, all = T['ours, first tick'].at(-1)!;
  while (l.busy) { n++; all += ms(() => l.settle(250)); }
  T['ours, ticks till done'].push(n); T['ours, all of it'].push(all);
  const hit = new Set<string>();
  for (const [x0, z0, x1, z1] of rects) for (let x = Math.floor((x0 - 0.8) / size); x <= Math.floor((x1 + 0.8) / size); x++) for (let z = Math.floor((z0 - 0.8) / size); z <= Math.floor((z1 + 0.8) / size); z++) if (known.has(x + ',' + z)) hit.add(x + ',' + z);
  let mesh = 0, lib = 0;
  for (const k of hit) { const [x, z] = k.split(',').map(Number); let m!: ReturnType<Cut['mesh']>; mesh += ms(() => { m = cut.mesh(x, z); }); lib += c.tile(x, z, m); }
  T['library, mesh'].push(mesh); T['library, tiles'].push(lib); T['tiles a wall'].push(hit.size);
  // A new space, because the old one still holds the wall.
  const open = !walks(w, [a, b], b, bodyOf(w)), short = (r: P3[] | null) => !!r && metres(r) < 6;
  if (open) { got['really open']++; if (short(ours(a, b))) got['ours open']++; if (short(c.way(a, b))) got['library open']++; }
}
console.log(JSON.stringify({ ...got, ms: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, { middle: q(v, 0.5), worst: q(v, 1) }])) }));
// 1,500 men, one goal: our field, a way for each, and one search over the polygons for all of them.
const goal = l.near(g.s.players[0].position, 6), n = l.spread(goal, 110), men = Array.from({ length: 1500 }, (_, k) => l.point(l.reached[Math.floor((k * n) / 1500)]) as P3), { Field } = await import('../../../src/sim/land.ts'), f = new Field(), G = l.point(goal) as P3;
f.fill(l, goal, G[0], G[2], 0, 0, 0, 120);
const field = [0, 1, 2, 3, 4].map(() => ms(() => f.fill(l, goal, G[0], G[2], 0, 0, 0, 120))), each = ms(() => { for (const p of men) c.way(p, G); });
const out: any = { squares: f.count, 'our field, ms': q(field, 0.5), 'a way for each of 1500, ms': +each.toFixed(1) };
if (which === 'recast') {
  const Q = c.raw.query(), v = (p: P3) => ({ x: p[0], y: p[1], z: p[2] }), A = Q.findNearestPoly(v(G), { halfExtents: { x: 1, y: 1, z: 1 } });
  let r: any; const t = [0, 1, 2, 3, 4].map(() => ms(() => { r = Q.findPolysAroundCircle(A.nearestRef, A.nearestPoint, 120, { maxPolys: 30000 }); }));
  Object.assign(out, { 'one search over the polygons, ms': q(t, 0.5), polygons: r.resultCount });
  // Each man: which polygon is he on, and the next corner through at most eight polygons.
  const next = new Map<number, number>(); r.resultRefs.forEach((x: number, i: number) => next.set(x, r.resultParents[i]));
  let none = 0;
  const per = ms(() => { for (const p of men) { const s = Q.findNearestPoly(v(p), { halfExtents: { x: 0.8, y: 0.8, z: 0.8 } }), chain: number[] = []; for (let k = s.nearestRef; k && chain.length < 8; k = next.get(k) ?? 0) chain.push(k); if (chain.length < 1 || !next.has(s.nearestRef)) { none++; continue; } const e = chain.length < 8 ? G : null, to = e ? v(e) : Q.closestPointOnPoly(chain[chain.length - 1], s.nearestPoint).closestPoint; Q.findStraightPath(s.nearestPoint, to, chain, { maxStraightPathPoints: 3 }); } });
  Object.assign(out, { 'next corner for 1500, ms': +per.toFixed(1), without: none });
}
console.log(JSON.stringify(out));
process.exit(0);
