import type { Vec3 } from '../../shared/types.ts';
import { FRIGHT, type Pose } from './folk/mind.ts';
import type { Frame } from './score.ts';

/**
 * Something large happens, and everybody near it runs for their life. Say what frightens them, which ways there are and where it is over; who
 * ducks how late, who freezes, who falls, who goes back for them and who holds whom in the end follows from that.
 * It is rehearsed once, in steps of a tenth of a second, and then only looked up. The rehearsal adds, multiplies and takes roots, nothing
 * that two browsers work out differently, so everybody in a crew sees the same people fall. Drawing only: nobody here is in anybody's way.
 */
export interface Panic {
  /** Another number, another run with the same settings. */
  seed: number;
  /** What they run from. They stare at it first. */
  from: Vec3;
  /** Ways that are free of cars and walls, from near the danger to near the end. Everybody takes the nearest that does not lead them past the danger. */
  ways: Vec3[][];
  /** Metres to each side of a way that are free as well. 2 without it. */
  wide?: number;
  /** Where they come to a stop, and in what circle. */
  end: { at: Vec3; radius: number };
  people: Runner[];
  /** The share that stands rooted until somebody shouts at them or drags them along. 0.15 without it, never above a fifth. */
  freeze?: number;
  /** How many fall. One in ten without it. Somebody goes back for each. */
  falls?: number;
}
export interface Runner {
  id: string;
  at: Vec3;
  role?: string;
  /** `old` walks fast, `limp` hobbles, the others have their arms full. They never freeze or fall, and are not sent back for anybody. */
  as?: 'old' | 'limp' | 'child' | 'bag' | 'shawl';
}
export interface Moment {
  at: Vec3;
  yaw: number;
  pose: Pose;
}
type Doing = 'startle' | 'frozen' | 'run' | 'fetch' | 'trip' | 'haul' | 'hauled' | 'lead' | 'led' | 'urge' | 'slow' | 'rest';

const STEP = 0.1,
  LONGEST = 90,
  /** Nobody is nearer to anybody than this without pushing. */
  ROOM = 0.75;
interface One {
  who: Runner;
  way: Vec3[];
  long: number[];
  /** Metres along the way where it passes the end. Nobody runs on and comes back. */
  last: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  gone: number;
  lane: number;
  pace: number;
  go: number;
  doing: Doing;
  since: number;
  /** Metres along the way where they fall. */
  trips: number;
  other: One | null;
  shaken: number;
  slot: Vec3;
  arrived: number;
  after: Pose;
  path: Float32Array;
  poses: { from: number; doing: Doing }[];
}
interface Rehearsed {
  cast: Map<string, One>;
  /** Seconds until the last one has come to a stop. */
  over: number;
  steps: number;
}
const done = new WeakMap<Panic, Rehearsed>();

function rehearse(p: Panic): Rehearsed {
  let seed = (Math.imul(p.seed | 0, 48271) >>> 0) % 2147483647 || 1;
  const dice = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
    wide = p.wide ?? 2,
    // Who comes first in the list must not matter.
    people = [...p.people].sort((a, b) => (a.id < b.id ? -1 : 1)),
    cast = people.map((who): One => {
      const [x, y, z] = who.at;
      let way = p.ways[0],
        near = Infinity,
        gone = 0;
      for (const w of p.ways) {
        const [beside_, along] = beside(w, x, z),
          on = point(w, along + 8),
          // Eight metres further on, and nearer to what they run from: only if there is no other way.
          d = beside_ + (Math.hypot(x - p.from[0], z - p.from[2]) - Math.hypot(on[0] - p.from[0], on[2] - p.from[2]) > 2 ? 1000 : 0);
        if (d < near) [way, near, gone] = [w, d, along];
      }
      const slow = who.as === 'old' ? 2.4 + dice() * 0.6 : who.as === 'limp' ? 2.7 + dice() * 0.5 : who.as ? 4 + dice() * 0.9 : 5.1 + dice() * 1.9;
      return { who, way, long: lengths(way), last: Math.max(gone + 2, beside(way, p.end.at[0], p.end.at[2])[1]), x, y, z, vx: 0, vz: 0, gone, lane: (dice() * 2 - 1) * wide * 0.8, pace: slow, go: FRIGHT.late + FRIGHT.duck + dice() * 0.7, doing: 'startle', since: 0, trips: Infinity, other: null, shaken: 0, slot: [0, 0, 0], arrived: Infinity, after: 'wait', path: new Float32Array((LONGEST / STEP + 1) * 3), poses: [{ from: 0, doing: 'startle' }] };
    }),
    free = cast.filter((a) => !a.who.as);
  shuffle(free, dice);
  // At most one in five stands rooted, and only where somebody is left to fetch them. After them who falls.
  const rooted = Math.min(Math.floor(cast.length * Math.min(0.2, p.freeze ?? 0.15)), Math.floor(free.length / 3)),
    falls = Math.min(p.falls ?? Math.max(cast.length > 5 ? 1 : 0, Math.round(cast.length / 10)), Math.floor((free.length - rooted * 2) / 2)),
    frozen = free.splice(0, rooted);
  for (const a of frozen) {
    // Somebody on the same way: between two ways there may be a house. Where nobody is, they run by themselves in the end.
    const same = free.filter((c) => c.way === a.way);
    a.go = 1e9;
    if (!same.length) continue;
    const helper = nearest(same, a);
    free.splice(free.indexOf(helper), 1);
    a.other = helper;
    helper.other = a;
  }
  // Nobody falls where nobody else runs who could come back for them.
  const falling = free.filter((a) => free.filter((c) => c.way === a.way).length > 2).slice(0, Math.max(0, falls));
  for (const a of falling) a.trips = a.gone + Math.min(7 + dice() * 12, Math.max(3, (a.last - a.gone) * 0.6));
  places(p, cast, dice);

  const set = (a: One, doing: Doing, t: number) => {
    if (a.doing === doing) return;
    a.doing = doing;
    a.since = t;
    a.poses.push({ from: t, doing });
  };
  let n = 0,
    over = 0;
  for (; n <= LONGEST / STEP; n++) {
    const t = n * STEP;
    for (const a of cast) {
      a.path[n * 3] = a.x;
      a.path[n * 3 + 1] = a.y;
      a.path[n * 3 + 2] = a.z;
    }
    if (cast.every((a) => a.doing === 'rest')) {
      over = t;
      break;
    }
    for (const a of cast) {
      const b = a.other,
        u = t - a.since;
      let to: readonly number[] | null = null,
        want = a.pace,
        near = 0;
      switch (a.doing) {
        case 'startle':
          if (t >= a.go) set(a, b ? 'fetch' : 'run', t);
          else if (t > FRIGHT.late && a.go > 1e8) set(a, 'frozen', t);
          break;
        case 'frozen':
          // Nobody came. After eight seconds the legs work by themselves.
          if (u > 8) set(a, 'run', t), b && ((b.other = null), (a.other = null));
          break;
        case 'fetch':
          if (!b) set(a, 'run', t);
          else {
            to = [b.x, b.y, b.z];
            near = APART;
            const d = Math.hypot(b.x - a.x, b.z - a.z);
            if (d < APART + 0.25)
              if (b.doing === 'trip' && t - b.since > FRIGHT.trip) set(a, 'haul', t), set(b, 'hauled', t);
              else if (b.doing === 'frozen' || b.doing === 'startle') {
                a.gone = beside(a.way, a.x, a.z)[1];
                set(a, 'lead', t), set(b, 'led', t);
              }
          }
          break;
        case 'trip':
          // Slower and slower over the ground, a metre and a half, and then no further.
          want = 0;
          if (!b && u > 0.4) {
            // The nearest who has their hands free. Nobody is left where they fell.
            const all = cast.filter((c) => c !== a && !c.who.as && !c.other && (c.doing === 'run' || c.doing === 'slow') && c.trips === Infinity);
            if (all.length) {
              const same = all.filter((c) => c.way === a.way),
                // From another way only if nobody of their own is left within three seconds.
                c = same.length ? nearest(same, a) : u > 3 ? nearest(all, a) : null;
              if (!c) break;
              c.other = a;
              a.other = c;
              set(c, 'fetch', t);
            }
          }
          break;
        case 'haul':
        case 'hauled':
          want = 0;
          if (u >= FRIGHT.haul - 1e-6) {
            a.other = null;
            a.trips = Infinity;
            a.gone = beside(a.way, a.x, a.z)[1];
            set(a, 'run', t);
          }
          break;
        case 'lead':
          want = 4.2;
          if (u > 4.5 || a.gone > a.last - 3) {
            if (b) (b.other = null), (b.gone = beside(b.way, b.x, b.z)[1]), set(b, 'run', t);
            a.other = null;
            set(a, 'urge', t);
          }
          break;
        case 'urge':
          if (u > 1.4) set(a, 'run', t);
          break;
      }
      const runs = a.doing === 'run' || a.doing === 'lead' || a.doing === 'urge';
      if (runs) {
        // Somebody who has the others behind them calls them on now and then.
        if (a.doing === 'run' && !a.who.as && u > 3 && (n + a.path.length + Math.floor(a.lane * 100)) % 97 === 0) set(a, 'urge', t);
        a.gone = Math.max(a.gone, beside(a.way, a.x, a.z)[1]);
        if (a.gone >= a.trips) {
          a.trips = Infinity;
          set(a, 'trip', t);
          want = 0;
        } else if (a.gone > a.last - 1.2 || Math.hypot(a.x - a.slot[0], a.z - a.slot[2]) < p.end.radius * 0.6) set(a, 'slow', t);
        else to = ahead(a, wide);
      }
      if (a.doing === 'slow') {
        // The last metres are walked, bent over.
        to = a.slot;
        const d = Math.hypot(a.x - a.slot[0], a.z - a.slot[2]);
        want = Math.min(a.pace, 0.7 + d * 0.8);
        // Somebody stands where they wanted to be: then here is as good.
        if (d < 0.25 || t - a.since > 14 || (d < 1.6 && t - a.since > 2 && Math.hypot(a.vx, a.vz) < 0.25)) {
          a.arrived = t;
          set(a, 'rest', t);
        }
      }
      if (a.doing === 'led' && b) {
        // people.ts puts them at the hand. Here they only have to be near.
        to = [b.x - (b.vx / (Math.hypot(b.vx, b.vz) || 1)) * 0.75, b.y, b.z - (b.vz / (Math.hypot(b.vx, b.vz) || 1)) * 0.75];
        want = 4.6;
      }
      let vx = 0,
        vz = 0;
      if (to) {
        const dx = to[0] - a.x,
          dz = to[2] - a.z,
          d = Math.hypot(dx, dz),
          v = d > near + 0.02 ? Math.min(want * (t < a.shaken ? 0.45 : 1), (d - near) / STEP) : 0;
        vx = (dx / (d || 1)) * v;
        vz = (dz / (d || 1)) * v;
        a.y += (to[1] - a.y) * Math.min(1, (v * STEP) / Math.max(d, 0.1));
      }
      if (runs || a.doing === 'slow' || a.doing === 'fetch')
        for (const c of cast) {
          if (c === a || c === b) continue;
          const dx = a.x - c.x,
            dz = a.z - c.z,
            d = Math.hypot(dx, dz);
          if (d >= ROOM || d < 1e-6) continue;
          // They run into each other: a push to the side, and both are out of step for half a second.
          vx += (dx / d) * (ROOM - d) * 5;
          vz += (dz / d) * (ROOM - d) * 5;
          if (d < 0.42 && a.doing !== 'slow' && t > a.shaken + 2) a.shaken = t + 0.5;
        }
      if (a.doing === 'startle' || a.doing === 'frozen' || a.doing === 'haul' || a.doing === 'hauled' || a.doing === 'rest') a.vx = a.vz = 0;
      else {
        // Legs need a moment to get going and to stop.
        const most = (a.doing === 'trip' ? 4.6 : 7) * STEP,
          dx = vx - a.vx,
          dz = vz - a.vz,
          d = Math.hypot(dx, dz),
          k = d > most ? most / d : 1;
        a.vx += dx * k;
        a.vz += dz * k;
        const v = Math.hypot(a.vx, a.vz), top = 7.4;
        if (v > top) (a.vx *= top / v), (a.vz *= top / v);
      }
    }
    for (const a of cast) {
      a.x += a.vx * STEP;
      a.z += a.vz * STEP;
    }
  }
  return { cast: new Map(cast.map((a) => [a.who.id, a])), over: over || LONGEST, steps: Math.min(n, LONGEST / STEP) };
}
/** Metres between somebody on hands and knees and who helps, as people.ts has it. */
const APART = 1;

/** Where everybody ends, and what they do there once they have breath again. Two and two, those who are nearest to each other hold on to each other. */
function places(p: Panic, cast: One[], dice: () => number) {
  const [cx, cy, cz] = p.end.at,
    spots: Vec3[] = [];
  let gap = Math.max(1.1, p.end.radius * 1.5 / Math.sqrt(cast.length));
  while (spots.length < cast.length) {
    spots.length = 0;
    const rows = Math.ceil(p.end.radius / (gap * 0.87));
    for (let r = -rows; r <= rows; r++)
      for (let c = -rows - 1; c <= rows + 1; c++) {
        const x = (c + (r & 1) * 0.5) * gap,
          z = r * gap * 0.87;
        if (x * x + z * z <= p.end.radius * p.end.radius) spots.push([cx + x + (dice() - 0.5) * gap * 0.3, cy, cz + z + (dice() - 0.5) * gap * 0.3]);
      }
    gap *= 0.9;
  }
  shuffle(spots, dice);
  cast.forEach((a, i) => (a.slot = spots[i]));
  const alone = cast.filter((a) => !a.who.as || a.who.as === 'old'),
    many = Math.max(cast.length > 3 ? 1 : 0, Math.floor(cast.length / 6));
  shuffle(alone, dice);
  for (let i = 0; i < many && alone.length > 1; i++) {
    const a = alone.shift()!,
      b = alone.shift()!;
    // Side by side, so that they only have to turn.
    const beside_: Vec3 = [a.slot[0] + 0.8, a.slot[1], a.slot[2] + 0.3];
    // Whoever had that place takes the one that has become free.
    for (const c of cast) if (c !== a && c !== b && Math.hypot(c.slot[0] - beside_[0], c.slot[2] - beside_[2]) < 0.8 && c.after !== 'hug') c.slot = b.slot;
    b.slot = beside_;
    a.after = b.after = 'hug';
  }
  const rest: Pose[] = ['head', 'mouth', 'kerb', 'head', 'wait', 'despair', 'cold', 'mouth', 'wait'],
    first = Math.floor(dice() * rest.length);
  alone.forEach((a, i) => (a.after = rest[(first + i) % rest.length]));
  for (const a of cast) if (a.who.as === 'child' || a.who.as === 'bag' || a.who.as === 'shawl') a.after = a.who.as;
}
const lengths = (way: Vec3[]) => {
  const out = [0];
  for (let i = 1; i < way.length; i++) out.push(out[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]));
  return out;
};
/** Metres from a way, and how far along it that is. */
function beside(way: Vec3[], x: number, z: number): [number, number] {
  let best = Infinity,
    along = 0,
    long = 0;
  for (let i = 1; i < way.length; i++) {
    const [ax, , az] = way[i - 1],
      dx = way[i][0] - ax,
      dz = way[i][2] - az,
      l = Math.hypot(dx, dz) || 1e-6,
      k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))),
      d = Math.hypot(x - ax - dx * k, z - az - dz * k);
    if (d < best) [best, along] = [d, long + k * l];
    long += l;
  }
  return [best, along];
}
/** A point three metres further on, in their own lane. Lanes come together towards the end. */
function ahead(a: One, wide: number): Vec3 {
  const { way, long } = a,
    all = a.last,
    goal = Math.min(all, a.gone + 3);
  let i = 1;
  while (i < way.length - 1 && long[i] < goal) i++;
  const [ax, ay, az] = way[i - 1],
    [bx, by, bz] = way[i],
    l = long[i] - long[i - 1] || 1e-6,
    k = (goal - long[i - 1]) / l,
    side = Math.max(-wide, Math.min(wide, a.lane)) * Math.min(1, (all - goal) / 4 + 0.25);
  return [ax + (bx - ax) * k - ((bz - az) / l) * side, ay + (by - ay) * k, az + (bz - az) * k + ((bx - ax) / l) * side];
}
/** The place so many metres along a way. */
function point(way: Vec3[], metres: number): Vec3 {
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1e-6;
    if (metres <= l || i === way.length - 1) {
      const k = Math.min(1, metres / l);
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }
    metres -= l;
  }
  return way[0];
}
function nearest(list: One[], a: One) {
  return list.reduce((m, c) => (Math.hypot(c.x - a.x, c.z - a.z) < Math.hypot(m.x - a.x, m.z - a.z) ? c : m));
}
function shuffle<T>(list: T[], dice: () => number) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(dice() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
}

const face = (x: number, z: number) => Math.atan2(-x, -z);
/** What somebody does, so many seconds after it happened. */
export function moment(p: Panic, id: string, t: number): Moment | null {
  let r = done.get(p);
  if (!r) done.set(p, (r = rehearse(p)));
  const a = r.cast.get(id);
  if (!a) return null;
  const away = (at: Vec3) => face(p.from[0] - at[0], p.from[2] - at[2]);
  if (t < 0) return { at: [...a.who.at], yaw: away(a.who.at), pose: 'wait' };
  const at = Math.min(t / STEP, r.steps),
    i = Math.min(at | 0, r.steps - 1),
    k = at - i,
    q = a.path,
    x = (n: number, c: number) => q[Math.max(0, Math.min(r.steps, n)) * 3 + c],
    here: Vec3 = [0, 1, 2].map((c) => x(i, c) * (1 - k) + x(i + 1, c) * k) as Vec3,
    dx = x(i + 2, 0) - x(i - 1, 0),
    dz = x(i + 2, 2) - x(i - 1, 2),
    goes = Math.hypot(dx, dz) > 0.09;
  let n = a.poses.length - 1;
  while (n > 0 && a.poses[n].from > t + 1e-6) n--;
  const { doing } = a.poses[n],
    arms = a.who.as && a.who.as !== 'old' ? (a.who.as as Pose) : null;
  let pose: Pose = doing === 'run' || doing === 'fetch' ? (arms ?? 'flee') : doing === 'slow' ? (arms ?? 'flee') : doing === 'rest' ? 'breathless' : doing;
  let yaw = goes ? face(dx, dz) : away(here);
  // Where they run to stands still for a moment, they keep the way they had.
  if (!goes && (doing === 'trip' || doing === 'hauled' || doing === 'haul')) for (let j = i; j > 0; j--) { const ux = x(j, 0) - x(j - 2, 0), uz = x(j, 2) - x(j - 2, 2); if (Math.hypot(ux, uz) > 0.12) { yaw = face(ux, uz); break; } }
  if (doing === 'rest') {
    // Out of breath first, some longer than others. Those who hold on to each other wait for the later one.
    const mate = a.after === 'hug' ? [...r.cast.values()].find((b) => b !== a && b.after === 'hug' && Math.hypot(b.slot[0] - a.slot[0], b.slot[2] - a.slot[2]) < 1) : undefined,
      since = Math.max(a.arrived, mate?.arrived ?? 0);
    if (t > since + 3.5 + ((a.path[0] * 7.3 + a.path[2] * 3.1) % 3 + 3) % 3 * (mate ? 0 : 1)) pose = a.after;
    else if (arms) pose = arms;
  }
  return { at: here, yaw, pose };
}
/** Seconds until the last one has stopped. */
export function lasts(p: Panic) {
  moment(p, '', 0);
  return done.get(p)!.over;
}
/** Draws them all. `t`: seconds since it happened, for example f.age('big/wing'). Someone with a `person:` in the score is moved, everybody else is added. */
export function panic(f: Frame, key: string, p: Panic, t: number) {
  for (const who of p.people) {
    const m = moment(p, who.id, t)!,
      old = f.notes.find((n) => n.key === 'person:' + who.id);
    if (old) Object.assign(old, { position: m.at, yaw: m.yaw, pose: m.pose });
    else f.actor(key + '/' + who.id, who.role ?? 'someone', m.at, m.pose, m.yaw, { ground: true, far: 130 });
  }
}
