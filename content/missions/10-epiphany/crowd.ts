import type { MissionContext, Spawn } from '../../../src/sim/mission.ts';
import type { Game } from '../../../src/sim/index.ts';
import type { Land } from '../../../src/sim/land.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { enlist } from '../../../src/sim/population.ts';
import { hidden } from '../../../src/sim/director.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim, unit } from '../../../src/sim/state.ts';
import { fit } from '../../../src/shared/stride.ts';
import { straight, tread } from './cast.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { seats } from './seats.ts';
import { barAt, DOCK, gaps, outs, posts } from './places.ts';

// Three hundred and eighty people who came because they were told to. Until the shot they stand, kneel and cough.
// After it 280 of them are a river and 100 are soldiers again. They are posed men that only this file moves: the
// engine does not think for them, which is why so many are cheap. All memory is in the saved army and the counters.
type C = MissionContext;

/** Number of the act in which those who stay belong to the row. */
const HOUSES = 4;
/** Nobody moves before this. Then the fright runs outwards at 12 m/s. */
const STUNNED = 0.7, FRIGHT = 12, FOREVER = 4e9;
/** So many come back at the end. */
const BACK = 24;
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Who sits where. Those who will stay are the ones closest to the place they go back to. */
const casts: { group: string; to: number; seats: Vec3[] }[] = (() => {
  const free = [...seats];
  const near = (at: Vec3, n: number) => free.sort((a, b) => flat(a, at) - flat(b, at) || a[0] - b[0]).splice(0, n);
  const stay = posts.map((post, k) => ({ group: post.id, to: outs.length + k, seats: near(post.spots[0], post.spots.length) }));
  return [{ group: 'crowd', to: -1, seats: free.sort((a, b) => flat(a, DOCK) - flat(b, DOCK)) }, ...stay];
})();
export const CROWD = casts[0].seats.length;
const kinds = ['levy', 'spearman', 'levy', 'levy', 'spearman', 'penitent'] as const;
export const gather: Spawn[] = casts.flatMap(({ group, seats }) =>
  seats.map((at, i): Spawn => ({ at, unit: group === 'crowd' ? kinds[i % 6] : i % 3 === 1 ? 'spearman' : i % 6 === 5 ? 'manAtArms' : 'levy', pose: 'spectate', group, fixed: true, yaw: Math.atan2(at[0] - DOCK[0], at[2] - DOCK[2]) })),
);

interface Cast { first: number; count: number; to: number }
/** Slots of everybody, by group. They were spawned one after the other. */
const found = new WeakMap<Game, Cast[]>();
function cast(g: Game): Cast[] {
  let list = found.get(g);
  if (!list) {
    const a = g.s.army;
    list = casts.map(({ group, to, seats }) => ({ first: a.group.indexOf(a.groups.indexOf(group)), count: seats.length, to }));
    found.set(g, list);
  }
  return list;
}

// ---- Ways. Steps to each of the four gaps and to each place where men fall in again, for every square of the land.
interface Ways { land: Land; revision: number; at: number; fields: (Uint16Array | null)[] }
const known = new WeakMap<Game, Ways>();
const FAR = 65535;
function field(land: Land, to: Vec3) {
  const out = new Uint16Array(land.count).fill(FAR), start = land.near(to, 4), todo = new Int32Array(land.count);
  if (start < 0) return out;
  out[start] = 0;
  todo[0] = start;
  for (let h = 0, n = 1; h < n; h++) {
    const i = todo[h], next = out[i] + 1;
    for (let o = i * 8, e = o + 8; o < e; o++) {
      const j = land.links[o];
      if (j < 0 || out[j] <= next || land.y[j] > 1e5) continue;
      // Down a ledge is not up a ledge: there must be a step from there to here.
      let back = false;
      for (let q = j * 8, f = q + 8; q < f && !back; q++) back = land.links[q] === i;
      if (!back) continue;
      out[j] = next;
      todo[n++] = j;
    }
  }
  return out;
}
function way(g: Game, k: number) {
  const { land } = g;
  let w = known.get(g);
  // Walls fall while they run. Once in two seconds is soon enough to notice.
  if (!w || w.land !== land || w.fields[k]?.length !== land.count || (w.revision !== land.revision && g.s.time - w.at > 60)) {
    if (!w || w.land !== land || w.revision !== land.revision) known.set(g, (w = { land, revision: land.revision, at: g.s.time, fields: [] }));
  }
  return (w.fields[k] ??= field(land, k < outs.length ? outs[k] : posts[k - outs.length].spots[0]));
}

// ---- Before the shot
/** They hear and see nothing but what this mission tells them. */
export function hush(c: C) {
  const { s } = host(c);
  // Nor does one of them go and look what broke. Between hearing it and the first step are nine ticks.
  if (s.lures.length) for (let n = s.lures.length - 1; n >= 0; n--) if (s.army.steady[s.lures[n].slot] >= FOREVER) s.lures.splice(n, 1);
  if (!mark(c, 'hush')) return;
  const a = host(c).s.army, codes = ['crowd', 'guards', 'judge', 'reader', 'smiths', ...posts.map((p) => p.id)].map((n) => a.groups.indexOf(n));
  for (let i = 0; i < a.view.count; i++) {
    if (a.group[i] <= 0 || !codes.includes(a.group[i])) continue;
    // A picture shows spectators cheering now and then, whatever they do. These do only what this file says.
    if (a.view.pose[i] === 6) pose(host(c), i, 'patrol');
    [a.steady[i], a.calm[i]] = [FOREVER, 1];
  }
}
/** A wave of heads, or of knees. It starts at the dock and takes a second and a half to reach the last row. */
export function before(c: C, name: number) {
  const g = host(c), a = g.s.army, v = a.view, age = (c.tick - name) / 30;
  if (age > 7) return;
  for (const q of cast(g))
    for (let i = q.first; i < q.first + q.count; i++) {
      if ((i + c.tick) % 5 || a.hp[i] <= 0 || v.pose[i] !== 8) continue;
      const late = 0.9 + flat([v.x[i], 0, v.z[i]], DOCK) / 14 + (v.look[i] % 16) / 30, down = age > late && age < late + 2.6 + (v.look[i] % 7) / 10;
      // One in nine is too cold or too proud.
      v.anim[i] = down && v.look[i] % 9 ? anim.kneel : anim.idle;
      if (down) v.phase[i] = Math.min(1, v.phase[i] + 0.2);
    }
}

// ---- The shot
export const running = (c: C) => c.counters['crowd/runs'] !== undefined;
export function scatter(c: C, from: ArrayLike<number>) {
  if (!mark(c, 'crowd/runs')) return;
  const g = host(c), a = g.s.army, v = a.view, { counters } = c;
  counters['crowd/x'] = from[0];
  counters['crowd/z'] = from[2];
  // Everybody looks for the nearest gap, and for the next one when that is full.
  const load = outs.map(() => 0);
  for (const q of cast(g))
    for (let i = q.first; i < q.first + q.count; i++) {
      if (a.hp[i] <= 0) continue;
      let to = q.to;
      if (to < 0) {
        const at = g.land.near([v.x[i], v.y[i], v.z[i]], 3);
        let best = Infinity;
        for (let k = 0; k < outs.length; k++) {
          const cost = (at < 0 ? 0 : way(g, k)[at]) + load[k] * 1.1;
          if (cost < best) [best, to] = [cost, k];
        }
        load[to]++;
      }
      a.detour[i] = a.progress[i] = 0;
      a.fleeX[i] = to + 1;
      a.fleeZ[i] = c.tick + Math.round(30 * (STUNNED + Math.hypot(v.x[i] - from[0], v.z[i] - from[2]) / FRIGHT) + (v.look[i] % 9));
      a.steady[i] = FOREVER;
      a.calm[i] = 1;
    }
}

/** She has called out of her window that it was somebody at the south door. Sixty men believe her. The forty on the lawn have orders. */
export function south(c: C) {
  if (!running(c) || !mark(c, 'files/off')) return;
  const g = host(c), a = g.s.army, v = a.view;
  delete c.counters['crowd/gone'];
  for (const q of cast(g)) {
    if (q.to <= outs.length) continue;
    for (let i = q.first; i < q.first + q.count; i++) {
      // Whoever has somebody in front of him believes his own eyes.
      if (a.hp[i] <= 0 || (!v.pose[i] && c.players.some((p) => p.health > 0 && flat(p.position, [v.x[i], 0, v.z[i]]) < 10))) continue;
      if (!v.pose[i]) pose(g, i, 'patrol');
      const at = g.land.near([v.x[i], v.y[i], v.z[i]], 3);
      a.detour[i] = a.progress[i] = 0;
      a.fleeX[i] = (at >= 0 && way(g, 3)[at] < way(g, 2)[at] ? 3 : 2) + 1;
      a.fleeZ[i] = c.tick + 25 + (v.look[i] % 50);
      [a.steady[i], a.calm[i]] = [FOREVER, 1];
    }
  }
}

/** And whoever was still on his way here is not missed. The houses keep theirs. */
export function thin(c: C) {
  if (c.counters['files/off'] === undefined || c.tick % 15) return;
  const g = host(c), a = g.s.army, v = a.view, late = c.id === 'court' || c.id === 'names' || c.id === 'wire' || c.id === 'drag' || c.id === 'power', rounds = a.groups.indexOf('houses/street');
  for (let i = 0; i < v.count; i++) {
    // Those who walk their rounds have nothing left to go round, in any act.
    const round = a.group[i] === rounds && rounds > 0;
    if (a.hp[i] <= 0 || (!round && (late || v.pose[i])) || a.boss[i] || barAt([v.x[i], v.y[i], v.z[i]]) >= 0 || !hidden(g, v.x[i], v.y[i], v.z[i])) continue;
    if (c.players.every((p) => flat(p.position, [v.x[i], 0, v.z[i]]) > (round ? 30 : 22))) g.runtime.retire(v.id[i]);
  }
}

const X0 = -290, Z0 = 590, WIDE = 210, room = new Uint16Array(WIDE * 250);
const cell = (x: number, z: number) => {
  const u = Math.floor(x) - X0, w = Math.floor(z) - Z0;
  return u < 0 || w < 0 || u >= WIDE || w >= 250 ? 0 : w * WIDE + u;
};
/** Who stands or runs where in this tick, by squares of a metre. Nobody is run through. */
const first = new Int32Array(WIDE * 250);
let behind = new Int32Array(0);
function census(g: Game) {
  const a = g.s.army, v = a.view;
  first.fill(-1);
  if (behind.length < v.count) behind = new Int32Array(v.id.length);
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0) enter(v, i);
}
function enter(v: Game['s']['army']['view'], i: number) { const k = cell(v.x[i], v.z[i]); behind[i] = first[k]; first[k] = i; }
function quit(v: Game['s']['army']['view'], i: number) {
  const k = cell(v.x[i], v.z[i]);
  if (first[k] === i) { first[k] = behind[i]; return; }
  for (let j = first[k]; j >= 0; j = behind[j]) if (behind[j] === i) { behind[j] = behind[i]; return; }
}
/** Is somebody closer to that point than `room`? Whoever is too close already may go away from him. */
function taken(g: Game, i: number, x: number, z: number, room: number) {
  const v = g.s.army.view, k = cell(x, z);
  for (let u = -1; u <= 1; u++) for (let w = -WIDE; w <= WIDE; w += WIDE)
    for (let j = first[k + u + w] ?? -1; j >= 0; j = behind[j]) {
      if (j === i || Math.abs(v.y[j] - v.y[i]) > 1) continue;
      const d = Math.hypot(v.x[j] - x, v.z[j] - z);
      if (d < room && d <= Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i])) return true;
    }
  return g.s.players.some((p) => p.health > 0 && Math.abs(p.position[1] - v.y[i]) < 1 && Math.hypot(p.position[0] - x, p.position[2] - z) < Math.min(0.5, Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i])));
}
/** One step past walls, cars and people. False: he is shut in on all sides. */
function run(g: Game, i: number, dx: number, dz: number, pace: number) {
  const v = g.s.army.view, d = Math.hypot(dx, dz) || 1;
  quit(v, i);
  const went = tread(g, i, dx / d, dz / d, Math.min(d, fit(pace) / 30), (x, z, room) => taken(g, i, x, z, room));
  enter(v, i);
  return went;
}
/** At a dead end even two different streets can start with the same blocked
 * step. Find room to back out, then pick up the street again. */
function backOut(g: Game, i: number) {
  const a = g.s.army, v = a.view, x = v.x[i], y = v.y[i], z = v.z[i];
  let best = 1;
  for (let k = 0; k < 16 && best < 10; k++) {
    const angle = ((k + i) % 16) * Math.PI / 8, dx = Math.sin(angle) * 0.2, dz = Math.cos(angle) * 0.2;
    for (let n = 1; n <= 10; n++) {
      const X = x + n * dx, Z = z + n * dz, h = g.world.groundHeight(X, Z, y + 0.5);
      if (Math.abs(h - y) > 0.55 || g.world.blocked(X, Math.max(y, h) + 0.03, Z, 0.13, 1.5) || taken(g, i, X, Z, 0.36)) break;
      if (n > best) { best = n; a.anchorX[i] = X; a.anchorZ[i] = Z; }
    }
  }
  if (best > 1) a.detour[i] = 25;
}
/** They go round each other themselves. The lanes (src/sim/lanes.ts) would push them aside a second time, and let go of them at the next wall: from now on he runs from where they have shown him. */
function ownWay(g: Game, i: number) {
  const a = g.s.army, v = a.view, side = a.lane[i], back = a.lag[i];
  if (!side && !back) return;
  a.lane[i] = a.lag[i] = 0;
  const c = Math.cos(v.yaw[i]), s = Math.sin(v.yaw[i]), x = v.x[i] + c * side + s * back, z = v.z[i] - s * side + c * back, y = g.world.groundHeight(x, z, v.y[i] + 0.4);
  if (Math.abs(y - v.y[i]) > 0.45 || g.world.blocked(x, Math.max(y, v.y[i]) + 0.03, z, 0.26, 1.5)) return;
  // The count was taken before the lane offset. Transfer his place too, or the
  // next step may subtract him from an empty cell and ask for speed at index -1.
  room[cell(v.x[i], v.z[i])]--;
  quit(v, i);
  [v.x[i], v.y[i], v.z[i]] = [x, y, z];
  enter(v, i);
  room[cell(v.x[i], v.z[i])]++;
}
/** One step for everybody who runs. */
export function flood(c: C) {
  if (!running(c)) return;
  const g = host(c), a = g.s.army, v = a.view, { land } = g, all = cast(g), age = since(c, 'crowd/runs');
  if (c.counters['crowd/gone'] !== undefined) return;
  room.fill(0);
  census(g);
  let left = 0;
  const gone = c.counters['files/off'] !== undefined;
  for (const q of all) for (let i = q.first; i < q.first + q.count; i++) if (a.hp[i] > 0 && a.fleeX[i]) room[cell(v.x[i], v.z[i])]++;
  for (const q of all)
    for (let i = q.first; i < q.first + q.count; i++) {
      const to = a.fleeX[i] - 1;
      if (to < 0 || a.hp[i] <= 0) continue;
      left++;
      const leaves = q.to < 0 || (gone && to < outs.length);
      if (c.tick < a.fleeZ[i]) continue;
      // Hit, and still on his feet. That makes nobody of these a hero.
      if (v.pose[i] !== 8) {
        pose(g, i, 'patrol');
        [a.steady[i], a.calm[i]] = [FOREVER, 1];
      }
      // A third of them throw away what they were given.
      if (c.tick === a.fleeZ[i] && q.to < 0 && v.unit[i] === unit.spearman) v.unit[i] = unit.levy;
      a.max[i] = a.hp[i];
      if (a.stun[i] || a.vy[i]) continue;
      ownWay(g, i);
      const cost = way(g, to), x = v.x[i], z = v.z[i];
      // While the mission leads him the army leaves these anchors alone. A queue
      // that has not moved a metre in three seconds needs a different way out.
      if (a.detour[i]) {
        const dx = a.anchorX[i] - x, dz = a.anchorZ[i] - z;
        if (--a.detour[i] && Math.hypot(dx, dz) > 0.15 && run(g, i, dx, dz, 3.6)) {
          room[cell(x, z)]--;
          room[cell(v.x[i], v.z[i])]++;
          turn(v.yaw, i, v.x[i] - x, v.z[i] - z);
          v.anim[i] = anim.run;
          v.phase[i] = (v.phase[i] + 0.055) % 1;
          continue;
        }
        a.detour[i] = a.progress[i] = 0;
      }
      if (!a.progress[i] || Math.hypot(x - a.anchorX[i], z - a.anchorZ[i]) > 1) {
        a.anchorX[i] = x; a.anchorZ[i] = z; a.progress[i] = c.tick;
      }
      const waiting = c.tick - a.progress[i] > 90;
      let at = land.at(x, v.y[i], z);
      // The middle of his own square may lie behind the railing he stands at.
      if (at < 0 || cost[at] === FAR || land.fenced(x, v.y[i], z, at)) at = land.near([x, v.y[i], z], 3);
      // Whoever is out of the square runs on down the street until nobody sees him any more: the last house of it is no edge of the world.
      if (leaves && (at < 0 || cost[at] === FAR || cost[at] <= 1 || a.fleeZ[i] < 0)) {
        a.fleeZ[i] = -1;
        if ((c.tick + i) % 8 === 0 && unseen(g, i)) arrive(g, i, q, true); else onwards(g, i, to);
        continue;
      }
      if (at < 0 || cost[at] === FAR) { arrive(g, i, q, false); continue; }
      const here = cost[at];
      if (waiting && leaves) {
        // The southern paths pass through the narrow gaps on either side of
        // the courthouse. If one closes, take the open street on this side.
        const street = x < DOCK[0] ? 0 : 1;
        let other = street === to ? -1 : street;
        if (other < 0 || way(g, other)[at] === FAR) {
          other = -1;
          for (let k = 0; k < outs.length; k++)
            if (k !== to && way(g, k)[at] < (other < 0 ? FAR : way(g, other)[at])) other = k;
        }
        if (other >= 0) a.fleeX[i] = other + 1;
        backOut(g, i);
        a.progress[i] = 0;
        continue;
      }
      // Every man knows his own place in the rank, and goes straight to it once there is no wall in between.
      const own = leaves ? null : posts[q.to - outs.length].spots[i - q.first];
      if (own && here < 11 && (here <= 1 || straight(g, x, v.y[i], z, own[0], own[2]))) {
        const [X, , Z] = own, dx = X - x, dz = Z - z, d = Math.hypot(dx, dz);
        if (d < 0.35 || age > 45 || (waiting && d < 3)) { arrive(g, i, q, false); continue; }
        const went = run(g, i, dx, dz, d > 3 ? 3.6 : 1.8);
        turn(v.yaw, i, dx, dz);
        if (!went) { v.anim[i] = anim.brace; continue; }
        v.anim[i] = d > 3 ? anim.run : anim.walk;
        v.phase[i] = (v.phase[i] + 0.045) % 1;
        continue;
      }
      if (waiting) { backOut(g, i); a.progress[i] = 0; continue; }
      // Look three squares ahead, so that nobody runs in right angles.
      let next = at;
      for (let n = 0; n < 3; n++) next = nearer(land, cost, next, i);
      let off = ((v.look[i] % 11) - 5) * 0.08, dx = land.x[next] + off - x, dz = land.z[next] - off - z, d = Math.max(0.2, Math.hypot(dx, dz));
      // Three squares ahead may be behind the end of a wall. Then only the next one, and right through the middle of it.
      if (d > 0.2 && (g.world.blocked(x + (dx / d) * 0.3, v.y[i] + 0.5, z + (dz / d) * 0.3, 0.2, 0.9) || land.fenced(x, v.y[i], z, next))) {
        next = nearer(land, cost, at, i);
        [dx, dz] = [land.x[next] - x, land.z[next] - z];
        d = Math.max(0.2, Math.hypot(dx, dz));
      }
      const mine = cell(x, z), ahead = cell(x + (dx / d) * 0.9, z + (dz / d) * 0.9), full = room[ahead] - (mine === ahead ? 1 : 0);
      const fresh = Math.min(1, (c.tick - a.fleeZ[i]) / 12), pace = (4.3 + (v.look[i] % 5) * 0.3) * fresh * [1, 0.8, 0.42, 0.14][Math.min(3, full)];
      // Pressed from behind and nowhere to go: shuffle.
      if (full > 3 && mine !== ahead) { v.anim[i] = anim.brace; v.phase[i] = (v.phase[i] + 0.03) % 1; turn(v.yaw, i, dx, dz); continue; }
      // Nothing free that way: back to the middle of his own square, from there the land knows the way.
      const went = run(g, i, dx, dz, pace) || (Math.hypot(land.x[at] - x, land.z[at] - z) > 0.1 && run(g, i, land.x[at] - x, land.z[at] - z, Math.min(1.6, pace)));
      room[mine]--;
      room[cell(v.x[i], v.z[i])]++;
      turn(v.yaw, i, went ? v.x[i] - x : dx, went ? v.z[i] - z : dz);
      if (!went) { v.anim[i] = anim.brace; v.phase[i] = (v.phase[i] + 0.03) % 1; continue; }
      v.anim[i] = pace > 2.6 ? (q.to < 0 ? anim.flee : anim.run) : anim.walk;
      v.phase[i] = (v.phase[i] + (0.65 + pace * 0.3) / 30) % 1;
    }
  all.forEach((q, k) => {
    if (!k || age < 4) return;
    for (let i = q.first; i < q.first + q.count; i++) if (a.hp[i] > 0 && a.fleeX[i]) return;
    // In their place again, and from now on ordinary soldiers with a post. They do not leave it for a noise: this evening
    // is full of noises, and every man who goes to look costs the engine a map of the whole block.
    if (!mark(c, 'post/' + (k - 1))) return;
    if (k > 1 && a.hp.subarray(q.first, q.first + q.count).some((hp) => hp > 0)) enlist(g, q.first, HOUSES, { count: q.count });
    for (let i = q.first; i < q.first + q.count; i++) [a.steady[i], a.calm[i]] = [k === 1 ? FOREVER : 0, 1];
  });
  if (!left && age > 5) mark(c, 'crowd/gone');
}
function turn(yaw: Float32Array, i: number, dx: number, dz: number) {
  const t = Math.atan2(-dx, -dz) - yaw[i];
  yaw[i] += Math.atan2(Math.sin(t), Math.cos(t)) * 0.25;
}
/** The square next to this one that is nearer to where they are going. */
function nearer(land: Land, cost: Uint16Array, at: number, i: number) {
  let best = at;
  for (let o = at * 8, k = 0; k < 8; k++) {
    const j = land.links[o + ((k + i) & 7)];
    if (j >= 0 && cost[j] < cost[best]) best = j;
  }
  return best;
}
/** Nobody disappears in front of anybody: too far away to be missed, or covered, or behind their backs. */
const unseen = (g: Game, i: number) => { const { x, y, z } = g.s.army.view; return g.s.players.every((p) => p.health <= 0 || flat(p.position, [x[i], 0, z[i]]) > 60) || hidden(g, x[i], y[i], z[i]); };
/** Out of the square, and on in the direction the street had there. A house in the way: along its front. Nowhere left: he crouches down. */
function onwards(g: Game, i: number, to: number) {
  const { view: v } = g.s.army, [ax, , az] = gaps[to], [bx, , bz] = outs[to], street = Math.atan2(bx - ax, bz - az), pace = 4 + (v.look[i] % 5) * 0.2;
  const x = v.x[i], z = v.z[i];
  if (run(g, i, Math.sin(street), Math.cos(street), pace)) {
    turn(v.yaw, i, v.x[i] - x, v.z[i] - z);
    v.anim[i] = anim.flee;
    v.phase[i] = (v.phase[i] + 0.062) % 1;
    return;
  }
  v.anim[i] = anim.cower;
}
/** He is out of the light, or back in his rank. */
function arrive(g: Game, i: number, q: Cast, leaves: boolean) {
  const a = g.s.army, v = a.view;
  a.detour[i] = a.progress[i] = 0;
  a.fleeX[i] = a.fleeZ[i] = 0;
  if (leaves) { g.runtime.retire(v.id[i]); return; }
  // A late guard holds the ground he reached, even when his assigned
  // place on the lawn is out of sight. Never snap him into the rank.
  const post = posts[q.to - outs.length];
  a.max[i] = Math.max(a.max[i], a.hp[i]);
  pose(g, i, 'guard');
  v.yaw[i] = post.yaw + ((v.look[i] % 7) - 3) * 0.06;
}

/** The end. Some of those who ran have come back, with nothing in their hands. Only where nobody sees them come. */
export function comeBack(c: C) {
  if (!mark(c, 'crowd/back')) return;
  const g = host(c);
  // Nor where the forty will stand.
  const free = casts[0].seats.filter((at) => flat(at, DOCK) >= 13 && !(at[0] > -205 && at[0] < -183 && at[2] > 684.5 && at[2] < 691) && hidden(g, at[0], at[1], at[2]));
  // Spread over all places that are free, so the number does not hang on which seat happens to be out of sight.
  for (let n = 0, all = Math.min(BACK, free.length); n < all; n++) {
    const at = free[Math.floor((n * free.length) / all)];
    c.act({ spawn: { at, unit: 'levy', pose: 'patrol', group: 'returned', fixed: true, yaw: Math.atan2(at[0] - DOCK[0], at[2] - DOCK[2]) } });
  }
  const a = g.s.army, code = a.groups.indexOf('returned');
  for (let i = 0; i < a.view.count; i++) if (code > 0 && a.group[i] === code) [a.steady[i], a.calm[i]] = [FOREVER, 1];
}
