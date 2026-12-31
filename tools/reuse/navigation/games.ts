// Experiment D, step 5: the known bad cases, in the real game with everything else of ours. The switch is here and nowhere in src: Land.route and the next step of a Flow answer with the navmesh.
// node … games.ts riders <ours|recast> <turn>          riders sent home, 04 Out (tests/missions/horses-firm.test.ts)
// node … games.ts chase <ours|recast> <mission> <act|-> <seed>   24 men come after a player who stands still
// node … games.ts home <ours|recast> <mission> <act|-> <seed> <x> <y> <z>   24 men are sent home from there, along Land.route
// node … games.ts spot <mission> <x> <y> <z>             60 ways from and to a known bad place, both maps
import { writeFileSync } from 'node:fs';
import { spawn } from '../../../src/sim/army.ts';
import { leads } from '../../../src/sim/entrance.ts';
import { fits } from '../../../src/sim/horse.ts';
import { Land } from '../../../src/sim/land.ts';
import { Flow } from '../../../src/sim/navigation.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { Cut, MAN, recast, type P3 } from './candidates.ts';
import { bodyOf, dice, walks } from './judge.ts';
import { open, tiles } from './level.ts';
type G = Awaited<ReturnType<typeof open>>;
/** The navmesh round a place, for several widths. The first that knows a way gives it. */
async function mesh(g: G, at: readonly number[], radii: number[], far = 90) {
  const maps: Awaited<ReturnType<typeof recast>>[] = [];
  for (const [radius, height] of radii.map((r) => [r, r > 0.5 ? 2.3 : 1.7])) { const o = { ...MAN, radius, height, tile: 128 }, size = o.tile * o.cs, list = tiles(g, size).filter(([a, b]) => Math.abs((a + 0.5) * size - at[0]) < far && Math.abs((b + 0.5) * size - at[2]) < far), c = await recast(list, o), cut = new Cut(g.world, size, 1.5); for (const [a, b] of list) c.tile(a, b, cut.mesh(a, b)); maps.push(c); }
  const used = maps.map(() => 0); let none = 0;
  return { used, none: () => none, way(a: P3, b: P3) { for (let k = 0; k < maps.length; k++) { const w = maps[k].way(a, b); if (w) { used[k]++; return w; } } none++; return null; } };
}
const [mode, ...rest] = process.argv.slice(2), still = (g: G, spot: Vec3) => { const p = g.s.players[0]; p.health = 100; p.position = [...spot]; p.velocity = [0, 0, 0]; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); };
/** From here on every way of this game comes from the navmesh. */
function swap(g: G, m: Awaited<ReturnType<typeof mesh>>) {
  const own = Land.prototype.route;
  g.land.route = function (to: number) { const t = this.trail(to); if (!t.length) return; const w = m.way(this.point(t[0]) as P3, this.point(to) as P3); return w ? w.flat() : own.call(this, to); };
  const f = g.crowd.flows[0], next = f.next.bind(f), toward = f.toward.bind(f); let corner: P3 | null = null;
  f.next = (x, z, w, y = 0) => { const k = next(x, z, w, y), way = m.way([x, y, z], g.s.players[0].position as P3); corner = way && way.length > 1 ? (Math.hypot(way[1][0] - x, way[1][2] - z) < 0.25 && way[2] ? way[2] : way[1]) : null; return corner ? Math.max(0, k) : k; };
  f.toward = (k, x, z) => { if (corner) { f.turnX = corner[0]; f.turnZ = corner[2]; } else toward(k, x, z); };
  void Flow;
}
if (mode === 'riders') {
  const [who, turn] = [rest[0], +rest[1]], wall: Vec3 = [1349.5, -36.0, -217.2], g = await open('04-new-year', 'Out', 3 + turn), w = g.world, v = g.s.army.view, m = who === 'recast' ? await mesh(g, wall, [0.7, 0.5, 0.41], 160) : null;
  if (m) swap(g, m);
  // Word for word the places of the test.
  const at = (r: number, k: number): Vec3 | undefined => { for (let n = 0; n < 16; n++) { const a = (k + n / 16) * 2 * Math.PI, x = wall[0] + Math.sin(a) * r, z = wall[2] + Math.cos(a) * r, y = w.groundHeight(x, z, wall[1] + 1); if (Math.abs(y - wall[1]) < 0.8 && fits(w, x, y, z, 0, true) && fits(w, x, y, z, Math.PI / 2, true)) return [x, y, z]; } };
  let stands: Vec3 | undefined;
  for (let n = 0; n < 160 && !stands; n++) { const a = (turn / 4 + n / 32) * 2 * Math.PI, r = 0.8 + 0.7 * (n >> 5), x = wall[0] + Math.sin(a) * r, z = wall[2] + Math.cos(a) * r, y = w.groundHeight(x, z, wall[1] + 1); if (Math.abs(y - wall[1]) < 0.8 && !w.blocked(x, y + 0.1, z, 0.34, 1.7) && ![0, 0.8, 1.6, 2.4].some((yaw) => fits(w, x, y, z, yaw, true))) stands = [x, y, z]; }
  stands ??= at(4, turn / 4)!;
  g.s.players[0].vehicle = null;
  for (const spot of [0.35, 0.5, 0.65].map((k) => at(12, turn / 4 + k)).filter((x) => x !== undefined)) spawn(g, { unit: 'cavalry', at: spot, group: 'firm/test' } as never);
  const group = g.s.army.groups.indexOf('firm/test'), mine = [...v.id.subarray(0, v.count)].filter((_, i) => g.s.army.group[i] === group), run: Record<number, number> = {}, stood: Record<number, number> = {}, trail: Record<number, P3[]> = {};
  let inside = 0, longest = 0, seen = 0, stand = 0;
  for (let t = 0; t < 750; t++) {
    still(g, stands);
    if (t === 60) for (let i = 0; i < v.count; i++) if (mine.includes(v.id[i])) leads(g, i);
    for (let i = 0; i < v.count; i++) if (mine.includes(v.id[i]) && g.s.army.hp[i] > 0 && v.unit[i] === UNITS.indexOf('cavalry') && !g.s.army.stun[i]) {
      const k = v.id[i], q = (trail[k] ??= []); q.push([v.x[i], v.y[i], v.z[i]]); seen++;
      const deep = !fits(w, v.x[i], v.y[i], v.z[i], v.yaw[i]); run[k] = deep ? (run[k] ?? 0) + 1 : 0; if (deep) inside++; longest = Math.max(longest, run[k]);
      const was = q[q.length - 31]; stood[k] = t > 90 && was && g.s.army.exiting[i] === 1 && Math.hypot(v.x[i] - was[0], v.z[i] - was[2]) < 0.15 ? (stood[k] ?? 0) + 1 : 0; stand = Math.max(stand, stood[k]);
    }
  }
  const ends = Object.values(trail).map((q) => Math.round(Math.hypot(q.at(-1)![0] - stands![0], q.at(-1)![2] - stands![2])));
  console.log(JSON.stringify({ mode, who, turn, riders: mine.length, seen, 'ticks in a wall': inside, 'longest in a wall': longest, 'longest stand, s': stand ? +((stand + 30) / 30).toFixed(1) : 0, 'metres away at the end': ends, ...(m ? { 'ways by width 0.7 0.5 0.41': m.used, 'left to ours': m.none() } : {}) }));
  writeFileSync(`/tmp/reuse-d/out/riders-${who}-${turn}.json`, JSON.stringify({ stands, trail }));
}
if (mode === 'chase') {
  const [who, id, act, seed] = rest, g = await open(id, act === '-' ? undefined : act, +seed), l = g.land, v = g.s.army.view, p = g.s.players[0], spot = [...p.position] as Vec3, start = l.near(p.position, 6), n = l.spread(start, 34), far: number[] = [], roll = dice(+seed), m = who === 'recast' ? await mesh(g, spot, [0.41, 0.3], 60) : null;
  if (m) swap(g, m);
  for (let k = 0; k < n; k++) if (l.cost(l.reached[k]) >= 22) far.push(l.reached[k]);
  const from = Array.from({ length: 24 }, () => l.point(far[Math.floor(roll() * far.length)]));
  for (let t = 0; t < 5; t++) still(g, spot);
  for (const at of from) spawn(g, { unit: ['levy', 'spearman', 'manAtArms'][Math.floor(roll() * 3)], at, group: 'chase/test' } as never);
  const group = g.s.army.groups.indexOf('chase/test'), mine = [...v.id.subarray(0, v.count)].filter((_, i) => g.s.army.group[i] === group), q: Record<number, P3[]> = {}, stood: Record<number, number> = {}, worst: Record<number, number> = {}, near = new Map<number, number>(); let jumps = 0;
  const moves = ['walk', 'run'].map((a) => ANIMS.indexOf(a as never));
  for (let t = 0; t < 900; t++) {
    still(g, spot);
    for (let i = 0; i < v.count; i++) { const k = v.id[i]; if (!mine.includes(k) || !(g.s.army.hp[i] > 0)) continue; const list = (q[k] ??= []), last = list.at(-1), was = list[list.length - 30], d = Math.hypot(v.x[i] - spot[0], v.z[i] - spot[2]); list.push([v.x[i], v.y[i], v.z[i]]); if (last && Math.hypot(last[0] - v.x[i], last[2] - v.z[i]) > 0.5) jumps++; if (d < 5 && Math.abs(v.y[i] - spot[1]) < 1.5 && !near.has(k)) near.set(k, t);
      stood[k] = was && !near.has(k) && moves.includes(v.anim[i]) && Math.hypot(v.x[i] - was[0], v.z[i] - was[2]) < 0.15 ? (stood[k] ?? 0) + 1 : 0; worst[k] = Math.max(worst[k] ?? 0, stood[k]); }
  }
  const when = [...near.values()].sort((a, b) => a - b);
  console.log(JSON.stringify({ mode, who, id, act, seed: +seed, men: mine.length, 'with him after 30 s': near.size, 'middle, s': when.length ? +(when[when.length >> 1] / 30).toFixed(1) : null, 'walked on the spot longer than a second': Object.values(worst).filter((x) => x > 0).length, 'longest, s': +((Math.max(0, ...Object.values(worst)) + 30) / 30).toFixed(1), jumps, ...(m ? { ways: m.used, 'left to ours': m.none() } : {}) }));
}
if (mode === 'home') {
  const [who, id, act, seed, ...xyz] = rest, at = xyz.map(Number) as Vec3, g = await open(id, act === '-' ? undefined : act, +seed), l = g.land, v = g.s.army.view, body = bodyOf(g.world), roll = dice(+seed), k = l.near(at, 6), m = who === 'recast' ? await mesh(g, at, [0.41, 0.3], 160) : null;
  if (m) swap(g, m);
  const n = l.spread(k, 8), from = Array.from({ length: 24 }, () => l.point(l.reached[Math.floor(roll() * n)])), spot = [...g.s.players[0].position] as Vec3;
  for (const a of from) spawn(g, { unit: ['levy', 'spearman', 'manAtArms'][Math.floor(roll() * 3)], at: a, group: 'home/test' } as never);
  const group = g.s.army.groups.indexOf('home/test'), mine = [...v.id.subarray(0, v.count)].filter((_, i) => g.s.army.group[i] === group), q: Record<number, P3[]> = {}, stood: Record<number, number> = {}, worst: Record<number, number> = {}; let led = 0, wall = 0, seen = 0, jumps = 0;
  // What is before him while he stands? In the order asked: the first that is true.
  const why: Record<string, number> = {}, solid = (i: number, X: number, Z: number) => { const d = Math.hypot(X, Z) || 1; return [0.35, 0.7].some((r) => { const x = v.x[i] + (X / d) * Math.min(r, d), z = v.z[i] + (Z / d) * Math.min(r, d), y = g.world.groundHeight(x, z, v.y[i] + 0.45); return Math.abs(y - v.y[i]) > 0.8 || body(x, y, z) || g.world.blocked(x, y, z, 0.26, 1.6); }); };
  const off = (ax: number, az: number, bx: number, bz: number, x: number, z: number) => { const L = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L)); return Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z); };
  const reason = (i: number) => {
    const a = g.s.army, h = g.s.herds.find((o) => o.group === a.group[i]), c = a.herd[i];
    if (a.stun[i] || a.thrown[i] || a.climb[i] || a.startle[i] || a.flinch[i]) return 'stunned, thrown, startled';
    if (!h || !c) return 'has no way';
    if (v.anim[i] === ANIMS.indexOf('idle')) return 'has arrived';
    // The lane that src/sim/herd.ts gives him beside the way, word for word, and the way itself.
    const ax = h.way[c * 2 - 2], az = h.way[c * 2 - 1], bx = h.way[c * 2], bz = h.way[c * 2 + 1], l = Math.max(0.1, Math.hypot(bx - ax, bz - az)), lane = (((v.look[i] * 37) % 101) / 100 - 0.5) * h.width;
    const X = bx - ((bz - az) / l) * lane - v.x[i], Z = bz + ((bx - ax) / l) * lane - v.z[i], d = Math.hypot(X, Z) || 1;
    if (solid(i, X, Z)) return solid(i, bx - v.x[i], bz - v.z[i]) ? `solid towards the way, ${c === 1 ? 'first corner' : 'later corner'}, ${Math.hypot(ax - v.x[i], az - v.z[i]) < 0.6 || off(ax, az, bx, bz, v.x[i], v.z[i]) < 0.6 ? 'on the way' : 'beside it'}` : 'solid towards his lane, free towards the way';
    for (let j = 0; j < v.count; j++) if (j !== i && a.hp[j] > 0 && Math.abs(v.y[j] - v.y[i]) < 1.2 && Math.hypot(v.x[j] - v.x[i] - (X / d) * 0.45, v.z[j] - v.z[i] - (Z / d) * 0.45) < 0.45) return 'a man before him';
    return 'nothing before him';
  };
  for (let t = 0; t < 810; t++) {
    still(g, spot);
    if (t === 60) for (let i = 0; i < v.count; i++) if (mine.includes(v.id[i]) && g.s.army.hp[i] > 0 && leads(g, i)) led++;
    if (t > 60) for (let i = 0; i < v.count; i++) { const e = v.id[i]; if (!mine.includes(e) || !(g.s.army.hp[i] > 0) || g.s.army.exiting[i] !== 1) continue; const list = (q[e] ??= []), last = list.at(-1), was = list[list.length - 30]; list.push([v.x[i], v.y[i], v.z[i]]); seen++; if (t % 5 === 0 && body(v.x[i], v.y[i], v.z[i])) wall++; if (last && Math.hypot(last[0] - v.x[i], last[2] - v.z[i]) > 0.5) jumps++; stood[e] = was && Math.hypot(v.x[i] - was[0], v.z[i] - was[2]) < 0.15 ? (stood[e] ?? 0) + 1 : 0; worst[e] = Math.max(worst[e] ?? 0, stood[e]); if (stood[e]) { const r = reason(i); why[r] = (why[r] ?? 0) + 1; } }
  }
  const all = Object.values(q), gone = all.map((e) => Math.hypot(e.at(-1)![0] - e[0][0], e.at(-1)![2] - e[0][2])).sort((a, b) => a - b), long = Object.values(worst);
  console.log(JSON.stringify({ mode, who, id, act, seed: +seed, sent: led, 'stood longer than a second': long.filter((x) => x > 1).length, 'longest, s': +((Math.max(0, ...long) + 30) / 30).toFixed(1), 'stood, share of the time': +(all.reduce((s, e) => { let n = 0; for (let i = 30; i < e.length; i++) if (Math.hypot(e[i][0] - e[i - 30][0], e[i][2] - e[i - 30][2]) < 0.15) n++; return s + n; }, 0) / Math.max(1, seen)).toFixed(3), 'metres away, middle': gone.length ? +gone[gone.length >> 1].toFixed(1) : null, 'in something, of looks': `${wall} of ${Math.round(seen / 5)}`, jumps, 'ticks stood, by what was before him': why, ...(m ? { ways: m.used, 'left to ours': m.none() } : {}) }));
}
if (mode === 'spot') {
  const [id, ...xyz] = rest, at = xyz.map(Number) as P3, g = await open(id, process.env.ACT), l = g.land, body = bodyOf(g.world), m = await mesh(g, at, [0.41, 0.3], 45), k = l.near(at, 5), roll = dice(3), sum = { ours: { touches: 0, edge: 0, none: 0 }, recast: { touches: 0, edge: 0, none: 0 } } as any;
  l.spread(k, 4); const here = Array.from(l.reached.subarray(0, l.spread(k, 4))), there = Array.from(l.reached.subarray(0, l.spread(k, 30))).filter((j) => l.cost(j) > 8);
  for (let n = 0; n < 60; n++) { let a = here[Math.floor(roll() * here.length)], b = there[Math.floor(roll() * there.length)]; if (n & 1) [a, b] = [b, a]; const A = l.point(a) as P3, B = l.point(b) as P3; l.spread(a, 200, b); const r = l.route(b), o: P3[] = []; if (r) for (let i = 0; i < r.length; i += 3) o.push([r[i], r[i + 1], r[i + 2]]); for (const [who, way] of [['ours', r ? o : null], ['recast', m.way(A, B)]] as const) { const s = sum[who]; if (!way) { s.none++; continue; } const e = walks(g.world, way, B, body); if (e?.why === 'edge') s.edge++; else if (e) s.touches++; } }
  console.log(JSON.stringify({ mode, id, at, ways: 60, ...sum }));
}
process.exit(0);
