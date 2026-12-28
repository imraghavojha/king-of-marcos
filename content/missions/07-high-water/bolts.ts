import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { launch } from '../../../src/sim/combat.ts';
import { callShot } from '../../../src/sim/second.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { keep } from './lake.ts';

/**
 * The two with crossbows among those who hold the timber bridge. Left to themselves they hit whoever stood still, from fifty metres, in the
 * dark, and the same one again as soon as he was on his feet. In between they tried to climb over the rail. So they shoot as somebody shoots
 * whom one can see and beat: down behind the rail to wind, up, a second and a half in which he can be seen to aim, and down again. Only at
 * whoever is near enough to shoot back, and at each of them in turn.
 */
type C = MissionContext;
const crossbowman = UNITS.indexOf('crossbowman');
/** Metres. The slip where people are landed is further from both of them than this. */
export const REACH = 30;
/** Seconds behind the rail: after one that was meant to hit, and after the others. */
export const WINDS = [5.5, 3.5];
/** Seconds he stands and aims. Whoever moves or shoots back has that long. */
export const AIMS = 1.5;
/** Seconds in which nobody aims at whoever has just been hit, and at whoever has just been helped up. */
const SPARED = 5, RISEN = 8;
/** As the crossbows of the army. */
const HURTS = 34, SPEED = 47, FALLS = 9.81;
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const near = (p: PlayerState, at: Vec3) => p.health > 0 && !p.under && flat(p.position, at) < REACH;
const recent = (c: C, key: string, seconds: number) => { const t = since(c, key); return t >= 0 && t < seconds; };

/** Every tick: who has just got up again. */
export function risen(c: C) {
  const m = c.counters;
  for (const p of host(c).s.players) {
    if (p.health <= 0) mark(c, 'bolts/down/' + p.id);
    else if (m['bolts/down/' + p.id] !== undefined) { delete m['bolts/down/' + p.id]; m['bolts/up/' + p.id] = c.tick; }
  }
}
/** True for the two with crossbows: then nobody else moves him. */
export function shoots(c: C, i: number) {
  const g = host(c), a = g.s.army, v = a.view, m = c.counters, id = v.id[i], aims = 'bolts/aims/' + id, ready = 'bolts/ready/' + id;
  if (v.unit[i] !== crossbowman) return false;
  keep(c, i);
  const at: Vec3 = [v.x[i], v.y[i], v.z[i]], all = g.s.players.filter((p) => near(p, at));
  const is = (anim: (typeof ANIMS)[number], phase?: number) => { const now = ANIMS.indexOf(anim); if (v.anim[i] !== now) { v.anim[i] = now; v.phase[i] = 0; } v.phase[i] = phase ?? (v.phase[i] + 0.012) % 1; };
  const look = (p?: PlayerState) => { if (p) v.yaw[i] = Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]); };
  // The second one a little later than the first.
  m[ready] ??= c.tick + 30 + 50 * (id % 2);
  if (m[aims] === undefined) {
    look(all[0] ?? [...g.s.players].filter((p) => p.health > 0).sort((p, q) => flat(p.position, at) - flat(q.position, at))[0]);
    if (c.tick < m[ready]) { is(c.tick > m[ready] - 24 ? 'reload' : 'kneel'); return true; }
    // Too far away: he only looks out for them.
    if (!all.length) { is('spot'); return true; }
    m[aims] = c.tick;
    // In turn, whoever of them it is: with four of them nobody is the one they always shoot at.
    m['bolts/n'] = (m['bolts/n'] ?? 0) + 1;
    const whom = all[m['bolts/n'] % all.length];
    m['bolts/whom/' + id] = whom.id;
    callShot(g, i, whom, Math.round(AIMS * 30));
  }
  const p = g.s.players.find((o) => o.id === m['bolts/whom/' + id]), t = since(c, aims) / AIMS;
  if (!p || !near(p, at)) { delete m[aims]; m[ready] = c.tick + 20; return true; }
  look(p); is('shoot', Math.min(0.99, t));
  if (t < 1) return true;
  // His first one says where he is. After that every second one is meant, unless whoever it is for has enough already.
  const k = (m['bolts/of/' + id] = (m['bolts/of/' + id] ?? 0) + 1), wide = k % 2 === 1 || p.health < 45 || recent(c, 'bolts/hit/' + p.id, SPARED) || recent(c, 'bolts/up/' + p.id, RISEN);
  const from: Vec3 = [at[0], at[1] + 1.42, at[2]], boat = g.s.vehicles.find((o) => o.id === (p.vehicle ?? p.deck)), way = boat ? boat.velocity : p.velocity, d = flat(p.position, from) || 1, s = d / SPEED;
  const dx = (p.position[0] - from[0]) / d, dz = (p.position[2] - from[2]) / d, by = wide ? 1.2 : 0;
  // Half the lead somebody on foot needs, all of it for a boat: whoever turns is missed.
  const lead = boat ? s : s / 2, to: Vec3 = [p.position[0] + way[0] * lead - dz * by, p.position[1] + (wide ? -0.1 : p.stance === 'crouch' ? 0.75 : 1.15), p.position[2] + way[2] * lead + dx * by];
  launch(g, 'bolt', from, [(to[0] - from[0]) / s, (to[1] - from[1]) / s + 0.5 * FALLS * s, (to[2] - from[2]) / s], true, HURTS, FALLS, undefined, 0, 210, id);
  if (!wide) m['bolts/hit/' + p.id] = c.tick;
  delete m[aims];
  m[ready] = c.tick + 30 * WINDS[wide ? 1 : 0];
  return true;
}
