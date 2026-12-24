import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, UnitId, Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import type { Land } from '../../../src/sim/land.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, BROTHERS, COPYISTS, type Brother } from './places.ts';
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
    const stone = p.position[1] < 4.6, reach = p.stance === 'crouch' ? 1.1 : speed > 4.2 ? (stone ? 12.5 : 9) : stone ? 4.6 : 2.6;
    out.push({ at: p.position, reach });
  }
  return out;
}
const hears = (at: Vec3, s: Sound) => {
  const storeys = Math.abs(s.at[1] - at[1]);
  return storeys < 2.6 ? flat(at, s.at) < s.reach : s.reach > 25 && storeys < 7 && flat(at, s.at) < s.reach * 0.5;
};
/** Straight ahead, not far, and by the light he sits in himself. */
function sees(c: C, i: number): PlayerState | undefined {
  const g = host(c), v = g.s.army.view;
  return c.players.find((p) => {
    const dx = p.position[0] - v.x[i], dz = p.position[2] - v.z[i], d = Math.hypot(dx, dz);
    if (!(p.health > 0) || Math.abs(p.position[1] - v.y[i]) > 2 || d > (p.stance === 'crouch' ? 4.5 : 9)) return false;
    return (d < 1.2 || -dx * Math.sin(v.yaw[i]) - dz * Math.cos(v.yaw[i]) > d * 0.45) && !g.world.covered(v.x[i], v.y[i] + 1.5, v.z[i], p.position[0], p.position[1] + 1.1, p.position[2]);
  });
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
/** Moves a man who belongs to this mission, not to the engine. */
export function step(c: C, i: number, way: Vec3[], d: number, run: boolean): boolean {
  const g = host(c), a = g.s.army, v = a.view, { at, yaw, end } = along(way, d);
  v.x[i] = at[0];
  v.z[i] = at[2];
  v.y[i] = g.world.groundHeight(at[0], at[2], at[1] + 0.7);
  if (Math.abs(v.y[i] - at[1]) > 1) v.y[i] = at[1];
  if (!end) v.yaw[i] = yaw;
  v.anim[i] = end ? anim.idle : run ? anim.run : anim.walk;
  v.phase[i] = (c.tick / (run ? 20 : 34)) % 1;
  return end;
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
/** Nobody has seen anybody for a while. They light the candles again. */
function subside(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view;
  if (!alarmed(c)) return;
  if (c.remaining() > 0 && c.players.some((p) => p.health > 0 && [...v.x.subarray(0, v.count)].some((x, i) => a.hp[i] > 0 && !v.pose[i] && Math.hypot(x - p.position[0], v.z[i] - p.position[2]) < 16 && Math.abs(v.y[i] - p.position[1]) < 3))) counters.lost = c.tick;
  if (g.s.noise > 30) counters.lost = c.tick;
  if (since(c, 'alarm') < 40 || since(c, 'lost') < 14) return;
  delete counters.alarm;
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

const EAR = { idle: 0, stopped: 1, goes: 2, pulls: 3, waits: 4 } as const;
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
    if (!loud && !seen && !hurt) return false;
    counters[key] = EAR.stopped;
    counters[key + '/t'] = c.tick;
    // How sure he is already. A shot leaves nothing to wonder about.
    counters[key + '/s'] = hurt || (loud && loud.reach > 25) ? 60 : 0;
    turn(seen?.position ?? loud?.at ?? at);
    v.anim[i] = anim.idle;
    c.act({ signal: 'monk/stops' });
    if (mark(c, 'said/stopped')) c.act(lines.stopped);
    return false;
  }
  if (state === EAR.stopped) {
    const t = c.tick - counters[key + '/t'];
    if (seen || (loud && t > 24)) {
      counters[key + '/s'] += seen ? 3 : 2;
      turn(seen?.position ?? loud!.at);
    }
    if (counters[key + '/s'] >= 45 && t > 30 && going < 2) go();
    else if (t > 150) {
      counters[key] = EAR.idle;
      v.yaw[i] = b.yaw;
      pose(g, i, b.pose);
      own(c, i);
      c.act({ signal: 'monk/writes' });
    }
    return counters[key] === EAR.goes;
  }
  if (state === EAR.goes) {
    const from: Vec3 = [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']], d = (counters[key + '/d'] += (hurt ? 2.9 : 2.2) / 30);
    if (step(c, i, wayTo(c, from, areas[b.rope].center), d, true)) {
      counters[key] = c.used('rope') ? EAR.waits : EAR.pulls;
      counters[key + '/t'] = c.tick;
      if (c.used('rope')) {
        c.act({ signal: 'monk/finds' });
        if (mark(c, 'said/cut')) c.act(lines.cut);
      }
    }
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
  people(c);
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]] === 'copyists' && v.pose[i]) own(c, i);
  if (alarmed(c)) return subside(c);
  const now = sounds(c);
  let going = 0;
  for (const b of BROTHERS) if (brother(c, b, now, going)) going++;
}
export const copyistsLeft = (c: C) => c.alive('copyists');
