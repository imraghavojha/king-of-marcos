import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { FLOORS, HOUSE } from '../../src/client/stage/missions/12-rooms.ts';

// Where people walk in the library of mission 12, for rooms-12.test.ts. Nine games are played (quiet, control and pair, seeds 1 to 3) and
// what is kept of them is the way of every player, bent where it bends, and the places where anybody of the army has stood or gone.
//   node --experimental-strip-types tests/missions/rooms-12.ways.ts                 plays all nine, about ten minutes on one processor
//   node --experimental-strip-types tests/missions/rooms-12.ways.ts one quiet 2     plays one of them and leaves it in .lab/rooms-12/
// To be done again whenever the ways of the mission change: this file does not notice that by itself.
export const WAYS = new URL('./rooms-12.ways.json', import.meta.url).pathname;
export interface Game { who: string; seed: number; reached: string; seconds: number; ways: number[][] }
/** `men`: where they were in at least two of the nine games, within a step. That is a way. `once`: where one of them has strayed in a single game. */
export interface Ways { unit: number; cell: number; games: Game[]; men: number[][]; once: number[][] }
type P = [number, number, number];
const UNIT = 0.05, CELL = 0.25, C = Math.cos(HOUSE.yaw), S = Math.sin(HOUSE.yaw);
/** From the world into metres of the house. */
export const inside = ([X, y, Z]: ArrayLike<number> & Iterable<number>): P => [(X - HOUSE.at[0]) * C - (Z - HOUSE.at[2]) * S, y, (X - HOUSE.at[0]) * S + (Z - HOUSE.at[2]) * C];
export const outside = ([x, y, z]: P): P => [HOUSE.at[0] + x * C + z * S, y, HOUSE.at[2] - x * S + z * C];
const near = ([x, , z]: P) => Math.abs(x) < 34 && Math.abs(z) < 60;
export const floorOf = (y: number) => FLOORS.findIndex((f) => Math.abs(y - f) < 0.45);

/** Leaves out every point that lies on the straight line between its neighbours, to three centimetres. */
function bend(p: P[]): P[] {
  if (p.length < 3) return p;
  const a = p[0], b = p.at(-1)!, d = b.map((v, k) => v - a[k]), long = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; let worst = 0.03, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const t = long ? Math.min(1, Math.max(0, d.reduce((n, v, k) => n + v * (p[i][k] - a[k]), 0) / long)) : 0, off = Math.hypot(...p[i].map((v, k) => v - a[k] - d[k] * t)); if (off > worst) { worst = off; at = i; } }
  return at ? [...bend(p.slice(0, at + 1)), ...bend(p.slice(at)).slice(1)] : [a, b];
}
export interface Track { who: string; seed: number; reached: string; seconds: number; ways: number[][][]; men: number[][] }
export function pack(tracks: Track[]): Ways {
  const each = tracks.map((t) => { const of = FLOORS.map(() => new Set<number>()); for (const m of t.men) { const [x, y, z] = inside(m), k = floorOf(y); if (k >= 0 && near([x, y, z])) of[k].add((Math.floor(z / CELL) + 300) * 1000 + Math.floor(x / CELL) + 300); } return of; });
  const about = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => a * 1000 + b)), often = (k: number, c: number) => each.filter((f) => about.some((d) => f[k].has(c + d))).length >= 2;
  const all = FLOORS.map((_, k) => [...new Set(each.flatMap((f) => [...f[k]]))]), men = all.map((l, k) => l.filter((c) => often(k, c))), once = all.map((l, k) => l.filter((c) => !often(k, c)));
  const games = tracks.map(({ who, seed, reached, seconds, ways }) => ({
    who, seed, reached, seconds: Math.round(seconds),
    // Someone who is carried or falls jumps in one step. That is not a way, and a new one begins.
    ways: ways.flatMap((w) => { const runs: P[][] = [[]]; for (const p of w.map(inside)) { const last = runs.at(-1)!.at(-1); if (!near(p)) { if (last) runs.push([]); continue; } if (last && Math.hypot(...p.map((v, k) => v - last[k])) > 3) runs.push([]); runs.at(-1)!.push(p); } return runs.filter((q) => q.length).map((q) => { let was = [0, 0, 0]; return bend(q).flatMap((p) => { const n = p.map((v) => Math.round(v / UNIT)), d = n.map((v, k) => v - was[k]); was = n; return d; }); }); }),
  }));
  // Places next to each other as [first, how many more].
  const runs = (cells: number[][]) => cells.map((set) => { const out: number[] = []; let was = 0, from = -9, to = -9; const end = () => { if (from >= 0) { out.push(from - was, to - from); was = to; } }; for (const c of [...set].sort((a, b) => a - b)) if (c === to + 1) to = c; else { end(); from = to = c; } end(); return out; });
  return { unit: UNIT, cell: CELL, games, men: runs(men), once: runs(once) };
}
export function unpack(w: Ways): { games: { name: string; ways: P[][] }[]; men: P[][]; once: P[][] } {
  const games = w.games.map((g) => ({ name: `${g.who} ${g.seed}`, ways: g.ways.map((d) => { const out: P[] = [], at = [0, 0, 0]; for (let i = 0; i < d.length; i += 3) { for (let k = 0; k < 3; k++) at[k] += d[i + k]; out.push(at.map((v) => v * w.unit) as P); } return out; }) }));
  const places = (l: number[][]) => l.map((d, f) => { const out: P[] = []; let was = 0; for (let i = 0; i < d.length; i += 2) { const from = was + d[i]; for (let c = from; c <= from + d[i + 1]; c++) out.push([((c % 1000) - 300 + 0.5) * w.cell, FLOORS[f], (Math.floor(c / 1000) - 300 + 0.5) * w.cell]); was = from + d[i + 1]; } return out; });
  return { games, men: places(w.men), once: places(w.once) };
}

const OUT = '.lab/rooms-12/', NINE = ['quiet', 'control', 'pair'].flatMap((who) => [1, 2, 3].map((seed) => [who, seed] as const));
async function play(who: string, seed: number): Promise<void> {
  const { run } = await import('../../tools/lab/play.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { Player } = await import('../../src/lab/session.ts'), { mkdirSync } = await import('node:fs');
  mkdirSync(OUT, { recursive: true }); const level = await levelFor('12-quiet-floor'), file = `${OUT}${who}-${seed}`;
  const r = await run({ mission: '12-quiet-floor', who, seed, minutes: 3, finish: 25, enough: 900 } as never, level, 'x', file);
  const rec = JSON.parse(readFileSync(file + '.json', 'utf8')), p = new Player(rec, level()), ways: number[][][] = rec.recipe.players.map(() => []), men: number[][] = [];
  for (let n = 1; !p.done; n++) {
    p.next(); const { s } = p.session.game;
    if (n % 5 === 0) for (const [k, q] of s.players.entries()) ways[k].push([...q.position]);
    if (n % 15 === 0) for (let i = 0, v = s.army.view; i < v.count; i++) if (s.army.hp[i] > 0) men.push([v.x[i], v.y[i], v.z[i]]);
  }
  writeFileSync(file + '.way.json', JSON.stringify({ who, seed, reached: r.reached, seconds: r.seconds, ways, men }));
  console.log(who, seed, 'reached', r.reached, 'after', Math.round(r.seconds), 's, the replay is', p.apart ? 'NOT the same' : 'the same');
}
if (process.argv[1]?.endsWith('rooms-12.ways.ts')) {
  const [how, who, seed] = process.argv.slice(2), from = how === 'from' ? who : OUT;
  if (how === 'one') await play(who, +seed);
  else {
    if (how !== 'from') for (const [a, b] of NINE) await play(a, b);
    const files = NINE.map(([a, b]) => `${from}/${a}-${b}.way.json`), missing = files.filter((f) => !existsSync(f));
    if (missing.length) throw new Error('Not there: ' + missing.join(' '));
    writeFileSync(WAYS, JSON.stringify(pack(files.map((f) => JSON.parse(readFileSync(f, 'utf8'))))) + '\n');
  }
}
