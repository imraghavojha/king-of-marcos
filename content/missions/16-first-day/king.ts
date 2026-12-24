import type { MissionContext } from '../../../src/sim/mission.ts';
import { Button, type Vec3 } from '../../../src/shared/types.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, corridorStarts, UP } from './places.ts';
import { hour, slots } from './night.ts';
import { lines } from './lines.ts';

type C = MissionContext;
/** Seconds of pulling until each of them is through. */
export const LITTER = 4, HORSE = 8, LAST = 11, ALL = 13;

/** Nobody in this house fights any more. */
export function truce(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && !a.boss[i]) pose(g, i, 'sit');
  g.s.missiles = g.s.missiles.filter((m) => !m.enemy);
}
/** Takes away the two pieces of ridge above the repair walk. */
function hatch(c: C) {
  const g = host(c), [x, y, z] = areas.walk.center, found = new Map<number, number[]>();
  for (const dz of [-0.55, 0, 0.55])
    for (const dx of [-0.55, 0, 0.55]) {
      const i = g.world.ray(x + dx, y + 0.5, z + dz, 0, 1, 0, 9);
      if (i < 0) continue;
      const { panel, b, id } = g.world.boxes[i];
      if (panel.kind === 'roof') found.set(b, [...new Set([...(found.get(b) ?? []), id])]);
    }
  for (const [collapse, panels] of found) c.act({ collapse, panels });
}
/** The next point on the way up that nobody has reached. */
export function wayUp(c: C): Vec3 {
  const { counters } = c;
  if (c.players.some((p) => p.health > 0 && p.position[1] > 22)) return counters.asked !== undefined ? areas.rope.center : areas.king.center;
  let k = counters.up ?? 0;
  const p = c.players.find((q) => q.health > 0);
  if (p) UP.forEach((at, i) => { if (i >= k && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 3 && Math.abs(p.position[1] - at[1]) < 1.6) k = i + 1; });
  counters.up = k;
  return UP[Math.min(k, UP.length - 1)];
}

export function king(c: C) {
  const g = host(c), { s } = g, a = s.army, v = a.view, { counters } = c;
  if (mark(c, 'house')) {
    hatch(c);
    c.act({ ladder: 'household', state: 'enable' });
    c.act({ ladder: 'hatch', state: 'enable' });
    c.act({ setProp: 'rope', active: false });
    c.act({ spawn: { unit: 'boss', boss: 'king', at: 'king', group: 'king', passive: true, pose: 'guard', yaw: 1.4, contingent: 'household' } });
    c.act({ signal: 'house/ward' });
    mark(c, 'sky');
  }
  truce(c);
  hour(c, 8.3, 0.004);
  const [i] = slots(c, 'king');
  if (i === undefined) return;
  const alive = a.hp[i] > 0;
  if (alive) {
    a.wind[i] = a.special[i] = 0;
    a.delay[i] = 3;
    a.passive[i] = 1;
    a.steady[i] = 4e9;
    a.calm[i] = 1;
    // Not a target: he stands there with his hands open.
    v.pose[i] = counters.leaves === undefined ? 3 : 0;
  }
  if (c.near('hall', 26) && mark(c, 'said/ward')) c.act(lines.ward);
  const up = c.players.filter((p) => p.health > 0 && p.position[1] > 22);
  if (alive && a.hp[i] < a.max[i] && mark(c, 'king/hurt')) {
    c.act(lines.shot);
    c.act({ signal: 'king/hurt' });
  }
  if (!alive && counters['king/crossed'] === undefined && mark(c, 'king/dead')) {
    c.act({ signal: 'king/dead' });
    // Before his turn the rope is still needed. After it he has taken his last steps, and everybody has seen it.
    c.act(counters.leaves === undefined ? lines.dead : lines.fallen);
    mark(c, 'asked');
  }
  if (up.length && alive && mark(c, 'met')) c.act(lines.king);
  // He waits until he has their attention. A gun in his face does not count.
  if (alive && counters.asked === undefined) {
    const heard = up.some((p) => !p.aiming && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 6);
    counters.offer = heard ? (counters.offer ?? 0) + 1 : (counters.offer ?? 0);
    if ((counters.offer > 90 || since(c, 'met') > 26) && mark(c, 'asked')) c.act(lines.ask);
  }
  // Nobody has come up. Then his own men have to do it, and it does not wait for ever.
  if (counters.asked === undefined && since(c, 'house') > 190 && mark(c, 'asked')) c.act(lines.ask);
  if (counters.asked === undefined) return;
  if (mark(c, 'rope/out')) {
    c.act({ setProp: 'rope', active: true });
    c.act({ signal: 'rope/out' });
    c.act({ checkpoint: true });
  }
  if (counters.gone !== undefined) return;
  // Anybody's hands will do. Without them his own men take it, and it takes three times as long.
  const [x, y, z] = areas.rope.center;
  const held = c.players.some((p) => p.health > 0 && (p.motion?.buttons ?? 0) & Button.use && Math.hypot(p.position[0] - x, p.position[1] - y, p.position[2] - z) < 3.4);
  if (held && mark(c, 'said/hand')) {
    c.act(lines.hand);
    c.act({ signal: 'sky/arrows-rise' });
  }
  counters.idle = held ? 0 : (counters.idle ?? 0) + 1;
  counters.pull = (counters.pull ?? 0) + (held ? 1 : since(c, 'asked') > 25 || counters.idle > 450 ? 0.34 : 0) / 30;
  if (s.objective) s.objective.progress = Math.min(1, counters.pull / ALL);
  if (counters.pull > LITTER && mark(c, 'litter')) c.act({ signal: 'sky/litter' });
  if (counters.pull > HORSE && mark(c, 'horse')) {
    c.act({ signal: 'sky/unridden-horse' });
    c.act(lines.horse);
  }
  if (alive && counters.pull > LAST && mark(c, 'last')) c.act(lines.last);
  if (counters.pull < ALL) return;
  mark(c, 'leaves');
  if (alive) {
    const [u, h, w] = areas.crack.center, dx = u - v.x[i], dz = w - v.z[i], d = Math.hypot(dx, dz);
    if (d > 0.5 && since(c, 'leaves') < 14) {
      const step = 0.075;
      v.x[i] += (dx / d) * step;
      v.z[i] += (dz / d) * step;
      v.y[i] += ((h - v.y[i]) * step) / d;
      v.yaw[i] = Math.atan2(-dx, -dz);
      v.anim[i] = anim.walk;
      v.phase[i] = (c.tick % 32) / 32;
      return;
    }
    mark(c, 'king/crossed');
    c.retire(v.id[i]);
    c.act({ signal: 'king/crossed' });
  }
  // Nobody closes the sky over that sentence.
  if (since(c, 'king/dead') >= 0 && since(c, 'king/dead') < 4) return;
  mark(c, 'gone');
}
/** The rope is still in somebody's hands. Letting go closes the sky. Holding on for five seconds more does not quite. */
export function release(c: C) {
  const { counters } = c, t = since(c, 'gone');
  if (t < 0 || counters.sky2 !== undefined) return;
  const held = c.players.some((p) => p.health > 0 && (p.motion?.buttons ?? 0) & Button.use && c.near('rope', 5));
  if (held && t < 5) return;
  counters.sky2 = c.tick;
  c.act({ signal: t >= 5 ? 'sky/thread' : 'sky/closes' });
  c.act({ setProp: 'rope', active: false });
}

/** Half past nine. */
export function morning(c: C) {
  const g = host(c), { s } = g;
  if (mark(c, 'class')) {
    s.players.forEach((p, i) => {
      p.position = [...corridorStarts[i % corridorStarts.length]];
      p.velocity = [0, 0, 0];
      p.motion = newMotion();
      p.stance = 'stand';
      p.health = 100;
      p.vehicle = null;
      p.yaw = CORRIDOR_YAW;
      delete p.carrying;
      s.kit[i].bleed = s.kit[i].rescue = 0;
    });
    s.pickups.length = s.missiles.length = s.smoke.length = s.people.length = 0;
    c.act({ signal: 'class/begins' });
  }
  // The first half of the scene still needs the kneeling host.
  if (since(c, 'class') > 7.35 && mark(c, 'empty')) {
    const { view } = s.army;
    for (let i = 0; i < view.count; i++) if (s.army.hp[i] > 0) c.retire(view.id[i]);
    view.count = 0;
    s.hour = 9.42;
    c.act({ signal: 'class/fluorescents' });
  }
  if (c.near('door', 4.5) && mark(c, 'said/coming')) c.act(lines.coming);
  if (c.used('seat') && mark(c, 'seated')) {
    c.act({ signal: 'film/lesson' });
    c.act({ signal: 'class/bag-under-chair' });
  }
  if (since(c, 'seated') > 3.2 && mark(c, 'said/seat')) c.act(lines.seat);
  if (since(c, 'seated') > 6 && mark(c, 'said/free')) c.act(lines.free);
  if (since(c, 'seated') > 11.5 && mark(c, 'said/reading')) c.act(lines.reading);
}
/** Along the corridor, towards the door of 201. */
export const CORRIDOR_YAW = -1.438;
