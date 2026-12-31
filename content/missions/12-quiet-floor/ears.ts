import { turnTo } from '../../../src/sim/lure.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, UnitId, Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import type { Land } from '../../../src/sim/land.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { BLIND_WAY, areas, BROTHERS, COPYISTS, WICKS, type Brother } from './places.ts';
import { lines } from './lines.ts';

// Who hears what, and what he does about it. A sound never rings the bell. A man does, and he can be stopped.
type C = MissionContext;
export interface Sound { at: Vec3; reach: number }
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Everything that was loud in this tick, with how far it carries on its own floor. Things that were thrown are not in it: nobody rings for a bottle. */
export function sounds(c: C): Sound[] {
  const g = host(c), out: Sound[] = [];
  for (const e of g.events) {
    if (e.type === 'shot') out.push({ at: e.origin, reach: e.weapon === 'knife' || e.weapon === 'poleaxe' ? 2 : e.weapon === 'crossbow' ? 5 : Math.max(26, WEAPON_STATS[e.weapon].noise) });
    else if (e.type === 'explosion') out.push({ at: e.position, reach: 90 });
    else if (e.type === 'panelBreak') out.push({ at: e.point, reach: 24 });
  }
  for (const p of c.players) {
    if (!(p.health > 0) || p.stance === 'air' || p.stance === 'mantle') continue;
    const speed = Math.hypot(p.velocity[0], p.velocity[2]);
    if (speed < 0.6) continue;
    // Terrazzo below, carpet above. A crouching man makes no sound that anybody else can hear.
    const stone = p.position[1] < 4.6, reach = p.stance === 'crouch' ? 1.1 : speed > fit(5.5) ? (stone ? 12.5 : 9) : stone ? 4.6 : 2.6;
    out.push({ at: p.position, reach });
  }
  return out;
}
const hears = (at: Vec3, s: Sound) => {
  const storeys = Math.abs(s.at[1] - at[1]);
  return storeys < 2.6 ? flat(at, s.at) < s.reach : s.reach > 25 && storeys < 7 && flat(at, s.at) < s.reach * 0.5;
};
/** Whoever stands up holds the lamp up. Whoever crouches has a hand round it. It shows him the way, and everybody else where he is. */
export const lampUp = (p: PlayerState) => p.stance !== 'crouch' && p.stance !== 'slide';
/** Straight ahead. By the light of his own candle he sees four metres, a lamp that somebody holds up he sees at thirteen. */
export function sees(c: C, i: number, far = 13): PlayerState | undefined {
  const g = host(c), v = g.s.army.view;
  return c.players.find((p) => {
    const dx = p.position[0] - v.x[i], dz = p.position[2] - v.z[i], d = Math.hypot(dx, dz);
    if (!(p.health > 0) || Math.abs(p.position[1] - v.y[i]) > 2 || d > (lampUp(p) ? far : 4)) return false;
    return (d < 1.1 || -dx * Math.sin(v.yaw[i]) - dz * Math.cos(v.yaw[i]) > d * 0.5) && !g.world.covered(v.x[i], v.y[i] + 1.5, v.z[i], p.position[0], p.position[1] + (lampUp(p) ? 1.3 : 0.8), p.position[2]);
  });
}
/** One of their own on the ground whom nobody has found yet: a brother, a novice, a scribe, or one of the people of life.ts, which shares these marks. */
export function body(c: C, i: number): Vec3 | undefined {
  const g = host(c), a = g.s.army, v = a.view;
  for (let k = 0; k < v.count; k++) {
    if (a.hp[k] > 0 || Math.abs(v.y[k] - v.y[i]) > 2) continue;
    const group = a.groups[a.group[k]] ?? '';
    if (!/^(monk|novice|life)\/|^copyists$/.test(group)) continue;
    const found = 'found/' + (group === 'copyists' ? 'copyist/' + v.id[k] : group.replace('monk/', ''));
    const dx = v.x[k] - v.x[i], dz = v.z[k] - v.z[i], d = Math.hypot(dx, dz);
    if (c.counters[found] || d > 8 || (d > 1.5 && -dx * Math.sin(v.yaw[i]) - dz * Math.cos(v.yaw[i]) < d * 0.4) || g.world.covered(v.x[i], v.y[i] + 1.5, v.z[i], v.x[k], v.y[k] + 0.4, v.z[k])) continue;
    c.counters[found] = 1;
    return [v.x[k], v.y[k], v.z[k]];
  }
  return undefined;
}

// --- Ways. The same for the same two points, so that nothing about them has to be saved.
const known = new WeakMap<Land, Map<string, Vec3[]>>();
export function wayTo(c: C, from: Vec3, to: Vec3): Vec3[] {
  const { land } = host(c);
  if (!land) return [from, to];
  let ways = known.get(land);
  if (!ways) known.set(land, (ways = new Map()));
  const key = [...from, ...to].map((n) => n.toFixed(1)).join();
  const old = ways.get(key);
  if (old) return old;
  const s = land.near(from, 4), e = land.near(to, 4), before = new Map<number, number>([[s, -1]]), todo = [s];
  if (s >= 0 && e >= 0)
    for (let h = 0; h < todo.length && !before.has(e); h++)
      for (let k = 0; k < 8; k++) {
        const j = land.links[todo[h] * 8 + k];
        if (j >= 0 && !before.has(j)) {
          before.set(j, todo[h]);
          todo.push(j);
        }
      }
  const out: Vec3[] = [];
  if (before.has(e) && s >= 0) for (let i = e; i >= 0; i = before.get(i)!) out.push(land.point(i));
  out.push(from);
  out.reverse();
  const way = out.length > 1 ? out : [from, to];
  ways.set(key, way);
  return way;
}
/** `d` metres along a way. */
export function along(way: Vec3[], d: number): { at: Vec3; yaw: number; end: boolean } {
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], long = Math.max(0.01, flat(a, b)), yaw = Math.atan2(a[0] - b[0], a[2] - b[2]);
    if (d < long) return { at: [a[0] + ((b[0] - a[0]) * d) / long, a[1] + ((b[1] - a[1]) * d) / long, a[2] + ((b[2] - a[2]) * d) / long], yaw, end: false };
    d -= long;
  }
  return { at: [...way[way.length - 1]], yaw: 0, end: true };
}
// A sampled route describes a destination. A blocked walker still has only one stride on the next tick.
export function stride(c: C, i: number, at: Vec3, run: boolean) {
  const g = host(c), v = g.s.army.view, dx = at[0] - v.x[i], dz = at[2] - v.z[i];
  const gap = Math.hypot(dx, dz), k = Math.min(1, (run ? 5.5 : 1.6) / 30 / Math.max(0.001, gap));
  v.x[i] += dx * k;
  v.z[i] += dz * k;
  const y = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.42);
  if (Math.abs(y - v.y[i]) < 0.5) v.y[i] = y;
  if (gap > 0.01) turnTo(g, i, Math.atan2(-dx, -dz), 0.16);
  return k === 1 && Math.abs(v.y[i] - at[1]) < 0.6;
}
export function step(c: C, i: number, way: Vec3[], d: number, run: boolean): boolean {
  const v = host(c).s.army.view, { at, end } = along(way, d);
  const arrived = stride(c, i, at, run) && end;
  v.anim[i] = arrived ? anim.idle : run ? anim.run : anim.walk;
  v.phase[i] = (c.tick / (run ? 20 : 34)) % 1;
  return arrived;
}
export const slot = (c: C, group: string) => {
  const a = host(c).s.army, k = a.groups.indexOf(group);
  return k < 1 ? -1 : a.group.subarray(0, a.view.count).indexOf(k);
};
/** Nothing the engine does wakes him. Only this file. */
export function own(c: C, i: number) {
  const { army } = host(c).s;
  army.steady[i] = 4e9;
  army.calm[i] = 1;
  army.startle[i] = 0;
  army.passive[i] = 1;
}

export function people(c: C) {
  if (!mark(c, 'people')) return;
  for (const b of BROTHERS) c.act({ spawn: { unit: 'lantern', at: b.at, group: 'monk/' + b.id, pose: b.pose, yaw: b.yaw, fixed: true, contingent: 'lantern' } });
  // An apron and bare hands. Everybody else in the army carries something to kill with.
  for (const [x, y, z, yaw] of COPYISTS) c.act({ spawn: { unit: 'surgeon', at: [x, y, z], group: 'copyists', pose: 'work', yaw, fixed: true, contingent: 'lantern' } });
}

export const ropeCut = (c: C) => c.used('rope') || c.used('silence');
export const alarmed = (c: C) => c.counters.alarm !== undefined;
/** The bell, or something as loud. */
export function ring(c: C, why: 'bell' | 'horn' | 'door') {
  const { counters } = c;
  if (alarmed(c)) return;
  counters.alarm = c.tick;
  counters.lost = c.tick;
  counters.rings = (counters.rings ?? 0) + 1;
  c.act({ signal: 'alkek/' + why });
  c.act({ signal: 'alkek/dark' });
  const a = host(c).s.army;
  for (const b of BROTHERS) {
    const i = slot(c, 'monk/' + b.id);
    if (i < 0 || !(a.hp[i] > 0)) continue;
    a.steady[i] = a.calm[i] = 0;
    // Those who have their own floor to look after. The rest come as the others come: from outside and below.
    if (c.players.some((p) => Math.abs(p.position[1] - a.view.y[i]) < 6)) c.act({ group: 'monk/' + b.id, pose: 'join' });
    counters['ear/' + b.id] = 0;
  }
  c.act({ director: true });
  const crew = c.players.length, wave: UnitId[] = ['lantern', 'manAtArms', 'levy', 'lantern', 'levy', 'spearman'];
  c.act({ send: wave.slice(0, Math.min(6, 4 + crew)), from: 'seal', group: 'column', contingent: 'lantern' });
  if (mark(c, 'said/rung')) c.act(lines.rung);
}
/** Metres from the old man within which nobody wakes up. */
const BESIDE = 15;
/** Whoever has gone down begins again in a quiet house. Otherwise he would wake up in the middle of the alarm beside the old man, again and again. */
export function again(c: C) {
  const { counters } = c, g = host(c);
  // The engine says so once, in the tick it happens. Its count of restarts begins again at every checkpoint.
  if (!g.events.some((e) => e.type === 'mission' && e.phase === 'restore')) return;
  if (alarmed(c)) calm(c);
  const i = slot(c, 'blind'), p = c.players.find((q) => q.health > 0);
  if (i < 0 || !p || !(g.s.army.hp[i] > 0)) return;
  // Forget the alarm. He stays where the checkpoint put him, unless that is beside somebody: then he is at the other end of his round.
  const v = g.s.army.view, flat = (at: Vec3, to: Vec3) => Math.hypot(at[0] - to[0], at[2] - to[2]), here = (): Vec3 => [v.x[i], v.y[i], v.z[i]];
  const alone = (at: Vec3) => Math.min(...c.players.filter((q) => q.health > 0).map((q) => flat(at, q.position)));
  if (alone(here()) < BESIDE) {
    const [x, y, z] = BLIND_WAY.reduce((best, at) => (alone(at) > alone(best) ? at : best));
    [v.x[i], v.y[i], v.z[i]] = [x, y, z]; // placed: in the tick of a restart, with the picture still black.
  }
  const n = BLIND_WAY.reduce((best, at, k) => (flat(at, here()) < flat(BLIND_WAY[best], here()) ? k : best), 0);
  for (const key of Object.keys(counters)) if (/^blind\/[a-z]$/.test(key)) delete counters[key];
  counters['blind/n'] = n + 1;
}
/** Nobody has seen anybody for a while. They light the candles again. */
function subside(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view;
  if (!alarmed(c)) return;
  if (c.remaining() > 0 && c.players.some((p) => p.health > 0 && [...v.x.subarray(0, v.count)].some((x, i) => a.hp[i] > 0 && !v.pose[i] && Math.hypot(x - p.position[0], v.z[i] - p.position[2]) < 16 && Math.abs(v.y[i] - p.position[1]) < 3))) counters.lost = c.tick;
  if (g.s.noise > 30) counters.lost = c.tick;
  if (since(c, 'alarm') < 40 || since(c, 'lost') < 14) return;
  calm(c);
}
/** The candles burn again, and whoever came running goes home. */
function calm(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view;
  delete counters.alarm;
  counters.relit = c.tick;
  c.act({ director: false });
  c.act({ signal: 'alkek/candles' });
  if (mark(c, 'said/relit')) c.act(lines.relit);
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.pose[i] || a.boss[i]) continue;
    const name = a.groups[a.group[i]];
    if (!name.startsWith('monk/')) c.retire(v.id[i]);
    else {
      pose(g, i, 'guard');
      own(c, i);
    }
  }
}

const EAR = { idle: 0, stopped: 1, goes: 2, pulls: 3, waits: 4, fetches: 5 } as const;
/** What he does while nothing is wrong: sit, or walk his round and look about him at each corner. */
function round(c: C, b: Brother, i: number, at: Vec3) {
  const { counters } = c, v = host(c).s.army.view, key = 'round/' + b.id;
  if (!b.way) return;
  const wait = counters[key + '/p'] ?? 90;
  if (wait > 0) {
    counters[key + '/p'] = wait - 1;
    v.anim[i] = anim.idle;
    // Left, right, and on.
    v.yaw[i] += (wait > 60 ? 0.022 : wait > 20 ? -0.03 : 0);
    if (wait === 1) {
      counters[key + '/d'] = 0;
      [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']] = at;
    }
    return;
  }
  const n = counters[key + '/n'] ?? 1, to = b.way[n % b.way.length];
  let d = counters[key + '/d'] ?? 0;
  let route = wayTo(c, [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']], to);
  // After an alarm or a lure he can be a whole floor away. Rejoin the
  // patrol from his actual position instead of restoring the old sample.
  const last = along(route, d).at;
  if (flat(last, at) > 0.4 || Math.abs(last[1] - at[1]) > 1) {
    [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']] = at;
    route = wayTo(c, at, to);
    d = 0;
  }
  counters[key + '/d'] = d + 1.05 / 30;
  if (step(c, i, route, counters[key + '/d'], false)) {
    counters[key + '/n'] = n + 1;
    counters[key + '/p'] = 90;
  }
}
/** His candle is out. He gets up, fetches a light from the stair, comes back, and all that time his back is turned. */
function fetch(c: C, b: Brother, i: number, at: Vec3): boolean {
  const { counters } = c, wick = WICKS.find((w) => w.of === b.id), key = 'fetch/' + b.id;
  if (!wick) return false;
  if (counters[key] === undefined) {
    if (!c.used(wick.id) || c.prop(wick.id)?.active) return false;
    counters[key] = c.tick;
    counters[key + '/d'] = 0;
    [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']] = at;
    c.act({ signal: 'monk/sighs' });
  }
  const t = c.tick - counters[key];
  if (t < 45) return true;
  const from: Vec3 = [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']], light = areas[b.rope].center, back = counters[key + '/b'] !== undefined;
  const d = (counters[key + '/d'] += 1.2 / 30);
  if (!step(c, i, back ? wayTo(c, light, from) : wayTo(c, from, light), d, false)) return true;
  if (!back) {
    if ((counters[key + '/w'] = (counters[key + '/w'] ?? 0) + 1) > 60) {
      counters[key + '/b'] = 1;
      counters[key + '/d'] = 0;
    }
    return true;
  }
  for (const part of ['', '/d', '/x', '/y', '/z', '/b', '/w']) delete counters[key + part];
  c.act({ setProp: wick.id, active: true });
  host(c).s.used.splice(host(c).s.used.indexOf(wick.id), 1);
  c.act({ signal: wick.id + '/lit' });
  pose(host(c), i, b.pose);
  own(c, i);
  host(c).s.army.view.yaw[i] = b.yaw;
  return false;
}
function brother(c: C, b: Brother, now: Sound[], going: number): boolean {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c, i = slot(c, 'monk/' + b.id), key = 'ear/' + b.id;
  if (i < 0 || !(a.hp[i] > 0)) return false;
  own(c, i);
  // Somebody has thrown him a bottle. Until he is back he has other worries.
  if (g.s.lures.some((l) => l.slot === i) || a.stun[i] || a.dazed[i]) return false;
  const state = counters[key] ?? EAR.idle, at: Vec3 = [v.x[i], v.y[i], v.z[i]], loud = now.find((s) => hears(at, s)), seen = sees(c, i), hurt = a.hp[i] < a.max[i];
  const turn = (to: Vec3) => { v.yaw[i] = Math.atan2(at[0] - to[0], at[2] - to[2]); };
  const go = () => {
    counters[key] = EAR.goes;
    counters[key + '/d'] = 0;
    [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']] = at;
    c.act({ signal: 'monk/goes' });
    if (mark(c, 'said/goes')) c.act(lines.goes);
  };
  if (state === EAR.idle) {
    const dead = body(c, i);
    if (!loud && !seen && !hurt && !dead) {
      if (!fetch(c, b, i, at)) round(c, b, i, at);
      return false;
    }
    counters[key] = EAR.stopped;
    counters[key + '/t'] = c.tick;
    // How sure he is already. A shot leaves nothing to wonder about.
    counters[key + '/s'] = hurt || dead || (loud && loud.reach > 25) ? 120 : 0;
    turn(seen?.position ?? loud?.at ?? dead ?? at);
    if (dead) c.act({ signal: 'monk/finds-him' });
    v.anim[i] = anim.idle;
    c.act({ signal: 'monk/stops' });
    if (mark(c, 'said/stopped')) c.act(lines.stopped);
    return false;
  }
  if (state === EAR.stopped) {
    const t = c.tick - counters[key + '/t'];
    if (seen || (loud && t > 24)) {
      counters[key + '/s'] += 2;
      turn(seen?.position ?? loud!.at);
    } else counters[key + '/s'] = Math.max(0, counters[key + '/s'] - 0.6);
    // A good second in his eyes. Whoever drops at the first look has not been there.
    if (counters[key + '/s'] >= 74 && t > 30 && going < 2) go();
    else if (t > 150) {
      counters[key] = EAR.idle;
      if (!b.way) v.yaw[i] = b.yaw;
      else {
        // Where he stands now, his round goes on.
        const r = 'round/' + b.id;
        counters[r + '/d'] = 0;
        [counters[r + '/x'], counters[r + '/y'], counters[r + '/z']] = at;
      }
      pose(g, i, b.pose);
      own(c, i);
      c.act({ signal: 'monk/writes' });
    }
    return counters[key] === EAR.goes;
  }
  if (state === EAR.goes) {
    const from: Vec3 = [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']], d = (counters[key + '/d'] += (hurt ? 2.9 : 2.2) / 30);
    if (step(c, i, wayTo(c, from, areas[b.rope].center), d, true)) {
      counters[key] = ropeCut(c) ? EAR.waits : EAR.pulls;
      counters[key + '/t'] = c.tick;
      if (ropeCut(c)) {
        c.act({ signal: 'monk/finds' });
        if (mark(c, 'said/cut')) c.act(lines.cut);
      }
    }
    return true;
  }
  if (state === EAR.pulls && ropeCut(c)) {
    counters[key] = EAR.waits;
    counters[key + '/t'] = c.tick;
    c.act({ signal: 'monk/finds' });
    return true;
  }
  v.anim[i] = state === EAR.pulls ? anim.operate : anim.flee;
  v.phase[i] = (c.tick / 30) % 1;
  // With the rope gone he has to shout it down the stairs, and that takes a while to be believed.
  if (c.tick - counters[key + '/t'] > (state === EAR.pulls ? 42 : 780)) ring(c, state === EAR.pulls ? 'bell' : 'horn');
  return true;
}
/** Runs in every act. */
export function ears(c: C) {
  again(c);
  people(c);
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]] === 'copyists' && v.pose[i]) own(c, i);
  if (alarmed(c)) return subside(c);
  const now = sounds(c);
  let going = 0;
  for (const b of BROTHERS) if (brother(c, b, now, going)) going++;
}
export const copyistsLeft = (c: C) => c.alive('copyists');
