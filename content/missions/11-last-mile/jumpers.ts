import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { anim } from '../../../src/sim/state.ts';
import { hidden } from '../../../src/sim/director.ts';
import { host, mark } from '../06-home-court/host.ts';
import { ARC, own, STRIKES } from './bed.ts';

// Men in the car park. They stand beside the way of the truck, and as it comes past they jump. One hears him shout, sees him in the
// air, and hears his boot before he strikes. Whoever is not shot loses his grip after a while, or in the landing at the latest.
type C = MissionContext;
/** Second of the ride at which he lands, side he stands on (-1 left, 1 right), where he holds on. `crew`: only with so many players. */
export interface Jump { t: number; side: -1 | 1; hold: Vec3; crew?: number; /** Seconds until he loses his grip. */ lasts?: number }
/** On the roof of the cab, on the step behind, and on the sills. Never between the boards, where the players stand, and with head and chest above them: they stop a round. */
export const HOLDS = { roof: [-0.2, 1.84, -0.35], roof2: [0.55, 1.84, -0.2], tail: [-0.45, 0.62, 3.22], tail2: [0.55, 0.62, 3.22], left: [-1.36, 0.55, 1.7], right: [1.36, 0.55, 1.7] } satisfies Record<string, Vec3>;
/** Seconds: he gets ready, he is in the air, he pulls himself up, he hangs on in all. */
const READY = 1.1, AIR = 0.55, CLIMB = 1.1, /** and swings himself over to his place, */ IN = 0.9, LASTS = 6.5, BLOW = 12, /** Nobody is beaten to the ground in here: he would lie through what everybody came to see. */ MERCY = 35;

/** Where his hands and one foot catch it, in the truck's metres: always its side. It goes fifteen metres a second, and whoever jumped for its tail or its roof would be in its way. */
export const catches = (j: Jump): Vec3 => [j.side * 1.36, 0.55, Math.max(-0.35, Math.min(2.8, j.hold[2]))];
/** In the air, u from 0 to 1: straight over the ground as he left it, and only his own weight bends it. */
export const flies = (from: Vec3, to: Vec3, u: number): Vec3 => from.map((n, q) => n + (to[q] - n) * u + (q === 1 ? ARC(AIR * 30) * u * (1 - u) : 0)) as Vec3;
/** Seconds after he has caught it: it tears him along, his body swings back at the length of his arms and down, and then he pulls himself round the corner or up to where he stays. */
export function climbs(j: Jump, t: number): Vec3 {
  const a = catches(j), up = j.hold[1] > 1, b: Vec3 = up ? [a[0], j.hold[1] - 0.5, a[2]] : [a[0], 0.6, j.hold[2]], ease = (k: number) => { const n = Math.max(0, Math.min(1, k)); return n * n * (3 - 2 * n); };
  const swing = t < 0.6 ? Math.sin((t / 0.6) * Math.PI) * (1 - t / 0.9) : 0, one = ease((t - 0.45) / (CLIMB - 0.45)), two = ease((t - CLIMB) / IN);
  return a.map((n, q) => n + (b[q] - n) * one + (j.hold[q] - b[q]) * two + swing * [0, -0.2, 0.42][q]) as Vec3;
}

const pieceOf = (c: C, id: string) => host(c).world.course!.piece(id);
const start = (c: C) => host(c).world.course!.state.starts[pieceOf(c, 'truck')];
export function jumpers(c: C, list: readonly Jump[], ends: number) {
  const g = host(c), a = g.s.army, v = a.view, k = g.world.course!, from = start(c), { counters } = c;
  if (!from) return;
  const now = (c.tick - from) / 30, truck = pieceOf(c, 'truck');
  list.forEach((j, n) => {
    if ((j.crew ?? 1) > c.players.length || now > ends + 2) return;
    const key = 'jump/' + n;
    if (counters[key] === undefined) {
      // Not in the middle of it: after a restart whoever should have jumped already has not.
      if (now > j.t - 1.5) return;
      // He has been standing there all the time: he is set down when nobody can see that place.
      const pose = k.pose(truck, from + Math.round(j.t * 30)), at = toWorld(pose, [j.side * 2.7, 0, catches(j)[2]]), y = g.world.groundHeight(at[0], at[2], pose.p[1] + 1);
      if (Math.abs(y - pose.p[1]) > 1 || g.world.blocked(at[0], y + 0.3, at[2], 0.35, 1.7)) { if (now > j.t - 7) counters[key] = -1; return; }
      // Four pairs of eyes, and one of them always sees the place: then he does not come. He was set down before their eyes.
      if (!hidden(g, at[0], y, at[2])) return;
      const first = v.count;
      c.act({ spawn: { unit: 'manAtArms', at: [at[0], y, at[2]], group: 'jumpers', contingent: 'redBoar', pose: 'guard', fixed: true, passive: true } });
      if (v.count === first) return;
      counters[key] = v.id[first];
      counters[key + '/x'] = at[0]; counters[key + '/y'] = y; counters[key + '/z'] = at[2];
    }
    if (counters[key] < 0) return;
    const i = v.id.indexOf(counters[key]);
    if (i < 0 || i >= v.count || !(a.hp[i] > 0) || counters[key + '/off'] !== undefined) {
      if (i >= 0 && i < v.count && a.deck[i] && counters[key + '/off'] === undefined) { a.deck[i] = 0; counters[key + '/off'] = c.tick; }
      return;
    }
    const t = now - j.t, pose = k.pose(truck, c.tick), hold = toWorld(pose, j.hold), car = g.s.vehicles.find((o) => o.tag === 'ride' && o.held !== undefined);
    own(g, i);
    a.vy[i] = 0;
    const foot: Vec3 = [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']], put = (p: Vec3) => { [v.x[i], v.y[i], v.z[i]] = p; };
    v.phase[i] = 0;
    if (t < -AIR) {
      put(foot);
      v.yaw[i] = Math.atan2(foot[0] - pose.p[0], foot[2] - pose.p[2]);
      v.anim[i] = t < -AIR - READY ? anim.idle : anim.brace;
      if (t >= -AIR - READY && mark(c, key + '/shouts')) c.act({ signal: 'garage/shouts' });
      return;
    }
    // On his way he is an enemy like any other. As long as he has a pose the lab's player does not shoot at him.
    v.pose[i] = 0;
    if (car) a.deck[i] = car.id + 1;
    if (t < 0) {
      put(flies(foot, toWorld(k.pose(truck, from + Math.round(j.t * 30)), catches(j)), 1 + t / AIR));
      v.anim[i] = anim.climb;
      return;
    }
    if (mark(c, key + '/lands')) c.act({ signal: 'bed/lands' });
    if (t > (j.lasts ?? LASTS) || now > ends) return off(c, i, key, pose.r, j);
    put(toWorld(pose, climbs(j, t)));
    v.anim[i] = t < CLIMB + IN ? anim.climb : anim.kneel;
    // He looks at whoever is nearest, and one after the other they strike.
    const p = c.players.filter((q) => q.health > 0 && q.stance !== 'downed').map((q) => ({ q, d: Math.hypot(...q.position.map((n, m) => n - hold[m])) })).sort((x, y) => x.d - y.d)[0];
    if (!p) return;
    v.yaw[i] = Math.atan2(v.x[i] - p.q.position[0], v.z[i] - p.q.position[2]);
    if (t < CLIMB + IN || p.d > 3.4 || c.tick < (counters['air/until'] ?? 0)) return;
    if (counters[key + '/b'] === undefined || c.tick - counters[key + '/b'] > 84) {
      if (c.tick - (counters['jump/blow'] ?? -99) < (c.players.length > 2 ? 34 : c.players.length > 1 ? 48 : 66)) return;
      counters[key + '/b'] = counters['jump/blow'] = c.tick;
      c.act({ signal: 'bed/steps' });
    }
    const beat = c.tick - counters[key + '/b'];
    if (beat < STRIKES - 5) v.anim[i] = anim.brace;
    else if (beat < STRIKES + 5) v.anim[i] = anim.attackHigh;
    if (beat === 9) c.act({ signal: 'bed/raises' });
    if (beat === STRIKES && p.q.health > MERCY) hurt(g, p.q, BLOW, hold, true, true);
  });
}
/** Off he goes, with the speed he has. */
function off(c: C, i: number, key: string, r: number[], j: Jump) {
  const g = host(c), side = j.hold[0] || j.side;
  c.counters[key + '/off'] = c.tick;
  g.s.army.deck[i] = 0;
  // He has the speed of the truck, and only his hands have let go.
  const v = g.s.army.view, fast = g.world.course!.speedAt(pieceOf(c, 'truck'), [v.x[i], v.y[i], v.z[i]], c.tick);
  wound(g, i, 400, [fast[0] + r[0] * Math.sign(side) * 2.5, fast[1] + 1.5, fast[2] + r[2] * Math.sign(side) * 2.5], 'vehicle');
  c.act({ signal: 'bed/falls' });
}
