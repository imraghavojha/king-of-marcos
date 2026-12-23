import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { unit as U } from './state.ts';

// A host does not queue up to be shot. It stands in a loose mass, 40 to 60 m wide and
// 12 to 25 m away, shuffles, shouts, and steps back when somebody falls. A few leave it
// at a time. When one of those falls, the next takes a breath and comes.
// Numbers from docs/references/kingmakers.md.

export interface Cast {
  /** Not before this tick does the next man leave the front. */
  next: number;
  /** How many were out there in the last tick. */
  size: number;
  /** Under a roof they do not all crowd in after him. */
  indoors: boolean;
  /** Last tick in which he lost health, and the end of the surge that his comfort brought on. */
  quiet: number;
  surge: number;
}
/** Men who may be close to a player at a time, or to friends who stand together. */
export function castSize(g: Game, friends = 0) {
  return (g.s.difficulty === 'hard' ? 5 : 3) + friends;
}
const fronted = new Set<number>([
  U.levy, U.manAtArms, U.spearman, U.knight, U.penitent, U.dog, U.sergeant, U.cavalry, U.drummer, U.priest, U.bearer,
]);
const helpers = new Set<number>([U.drummer, U.priest, U.bearer]);
export const inFront = (u: number) => fronted.has(u);

const SECTORS = 24,
  FAR = 34;
const count = new Uint8Array(4 * SECTORS),
  meanX = new Float32Array(4),
  meanZ = new Float32Array(4),
  crowd = new Uint16Array(4);
const sector = (x: number, z: number) => Math.floor((Math.atan2(x, z) / (Math.PI * 2) + 1) * SECTORS) % SECTORS;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function frontTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd;
  count.fill(0);
  meanX.fill(0);
  meanZ.fill(0);
  crowd.fill(0);
  const size = [0, 0, 0, 0],
    outX = [0, 0, 0, 0],
    outZ = [0, 0, 0, 0];
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n],
      d = c.distance[i],
      k = c.near[i];
    if (!a.hp[i] || a.passive[i]) continue;
    if (a.cast[i]) a.cast[i] = a.panic[i] || d > FAR + 8 ? 0 : s.players[k].id + 1;
    if (d > FAR) continue;
    const p = s.players[k],
      x = (b.x[i] - p.position[0]) / Math.max(0.1, d),
      z = (b.z[i] - p.position[2]) / Math.max(0.1, d);
    if (a.cast[i]) {
      size[k]++;
      outX[k] += x;
      outZ[k] += z;
    } else if (inFront(b.unit[i]) && d > 8) {
      count[k * SECTORS + sector(x, z)]++;
      crowd[k]++;
      meanX[k] += x;
      meanZ[k] += z;
    }
  }
  // Friends who stand together share the men who come for them.
  const own = size.slice(),
    friends = [0, 0, 0, 0];
  for (let k = 0; k < s.players.length; k++)
    for (let j = 0; j < s.players.length; j++) {
      const p = s.players[k].position,
        q = s.players[j].position;
      if (j !== k && (p[0] - q[0]) ** 2 + (p[2] - q[2]) ** 2 < 196) {
        size[k] += own[j];
        friends[k]++;
      }
    }
  for (let k = 0; k < s.players.length; k++) {
    const p = s.players[k],
      cast: Cast = (s.casts[p.id] ??= { next: 0, size: 0, indoors: false, quiet: s.time, surge: 0 }),
      q = p.position;
    if ((s.time + k) % 15 === 0) cast.indoors = g.world.ray(q[0], q[1] + 1.9, q[2], 0, 1, 0, 25) >= 0;
    // Whoever is comfortable has it coming: more of them at once, until he bleeds or ten seconds are over.
    const log = s.guards[p.id]?.log;
    if (log?.length) cast.quiet = Math.max(cast.quiet, log[log.length - 2]);
    if (s.time - cast.quiet > 330) {
      cast.quiet = s.time;
      cast.surge = s.time + 300;
      cast.next = 0;
    }
    if (log?.length && log[log.length - 2] === s.time - 1) cast.surge = Math.min(cast.surge, s.time + 60);
    const most = p.dragging !== undefined ? 2 : Math.min(8, castSize(g, friends[k]) + (s.time < cast.surge ? 3 : 0));
    // Somebody fell or ran. The others look at him first: 0.8 to 1.5 s.
    if (size[k] < cast.size) cast.next = s.time + 24 + ((s.time * 7 + k * 5) % 22);
    cast.size = size[k];
    if (size[k] >= most || s.time < cast.next || p.health <= 0) continue;
    for (let more = most - size[k]; more > 0; more--) {
      const i = choose(g, k, p, outX[k], outZ[k]);
      if (i < 0) break;
      a.cast[i] = p.id + 1;
      const d = Math.max(0.1, c.distance[i]);
      outX[k] += (b.x[i] - p.position[0]) / d;
      outZ[k] += (b.z[i] - p.position[2]) / d;
      cast.size++;
      for (let j = k + 1; j < s.players.length; j++) size[j]++;
    }
  }
}
function choose(g: Game, k: number, p: PlayerState, outX: number, outZ: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd;
  let best = -1,
    cost = Infinity;
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n],
      d = c.distance[i],
      u = b.unit[i];
    if (d > FAR || d > cost + 12) break;
    if (c.near[i] !== k || !a.hp[i] || a.cast[i] || a.passive[i] || a.panic[i] || a.hold[i] || a.stun[i] || a.flinch[i]) continue;
    if (!inFront(u) || helpers.has(u) || b.engine[i]) continue;
    // Not always the nearest, not always from the same side, and the wild ones first.
    const side = (outX * (b.x[i] - p.position[0]) + outZ * (b.z[i] - p.position[2])) / Math.max(1, d);
    const v = d + side * 3 + (b.look[i] % 8) - (u === U.penitent || u === U.dog ? 8 : u === U.cavalry ? 5 : 0) + (a.slotUntil[i] > s.time ? 6 : 0);
    if (v < cost) {
      cost = v;
      best = i;
    }
  }
  return best;
}

export const Mood = {
  stand: 0,
  shout: 1,
  back: 2,
  come: 3,
} as const;
/** No place to stop: a door, a passage, a gap between cars. Others want to get through. */
export function narrow(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    w = g.world;
  if (a.narrow[i]) a.narrow[i]--;
  else if ((g.s.time + i) % 18 === 0 && (w.boxes.length || w.lot)) {
    const x = b.x[i],
      y = b.y[i] + 0.1,
      z = b.z[i],
      shut = (u: number, v: number) => w.blocked(x + u, y, z + v, 0.28, 1.5);
    for (const [u, v] of [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]])
      if (shut(u, v) && shut(-u, -v)) {
        a.narrow[i] = 50;
        break;
      }
  }
  return a.narrow[i] > 0;
}
/** Where a man of the front goes, and what he does there. He always keeps his eyes on the player. */
export function holdBack(g: Game, i: number, k: number, q: Vec3, d: number, out: { x: number; z: number; pace: number }): number {
  const s = g.s,
    a = s.army,
    b = a.view,
    look = b.look[i],
    u = b.unit[i],
    rider = u === U.cavalry;
  const x = (b.x[i] - q[0]) / Math.max(0.1, d),
    z = (b.z[i] - q[2]) / Math.max(0.1, d),
    here = sector(x, z),
    at = (n: number) => count[k * SECTORS + ((n + SECTORS) % SECTORS)];
  // Dense in the middle, thin at the back. Helpers stand behind the others.
  const h = ((look * 73) % 97) / 97,
    depth = h * (((look * 31) % 89) / 89),
    radius = (rider ? 19 : helpers.has(u) ? 17 : 12.6) + depth * (rider ? 6 : 13);
  let turn = 0;
  const l = at(here - 1),
    r = at(here + 1);
  if (at(here) > 5 && Math.min(l, r) + 1 < at(here)) turn = l < r ? -1 : r < l ? 1 : i & 1 ? 1 : -1;
  // A crowd, not a ring. It is as wide as its men can fill, up to 60 m, and stands on one
  // side of him. One in six goes round to the others.
  if ((look >> 2) % 6 && Math.hypot(meanX[k], meanZ[k]) > 1) {
    const off = wrap(Math.atan2(x, z) - Math.atan2(meanX[k], meanZ[k])),
      half = Math.max(0.3, Math.min(1.5, crowd[k] * 0.022));
    if (Math.abs(off) > half) turn = -Math.sign(off);
    else if (off * turn > half - 0.15) turn = 0;
  }
  if (rider) turn = look & 1 ? 1 : -1;
  const late = d - radius,
    phase = (s.time + look * 13) % 210;
  // Nobody stands like a statue: half a step this way, half a step back.
  const sway = Math.sin((s.time + look * 7) * 0.045) * 0.5;
  const tx = z * (turn * 1.6 + sway),
    tz = -x * (turn * 1.6 + sway);
  if (a.recoil[i]) {
    a.recoil[i]--;
    out.x = x + tx * 0.3;
    out.z = z + tz * 0.3;
    out.pace = 2.3;
    return Mood.back;
  }
  if (late < -1.4) {
    // He came closer than they like.
    out.x = x + tx * 0.5;
    out.z = z + tz * 0.5;
    out.pace = Math.min(3, 1.1 - late * 0.35);
    // Not backwards into a wall or a door. There he goes sideways instead.
    if ((g.world.boxes.length || g.world.lot) && g.world.blocked(b.x[i] + x, b.y[i] + 0.1, b.z[i] + z, 0.3, 1.5)) {
      const way = look & 1 ? 1 : -1;
      out.x = z * way;
      out.z = -x * way;
      out.pace = 1.5;
    }
    return Mood.back;
  }
  if (late > 1.6) {
    out.x = -x + tx * 0.5;
    out.z = -z + tz * 0.5;
    out.pace = late > 9 ? 4.6 : late > 4 ? 3.1 : 1.6;
    return Mood.come;
  }
  out.x = tx;
  out.z = tz;
  out.pace = rider ? 3.2 : turn ? 2.2 : Math.abs(sway) > 0.3 ? 0.7 : 0;
  return !turn && phase < 42 && look % 3 !== 1 ? Mood.shout : Mood.stand;
}
