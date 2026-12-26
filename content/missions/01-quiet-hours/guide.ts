import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { host } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { cos, DOOR, sin } from './places.ts';

// A friend instead of a marker. Two of twenty games stood still where nobody would have known where to go: in the hall of
// building 4 after a restart, with the friend already gone, and 24 m from a truck that had stopped charging without a word.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Through building 4 to where one sees the clubhouse, and in. */
export const LEAD: Vec3[] = [[3577.5, -31.94, -374.2], [3566, -31.94, -366.5], [3555.5, -32.1, -355], [3547, -32, -357], [3519, -32, -362]];
/** With friends as far as where one sees it. */
const CREW = LEAD.slice(0, 4);
/** Beside the truck, out of the way of its doors. */
const BESIDE: Vec3 = [3616.8, -32.8, -374.6];
/** Back with the cables. The way they came is shut by then, and his legs know nothing of a shutter: whoever came through 4 goes back past the pool and across the car park. */
const THROUGH: Vec3[] = [[3547, -32, -357], [3566, -31.94, -366.5], [3577.5, -31.94, -374.2], BESIDE];
export const ROUND: Vec3[] = [[3547, -32, -352], [3560, -32, -341], [3590, -32, -353], BESIDE];
/** Metres out of building 4 and along its front, as front4() counts them. */
const beside4 = (p: Vec3) => {
  const x = p[0] - DOOR[0], z = p[2] - DOOR[2];
  return [x * cos - z * sin, x * sin + z * cos];
};
/**
 * The marker on the way back. It once pointed straight at the truck, and between them was the shutter that had come down: whoever trusted it
 * ran against steel for ever. Whoever came through 4 is shown out by the west door, past the pool and across the car park.
 */
export function homeward(c: C, truck: Vec3): Vec3 {
  if (c.counters['way/came'] !== 1) return truck;
  const has = (id: number) => Number(!!c.counters['leads/' + id]),
    p = c.players.filter((q) => q.health > 0).sort((a, b) => has(b.id) - has(a.id) || flat(a.position, truck) - flat(b.position, truck))[0]?.position;
  if (!p) return truck;
  const [out, along] = beside4(p);
  // Inside, between the shutter and the west door.
  if (out < -1.8 && out > -14 && along > -16 && along < 29) return LEAD[2];
  if (out < 0 && along > 10 && flat(p, ROUND[1]) > COMES) return ROUND[1];
  return along > 10 ? ROUND[2] : truck;
}
/** So near he goes on. So long nobody may stay behind before he calls. So long he is quiet after a call. So often he fetches somebody in one act. */
const CALLS = 10, COMES = 6, CREW_CALLS = 10 * 30, CREW_TIMES = 3, ANSWER = 5 * 30, QUIET = 6 * 30, TIMES = 10, WITH = 20 * 30,
  /** With the cables in somebody's hand the truck is the better help sooner. He once stood still for twenty seconds in each of two fights on the way back, and they with him. */
  WITH_CABLES = 8 * 30;

/** Somebody who fights is so near, and not in the street below a balcony. */
function busy(c: C, at: Vec3, reach = 22, floor = true) {
  const { army } = host(c).s,
    v = army.view;
  for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && !v.pose[i] && !v.engine[i] && (!floor || Math.abs(v.y[i] - at[1]) < 3) && flat([v.x[i], 0, v.z[i]], at) < reach) return true;
  return false;
}
/** Who leads: the roommate, or with friends the one who has run ahead of them all morning. */
export const leader = (c: C) => (c.players.length > 1 ? 'runner0' : 'mate');
/** On the same floor. */
export const level = (a: Vec3, b: Vec3) => Math.abs(a[1] - b[1]) < 3;
/** The first of these places that somebody at `p` has not passed yet. */
const next = (places: Vec3[], p: Vec3) => {
  const last = places[places.length - 1],
    i = places.findIndex((q) => flat(p, q) > COMES && flat(p, last) > flat(q, last));
  return i < 0 ? places.length - 1 : i;
};
/**
 * He runs ahead from place to place. Whoever stays behind by more than `slack` is called, and after three more seconds he comes back
 * and fetches him: a friend who waits where nobody comes helps nobody. After TIMES he leaves it to them.
 */
export function lead(c: C, who: string, places: Vec3[], calls: Action[], key: string, slack = 14) {
  const n = c.counters,
    mate = c.person(who),
    k = (what: string) => `lead/${key}/${what}`;
  if (!mate) return;
  const far = (p: Vec3) => flat(p, mate.position) + 2 * Math.abs(p[1] - mate.position[1]),
    me = c.players.filter((p) => p.health > 0).sort((a, b) => far(a.position) - far(b.position))[0];
  if (!me) return;
  const d = far(me.position),
    end = places[places.length - 1],
    go = (i: number) => {
      n[k('n')] = i;
      n[k('stop')] = 0;
      n[k('call')] = c.tick + ANSWER;
      c.act({ person: who, to: places[i], pace: 'run' });
    },
    say = () => {
      if (c.tick < (n[k('said')] ?? 0) || !level(me.position, mate.position)) return;
      const count = n[k('calls')] ?? 0;
      let call = calls[count % calls.length];
      // Measure the gap by progress towards the same destination. Only the encouragement carries across the yard.
      if (key !== 'home' && d > CALLS) {
        if (d >= 30 || !calls.includes(lines.onward) || flat(me.position, end) - flat(mate.position, end) <= 12) return;
        call = lines.onward;
      } else if (call === lines.onward) {
        if (!calls.includes(lines.here2)) return;
        call = lines.here2;
      }
      if (call === lines.here2 && c.tick - Math.max(n['ahead/said'] ?? -Infinity, n['lead/lastCall'] ?? -Infinity) < 8 * 30) return;
      // The longer nobody listens, the less he shouts.
      n['lead/lastCall'] = c.tick;
      n[k('said')] = c.tick + QUIET * (1 + Math.floor(count / 3));
      n[k('calls')] = count + 1;
      c.act(call);
    };
  // While somebody fights he stays with him, and comes back for it. He goes on when it is over.
  // Not for ever: after WITH seconds the way out is the better help.
  const near = key !== 'home' && busy(c, me.position, 12);
  if (!near) n[k('fight')] = c.tick;
  const fight = near && c.tick - (n[k('fight')] ??= c.tick) < (key === 'back' ? WITH_CABLES : WITH);
  // A new order costs him his run-up, so only when they have gone somewhere else meanwhile.
  const come = (p: Vec3) => {
    n[k('toX')] = p[0];
    n[k('toZ')] = p[2];
    c.act({ person: who, to: [...p], pace: 'run' });
  };
  if (n[k('fetch')]) {
    // Beside him, or as near as there is a way.
    if (c.tick % 30 === 0) {
      const [x, , z] = mate.position;
      n[k('stuck')] = Math.hypot(x - (n[k('x')] ?? 0), z - (n[k('z')] ?? 0)) < 0.5 ? (n[k('stuck')] ?? 0) + 1 : 0;
      n[k('x')] = x;
      n[k('z')] = z;
    }
    if (d < 5 || n[k('stuck')] > 1) {
      n[k('fetch')] = n[k('stuck')] = 0;
      if (fight) return void (n[k('stop')] = 1);
      return go(next(places, me.position));
    }
    if (d < 30 && !fight) say();
    if (c.tick % 20 === 0 && Math.hypot(me.position[0] - (n[k('toX')] ?? 0), me.position[2] - (n[k('toZ')] ?? 0)) > 2.5) come(me.position);
    return;
  }
  if (fight) {
    n[k('call')] = c.tick + 2 * 30;
    if (d > slack) {
      n[k('fetch')] = 1;
      n[k('stuck')] = 0;
      come(me.position);
    } else if (!n[k('stop')]) {
      n[k('stop')] = 1;
      c.act({ person: who, to: [...mate.position], pace: 'run' });
    }
    return;
  }
  const at = n[k('n')];
  if (at === undefined) return go(next(places, me.position));
  // Whoever is ahead of him already needs no guide. He comes after them and is quiet.
  if (flat(me.position, end) < flat(mate.position, end) - 3) return at < places.length - 1 ? go(places.length - 1) : undefined;
  if (d < COMES && at < places.length - 1 && flat(mate.position, places[at]) < 2.5) return go(at + 1);
  if (d < slack) return n[k('stop')] ? go(next(places, me.position)) : undefined;
  if (c.tick < n[k('call')] || (key !== 'home' && busy(c, me.position))) return;
  if (!n[k('stop')]) {
    n[k('stop')] = 1;
    n[k('call')] = c.tick + 3 * 30;
    c.act({ person: who, to: [...mate.position], pace: 'run' });
    return say();
  }
  if ((n[k('times')] ?? 0) >= TIMES) return;
  n[k('times')] = (n[k('times')] ?? 0) + 1;
  n[k('fetch')] = 1;
  n[k('stuck')] = 0;
  come(me.position);
}

/** With friends: one of them runs ahead, waits at each corner and calls three times, and that is all. When he fetched them as well, four players needed more help than before and not less. They have each other. */
function waits(c: C) {
  const n = c.counters,
    { s, land } = host(c),
    who = leader(c),
    mate = c.person(who),
    calls = [lines.inHereCrew, lines.move];
  if (!mate || c.used('leads')) return;
  const me = c.players.filter((p) => p.health > 0).sort((a, b) => flat(a.position, mate.position) - flat(b.position, mate.position))[0];
  if (!me) return;
  const again = s.acts.retries;
  if (again > 0 && n['lead/again'] !== again) {
    // The picture is black. Whoever has just got up sees the friend first.
    n['lead/again'] = again;
    const last = CREW[CREW.length - 1],
      ahead = CREW.findIndex((p) => flat(me.position, p) > COMES && flat(me.position, last) > flat(p, last)),
      next = ahead < 0 ? CREW.length - 1 : ahead,
      to = CREW[next],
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
  if (at < 0 && c.elapsed < 34 && busy(c, me.position, 22, false)) return void (n['lead/from'] = c.tick + 30);
  // Gone on to the next place as soon as he is caught up with.
  if (at < 0 || (at < CREW.length - 1 && flat(me.position, mate.position) < COMES && flat(mate.position, CREW[at]) < 2.5)) {
    n['lead/n'] = at + 1;
    n['lead/call'] = c.tick + CREW_CALLS;
    n['lead/calls'] = 0;
    c.act({ person: who, to: CREW[at + 1], pace: 'run' });
    if (at < 0) c.act(calls[1]);
    return;
  }
  // Whoever is ahead of him already needs no guide. He comes after them and is quiet.
  const end = CREW[CREW.length - 1];
  if (flat(me.position, end) < flat(mate.position, end) - 3 || me.position[0] < end[0]) {
    if (at < CREW.length - 1) {
      n['lead/n'] = CREW.length - 1;
      c.act({ person: who, to: end, pace: 'run' });
    }
    n['lead/calls'] = CREW_TIMES;
    return;
  }
  // Nobody comes. He calls from where he waits, so that one hears where that is.
  if (flat(me.position, mate.position) < COMES || c.tick < n['lead/call'] || n['lead/calls'] >= CREW_TIMES) return;
  n['lead/call'] = c.tick + CREW_CALLS;
  n['lead/calls'] = (n['lead/calls'] ?? 0) + 1;
  c.act(calls[(n['lead/calls'] + 1) % 2]);
}
/** Leads whoever plays alone from the hall to the clubhouse, and begins again beside him after a restart. With the cables, back to the truck. */
export function guide(c: C) {
  if (c.players.length > 1) return waits(c);
  const n = c.counters,
    { s, land } = host(c),
    who = leader(c),
    mate = c.person(who),
    calls = [lines.clubhouse, lines.here2, lines.onward];
  if (!mate) return;
  if (c.used('leads')) return back(c);
  const me = c.players.filter((p) => p.health > 0).sort((a, b) => flat(a.position, mate.position) - flat(b.position, mate.position))[0];
  if (!me) return;
  const again = s.acts.retries;
  if (again > 0 && n['lead/again'] !== again) {
    // The picture is black. Whoever has just got up sees the friend first.
    n['lead/again'] = again;
    const to = LEAD[next(LEAD, me.position)],
      d = Math.max(0.1, flat(me.position, to)),
      at: Vec3 = [me.position[0] + ((to[0] - me.position[0]) / d) * 2.4, me.position[1], me.position[2] + ((to[2] - me.position[2]) / d) * 2.4],
      place = land?.near(at, 3) ?? -1;
    if (place >= 0) mate.position = [...land.point(place)] as Vec3;
    for (const what of ['n', 'fetch', 'times']) delete n['lead/there/' + what];
    n['lead/from'] = c.tick + 60;
  }
  if (n['lead/from'] === undefined) n['lead/from'] = c.tick + 200;
  if (c.tick < n['lead/from']) return;
  // Not away from the first fight. He goes when it is quiet round the hall, or when it has lasted half a minute.
  if (n['lead/there/n'] === undefined) {
    if (c.elapsed < 34 && busy(c, me.position)) return void (n['lead/from'] = c.tick + 30);
    c.act(calls[0]);
    n['lead/lastCall'] = c.tick;
    n['lead/there/calls'] = 1;
    n['lead/there/said'] = c.tick + QUIET;
  }
  lead(c, who, LEAD, calls, 'there');
}
/** At the truck, and whoever runs off from it is fetched. */
export function back(c: C, slack = 14) {
  if (c.players.length < 2) lead(c, 'mate', c.counters['way/came'] === 1 ? ROUND : THROUGH, [lines.onward, lines.here2], 'back', slack);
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
const NEAR = 26, REACH = 6, PAUSE = 12 * 30, /** With no round left at all. */ EMPTY = 5 * 30, HAND = 4 * 30, ON_FOOT = 90 * 30;
/** Nobody stands among them with an empty gun and nothing to do: whoever has less than one magazine for all his guns together finds a box on his way, a few steps off. (At a third he stood there with five rounds in the wrong gun, and nothing came for a minute.) */
export function feed(c: C) {
  if (c.tick % 10) return;
  const { s, land, world } = host(c),
    { army } = s,
    v = army.view;
  c.players.forEach((p, i) => {
    const kit = s.kit[i],
      key = 'feed/' + p.id;
    if (p.health <= 0 || p.vehicle !== null || !land) return;
    let left = 0,
      full = 0;
    kit.guns.forEach((w, k) => {
      // A gun that lies somewhere is no help, and neither are the shells for it: with 21 of them for a lost shotgun he ran about for four minutes with an empty pistol.
      if (!WEAPON_STATS[w].reload.length || (k !== kit.slot && kit.clips[k] < 0)) return;
      left += k === kit.slot ? p.ammo + p.reserve : Math.max(0, kit.clips[k]) + kit.spare[k];
      full = Math.max(full, WEAPON_STATS[w].magazine);
    });
    // On the road the truck is the answer. With a full gun people stood and fought there for minutes instead of getting on.
    const pause = s.objective?.id === 'drive' ? ON_FOOT : PAUSE, dry = 'feed/dry/' + p.id;
    if (left || !full) delete c.counters[dry];
    if (!full || left >= full || (left && (c.tick < (c.counters[key] ?? 0) || s.pickups.some((q) => q.reward === 'ammo' && flat(q.position, p.position) < REACH)))) return;
    let near = false;
    for (let k = 0; k < v.count && !near; k++) near = army.hp[k] > 0 && !v.pose[k] && flat([v.x[k], 0, v.z[k]], p.position) < NEAR;
    if (!near) return;
    // In the pool there is nowhere to put a box, and a friend may have been quicker. Four seconds without a round are enough: a magazine goes from hand to hand.
    if (!left && c.tick - (c.counters[dry] ??= c.tick) >= HAND) {
      const slot = [kit.slot, ...kit.guns.keys()].find((k) => WEAPON_STATS[kit.guns[k]].reload.length && (k === kit.slot || kit.clips[k] >= 0))!, weapon = kit.guns[slot], amount = 2 * WEAPON_STATS[weapon].magazine;
      if (slot === kit.slot) p.reserve += amount;
      else kit.spare[slot] += amount;
      host(c).events.push({ type: 'supply', player: p.id, reward: 'ammo', amount, weapon });
      return void delete c.counters[dry];
    }
    if (c.tick < (c.counters[key] ?? 0) - (left ? 0 : pause - EMPTY)) return;
    const goal = s.objective?.target ?? p.position,
      way = Math.atan2(goal[0] - p.position[0], goal[2] - p.position[2]),
      // With nothing left at all it lies at his feet: from four metres on he takes it by himself.
      far = left ? 5 : 2.6;
    let best = -1,
      score = -Infinity;
    // On his way if possible, and not where he is looking: a box does not come out of nothing before anybody's eyes.
    for (let k = 0; k < 24; k++) {
      const turn = way + (k * Math.PI) / 12,
        at: Vec3 = [p.position[0] + Math.sin(turn) * far, p.position[1], p.position[2] + Math.cos(turn) * far],
        cell = land.near(at, 1);
      if (cell < 0 || Math.abs(land.y[cell] - p.position[1]) > 0.8 || world.covered(p.position[0], p.position[1] + 1, p.position[2], land.x[cell], land.y[cell] + 0.5, land.z[cell])) continue;
      const seen = c.players.some((q) => q.health > 0 && -Math.sin(q.yaw) * (at[0] - q.position[0]) - Math.cos(q.yaw) * (at[2] - q.position[2]) > 0.55 * flat(at, q.position)),
        value = Math.cos(turn - way) - (seen ? 4 : 0);
      if (value > score) [best, score] = [cell, value];
    }
    if (best < 0) return;
    c.counters[key] = c.tick + pause;
    c.act({ reward: 'ammo', at: [land.x[best], land.y[best], land.z[best]] });
  });
}
export const feedBeat = { id: 'feed', when: (c: C) => (feed(c), false), actions: [] };
