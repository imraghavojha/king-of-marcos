import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { along, spot } from '../../../src/sim/population.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { host } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { cos, DOOR, sin } from './places.ts';

// A friend instead of a marker. Two of twenty games stood still where nobody would have known where to go: in the hall of
// building 4 after a restart, with the friend already gone, and 24 m from a truck that had stopped charging without a word.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Through building 4 to where one sees the clubhouse, and in. */
export const LEAD: Vec3[] = [[3577.5, -31.94, -374.2], [3566, -31.94, -366.5], [3555.5, -32.1, -355], [3547, -32, -357], [3516, -31.9, -364]];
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
const COMES = 5;
/** Somebody who fights is so near, and not in the street below a balcony. */
function busy(c: C, at: Vec3, reach = 22, floor = true) {
  const { army } = host(c).s,
    v = army.view;
  for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && !v.pose[i] && !v.engine[i] && (!floor || Math.abs(v.y[i] - at[1]) < 3) && flat([v.x[i], 0, v.z[i]], at) < reach) return true;
  return false;
}
/** The same jacket in a crew. Their neighbour starts upstairs too. */
export const leader = (c: C) => (c.players.length > 1 ? 'runner0' : 'mate');
const distance = (a: Vec3, b: Vec3) => Math.hypot(flat(a, b), 2 * (a[1] - b[1]));
function call(c: C, line: Action) {
  if (!('line' in line) || c.tick - (c.counters['lead/lastCall'] ?? -Infinity) < 180) return false;
  c.counters['lead/lastCall'] = c.tick;
  c.act({ ...line, must: true });
  return true;
}
const prompts: Record<string, (Action | undefined)[]> = {
  flat: [lines.kitchen, lines.gallery, lines.stairs],
  home: [lines.kitchen, lines.gallery, undefined, lines.stairs, lines.stairs, lines.lot, lines.arch, lines.bend, lines.court],
  there: [undefined, lines.hall, lines.hall, lines.garden, lines.glass, lines.cables],
  deck: [undefined, lines.deck, lines.glass, lines.cables],
  pool: [lines.out, lines.deck, undefined, lines.truck],
  back: [lines.out, lines.backDoor, undefined, lines.truck],
};
// Spoken lines go to the whole crew. The clubhouse has two adjoining rooms.
export function atClub(c: C) {
  return !!c.near('lounge', 13) || !!c.near('office', 13);
}
function directions(c: C, leg: string, step: number, p: Vec3, q: Vec3, destination: Vec3) {
  const line = prompts[leg]?.[step],
    key = 'lead/' + leg + '/said/' + step;
  if (!line || c.counters[key] || (line === lines.deck && atClub(c))) return;
  // Call when both the speaker and the thing they name have cleared the wall.
  const landmark: Vec3 =
    line === lines.truck ? [3622, -32.2, -376] : line === lines.glass ? [3521, -31.8, -360.5] : line === lines.lot ? [3546, -31.9, -284] : destination;
  if (flat(landmark, p) > 22 || !clear(c, p, landmark)) return;
  const me = c.players.find((a) => a.position === p);
  if (!me || (p[0] - q[0]) * Math.sin(me.yaw) + (p[2] - q[2]) * Math.cos(me.yaw) < 0.48 * flat(p, q)) return;
  if (call(c, line)) c.counters[key] = 1;
}

const HALL: Vec3[] = [
  [3525.5, -25.36, -294.5],
  [3523.5, -25.36, -286.5],
  [3535.5, -25.36, -274.5],
  [3536.5, -25.36, -268.5],
];
const OUTSIDE: Vec3[] = [
  ...HALL,
  [3536.5, -31.86, -274.5],
  [3545.5, -31.86, -283.5],
  [3564.5, -31.3, -283.5],
  [3571.5, -31.3, -290.5],
  [3562.5, -31.3, -302.5],
  [3577.5, -31.3, -309.5],
];
const POOL: Vec3[] = [[3588, -32, -345], [3561, -32, -342], [3546, -32, -357], LEAD[4]];
const CROSSING: Vec3[] = [DOOR, ...LEAD];

/** Rejoin from an alternate entrance or a checkpoint. Never have him go straight
 * for the end just because the player overtook him on the inside of a bend. */
function join(path: Vec3[], p: Vec3) {
  let i = 0;
  for (let j = 1; j < path.length; j++) if (distance(p, path[j]) < distance(p, path[i])) i = j;
  return Math.min(path.length - 1, i + Number(distance(p, path[i]) < 4));
}
function clear(c: C, p: Vec3, q: Vec3) {
  return Math.abs(p[1] - q[1]) < 2.4 && !host(c).world.covered(p[0], p[1] + 1.55, p[2], q[0], q[1] + 1.32, q[2]);
}

/** Follow the fastest player still in reach. An empty stretch is good for
 * running. At a blind corner, wait on this side until someone catches up. */
function escort(c: C, path: Vec3[], leg: string, quiet = false) {
  const who = leader(c),
    h = c.person(who);
  if (!h || c.tick % 3) return;
  const n = c.counters,
    k = 'lead/' + leg + '/',
    g = host(c),
    q = h.position;
  const up = c.players.filter((p) => p.health > 0).sort((a, b) => distance(a.position, q) - distance(b.position, q));
  // Keep the same listener while a cluster stands together. Swapping
  // ears every few steps resets the eight-second clock and hides corners.
  const same = up.find((p) => p.id === n[k + 'listener']);
  const me = same && distance(same.position, up[0].position) < 3.5 ? same : (up.find((p) => distance(p.position, q) <= 8 && clear(c, p.position, q)) ?? up[0]);
  if (!me) return;
  n[k + 'listener'] = me.id;
  const p = me.position,
    d = distance(p, q),
    visible = clear(c, p, q);
  const arrived = visible && d < 5;
  if (visible) n[k + 'seen'] = c.tick;
  // A player at the guide's shoulder can briefly disappear behind a
  // chair or a door jamb. Turning round here loops them round the chair.
  const close = (leg === 'pool' || leg === 'back') && d <= 2.8;
  if (!visible && !close && c.tick - (n[k + 'seen'] ?? c.tick) > 12 && !n[k + 'fetch']) n[k + 'fetch'] = 1;
  const send = (to: Vec3) => c.act({ person: who, to: [...to], pace: 'run' });
  let i = n[k + 'step'] ?? join(path, p);
  if (n[k + 'step'] === undefined) {
    n[k + 'step'] = i;
    n[k + 'since'] = c.tick;
    n[k + 'x'] = p[0];
    n[k + 'z'] = p[2];
    if (d > 8 || !visible) n[k + 'fetch'] = 1;
    else send(path[i]);
  }
  if (Math.hypot(p[0] - n[k + 'x'], p[2] - n[k + 'z']) > 1.5) {
    if (arrived || d < 7 || d < (n[k + 'gap'] ?? d)) n[k + 'since'] = c.tick;
    n[k + 'gap'] = d;
    n[k + 'x'] = p[0];
    n[k + 'z'] = p[2];
  }
  const delay = c.tick - n[k + 'since'],
    fighting = !quiet && busy(c, p, 9);
  if (!n[k + 'waitFor'] && !n[k + 'fetch'] && !fighting && (delay >= 240 || d > 10)) {
    n[k + 'fetch'] = 1;
  }
  if (n[k + 'fetch']) {
    if (visible && (d < 2.8 || (delay >= 240 && d <= 8))) {
      if (delay >= 240 || !n[k + 'seen'] || d > 2.3) {
        n[k + 'waitFor'] = me.id + 1;
        n[k + 'besideX'] = p[0];
        n[k + 'besideZ'] = p[2];
      }
      n[k + 'fetch'] = 0;
      if (!n[k + 'waitFor']) n[k + 'since'] = c.tick;
      n[k + 'step'] = i = join(path, p);
      if (!n[k + 'waitFor']) send(path[i]);
    } else {
      if (n[k + 'fetch'] === 1 || (c.tick % 30 === 0 && (!g.s.errands[who] || Math.hypot(p[0] - n[k + 'toX'], p[2] - n[k + 'toZ']) > 2.5))) {
        send(p);
        n[k + 'fetch'] = 2;
        n[k + 'toX'] = p[0];
        n[k + 'toZ'] = p[2];
      }
      return;
    }
  }
  if (n[k + 'waitFor']) {
    if (n[k + 'waitFor'] === me.id + 1 && visible && Math.hypot(p[0] - n[k + 'besideX'], p[2] - n[k + 'besideZ']) < 0.75) {
      if (g.s.errands[who]) c.act({ person: who, mode: 'wait' });
      return;
    }
    n[k + 'waitFor'] = 0;
    send(path[i]);
    n[k + 'since'] = c.tick;
  }
  const at = distance(q, path[i]) < 2.2;
  if (arrived && at && i < path.length - 1) {
    n[k + 'step'] = ++i;
    send(path[i]);
  }
  const e = g.s.errands[who];
  if (!e) {
    if (visible && !fighting && d > 1.6 && d <= 7) directions(c, leg, i, p, q, path[i]);
    if (!at && c.tick % 30 === 0) send(path[i]);
    return;
  }
  const ahead = distance(q, path[i]) < distance(p, path[i]);
  const beyond = along(e.way, (e.at ?? e.done) + 1.2) ? spot : path[i];
  // Sample ahead on the actual walkable route. Stopping at a point on
  // the next segment is already too late at a hairpin or a stair return.
  const blind = !close && d > 1.6 && (!visible || !clear(c, p, beyond));
  const together = up.filter((a) => distance(p, a.position) < 3 && clear(c, a.position, q));
  const splits = together.some((a) => distance(a.position, q) > (close ? 2.8 : 1.6) && !clear(c, a.position, beyond));
  const pause = (ahead && d >= 5.4) || blind || splits;
  if (pause || (n[k + 'wait'] && !arrived && ahead)) {
    e.pace = 0;
    n[k + 'wait'] = 1;
  } else {
    n[k + 'wait'] = 0;
    e.pace = quiet ? 1.7 : ahead ? Math.max(1.6, 5.9 - 0.8 * (d - 2)) : 6;
  }
  if (visible && ahead && !fighting && d > 1.6 && d <= 7) directions(c, leg, i, p, q, path[i]);
}
// A running errand keeps its momentum even after its pace is set to zero.
// Cancel it before he can cross a raised rifle. Check every player, even
// when the leader has picked a different listener or is coming back.
function holdFireLane(c: C) {
  const who = leader(c), h = c.person(who);
  if (!h) return false;
  for (const p of c.players) {
    if (p.health <= 0 || (!p.aiming && c.posture(p.id) !== 'fire')) continue;
    const dx = h.position[0] - p.position[0], dz = h.position[2] - p.position[2],
      sx = Math.sin(p.yaw), sz = Math.cos(p.yaw),
      forward = -dx * sx - dz * sz, side = dx * sz - dz * sx;
    if (forward >= -1.5 && Math.abs(side) <= 2.2 + Math.max(0, forward) * 0.06) {
      c.counters['lead/holdUntil'] = c.tick + 9;
      break;
    }
  }
  if (c.tick > (c.counters['lead/holdUntil'] ?? -1)) return false;
  if (host(c).s.errands[who]) c.act({ person: who, mode: 'wait' });
  return true;
}
export function leave(c: C, quiet = false) {
  if (holdFireLane(c)) return;
  escort(c, quiet ? HALL : OUTSIDE, quiet ? 'flat' : 'home', quiet);
}
export function guide(c: C) {
  if (c.used('leads')) return back(c);
  // The first gun and the charge belong together. When the party commits
  // to the deck instead, the same person joins them by that entrance.
  if (holdFireLane(c) || c.elapsed < 3) return;
  const outside = c.counters['flow/pool'] !== undefined || c.counters['flow/yard'] !== undefined;
  if (c.elapsed < 22 && c.players.some((p) => busy(c, p.position, 12))) {
    // Keep down in the recess while shots cross the corridor. Going
    // into the pool sight line does not mean the firing has stopped.
    const h = c.person(leader(c));
    if (h && h.mode !== 'hide' && !host(c).s.errands[h.id]) c.act({ person: h.id, mode: 'hide' });
    return;
  }
  escort(c, outside ? POOL : CROSSING, outside ? 'deck' : 'there');
}
export function back(c: C) {
  if (holdFireLane(c)) return;
  const round = c.counters['way/came'] === 1;
  escort(c, round ? ROUND : THROUGH, round ? 'pool' : 'back');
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
