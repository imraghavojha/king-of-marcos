import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { anim } from '../../../src/sim/state.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, down } from './places.ts';
import { alive, flat } from './table.ts';
import { slotsOf, walk } from './ride.ts';

// What the whole second half is about, twenty seconds in and without a word: they come after a light. One of them carries
// a lantern from the kettle to the other fire. Ten men get up and go after it. He stops and turns round, and they stop.
// He goes on, and they go on. In the end he puts it down, and they sit round it.
type C = MissionContext;
const LAMP = 'lantern', PULLED = 10, PACE = 1.3, STARTS = 8, STOPS = 11, STANDS = 3.6;
const from: Vec3 = [2696.5, -32.3, -394.5];
/** Beside the lane they have made for you, where you see it over their shoulders. */
export const way: Vec3[] = [from, down(24, 8.4), down(34, 8.4), down(47, 8.8)];
const legs = way.slice(1).map((p, i) => flat(p, way[i])), long = legs.reduce((s, x) => s + x, 0);
const along = (u: number): Vec3 => {
  for (let i = 0; i < legs.length; i++) { if (u <= legs[i] || i === legs.length - 1) { const k = Math.min(1, u / legs[i]), [a, b] = [way[i], way[i + 1]]; return [a[0] + (b[0] - a[0]) * k, a[1], a[2] + (b[2] - a[2]) * k]; } u -= legs[i]; }
  return way.at(-1)!;
};
export const mothSpawns: Action[] = [
  { spawn: { unit: 'levy', at: from, group: 'lamp', pose: 'guard', fixed: true, contingent: 'pilgrims' } },
  { spawn: { unit: 'levy', at: 'kettle', group: 'moths', count: PULLED, pose: 'eat', contingent: 'redBoar' } },
];
/** Where the light is. The staging hangs it there. */
export const lampProp: Prop = { id: LAMP, via: 'use', at: [from[0], from[1] + 1.9, from[2]], radius: 0.1, phase: 'nobody', actions: [] };
export function moths(c: C) {
  if (c.id !== 'among' && c.id !== 'kitchen') return;
  const g = host(c), { counters: n } = c, a = g.s.army, v = a.view, [man] = slotsOf(c, 'lamp'), after = slotsOf(c, 'moths'), prop = g.s.props.find((p) => p.id === LAMP)!;
  prop.active = false;
  if (n['moths/down'] !== undefined || n.rude !== undefined || man === undefined) {
    // It lies where it fell, or stands where he has put it.
    if (mark(c, 'moths/ends')) prop.position = [prop.position[0], g.world.groundHeight(prop.position[0], prop.position[2], prop.position[1]) + 0.35, prop.position[2]];
    if (n.rude === undefined) for (const i of man === undefined ? after : [man, ...after]) if (v.pose[i] !== 1) pose(g, i, 'sit');
    return;
  }
  if (c.elapsed < STARTS && n['moths/at'] === undefined) return;
  if (mark(c, 'moths/at')) c.act({ signal: 'moths/up' });
  const t = since(c, 'moths/at'), u = Math.min(long, PACE * Math.max(0, t < STOPS ? t : Math.max(STOPS, t - STANDS))), stands = t > STOPS && t < STOPS + STANDS, here = along(u), at: Vec3 = [v.x[man], v.y[man], v.z[man]];
  if (stands && mark(c, 'moths/turn')) c.act({ signal: 'moths/turn' });
  walk(c, man, stands ? at : here, PACE * 1.25, stands ? [v.x[after[0]] ?? from[0], 0, v.z[after[0]] ?? from[2]] : way.at(-1)!);
  prop.position = [at[0], at[1] + 2, at[2]];
  const there = u >= long && t > STOPS + STANDS + 3;
  let sits = there;
  for (const [k, i] of after.entries()) {
    // One after the other: he sees it, he puts his bowl down, he goes.
    if (t < 0.8 + k * 0.45) continue;
    const mine: Vec3 = [v.x[i], v.y[i], v.z[i]], ring = (k * Math.PI * 2) / PULLED + 0.3;
    const to: Vec3 = there ? [here[0] + Math.cos(ring) * 2.1, here[1], here[2] + Math.sin(ring) * 2.1] : (() => { const p = along(Math.max(0, u - 1.7 - k * 0.55)); return [p[0] + Math.sin(k * 2.4) * 0.7, p[1], p[2] + Math.cos(k * 2.4) * 0.7]; })();
    const far = flat(mine, to), blocked = alive(c).some((p) => flat(p.position, mine) < 0.9);
    if (blocked) continue;
    if (walk(c, i, to, far > 2.5 ? 2.2 : 1.45, at, anim.idle) > 1) sits = false;
  }
  if ((sits || (there && t > long / PACE + 14)) && mark(c, 'moths/down')) c.act({ signal: 'moths/down' });
}
