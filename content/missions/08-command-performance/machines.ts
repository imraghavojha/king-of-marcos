import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { host, since } from '../06-home-court/host.ts';
import { areas } from './places.ts';

/** The stage has its own directions: u runs across it, v runs from the back wall (negative) to the seats. */
const TURN = 0.145;
export const [X, STAGE, Z] = areas.lectern.center;
export const stagePoint = (u: number, v: number, up = 0): Vec3 => [X + u * Math.cos(TURN) + v * Math.sin(TURN), STAGE + up, Z - u * Math.sin(TURN) + v * Math.cos(TURN)];
export const across = (x: number, z: number): [u: number, v: number] => [(x - X) * Math.cos(TURN) - (z - Z) * Math.sin(TURN), (x - X) * Math.sin(TURN) + (z - Z) * Math.cos(TURN)];

/** Everyone upright on the stage, players as well, with a way to hurt them. */
function onStage(c: MissionContext, visit: (x: number, z: number, hit: (men: number, party: number, push: Vec3) => void) => void) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.boss[i] && Math.abs(v.y[i] - STAGE) < 1.4) visit(v.x[i], v.z[i], (men, _, push) => wound(g, i, men, push, 'crush'));
  for (const p of g.s.players) if (p.health > 0 && Math.abs(p.position[1] - STAGE) < 1.4) visit(p.position[0], p.position[2], (_, party, push) => {
    if (party) hurt(g, p, party, [p.position[0] - push[0], STAGE + 1, p.position[2] - push[2]]);
    p.velocity[0] += push[0]; p.velocity[2] += push[2];
  });
}

/**
 * The painted bridge hangs from the grid in the left wing. Let go and it swings across the back of the stage and up into
 * the other wing. It is only low enough to hit anyone in the middle third.
 */
export const SWING = { seconds: 1.7, reach: 5.6, lane: -2.4, low: 2.3, reset: 6 };
export const swingAt = (t: number) => -SWING.reach * Math.cos((Math.PI * Math.min(Math.max(t, 0), SWING.seconds)) / SWING.seconds);
export const swingHeight = (u: number) => 0.35 + 3 * (u / SWING.reach) ** 2;
/** Returns true on the tick it goes through the point `aim`, for whoever is riding there. */
export function swing(c: MissionContext, aim?: number): boolean {
  const t = since(c, 'rig/swing');
  if (t < 0 || t > SWING.seconds + SWING.reset) return false;
  if (t > SWING.seconds) return false;
  const u = swingAt(t), last = swingAt(t - 1 / 30);
  if (Math.abs(u) > SWING.low) return false;
  onStage(c, (x, z, hit) => { const [a, b] = across(x, z); if (a > last - 0.45 && a <= u + 0.45 && Math.abs(b - SWING.lane) < 1.25) { const to = stagePoint(6, 0); hit(170, 14, [(to[0] - X) * 0.9, 2.5, (to[2] - Z) * 0.9]); } });
  return aim !== undefined && aim > last - 0.5 && aim <= u + 0.5;
}

/** The turntable run up to full speed. It throws whoever is standing on it. */
export const SPIN = { seconds: 5, radius: 2.55, reset: 5 };
export function spin(c: MissionContext) {
  const t = since(c, 'rig/deck');
  if (t < 0.5 || t > SPIN.seconds || c.tick % 9) return;
  onStage(c, (x, z, hit) => { const dx = x - X, dz = z - Z, d = Math.hypot(dx, dz); if (d < SPIN.radius) hit(62, 5, [(dx / (d || 1)) * 7, 2, (dz / (d || 1)) * 7]); });
}

/** A stage weight on its way down. `call` hangs it over the light, and it lands after `warning` seconds. */
export function call(c: MissionContext) {
  const m = c.counters, at: Vec3 = [m['spot/x'], STAGE + 0.05, m['spot/z']];
  m['weight/call'] = c.tick; m['weight/x'] = at[0]; m['weight/z'] = at[2];
  c.act({ moveProp: 'weight', at });
  c.act({ setProp: 'weight', active: true });
  c.act({ signal: 'weight/call' });
}
export function land(c: MissionContext, warning: number, blast: number, men: number, party: number): [x: number, z: number] | undefined {
  const m = c.counters, t = since(c, 'weight/call');
  if (t < 0 || t < warning) return;
  delete m['weight/call'];
  m['weight/rest'] = c.tick;
  const x = m['weight/x'], z = m['weight/z'];
  c.act({ setProp: 'weight', active: false });
  c.act({ signal: 'weight/land' });
  onStage(c, (a, b, hit) => { if (Math.hypot(a - x, b - z) < blast) hit(men, party, [0, 0, 0]); });
  return [x, z];
}

/** Moves the follow spot toward a point and returns how far off it still is. */
export function follow(c: MissionContext, to: { x: number; z: number }, speed: number): number {
  const m = c.counters;
  if (m['spot/x'] === undefined) { m['spot/x'] = areas.wingL.center[0]; m['spot/z'] = areas.wingL.center[2]; }
  const dx = to.x - m['spot/x'], dz = to.z - m['spot/z'], d = Math.hypot(dx, dz), step = Math.min(d, speed / 30);
  if (d > 0.01) { m['spot/x'] += (dx / d) * step; m['spot/z'] += (dz / d) * step; }
  c.act({ moveProp: 'spot', at: [m['spot/x'], STAGE + 0.05, m['spot/z']] });
  if (!c.prop('spot')?.active) c.act({ setProp: 'spot', active: true });
  return d;
}
/** The player on stage that the light already favours. */
export function lit(c: MissionContext) {
  const m = c.counters;
  let who: { x: number; z: number } | undefined, best = Infinity;
  for (const p of c.players) {
    const [x, y, z] = p.position, d = Math.hypot(x - (m['spot/x'] ?? X), z - (m['spot/z'] ?? Z));
    if (p.health > 0 && y > STAGE - 0.7 && y < STAGE + 2 && Math.hypot(x - X, z - Z) < 9 && d < best) { best = d; who = { x, z }; }
  }
  return who;
}
/** Where the light wanders with nobody to follow. */
export const wander = (c: MissionContext) => ({ x: X + Math.sin(c.tick / 43) * 4.5, z: Z + Math.cos(c.tick / 60) * 2 });
