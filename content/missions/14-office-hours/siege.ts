import { Button } from '../../../src/shared/types.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, batteries } from './places.ts';
import { lines } from './lines.ts';

type Battery = (typeof batteries)[number];
export function breach(c: MissionContext, b: Battery, events: Action[]) {
  if (!mark(c, 'open/' + b.name)) return;
  c.act({ collapse: b.id });
  c.act({ signal: 'wall/' + b.name });
  for (const a of events) c.act(a);
}

// The survey ropes give elevation. The player still has to swing the arm
// onto the bearing. Preserve misses and resolve hits on actual impacts.
export function shoot(c: MissionContext, b: Battery, events: Action[]) {
  if (since(c, 'open/' + b.name) >= 0) return;
  const g = host(c),
    army = g.s.army,
    v = army.view;
  const [x, y, z] = areas[b.wall].center;
  const i = army.group.subarray(0, v.count).indexOf(army.groups.indexOf(b.name));
  if (i < 0) return;
  if (!army.hp[i]) {
    if (mark(c, 'powder/' + b.name)) {
      c.act(lines.charge);
      c.act({ signal: 'powder/' + b.name });
    }
    const key = 'fuse/' + b.name;
    if (
      c.players.some(
        (p) =>
          p.health && Math.hypot(p.position[0] - x, p.position[2] - z) < 6 && (p.motion?.buttons ?? 0) & Button.use,
      ) &&
      mark(c, key)
    )
      c.act({ signal: 'powder/hiss' });
    if (since(c, key) >= 6) {
      c.act({ blast: b.wall, radius: 6 });
      breach(c, b, events);
    }
    return;
  }
  if (!(v.flags[i] & 16)) {
    // Unmanned winches are pinned to the ground. Keep the generic engine
    // AI from driving the trebuchet after a player or firing it point blank.
    const pad = areas[b.cast].center;
    v.x[i] = pad[0];
    v.z[i] = pad[2];
    army.wind[i] = 0;
    army.delay[i] = 2;
    army.passive[i] = 1;
    return;
  }
  for (const stone of g.s.missiles) {
    if (
      stone.kind !== 'boulder' ||
      stone.enemy ||
      stone.ticks !== 209 ||
      Math.hypot(stone.from[0] - v.x[i], stone.from[2] - v.z[i]) > 1
    )
      continue;
    const dx = x - stone.position[0],
      dz = z - stone.position[2];
    const speed = Math.hypot(stone.velocity[0], stone.velocity[2]);
    const dot = (stone.velocity[0] * dx + stone.velocity[2] * dz) / (Math.hypot(dx, dz) * speed);
    if (dot < 0.978) {
      if (mark(c, 'miss')) c.act(lines.miss);
      continue;
    }
    const t = 3;
    const floor = g.world.groundHeight(x, z, y + 0.4);
    const vy = (floor - stone.position[1]) / t + 4.905 * (t + 1 / 30);
    stone.velocity = [dx / t, vy, dz / t];
    c.act({ signal: 'rope/' + b.name });
  }
  for (const e of g.events) {
    if (e.type !== 'explosion' || e.kind !== 'boulder' || e.radius !== 7.5) continue;
    if (Math.hypot(e.position[0] - x, e.position[2] - z) < 8) breach(c, b, events);
  }
}
