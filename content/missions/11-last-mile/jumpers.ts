import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { topple } from '../../../src/sim/kick.ts';
import { overhead } from './headroom.ts';
import { anim } from '../../../src/sim/state.ts';
import { hidden } from '../../../src/sim/director.ts';
import { host, mark } from '../06-home-court/host.ts';
import { ARC, own, STRIKES } from './bed.ts';

// Men in the car park. They stand beside the way of the truck, and as it comes past they jump. One hears him shout, sees him in the
// air, and hears his boot before he strikes. Whoever is not shot loses his grip after a while, or in the landing at the latest.
type C = MissionContext;
/** Second of the ride at which he lands, side he stands on (-1 left, 1 right), where he holds on. `crew`: only with so many players. */
export interface Jump { t: number; side: -1 | 1; hold: Vec3; crew?: number; /** Seconds until he loses his grip. */ lasts?: number }
/** On the roof of the cab, and on the sills. Never between the boards, where the players stand, and with head and chest above them: they stop a round. */
export const HOLDS = { roof: [-0.2, 1.84, -0.35], roof2: [0.55, 1.84, -0.2], left: [-1.36, 0.55, 1.7], right: [1.36, 0.55, 1.7] } satisfies Record<string, Vec3>;
/** Flight lasts 21 simulation ticks. A jump is aimed once, before the truck reaches him.
 * After that only gravity acts, even if he is shot short of the running board. */
export const AIR = 21;
const LOAD = 10, LAND = 15, READY = 33, LASTS = 6.5, BLOW = 12, MERCY = 35;
export function launch(foot: Vec3, aim: Vec3): Vec3 {
  const seconds = AIR / 30;
  return [(aim[0] - foot[0]) / seconds, (aim[1] - foot[1] + ARC(AIR)) / seconds, (aim[2] - foot[2]) / seconds];
}
export function flies(foot: Vec3, speed: Vec3, tick: number): Vec3 {
  const t = tick / 30;
  return [foot[0] + speed[0] * t, foot[1] + speed[1] * t - ARC(tick), foot[2] + speed[2] * t];
}

function approach(c: C, truck: number, land: number, j: Jump) {
  const w = host(c).world, k = w.course!, pose = k.pose(truck, land), aim = toWorld(pose, j.hold);
  const foot = toWorld(pose, [j.side * 2.44, 0, j.hold[2] + 2.35]);
  foot[1] = w.groundHeight(foot[0], foot[2], pose.p[1] + 1);
  const speed = launch(foot, aim);
  if (Math.abs(foot[1] - pose.p[1]) > 1 || speed[1] > 9.81 * AIR / 30) return;
  // Sweep at half ticks, including the approach to the next beam once he is on board.
  // Ignore the truck itself and the invisible fences which keep the players on it.
  const blocked = (p: Vec3, height: number) => overhead(p, height) > 0 ||
    w.blocked(p[0], p[1] + 0.12, p[2], 0.35, height - 0.12, true);
  for (let i = 0; i <= AIR; i += 0.5)
    if (blocked(flies(foot, speed, i), 2)) return;
  for (let i = 0; i <= (j.lasts ?? LASTS) * 30; i++)
    if (blocked(toWorld(k.pose(truck, land + i), j.hold), 1.95)) return;
  return { foot, speed };
}

const pieceOf = (c: C, id: string) => host(c).world.course!.piece(id);
const start = (c: C) => host(c).world.course!.state.starts[pieceOf(c, 'truck')];
export function jumpers(c: C, list: readonly Jump[], ends: number) {
  const g = host(c), a = g.s.army, v = a.view, k = g.world.course!, from = start(c), { counters } = c;
  if (!from) return;
  const now = (c.tick - from) / 30, truck = pieceOf(c, 'truck');
  list.forEach((j, n) => {
    if ((j.crew ?? 1) > c.players.length || now > ends + 2) return;
    const key = 'jump/' + n, land = from + Math.round(j.t * 30), t = c.tick - land;
    if (counters[key] === undefined) {
      // A restart must not conjure him up in mid-air. Check the entire route once.
      if (t > -45 || t < -300) return;
      if (counters[key + '/x'] === undefined) {
        const path = approach(c, truck, land, j);
        if (!path) { counters[key] = -1; return; }
        [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']] = path.foot;
        [counters[key + '/vx'], counters[key + '/vy'], counters[key + '/vz']] = path.speed;
      }
      const at: Vec3 = [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']];
      if (!hidden(g, ...at)) return;
      const first = v.count;
      c.act({ spawn: { unit: 'manAtArms', at, group: 'jumpers', contingent: 'redBoar', pose: 'guard', fixed: true, passive: true } });
      if (v.count === first) return;
      counters[key] = v.id[first];
    }
    if (counters[key] < 0 || counters[key + '/off'] !== undefined) return;
    const i = v.id.indexOf(counters[key]);
    if (i < 0 || i >= v.count) return;
    const foot: Vec3 = [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']];
    const speed: Vec3 = [counters[key + '/vx'], counters[key + '/vy'], counters[key + '/vz']];
    if (!a.hp[i] || a.thrown[i] || (t <= 0 && a.hp[i] < a.max[i])) {
      counters[key + '/off'] = c.tick;
      v.pose[i] = 0;
      a.deck[i] = a.steady[i] = a.passive[i] = a.calm[i] = 0;
      if (t > -AIR && t <= 0 && !a.thrown[i]) {
        // wound already added the shot's horizontal impulse to the velocity we set last tick.
        const vx = a.vx[i], vz = a.vz[i], vy = speed[1] - 9.81 * (t + AIR - 1) / 30 + a.vy[i];
        if (a.hp[i]) topple(g, i, vx, vz, 1);
        a.vy[i] = vy;
      }
      return;
    }
    const pose = k.pose(truck, c.tick), hold = toWorld(pose, j.hold), car = g.s.vehicles.find((o) => o.tag === 'ride' && o.held !== undefined);
    own(g, i);
    a.vx[i] = a.vy[i] = a.vz[i] = 0;
    v.phase[i] = 0;
    if (t < LAND) {
      v.yaw[i] = Math.atan2(-speed[0], -speed[2]);
      v.anim[i] = anim.climb;
      v.phase[i] = (t + AIR + LOAD + 1) / (LOAD + AIR + LAND);
    }
    if (t < -AIR) {
      // placed: he waits at the edge he leaps from.
      [v.x[i], v.y[i], v.z[i]] = foot;
      if (t < -AIR - LOAD) {
        v.anim[i] = t < -AIR - READY ? anim.idle : anim.brace;
        v.phase[i] = 0;
      }
      if (t >= -AIR - READY && mark(c, key + '/shouts')) c.act({ signal: 'garage/shouts' });
      return;
    }
    v.pose[i] = 0;
    if (t < 0) {
      a.deck[i] = 0;
      // placed: his leap, a point of one curve after another.
      [v.x[i], v.y[i], v.z[i]] = flies(foot, speed, AIR + t);
      a.vx[i] = speed[0]; a.vz[i] = speed[2];
      return;
    }
    if (mark(c, key + '/lands')) c.act({ signal: 'bed/lands' });
    if (t > (j.lasts ?? LASTS) * 30 || now > ends) return off(c, i, key, pose.r, j);
    if (car) a.deck[i] = car.id + 1;
    [v.x[i], v.y[i], v.z[i]] = hold;
    if (t >= LAND) v.anim[i] = anim.kneel;
    // He looks at whoever is nearest, and one after the other they strike.
    const p = c.players.filter((q) => q.health > 0 && q.stance !== 'downed').map((q) => ({ q, d: Math.hypot(...q.position.map((n, m) => n - hold[m])) })).sort((x, y) => x.d - y.d)[0];
    if (!p) return;
    const turn = Math.atan2(v.x[i] - p.q.position[0], v.z[i] - p.q.position[2]) - v.yaw[i];
    v.yaw[i] += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, t / LAND);
    if (t < 60 || p.d > 3.4 || c.tick < (counters['air/until'] ?? 0)) return;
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
