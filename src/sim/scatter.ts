import { roundTrunks } from '../shared/trunks.ts';
import type { Vec3 } from '../shared/types.ts';
import { contact, LEG_L } from './body.ts';
import { wound } from './combat.ts';
import { hidden } from './director.ts';
import type { Game } from './index.ts';
import type { MissionContext } from './mission.ts';
import { Flow } from './navigation.ts';
import type { State } from './state.ts';
import { anim as A, counter } from './state.ts';

// Something big comes down on a crowd. Each of them sees it a moment after his neighbour, stands and stares, and runs. Some trip, some
// throw themselves flat under it, and some turn round once more for a friend who cannot walk and drag him away by the heels.
// The mission says who, what falls and which ways lead out. Everything else is here, and nothing is taken from the shared dice.

export interface Danger {
  /** The middle of its underside. */
  at: Vec3;
  /** Half its size along its own x and z, and how it is turned. */
  half: [x: number, z: number];
  yaw?: number;
}
export interface Scatter {
  /** Groups whose name begins like this. */
  men: string;
  /** Where it is so many seconds from now. The same every time it is asked, and null when there is nothing to fear. */
  danger: (ahead: number) => Danger | null;
  /** The ways out, each a list of points, the last one where nobody sees him any more. Leave one out as soon as it is shut. */
  ways: Readonly<Record<string, readonly Vec3[]>>;
  /** Ways nobody takes any more. Whoever is past the first point of one runs on to its end. */
  shut?: readonly string[];
  /** Whoever is further from it than this has not seen it yet. */
  reach?: number;
}
type Does = 'looks' | 'runs' | 'lies' | 'rises' | 'ducks' | 'fetches' | 'drags' | 'dragged' | 'stands';
interface Man {
  slot: number;
  id: number;
  does: Does;
  at: number;
  /** Ticks until he does the next thing. */
  wait: number;
  way: string;
  point: number;
  /** Metres in a tick, and the angle he runs at. */
  pace: number;
  turn: number;
  /** When he trips. 0: he does not. */
  trips: number;
  /** He has hurt himself and needs somebody, or he is the one who has come. Slot in the army. */
  mate: number;
  hurt: boolean;
  /** Where he was a second ago, and how often he has got nowhere since. */
  last: [x: number, z: number];
  stuck: number;
}
type Crowds = Record<string, Man[]>;
const crowds = (g: Game): Crowds => ((g.s as State & { scatters?: Crowds }).scatters ??= {});
/** A scene has him already, with ways out of its own. */
export const inScatter = (g: Game, i: number) => { const all = (g.s as State & { scatters?: Crowds }).scatters; return !!all && Object.values(all).some((men) => men.some((m) => m.slot === i && m.id === g.s.army.view.id[i])); };

/** How to get to each point of a way, round whatever stands there. Worked out again from the world, so no save needs it. */
const fields = new WeakMap<Game, Map<string, Flow>>();
function leads(g: Game, i: number, to: Vec3): Vec3 {
  const v = g.s.army.view,
    x = v.x[i],
    z = v.z[i];
  if (!g.world.boxes.length || Math.hypot(to[0] - x, to[2] - z) < 1.6) return to;
  const mine = fields.get(g) ?? new Map<string, Flow>(),
    key = to.join();
  fields.set(g, mine);
  let f = mine.get(key);
  if (!f) mine.set(key, (f = new Flow()));
  f.update(g.world, to[0], to[1], to[2]);
  const m = f.next(x, z, g.world, v.y[i]);
  return m < 0 ? to : [f.tx(m), to[1], f.tz(m)];
}

const GUARD = 3,
  /** Height of a man who stands, and of one who lies. */
  TALL = 1.78,
  FLAT = 0.5,
  /** Seconds he looks ahead. It moves, and he can see where to. */
  AHEAD = [0, 0.7, 1.4],
  /** Metres. Closer than this nobody stands still. */
  NEAR = 3.2,
  GET_UP = 14,
  /** Behind his heels, metres. */
  HEELS = 1.45,
  /** So many pairs at once, and so many on the floor. More looks like a comedy. */
  PAIRS = 5,
  FLOORED = 9,
  TURNS = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2];
/** The same for this man every time, from 0 to 1. */
const some = (id: number, n: number) => {
  let h = Math.imul(id * 64 + n, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Metres from its edge, 0 under it. */
function off(d: Danger, x: number, z: number) {
  const c = Math.cos(d.yaw ?? 0),
    s = Math.sin(d.yaw ?? 0),
    X = x - d.at[0],
    Z = z - d.at[2];
  return Math.hypot(Math.max(0, Math.abs(X * c - Z * s) - d.half[0]), Math.max(0, Math.abs(X * s + Z * c) - d.half[1]));
}
/** The nearest it comes to him in the next moments. */
const fear = (soon: readonly Danger[], x: number, z: number) => soon.reduce((least, d) => Math.min(least, off(d, x, z)), Infinity);

/** Which way out: a short one, not past the thing, and not all of them the same. */
function chooses(m: Man, x: number, z: number, soon: readonly Danger[], ways: Scatter['ways'], not: readonly string[] = []) {
  let least = Infinity;
  m.way = '';
  m.point = 0;
  for (const [name, points] of Object.entries(ways)) {
    if (!points.length || not.includes(name)) continue;
    const [X, , Z] = points[0],
      far = Math.hypot(X - x, Z - z);
    let past = 0;
    for (const d of soon) for (const u of [0.15, 0.4, 0.7]) past = Math.max(past, 3 - off(d, x + (X - x) * u, z + (Z - z) * u));
    const cost = far + past * 6 + some(m.id, name.length + points.length * 13) * 6;
    if (cost < least) [least, m.way] = [cost, name];
  }
}
function now(g: Game, m: Man, does: Does, wait = 0) {
  m.does = does;
  m.at = g.s.time;
  m.wait = wait;
}
/** One tick of running towards a place. False when he gets no further. */
function step(g: Game, m: Man, X: number, Z: number, pace: number, soon: readonly Danger[], taken: (x: number, z: number, not: number) => boolean) {
  const v = g.s.army.view,
    i = m.slot,
    x = v.x[i],
    z = v.z[i];
  // He looks where he goes four or five times a second, and holds on to it in between.
  if ((g.s.time + i) % 6 === 0 || m.turn > 9) {
    let dx = X - x,
      dz = Z - z;
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    for (const d of soon) {
      const e = off(d, x, z);
      if (e > NEAR * 1.5) continue;
      // Out from under it first, and then to the door.
      const ax = x - d.at[0],
        az = z - d.at[2],
        a = Math.hypot(ax, az) || 1,
        much = 1.3 * (1 - e / (NEAR * 1.5));
      dx += (ax / a) * much;
      dz += (az / a) * much;
    }
    if (g.world.trees) { const to = roundTrunks(g.world.trees, x, v.y[i], z, dx, dz, 0.42, 0.3, 4, m.id); dx = to.x; dz = to.z; }
    const want = Math.atan2(dx, dz),
      side = m.id & 1 ? 1 : -1;
    m.turn = 99;
    for (const crowded of [true, false]) {
      for (const turn of TURNS) {
        const a = want + turn * side,
          px = x + Math.sin(a) * 0.62,
          pz = z + Math.cos(a) * 0.62,
          y = g.world.groundHeight(px, pz, v.y[i] + 0.45);
        if (Math.abs(y - v.y[i]) > 0.7 || g.world.blocked(px, y, pz, 0.26, 1.6) || (crowded && taken(px, pz, i))) continue;
        m.turn = a;
        break;
      }
      if (m.turn < 9) break;
    }
    if (m.turn > 9) return false;
  }
  const px = x + Math.sin(m.turn) * pace,
    pz = z + Math.cos(m.turn) * pace,
    y = g.world.groundHeight(px, pz, v.y[i] + 0.45);
  if (Math.abs(y - v.y[i]) > 0.7 || g.world.blocked(px, y, pz, 0.24, 1.6)) {
    m.turn = 99;
    return false;
  }
  v.x[i] = px;
  v.y[i] = y;
  v.z[i] = pz;
  const yaw = m.turn + Math.PI;
  v.yaw[i] += Math.atan2(Math.sin(yaw - v.yaw[i]), Math.cos(yaw - v.yaw[i])) * 0.3;
  v.phase[i] = (v.phase[i] + 0.012 + pace * 0.24) % 1;
  return true;
}
function faces(g: Game, i: number, x: number, z: number, share = 0.2) {
  const v = g.s.army.view,
    yaw = Math.atan2(v.x[i] - x, v.z[i] - z);
  v.yaw[i] += Math.atan2(Math.sin(yaw - v.yaw[i]), Math.cos(yaw - v.yaw[i])) * share;
}
function drops(g: Game, m: Man, does: 'lies' | 'ducks', ticks: number, speed: number) {
  const v = g.s.army.view,
    i = m.slot,
    way = v.yaw[i] + Math.PI;
  now(g, m, does, ticks);
  v.anim[i] = A.knockdown;
  v.phase[i] = 0;
  counter(g.s, 'scatter/' + does);
  contact(g, i, { what: 'fall', cause: does === 'ducks' ? 'floor' : 'body', push: [Math.sin(way) * speed, 0, Math.cos(way) * speed], ticks });
}

/** Call it in every tick, from the second in which they notice. Whoever has seen it belongs to this file until you stop calling. */
export function scatter(ctx: MissionContext | Game, name: string, { men, danger, ways, shut = [], reach = 13 }: Scatter) {
  const g = ('g' in ctx ? ctx.g : ctx) as Game,
    a = g.s.army,
    v = a.view,
    { time } = g.s,
    all = (crowds(g)[name] ??= []),
    soon = AHEAD.map(danger).filter((d) => !!d),
    here = danger(0),
    was = danger(-0.1);
  // Who has seen it now.
  const known = new Set(all.map((m) => m.slot));
  if (soon.length)
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || known.has(i) || !v.pose[i] || a.boss[i] || v.engine[i] || !a.groups[a.group[i]]?.startsWith(men)) continue;
      const far = fear(soon, v.x[i], v.z[i]);
      if (far > reach || Math.abs(v.y[i] - soon[0].at[1]) > 20) continue;
      const id = v.id[i],
        m: Man = { slot: i, id, does: 'looks', at: time, wait: Math.round(9 + far * 2.4 + some(id, 1) * 26), way: '', point: 0, pace: (4.5 + some(id, 2) * 1.7) / 30, turn: 99, trips: some(id, 3) < 0.24 ? Math.round(14 + some(id, 4) * 55) : 0, mate: -1, hurt: some(id, 5) < 0.4, last: [v.x[i], v.z[i]], stuck: 0 };
      all.push(m);
      known.add(i);
      counter(g.s, 'scatter/sees');
    }
  const bySlot = new Map(all.map((m) => [m.slot, m])),
    cells = new Map<number, number[]>(),
    cell = (x: number, z: number) => Math.floor(x / 0.7) * 65536 + Math.floor(z / 0.7);
  for (const m of all) {
    const k = cell(v.x[m.slot], v.z[m.slot]);
    cells.get(k)?.push(m.slot) ?? cells.set(k, [m.slot]);
  }
  /** He makes room for whoever stands too close, a hand's breadth in a third of a second. */
  const apart = (i: number) => {
    const u = Math.floor(v.x[i] / 0.7),
      w = Math.floor(v.z[i] / 0.7);
    for (let p = u - 1; p <= u + 1; p++)
      for (let q = w - 1; q <= w + 1; q++)
        for (const j of cells.get(p * 65536 + q) ?? []) {
          const dx = v.x[i] - v.x[j],
            dz = v.z[i] - v.z[j],
            d = Math.hypot(dx, dz);
          if (j === i || d > 0.62) continue;
          const way = d < 0.05 ? i * 2.4 : Math.atan2(dx, dz),
            x = v.x[i] + Math.sin(way) * 0.022,
            z = v.z[i] + Math.cos(way) * 0.022,
            y = g.world.groundHeight(x, z, v.y[i] + 0.41);
          if (Math.abs(y - v.y[i]) > 0.5 || g.world.blocked(x, y, z, 0.24, 1.6)) continue;
          v.x[i] = x;
          v.y[i] = y;
          v.z[i] = z;
        }
  };
  const taken = (x: number, z: number, not: number) => !!cells.get(cell(x, z))?.some((j) => j !== not);
  let floored = all.filter((m) => m.does === 'lies').length,
    pairs = all.filter((m) => m.does === 'fetches' || m.does === 'drags').length;
  for (let n = all.length - 1; n >= 0; n--) {
    const m = all[n],
      i = m.slot,
      t = time - m.at;
    if (v.id[i] !== m.id || !(a.hp[i] > 0) || !v.pose[i]) {
      // Dead, or up and fighting. Whoever was with him goes on alone.
      const other = bySlot.get(m.mate);
      if (other && other.mate === i) {
        other.mate = -1;
        if (other.does === 'fetches' || other.does === 'drags') now(g, other, 'runs');
        else if (other.does === 'dragged') now(g, other, 'lies', 60);
      }
      all.splice(n, 1);
      continue;
    }
    // Nobody else moves him, and he notices nothing else. As one of a herd he keeps his distance from the others (pressure.ts).
    a.herd[i] = 1;
    a.coast[i] = 0;
    if (m.way && (!ways[m.way] || (!m.point && shut.includes(m.way)))) m.way = '';
    a.steady[i] = time + 400;
    v.pose[i] = GUARD;
    const x = v.x[i],
      z = v.z[i],
      down = m.does === 'lies' || m.does === 'ducks' || m.does === 'dragged',
      over = here && off(here, x, z) < 0.25 ? here.at[1] - v.y[i] : Infinity;
    if (over < (down ? FLAT : TALL)) {
      const push: Vec3 = was && here ? [(here.at[0] - was.at[0]) * 10, 2, (here.at[2] - was.at[2]) * 10] : [0, 2, 0];
      wound(g, i, a.hp[i], push, 'crush');
      counter(g.s, 'scatter/hit');
      continue;
    }
    const far = fear(soon, x, z),
      way = ways[m.way];
    if (!down && m.mate < 0) apart(i);
    switch (m.does) {
      case 'looks': {
        // A step slower than the one beside him. A few point, most only stare.
        const d = here ?? soon[0];
        if (d) faces(g, i, d.at[0], d.at[2]);
        v.anim[i] = t < 5 ? A.brace : some(m.id, 6) < 0.2 ? A.point : A.spot;
        v.phase[i] = (v.phase[i] + 0.03) % 1;
        if (t < m.wait) break;
        now(g, m, 'runs');
        break;
      }
      case 'runs': {
        if (!way || m.point >= way.length) chooses(m, x, z, soon, ways, shut);
        // It comes lower than he is tall, and he is not going to make it.
        const under = soon.find((d) => off(d, x, z) < 0.5);
        if (under && here && off(here, x, z) < 1.4 && here.at[1] - v.y[i] < 2.7 && here.at[1] - v.y[i] > FLAT + 0.3 && some(m.id, 7) < 0.75) {
          drops(g, m, 'ducks', 24, 2);
          break;
        }
        if (m.trips && t > m.trips && floored < FLOORED) {
          m.trips = 0;
          floored++;
          drops(g, m, 'lies', m.hurt ? 420 : Math.round(26 + some(m.id, 8) * 26), m.pace * 30);
          if (m.hurt) a.maimed[i] |= LEG_L;
          break;
        }
        if (t % 30 === 29) {
          m.stuck = Math.hypot(x - m.last[0], z - m.last[1]) < 0.4 ? m.stuck + 1 : 0;
          m.last = [x, z];
          m.turn = 99;
          // Something is in the way: the other door. And if that is no use either he makes himself small where he is.
          if (m.stuck === 1) chooses(m, x, z, soon, ways, [...shut, m.way]);
          else if (m.stuck > 1) {
            m.stuck = 0;
            if (far < 1) drops(g, m, 'ducks', 45, 1);
            else now(g, m, 'stands', 1);
            break;
          }
        }
        const to = ways[m.way]?.[m.point];
        if (!to) {
          // Nowhere to go. Then only away from it.
          const d = soon[0];
          if (!d || far > reach) { now(g, m, 'stands'); break; }
          v.anim[i] = step(g, m, x * 2 - d.at[0], z * 2 - d.at[2], m.pace, soon, taken) ? A.flee : A.stagger;
          break;
        }
        // Not all of them through one point.
        const lane = (some(m.id, 9) - 0.5) * 2.2,
          l = Math.hypot(to[0] - x, to[2] - z) || 1,
          wide = Math.min(1, l / 6) * lane;
        // At the end they stop where there is room, not in a heap.
        if (l < (m.point === ways[m.way].length - 1 ? 1.5 + some(m.id, 12) * 4.5 : 1.5)) {
          if (++m.point >= ways[m.way].length) {
            if (hidden(g, x, v.y[i], z)) g.runtime.retire(m.id);
            else now(g, m, 'stands');
          }
          m.turn = 99;
          break;
        }
        const legs = a.maimed[i] & LEG_L ? 0.5 : 1,
          via = (time + i) % 6 === 0 || m.turn > 9 ? leads(g, i, to) : to,
          straight = via === to ? wide : 0;
        v.anim[i] = step(g, m, via[0] + ((to[2] - z) / l) * straight, via[2] - ((to[0] - x) / l) * straight, m.pace * legs, soon, taken) ? A.flee : A.stagger;
        // Somebody lies there who cannot get up. Not everybody has time for that.
        if (pairs < PAIRS && some(m.id, 10) < 0.7 && (time + i) % 5 === 0) {
          const other = all.find((o) => o.does === 'lies' && o.hurt && o.mate < 0 && time - o.at > 16 && Math.hypot(v.x[o.slot] - x, v.z[o.slot] - z) < 6 && fear(soon, v.x[o.slot], v.z[o.slot]) > 0.6);
          if (other) {
            other.mate = i;
            m.mate = other.slot;
            pairs++;
            now(g, m, 'fetches', 110);
          }
        }
        break;
      }
      case 'lies': {
        v.anim[i] = A.knockdown;
        v.phase[i] = Math.min(1, t / 12);
        // The last of his run carries him on a little.
        if (t < 9) step(g, m, x - Math.sin(v.yaw[i]) * 9, z - Math.cos(v.yaw[i]) * 9, m.pace * (1 - t / 9), [], () => false);
        if (t > m.wait && m.mate < 0) {
          m.hurt = false;
          now(g, m, 'rises', GET_UP);
          contact(g, i, { what: 'up', push: [0, 0, 0], ticks: GET_UP });
        }
        break;
      }
      case 'ducks':
        v.anim[i] = A.knockdown;
        v.phase[i] = Math.min(1, t / 9);
        if (t < m.wait || far < 0.8) break;
        now(g, m, 'rises', GET_UP);
        contact(g, i, { what: 'up', push: [0, 0, 0], ticks: GET_UP });
        break;
      case 'rises':
        v.anim[i] = A.getUp;
        v.phase[i] = Math.min(1, t / GET_UP);
        if (t >= GET_UP) {
          m.turn = 99;
          now(g, m, 'runs');
        }
        break;
      case 'fetches': {
        const j = m.mate,
          o = bySlot.get(j);
        if (!o || o.mate !== i || t > m.wait) {
          if (o?.mate === i) o.mate = -1;
          m.mate = -1;
          now(g, m, 'runs');
          break;
        }
        if (Math.hypot(v.x[j] - x, v.z[j] - z) > HEELS) {
          v.anim[i] = step(g, m, v.x[j], v.z[j], m.pace, soon, () => false) ? A.run : A.stagger;
          break;
        }
        if (o.does !== 'lies') { o.mate = m.mate = -1; now(g, m, 'runs'); break; }
        // He bends down to him.
        faces(g, i, v.x[j], v.z[j], 0.4);
        v.anim[i] = A.operate;
        if (!m.wait || t < 6) break;
        chooses(m, x, z, soon, ways, shut);
        m.turn = 99;
        now(g, m, 'drags');
        now(g, o, 'dragged');
        counter(g.s, 'scatter/drags');
        break;
      }
      case 'drags': {
        const o = bySlot.get(m.mate),
          to = ways[m.way]?.[m.point];
        if (!o || o.does !== 'dragged') { m.mate = -1; now(g, m, 'runs'); break; }
        if (!to) chooses(m, x, z, soon, ways, shut);
        const there = to && Math.hypot(to[0] - x, to[2] - z) < 1.5;
        if (there) m.point++;
        // Far enough. He lets go of him and stays with him.
        if (!to || (there && m.point >= ways[m.way].length) || (far > reach * 0.9 && t > 150)) {
          now(g, m, 'stands');
          now(g, o, 'lies', 1e6);
          break;
        }
        const via = (time + i) % 6 === 0 || m.turn > 9 ? leads(g, i, to) : to;
        v.anim[i] = step(g, m, via[0], via[2], 0.062, soon, () => false) ? A.carry : A.stagger;
        // By the heels, behind him.
        const j = o.slot,
          dx = v.x[j] - v.x[i],
          dz = v.z[j] - v.z[i],
          l = Math.hypot(dx, dz) || 1;
        if (l > HEELS) {
          v.x[j] = v.x[i] + (dx / l) * HEELS;
          v.z[j] = v.z[i] + (dz / l) * HEELS;
          v.y[j] = g.world.groundHeight(v.x[j], v.z[j], v.y[j] + 0.5);
        }
        const yaw = Math.atan2(dx, dz);
        v.yaw[j] += Math.atan2(Math.sin(yaw - v.yaw[j]), Math.cos(yaw - v.yaw[j])) * 0.15;
        break;
      }
      case 'dragged':
        v.anim[i] = A.knockdown;
        v.phase[i] = 1;
        break;
      case 'stands': {
        // Out of breath, and he cannot take his eyes off it. If it comes his way he goes on.
        const d = here ?? soon[0];
        if (d && m.mate < 0) faces(g, i, d.at[0], d.at[2], 0.12);
        v.anim[i] = m.mate >= 0 ? A.kneel : m.wait || some(m.id, 11) < 0.3 ? A.cower : A.brace;
        v.phase[i] = (v.phase[i] + 0.02) % 1;
        if (m.mate < 0 && far < (m.wait ? 1 : NEAR)) {
          m.way = '';
          m.turn = 99;
          now(g, m, 'runs');
        }
      }
    }
  }
}
/** It is over. They are the mission's again and stand where they are. */
export function scattered(ctx: MissionContext | Game, name: string) {
  const g = ('g' in ctx ? ctx.g : ctx) as Game;
  for (const m of crowds(g)[name] ?? []) if (g.s.army.view.id[m.slot] === m.id) g.s.army.steady[m.slot] = 0;
  delete crowds(g)[name];
}
/** For tests and the lab: what each of them does. */
export const scattering = (g: Game, name: string): readonly Readonly<Man>[] => crowds(g)[name] ?? [];
