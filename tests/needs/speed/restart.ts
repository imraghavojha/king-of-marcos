// Can anybody tell that after a restart the map is finished over some steps instead of within one?
//   node --experimental-strip-types --no-warnings tests/needs/speed/restart.ts <folder> <prefix>
// Every restart of a recording is played twice from the same state on: once with the whole map at once, as it was, and once spread. For the
// nine seconds in which nobody attacks after a restart it says what the players could notice: men they see who stand elsewhere, hits, shots.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { fingerprint, Player, type Recording } from '../../../src/lab/session.ts';
import { hidden } from '../../../src/sim/director.ts';
import { Game } from '../../../src/sim/index.ts';
import { Land } from '../../../src/sim/land.ts';
import type { SimEvent } from '../../../src/shared/types.ts';
import { anim as A } from '../../../src/sim/state.ts';
import { levelFor } from '../../../tools/lab/level.ts';

const [folder, prefix = ''] = process.argv.slice(2), CALM = 270, LINKS = 8;
const settle = Land.prototype.settle, restore = Game.prototype.restore;
/** The first `whole` restarts with everything at once, those after it as the code does it now. */
let whole = Infinity, count = 0;
Game.prototype.restore = function (...a) {
  const once = count++ < whole;
  if (once) Land.prototype.settle = function () { settle.call(this, Infinity); };
  restore.apply(this, a);
  Land.prototype.settle = settle;
};
/** Squares by place, with the places they lead to: the same town, whatever the numbers. */
const town = (l: Land) => {
  const at = (i: number) => `${l.x[i]},${l.z[i]},${l.y[i].toFixed(3)}`, out = new Map<string, string>();
  for (let i = 0; i < l.count; i++) if (l.y[i] < 1e5) out.set(at(i), Array.from(l.links.subarray(i * LINKS, i * LINKS + LINKS), (j) => (j < 0 ? '' : at(j))).join(' '));
  return out;
};
interface Look { x: Float32Array; z: Float32Array; seen: Uint8Array; hp: Float32Array; anim: Uint8Array; near: number; events: SimEvent[]; players: number[][]; same: string }
const stuck = [0, 0];
let wrong = 0, total = 0, equal = 0, told = 0;
for (const f of readdirSync(folder).filter((n) => n.startsWith(prefix) && n.endsWith('.rec.gz')).sort()) {
  const rec = JSON.parse(gunzipSync(readFileSync(join(folder, f))).toString()) as Recording, level = await levelFor(f.split('.')[0]);
  const run = (upTo: number, from: number) => {
    // `upTo`: restarts made at once. Looks at every step of the calm behind each restart from number `from` on.
    whole = upTo; count = 0;
    const p = new Player(rec, level()), all: { tick: number; done: number; looks: Look[]; town?: Map<string, string>; on: number[]; away: number[]; ways: number[] }[] = [];
    while (!p.done) {
      const { game } = p.session, was = count, out = p.next() as { events: SimEvent[] }, now = p.session.tick;
      if (count > was && was >= from) all.push({ tick: now, done: -1, looks: [], on: game.s.players.map((q) => (q.vehicle !== null ? 1 : game.land.near(q.position, 1))), away: [], ways: [] });
      const last = all.at(-1);
      if (!last || now - last.tick >= CALM) { if (last && upTo < Infinity) break; continue; }
      const b = game.s.army.view, n = b.count, seen = new Uint8Array(n);
      let near = Infinity;
      for (let i = 0; i < n; i++) if (game.s.army.hp[i] > 0) { if (!hidden(game, b.x[i], b.y[i], b.z[i])) seen[i] = 1; for (const q of game.s.players) near = Math.min(near, Math.hypot(b.x[i] - q.position[0], b.z[i] - q.position[2])); }
      // Before anybody has seen anything: how far from the nearest player each man is, and in the finished map, whether he can get to them.
      if (!last.looks.length) for (let i = 0; i < n; i++) last.away.push(game.s.army.hp[i] > 0 ? Math.min(...game.s.players.map((q) => Math.hypot(b.x[i] - q.position[0], b.z[i] - q.position[2]))) : -1);
      last.looks.push({ x: b.x.slice(0, n), z: b.z.slice(0, n), anim: Uint8Array.from(b.anim.slice(0, n)), hp: Float32Array.from(game.s.army.hp.slice(0, n)), seen, near, events: out.events.slice(), players: game.s.players.map((q) => [...q.position]), same: fingerprint(game) });
      if (last.done < 0 && !(game.land as unknown as { busy: boolean }).busy) { last.done = now - last.tick; last.town = town(game.land); const l = game.land, home = l.near(game.s.players[0].position, 30); for (let i = 0; i < n; i++) { const j = l.near([b.x[i], b.y[i], b.z[i]], 2); last.ways.push(j < 0 || home < 0 ? -1 : +(l.part[j] === l.part[home])); } }
    }
    return all;
  };
  const before = run(Infinity, 0);
  for (let k = 0; k < before.length; k++) {
    const a = before[k], b = run(k, k)[0];
    total++;
    // The map once made at once has had what broke since then as well, so it is compared at the same step.
    const steps = Math.min(a.looks.length, b.looks.length);
    let apart = -1, elsewhere = 0, far = 0, close = Infinity, walk = 0;
    for (let t = 0; t < steps; t++) {
      const p = a.looks[t], q = b.looks[t];
      if (apart < 0 && p.same !== q.same) apart = t;
      for (let i = 0; i < Math.min(p.x.length, q.x.length); i++) {
        const d = Math.hypot(p.x[i] - q.x[i], p.z[i] - q.z[i]);
        if (d > 0.5 && (p.seen[i] || q.seen[i])) { elsewhere++; far = Math.max(far, d); close = Math.min(close, ...q.players.map((w) => Math.hypot(w[0] - q.x[i], w[2] - q.z[i]))); }
      }
      p.players.forEach((w, i) => (walk = Math.max(walk, Math.hypot(w[0] - q.players[i][0], w[1] - q.players[i][1], w[2] - q.players[i][2]))));
    }
    const first = a.looks[0], second = b.looks[0], put: number[] = [];
    for (let i = 0; i < Math.min(first.x.length, second.x.length); i++) if (Math.hypot(first.x[i] - second.x[i], first.z[i] - second.z[i]) > 0.5) put.push(i);
    const bad = put.filter((i) => second.seen[i] || b.away[i] < 30 || !b.ways[i]).length;
    wrong += bad;
    const sum = (l: Look[]) => { const c: Record<string, number> = {}; for (const e of l.flatMap((x) => x.events)) c[e.type] = (c[e.type] ?? 0) + 1; return c; };
    const [heard, now] = [sum(a.looks), sum(b.looks)], other = [...new Set([...Object.keys(heard), ...Object.keys(now)])].filter((n) => heard[n] !== now[n]).map((n) => `${n} ${heard[n] ?? 0}→${now[n] ?? 0}`);
    /** Men in sight who walk or run for a second and get nowhere. */
    const spot = (l: Look[]) => { let c = 0; for (let t = 30; t < l.length; t += 30) for (let i = 0; i < l[t - 30].x.length; i++) { let on = true; for (let u = t - 30; u <= t && on; u++) on = l[u].hp[i] > 0 && !!l[u].seen[i] && (l[u].anim[i] === A.walk || l[u].anim[i] === A.run); if (on && Math.hypot(l[t].x[i] - l[t - 30].x[i], l[t].z[i] - l[t - 30].z[i]) < 0.3) c++; } return c; };
    const odd = (o: typeof a) => put.filter((i) => o.looks[0].seen[i] || o.away[i] < 30 || !o.ways[i]).length;
    stuck[0] += spot(a.looks); stuck[1] += spot(b.looks);
    const least = (l: Look[]) => Math.min(...l.map((x) => x.near)).toFixed(0);
    if (apart < 0) equal++; else if (elsewhere) told++;
    console.log(`${f.slice(0, -7).padEnd(24)} ${String(b.tick).padStart(6)}  map done after ${b.done} (${a.done})  ${apart < 0 ? 'same for nine seconds' : `apart from step ${apart}, men in sight elsewhere ${elsewhere} times, up to ${far.toFixed(1)} m, nearest ${close === Infinity ? '-' : close.toFixed(0)} m, players ${walk.toFixed(2)} m`}  nearest man ${least(a.looks)} / ${least(b.looks)} m  events ${other.join(' ') || 'the same'}  running on the spot ${spot(a.looks)} / ${spot(b.looks)}  put elsewhere while the screen is dark ${put.length}, of them seen, near or without a way ${odd(a)} / ${bad}  on the map ${a.on.map((i) => +(i >= 0)).join('')}/${b.on.map((i) => +(i >= 0)).join('')}`);
  }
}
console.log(`${total} restarts, ${equal} the same, ${told} with a man in sight who stands elsewhere, ${wrong} put where they should not be, running on the spot for a second ${stuck[0]} before, ${stuck[1]} now`);
