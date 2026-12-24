import type { MissionContext } from '../../../src/sim/mission.ts';
import { Button, type Vec3 } from '../../../src/shared/types.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { hidden } from '../../../src/sim/director.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, corridorStarts, ROUND, STOPS } from './places.ts';
import { hour, slots } from './night.ts';
import { lines } from './lines.ts';

type C = MissionContext;
/** Seconds of pulling until each of them is through. */
export const LITTER = 4, HORSE = 8, LAST = 11, ALL = 13;

/** Nobody in this house fights any more. */
export function truce(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && !a.boss[i]) pose(g, i, 'sit');
  // A captain nobody has beaten in the Quad comes after you, and the truce is for him as well. He puts his hands down, and once nobody looks he has gone.
  for (const name of a.groups) if (name.startsWith('captain/')) for (const i of slots(c, name)) {
    if (!(a.hp[i] > 0)) continue;
    [a.wind[i], a.special[i], a.delay[i], a.passive[i], a.steady[i], a.calm[i]] = [0, 0, 30, 1, 4e9, 1];
    v.pose[i] = 3;
    if (hidden(g, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i]);
  }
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
  // First he himself. Then the ladder of his own men, straight up to the ridge.
  if ((counters.round ?? 0) >= LENGTH || counters['king/dead'] !== undefined) return areas.ladder.center;
  const [i] = slots(c, 'king'), v = host(c).s.army.view;
  return i === undefined ? areas.ladder.center : [v.x[i], v.y[i], v.z[i]];
}
const legs = ROUND.slice(1).map((p, i) => Math.hypot(p[0] - ROUND[i][0], p[2] - ROUND[i][2])), LENGTH = legs.reduce((a, b) => a + b, 0);
/** Metres a second: beside his wounded, on the rungs. Seconds at each thing he lays down, and until he goes on alone. */
const STROLL = 1.7, RUNGS = 2.9, LAYS_DOWN = 2.4, ALONE = 9;
/** One walks beside him. He waits for whoever stays behind, but not for ever. True: he is up there. */
function round(c: C, i: number): boolean {
  const g = host(c), v = g.s.army.view, { counters } = c, d = counters.round ?? 0, [ux, uy, uz] = areas.king.center, foot = areas.ladder.center;
  if (counters.above !== undefined) return true;
  const above = () => { [v.x[i], v.y[i], v.z[i]] = [ux, uy, uz]; v.yaw[i] = 1.4; counters.round = LENGTH; mark(c, 'above'); return true; };
  // Somebody has gone up another way, and nobody is down here to see him.
  if (c.players.some((p) => p.health > 0 && p.position[1] > 22) && !c.near([v.x[i], v.y[i], v.z[i]], 40)) return above();
  if (d >= LENGTH) {
    const up = (counters.rungs = (counters.rungs ?? 0) + RUNGS / 30), high = Math.min(up, uy - 0.02);
    [v.x[i], v.y[i], v.z[i]] = [foot[0], 0.02 + high, foot[2]];
    [v.anim[i], v.phase[i], v.yaw[i]] = [anim.climb, (high * 0.9) % 1, 1.4];
    return high < uy - 0.02 ? false : above();
  }
  let n = 0, rest = d;
  while (n < legs.length - 1 && rest > legs[n]) rest -= legs[n++];
  const p = ROUND[n], q = ROUND[n + 1], t = rest / legs[n], x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t;
  [v.x[i], v.z[i]] = [x, z];
  v.y[i] = g.world.groundHeight(x, z, 0.6);
  v.yaw[i] = Math.atan2(p[0] - q[0], p[2] - q[2]);
  const k = STOPS.findIndex((at, j) => d >= at && !(since(c, 'king/lays/' + j) > LAYS_DOWN)), beside = c.near([x, 0.02, z], 6);
  if (k >= 0) {
    if (mark(c, 'king/lays/' + k)) c.act({ signal: 'king/lays/' + k });
    v.anim[i] = anim.kneel;
    v.phase[i] = 0;
    return false;
  }
  counters.waits = beside ? 0 : (counters.waits ?? 0) + 1;
  // Nobody comes near him at all: then he goes his round alone.
  const goes = (since(c, 'met') > 1.5 && (beside || counters.waits > ALONE * 30)) || since(c, 'house') > 25;
  if (goes) counters.round = d + STROLL / 30;
  [v.anim[i], v.phase[i]] = goes ? [anim.walk, (c.tick % 34) / 34] : [anim.idle, 0];
  if (counters.round >= LENGTH) {
    // He asks while he has a hand on the ladder. What one answers is a deed, up there.
    if (mark(c, 'asked')) c.act(lines.ask);
  }
  return false;
}

export function king(c: C) {
  const g = host(c), { s } = g, a = s.army, v = a.view, { counters } = c;
  if (mark(c, 'house')) {
    hatch(c);
    c.act({ ladder: 'household', state: 'enable' });
    c.act({ ladder: 'hatch', state: 'enable' });
    c.act({ setProp: 'rope', active: false });
    c.act({ spawn: { unit: 'boss', boss: 'king', at: 'king', group: 'king', passive: true, pose: 'guard', yaw: 1.4, contingent: 'household' } });
    c.act({ setProp: 'bench', active: false });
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
  const up = c.players.filter((p) => p.health > 0 && p.position[1] > 22), there = alive && counters.leaves === undefined ? round(c, i) : true;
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
  if ((up.length || c.near([v.x[i], v.y[i], v.z[i]], 7)) && alive && mark(c, 'met')) c.act(lines.king);
  // He waits until he has their attention. A gun in his face does not count.
  if (alive && there && counters.asked === undefined) {
    const heard = up.some((p) => !p.aiming && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 6);
    counters.offer = heard ? (counters.offer ?? 0) + 1 : (counters.offer ?? 0);
    if ((counters.offer > 90 || since(c, 'met') > 26) && mark(c, 'asked')) c.act(lines.ask);
  }
  // Nobody has come up. Then his own men have to do it, and it does not wait for ever.
  if (counters.asked === undefined && since(c, 'house') > 70 && mark(c, 'asked')) c.act(lines.ask);
  if (counters.asked === undefined || (!there && !up.length)) return;
  if (mark(c, 'rope/out')) {
    c.act({ setProp: 'rope', active: true });
    c.act({ setProp: 'bench', active: true });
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
  // Or somebody sits down beside him, and leaves it to those whose friends they are. That is an answer as well.
  if (c.used('bench') && mark(c, 'sits')) {
    c.act({ setProp: 'bench', active: false });
    c.act({ signal: 'sky/arrows-rise' });
  }
  const sits = counters.sits !== undefined;
  counters.idle = held ? 0 : (counters.idle ?? 0) + 1;
  counters.pull = (counters.pull ?? 0) + (held || sits ? 1 : since(c, 'rope/out') > 12 || counters.idle > 360 ? 0.5 : 0) / 30;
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
  c.act({ setProp: 'bench', active: false });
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
