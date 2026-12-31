import type { PlayerState, Vec3, VehicleState } from '../../shared/types.ts';
import { gait } from '../../shared/gait.ts';
import { carries } from '../lance.ts';
import { knock, pushed } from '../pressure.ts';
import { addVehicle } from '../vehicles.ts';
import { changeRole } from '../roles.ts';
import { flat, TELL, type Body } from './basis.ts';
import { stretch } from '../../shared/stride.ts';
import { gallop, later, more } from './way.ts';

// A man on a horse, for whoever has one. He chooses a line, shows it, and rides it to its end: a horse at full speed does
// not turn. Afterwards he has to bring it round, and that is slow. What frightens a horse frightens his.

export interface Pass {
  speed: number;
  /** Ticks from raising the lance to the first stride. */
  tell: number;
  /** Ticks before the first stride at which the line no longer follows anybody, for a horse that springs. See `stands`. */
  fixed: number;
  /** Metres to either side of the line. */
  reach: number;
  damage: number;
  /** Ticks to come round again. He is open for all of them. */
  wheel: number;
  /** Shifts the line sideways, for somebody who thinks he knows where you will go. Metres, to the right of the ride. */
  lead?: number;
}
/** Things a horse does not go near, with how close they have to be. */
export interface Fright { at: Vec3; reach: number }

export function frights(b: Body, more: readonly Fright[] = []): Fright | undefined {
  const { g } = b, at = b.at, near = (f: Fright) => flat(f.at, at) < f.reach;
  for (const e of g.events) {
    if (e.type === 'clatter' && near({ at: e.position, reach: 5.5 })) return { at: [...e.position], reach: 5.5 };
    if (e.type === 'explosion' && near({ at: e.position, reach: 22 })) return { at: [...e.position], reach: 22 };
  }
  for (const p of g.s.phones) if (near({ at: p.position, reach: 9 })) return { at: [...p.position], reach: 9 };
  for (const f of g.s.fires) if (near({ at: f.position, reach: 4 })) return { at: [...f.position], reach: 4 };
  return more.find(near);
}

/** She rears. The second time within `within` ticks he does not stay on. Returns true when he is thrown. */
export function rears(b: Body, within = 1500): boolean {
  // While she stands on her hind legs nothing frightens her more. In the very next ride it does.
  if (b.since('rearAt') < 55) return false;
  const again = b.since('rearAt') < within;
  b.mark('rearAt');
  b.add('rears');
  b.del('ride');
  b.still();
  b.say('rears');
  b.opens(50, 'rears');
  return again;
}
export const rearing = (b: Body) => b.since('rearAt') < 50;

/** He is on the ground, and she stands beside him with an empty saddle. Anybody can take her. Enter the next phase and open him after this. */
export function thrown(b: Body, tag: string) {
  const { g, c, i } = b, at = b.at, yaw = b.yaw;
  changeRole(g, i, 'foot');
  // Find a whole clear fall to either side before separating the two bodies.
  // If a wall crowds both sides, take the longest clear part of either path.
  let best = 0;
  for (const sign of [1, -1]) {
    for (let k = 1; k <= 9; k++) {
      const side = sign * k * 1.7 / 9;
      const x = at[0] + Math.cos(yaw) * side, z = at[2] - Math.sin(yaw) * side;
      const y = g.world.groundHeight(x, z, at[1] + 0.6);
      if (Math.abs(y - at[1]) > 0.45 || g.world.blocked(x, y, z, 0.3, 1.8)) break;
      if (k > best) { b.put('landing', [x,y,z]); best = k; }
    }
    if (best === 9) break;
  }
  if (!best) b.put('landing', at);
  const old = c.vehicle(tag);
  if (old) {
    old.position = [...at];
    old.yaw = yaw;
    old.speed = 0;
    old.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    delete old.held;
  } else addVehicle(g, 'horse', at, yaw, tag, i);
  b.del('ride');
  b.still();
  b.mark('thrownAt');
  offSaddle(b, c.vehicle(tag));
  b.say('thrown');
}

/** Carry the rider out of the saddle over eight ticks. His own mount is the
 * surface he is leaving. Other horses, vehicles and scenery still block him. */
export function offSaddle(b: Body, horse?: VehicleState) {
  const age = b.since('thrownAt');
  if (age >= 8 || !b.has('landingX')) return;
  const landing = b.place('landing'), left = flat(b.at, landing);
  if (left > 0.02) b.step(landing, Math.min(left * 30, 10.5 - age * 1.05), true, horse);
  astride(b, 1 - (age + 1) / 8);
  b.act('knockdown', age / 75);
}

/** Metres that a man sits higher in the saddle than he stands. */
export const SADDLE = 0.66;
/** Between the ground (0) and the saddle (1). Nobody holds him off his own horse meanwhile. */
function astride(b: Body, k: number) {
  const { g, i } = b, v = g.s.army.view;
  g.s.counters[`saddle/${v.id[i]}`] = g.s.time;
  v.y[i] = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.3) + SADDLE * Math.max(0, k);
}
/** Ticks from the ground into the saddle, and how near he has to stand for it. */
const VAULT = 9;
export const NEAR_SADDLE = 1.15;
/** From beside her into the saddle, hand on the mane. True once he sits. */
export function vaults(b: Body, horse: VehicleState) {
  const { g, i } = b, v = g.s.army.view;
  if (!b.has('vaultAt') || b.since('vaultAt') > VAULT + 1) { b.mark('vaultAt'); b.put('vaultFrom', b.at); }
  const k = Math.min(1, (b.since('vaultAt') + 1) / VAULT), from = b.place('vaultFrom'), [x, , z] = horse.position;
  v.x[i] = from[0] + (x - from[0]) * k; v.z[i] = from[2] + (z - from[2]) * k;
  astride(b, Math.sin((k * Math.PI) / 2));
  b.act('getUp', 0.5 + k * 0.45);
  if (k < 1) return false;
  b.del('vaultAt');
  return true;
}
/** He is in the saddle again, and she is no longer a horse of her own. Below the world is where the engine keeps what is gone. */
export function mounts(b: Body, horse: VehicleState) {
  const at: Vec3 = [...horse.position];
  horse.held = -1;
  horse.position = [at[0], -900, at[2]];
  changeRole(b.g, b.i, 'mounted', at);
}

/** One pass at somebody. Call `pass` every tick; it returns 'done' in the tick in which he may think of something else. */
export function charge(b: Body, p: PlayerState) {
  // Whoever is in a net is not ridden down as well, and nobody whom something has just been shown.
  if (b.spared(p) || b.respite) return;
  b.mark('ride');
  b.del('rideTell');
  b.set('leg', 0);
  b.put('line', p.position);
  b.put('from', b.at);
  b.chose(p);
  for (const q of b.c.players) b.del('struck/' + q.id);
  b.say('tell/pass');
  b.announce('pass');
}
/** What is left of her speed in the very first one. */
const CALM = 0.75;
export const riding = (b: Body) => b.has('ride');
/** So long the line stands still before the first stride. Time to get out of its way, less what she needs to gather speed. */
const stands = (s: Pass, fixed: number, speed = s.speed) => Math.max(TELL, fixed + more(s.reach) - later(speed));
/** How long he shows it, on this difficulty. */
export function shows(b: Body, s: Pass) {
  // Whatever the difficulty, one sees her gather herself before the line stands still.
  return Math.max(b.slow('pass', s.tell, 0), stands(s, s.fixed) + 6);
}
export function pass(b: Body, s: Pass): 'shows' | 'rides' | 'wheels' | 'stopped' | 'done' {
  // The first one is shown for longer, the line stands still sooner, and she does not gallop yet.
  // Settled when he begins: a falcon that comes or goes meanwhile must not swallow the moment at which the line stands still.
  const lesson = b.first('pass');
  if (!b.has('rideTell')) {
    b.set('rideTell', shows(b, s));
    b.set('rideFixed', lesson ? stands(s, Math.max(s.fixed, 34), s.speed * CALM) : stands(s, s.fixed));
  }
  const t = b.since('ride'), tell = b.get('rideTell'), at = b.at, { g } = b;
  s = { ...s, speed: s.speed * (lesson ? CALM : 1), fixed: b.get('rideFixed') };
  const whom = b.c.players.find((p) => p.id === b.get('last', -1) && p.health > 0);
  if (whom && b.get('leg') < 2) b.aims(whom);
  if (t <= tell) {
    if (whom && t <= tell - s.fixed) {
      const d = Math.max(1, flat(whom.position, at)), dx = (whom.position[0] - at[0]) / d, dz = (whom.position[2] - at[2]) / d, side = s.lead ?? 0;
      b.put('line', [whom.position[0] - dz * side, whom.position[1], whom.position[2] + dx * side]);
      if (t === tell - s.fixed) b.say('line');
    }
    b.turn(b.place('line'), 6);
    b.act('mounted', Math.min(0.99, t / tell));
    if (t < tell) return 'shows';
    // The line goes on past them, for as far as there is room. He knows where the walls are.
    const to = b.place('line'), d = Math.max(1, flat(to, at)), dx = (to[0] - at[0]) / d, dz = (to[2] - at[2]) / d;
    let end = d;
    for (let y = at[1]; end < d + 14; end += 1) {
      const x = at[0] + dx * (end + 1.5), z = at[2] + dz * (end + 1.5);
      y = g.world.groundHeight(x, z, y + 1.2);
      if (g.world.blocked(x, y, z, 0.42, 2.4)) break;
    }
    b.put('line', [at[0] + dx * end, at[1], at[2] + dz * end]);
    // From here on nobody else seizes him, until the horse is past.
    if (whom && !b.has('struck/' + whom.id)) b.grip(whom, Math.ceil((d / s.speed) * 30) + 20);
    b.set('leg', 1);
    b.mark('ranAt');
    b.say('pass');
  }
  if (b.get('leg') === 1) {
    const to = b.place('line'), before = at;
    // The first strides are the slowest ones.
    const pace = gallop(s.speed, b.since('ranAt'));
    b.turn(to, 20);
    const free = b.step(to, pace, true), now = b.at;
    for (const p of b.c.players) {
      if (p.health <= 0 || b.has('struck/' + p.id) || Math.abs(p.position[1] - now[1]) > 1.6) continue;
      const lx = now[0] - before[0], lz = now[2] - before[2], l = lx * lx + lz * lz,
        k = l ? Math.max(0, Math.min(1, ((p.position[0] - before[0]) * lx + (p.position[2] - before[2]) * lz) / l)) : 0;
      if (Math.hypot(p.position[0] - before[0] - lx * k, p.position[2] - before[2] - lz * k) > s.reach) continue;
      b.mark('struck/' + p.id);
      b.set('hit', 1);
      b.hurts('pass', p, s.damage, [before[0], before[1] + 1.8, before[2]]);
      if (b.takes(p)) {
        pushed(b.g, p);
        if (gait.on) carries(b.g, p, lx, lz, pace, before[0], before[2], b.g.s.army.view.id[b.i]);
        else knock(p, p.position[0] - before[0], p.position[2] - before[2], 6);
      }
      b.say('struck');
    }
    if (!free) return 'stopped';
    if (flat(b.at, to) > 0.4 && b.since('ranAt') < stretch(240)) return 'rides';
    b.set('leg', 2);
    b.shown('pass');
    b.mark('endedAt');
    b.opens(s.wheel, 'wheel');
  }
  // Round again, at a walk.
  const over = b.since('endedAt');
  const next = b.pick(80);
  if (next) b.turn(next.position, 2.4);
  b.act('mounted');
  if (over < s.wheel) return 'wheels';
  b.del('ride');
  return 'done';
}
/** Whether there is a straight way for a horse between him and somebody. */
export function clear(b: Body, p: PlayerState) {
  const at = b.at, d = flat(p.position, at), w = b.g.world;
  if (Math.abs(p.position[1] - at[1]) > 5) return false;
  let y = at[1];
  for (let k = 1; k < d; k += 1.2) {
    const x = at[0] + ((p.position[0] - at[0]) * k) / d, z = at[2] + ((p.position[2] - at[2]) * k) / d, h = w.groundHeight(x, z, y + 1);
    if (Math.abs(h - y) > 1.3 || w.blocked(x, h, z, 0.42, 2.4)) return false;
    y = h;
  }
  return Math.abs(p.position[1] - y) < 1.6;
}
