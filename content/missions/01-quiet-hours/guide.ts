import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { host } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// A friend instead of a marker. Two of twenty games stood still where nobody would have known where to go: in the hall of
// building 4 after a restart, with the friend already gone, and 24 m from a truck that had stopped charging without a word.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Through building 4 to where one sees the clubhouse. The friend waits at each of them until somebody has come. */
export const LEAD: Vec3[] = [[3577.5, -31.94, -374.2], [3566, -31.94, -366.5], [3555.5, -32.1, -355], [3547, -32, -357]];
/** So near he goes on. So long he waits before he calls again. So often he calls at one place. */
const COMES = 6, CALLS = 10 * 30, TIMES = 3;

/** Somebody who fights is within 22 m. */
function busy(c: C, at: Vec3) {
  const { army } = host(c).s,
    v = army.view;
  for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && !v.pose[i] && !v.engine[i] && flat([v.x[i], 0, v.z[i]], at) < 22) return true;
  return false;
}
/** Who leads: the roommate, or with friends the one who has run ahead of them all morning. */
export const leader = (c: C) => (c.players.length > 1 ? 'runner0' : 'mate');
/** Leads them from the hall to the clubhouse, and begins again beside them after a restart. */
export function guide(c: C) {
  const n = c.counters,
    { s, land } = host(c),
    who = leader(c),
    mate = c.person(who),
    calls = c.players.length > 1 ? [lines.inHereCrew, lines.move] : [lines.inHere, lines.clubhouse];
  if (!mate || c.used('leads')) return;
  const me = c.players.filter((p) => p.health > 0).sort((a, b) => flat(a.position, mate.position) - flat(b.position, mate.position))[0];
  if (!me) return;
  const again = s.acts.retries;
  if (again > 0 && n['lead/again'] !== again) {
    // The picture is black. Whoever has just got up sees the friend first.
    n['lead/again'] = again;
    const last = LEAD[LEAD.length - 1],
      ahead = LEAD.findIndex((p) => flat(me.position, p) > COMES && flat(me.position, last) > flat(p, last)),
      next = ahead < 0 ? LEAD.length - 1 : ahead,
      to = LEAD[next],
      d = Math.max(0.1, flat(me.position, to)),
      at: Vec3 = [me.position[0] + ((to[0] - me.position[0]) / d) * 2.4, me.position[1], me.position[2] + ((to[2] - me.position[2]) / d) * 2.4],
      place = land?.near(at, 3) ?? -1;
    if (place >= 0) mate.position = [...land.point(place)] as Vec3;
    n['lead/n'] = next - 1;
    n['lead/from'] = c.tick + 60;
    n['lead/calls'] = 0;
  }
  if (n['lead/from'] === undefined) n['lead/from'] = c.tick + 200;
  if (c.tick < n['lead/from']) return;
  const at = n['lead/n'] ?? -1;
  // Not away from the first fight. He goes when it is quiet round the hall, or when it has lasted half a minute.
  if (at < 0 && c.elapsed < 34 && busy(c, me.position)) return void (n['lead/from'] = c.tick + 30);
  // Gone on to the next place as soon as he is caught up with.
  if (at < 0 || (at < LEAD.length - 1 && flat(me.position, mate.position) < COMES && flat(mate.position, LEAD[at]) < 2.5)) {
    n['lead/n'] = at + 1;
    n['lead/call'] = c.tick + CALLS;
    n['lead/calls'] = 0;
    c.act({ person: who, to: LEAD[at + 1], pace: 'run' });
    if (at < 0) c.act(calls[1]);
    return;
  }
  // Whoever is ahead of him already needs no guide. He comes after them and is quiet.
  const end = LEAD[LEAD.length - 1];
  if (flat(me.position, end) < flat(mate.position, end) - 3 || me.position[0] < end[0]) {
    if (at < LEAD.length - 1) {
      n['lead/n'] = LEAD.length - 1;
      c.act({ person: who, to: end, pace: 'run' });
    }
    n['lead/calls'] = TIMES;
    return;
  }
  // Nobody comes. He calls from where he waits, so that one hears where that is.
  if (flat(me.position, mate.position) < COMES || c.tick < n['lead/call'] || n['lead/calls'] >= TIMES) return;
  n['lead/call'] = c.tick + CALLS;
  n['lead/calls'] = (n['lead/calls'] ?? 0) + 1;
  c.act(calls[(n['lead/calls'] + 1) % 2]);
}

/** The battery stands still when everybody is out hunting. The mechanic says so, from the bonnet, and the starter is heard. */
export function alarm(c: C, beside: boolean) {
  const n = c.counters;
  if (beside) return void (n['truck/left'] = c.tick);
  if (c.tick - (n['truck/left'] ??= c.tick) < 5 * 30) return;
  n['truck/left'] = c.tick + 7 * 30;
  c.act(lines.idleTruck);
  c.act({ signal: 'truck/cranks' });
}

/** So near a soldier has to be, so near the next box, so long until the next one for the same person. */
const NEAR = 14, REACH = 6, PAUSE = 20 * 30, ON_FOOT = 90 * 30;
/** Nobody stands among them with an empty gun and nothing to do: whoever is under a third of a magazine finds a box on his way, a few steps off. */
export function feed(c: C) {
  if (c.tick % 10) return;
  const { s, land, world } = host(c),
    { army } = s,
    v = army.view;
  c.players.forEach((p, i) => {
    const kit = s.kit[i],
      key = 'feed/' + p.id;
    if (p.health <= 0 || p.vehicle !== null || !land || c.tick < (c.counters[key] ?? 0)) return;
    let left = 0,
      full = 0;
    kit.guns.forEach((w, k) => {
      if (!WEAPON_STATS[w].reload.length) return;
      left += k === kit.slot ? p.ammo + p.reserve : Math.max(0, kit.clips[k]) + kit.spare[k];
      full = Math.max(full, WEAPON_STATS[w].magazine);
    });
    if (!full || left >= full / 3 || s.pickups.some((q) => q.reward === 'ammo' && flat(q.position, p.position) < REACH)) return;
    let near = false;
    for (let k = 0; k < v.count && !near; k++) near = army.hp[k] > 0 && !v.pose[k] && flat([v.x[k], 0, v.z[k]], p.position) < NEAR;
    if (!near) return;
    const goal = s.objective?.target ?? p.position,
      way = Math.atan2(goal[0] - p.position[0], goal[2] - p.position[2]);
    let best = -1,
      score = -Infinity;
    // On his way if possible, and not where he is looking: a box does not come out of nothing before anybody's eyes.
    for (let k = 0; k < 24; k++) {
      const turn = way + (k * Math.PI) / 12,
        at: Vec3 = [p.position[0] + Math.sin(turn) * 5, p.position[1], p.position[2] + Math.cos(turn) * 5],
        cell = land.near(at, 1);
      if (cell < 0 || Math.abs(land.y[cell] - p.position[1]) > 0.8 || world.covered(p.position[0], p.position[1] + 1, p.position[2], land.x[cell], land.y[cell] + 0.5, land.z[cell])) continue;
      const seen = c.players.some((q) => q.health > 0 && -Math.sin(q.yaw) * (at[0] - q.position[0]) - Math.cos(q.yaw) * (at[2] - q.position[2]) > 0.55 * flat(at, q.position)),
        value = Math.cos(turn - way) - (seen ? 4 : 0);
      if (value > score) [best, score] = [cell, value];
    }
    if (best < 0) return;
    // On the road the truck is the answer. With a full gun people stood and fought there for minutes instead of getting on.
    c.counters[key] = c.tick + (s.objective?.id === 'drive' ? ON_FOOT : PAUSE);
    c.act({ reward: 'ammo', at: [land.x[best], land.y[best], land.z[best]] });
  });
}
export const feedBeat = { id: 'feed', when: (c: C) => (feed(c), false), actions: [] };
