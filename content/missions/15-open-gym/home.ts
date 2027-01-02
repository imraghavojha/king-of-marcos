import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { letGo } from '../../../src/sim/drag.ts';
import { standingRoom } from '../../../src/sim/standing-room.ts';
import { pose } from '../../../src/sim/roles.ts';
import { enter, exit } from '../../../src/sim/vehicles.ts';
import { host, mark } from '../06-home-court/host.ts';

// The banner is down, and that is the end of the fighting. An hour later, in the last sun, whoever cut it rides up the hill behind the
// house with nobody after them. The stairs down again are left out: they are a way back, and nobody has ever told a story about one.
type C = MissionContext;
/** On the road behind Blanco Hall, side by side, and the hill in front of them. Beyond the low wall at z = 97, which stops a horse. */
export const ROAD: Vec3[] = [[-1379.4, 22.6, 87], [-1376.6, 22.6, 87.8], [-1382.2, 22.6, 87.8], [-1385, 22.6, 88.8]];
/** Where the road turns towards the hill. The straight line there goes through gardens, and a horse stops at the first wall. */
export const BEND: Vec3 = [-1378.6, 24.3, 6];
export const wayHome = (c: C): Vec3 | string => ((c.players.find((p) => p.health > 0) ?? c.players[0]).position[2] > 22 ? BEND : 'ridge');
/** Keep a downed friend on the road beside their mount, still in reach of help. */
export function saddleUp(c: C) {
  if (c.id !== 'ridge' || !mark(c, 'home')) return;
  const g = host(c), { s } = g;
  s.missiles.length = 0;
  for (const p of s.players) letGo(g, p);
  s.players.forEach((p, k) => {
    const [x, y, z] = ROAD[k % ROAD.length], at: Vec3 = [x, g.world.groundHeight(x, z, y + 1), z], tag = 'home/' + (k + 1);
    c.act({ vehicle: 'horse', at, yaw: 0, tag });
    if (p.stance === 'dead') return;
    if (p.vehicle !== null) exit(g, p);
    const down = p.stance === 'downed';
    const beside: Vec3 = [x + 1, at[1], z];
    p.position = down ? standingRoom(g, beside, s.players.map(q => q.position)) ?? beside : [...at];
    p.velocity = [0, 0, 0];
    p.motion = newMotion();
    delete p.stunt;
    delete p.deck;
    delete p.hooked;
    p.yaw = 0;
    if (!down) {
      p.stance = 'stand';
      p.health = 100;
      enter(g, p);
    }
    g.events.push({ type: 'brought', player: p.id, yaw: 0 });
  });
}
/** They have stopped, all of them. They stand where they are and look at whoever rides by. Only somebody who is shot at runs. */
export function still(c: C) {
  if (c.id !== 'ridge' || c.tick % 10) return;
  const g = host(c), a = g.s.army, v = a.view;
  delete c.counters.regroup;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.engine[i]) continue;
    if (!v.pose[i]) pose(g, i, a.hp[i] < a.max[i] ? 'flee' : 'guard');
    a.calm[i] = 1;
  }
}

/** Below the gym's floors there is a hollow, 2.4 m high and as large as the building, with a slot into it wherever the outer wall has
 *  been shot away. No stair leads out of it. Whoever has been down there for two seconds stands on the floor above him again. */
const FLOOR = [20.1, 21.3];
const around = [...Array(12).keys()].map((a) => [Math.cos(a * 0.524), Math.sin(a * 0.524)]);
export const below = (c: C, [x, y, z]: Vec3) => {
  if (x < -1215 || x > -1060 || z < 0 || z > 120 || y > 20) return false;
  const w = host(c).world, top = (X: number, Z: number) => w.groundHeight(X, Z, 21.6), hollow = (X: number, Z: number) => top(X, Z) > FLOOR[0] && top(X, Z) < FLOOR[1] && w.groundHeight(X, Z, y + 0.4) < 19.7;
  if (hollow(x, z)) return top(x, z) - y > 0.7;
  // Or in the slot itself: the hollow on one side, and on the others earth too high to climb. In the open one side is always level.
  return around.some(([a, b]) => hollow(x + a * 1.2, z + b * 1.2)) && around.every(([a, b]) => top(x + a * 3, z + b * 3) > y + 1);
};
export function lift(c: C) {
  const g = host(c), w = g.world, n = c.counters;
  for (const p of g.s.players) {
    const k = 'under/' + p.id;
    if (p.vehicle !== null || !below(c, p.position)) { delete n[k]; continue; }
    n[k] ??= c.tick;
    if (c.tick - n[k] < 60) continue;
    const [x, , z] = p.position;
    search: for (let r = 0; r < 6; r += 0.5) for (const [a, b] of around) {
      const X = x + r * a, Z = z + r * b, Y = w.groundHeight(X, Z, 21.6);
      if (Y < FLOOR[0] || Y > FLOOR[1] || w.blocked(X, Y + 0.05, Z, 0.45, 1.7)) continue;
      p.position = [X, Y, Z];
      p.velocity = [0, 0, 0];
      p.motion = newMotion();
      delete p.stunt;
      g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
      delete n[k];
      break search;
    }
  }
}
