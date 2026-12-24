import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { pose } from '../../../src/sim/roles.ts';
import { enter, exit } from '../../../src/sim/vehicles.ts';
import { host, mark } from '../06-home-court/host.ts';

// The banner is down, and that is the end of the fighting. An hour later, in the last sun, whoever cut it rides up the hill behind the
// house with nobody after them. The stairs down again are left out: they are a way back, and nobody has ever told a story about one.
type C = MissionContext;
/** On the road behind Blanco Hall, side by side, and the hill in front of them. */
export const ROAD: Vec3[] = [[-1378.4, 18.9, 153], [-1375.6, 18.9, 153.8], [-1381.2, 18.9, 153.8], [-1384, 18.9, 154.8]];
/** In the saddle, after a blink. Somebody on the ground gets up for it. */
export function saddleUp(c: C) {
  if (c.id !== 'ridge' || !mark(c, 'home')) return;
  const g = host(c), { s } = g;
  s.missiles.length = 0;
  s.players.forEach((p, k) => {
    const [x, y, z] = ROAD[k % ROAD.length], at: Vec3 = [x, g.world.groundHeight(x, z, y + 1), z], tag = 'home/' + (k + 1);
    c.act({ vehicle: 'horse', at, yaw: 0, tag });
    if (p.health <= 0) return;
    if (p.vehicle !== null) exit(g, p);
    p.position = [...at];
    p.velocity = [0, 0, 0];
    p.motion = newMotion();
    delete p.stunt;
    p.stance = 'stand';
    p.health = 100;
    p.yaw = 0;
    enter(g, p);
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
