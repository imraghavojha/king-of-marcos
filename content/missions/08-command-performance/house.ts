import type { MissionContext } from '../../../src/sim/mission.ts';
import { show, type Gestured } from '../../../src/sim/gesture.ts';
import { turnTo } from '../../../src/sim/lure.ts';
import { poses } from '../../../src/sim/roles.ts';
import { host } from '../06-home-court/host.ts';
import { TURN, across, stagePoint } from './machines.ts';

// The first two rows: they came to laugh at us. One eats, one drinks, one is on his feet and tells the actors how it is done, and
// whoever sits beside a friend leans over to him every few seconds. For the simulation all of them go on sitting there as `spectate`,
// so they hear, count and run as before. But where a man stands and looks is real: he is in somebody's way and in a line of aim. So
// a game with them is not the same game tick for tick, and two games are no proof of anything they do.

type C = MissionContext;
const WATCHES = poses.indexOf('spectate');
/** Numbers of CrowdPose in characters/army/index.ts. 0: as the simulation has him, he watches or cheers sitting. */
const SITS = 1, EATS = 2, CHEERS = 9, DRINKS = 46, SCOLDS = 56, SHRUGS = 57;
export const stands = (does: number) => does > EATS;
/** What there is to do, dealt out anew every so often. Never more than four on their feet, or the rows behind see nothing. */
const PARTS = [SCOLDS, 0, SITS, EATS, 0, SITS, DRINKS, SITS, 0, EATS, SITS, 0, CHEERS, SITS, EATS, 0, SITS, 0, SHRUGS, SITS, 0, EATS, SITS, 0];
const DEALT = 26, MEN = 24, UP = 4;
/** In front of his chair and not in it. */
const STEP = 0.42;

/** Whatever changes between sitting and standing does so in one picture. So nobody may be looking: 4 m behind each of us is the lens. */
export function watched(c: C, x: number, z: number) {
  return host(c).s.players.some((p) => {
    const dx = x - p.position[0] - 4 * Math.sin(p.yaw), dz = z - p.position[2] - 4 * Math.cos(p.yaw), far = Math.hypot(dx, dz);
    return far < 3 || (far < 60 && (-dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)) / far > 0.42);
  });
}
/** Two and two they lean over to each other, one a little after the other. -1 to 1, towards higher u. */
export function leans(k: number, t: number) {
  const pair = k >> 1, second = k & 1, every = 9 + (pair * 5) % 7, now = (t + pair * 3.7) % every - 0.7 * second;
  return now > 0 && now < 2.6 + 0.4 * (pair % 3) - 0.8 * second ? (second ? -1 : 1) : 0;
}

/** Every tick, until they leave. */
export function firstRows(c: C) {
  const g = host(c), a = g.s.army, v = a.view as Gestured, t = c.tick / 30, rows = [0, 1, 2, 3].map((n) => a.groups.indexOf('seats' + n));
  const men: [k: number, i: number][] = [];
  let up = 0;
  for (let i = 0; i < v.count; i++) {
    if (!rows.includes(a.group[i])) continue;
    const does = v.gesture?.[i] ?? 0;
    // Startled, hurt or on his way out: whatever he had in his hand, he has put it down.
    if (!(a.hp[i] > 0) || a.view.pose[i] !== WATCHES || a.startle[i] || a.flinch[i]) { if (does) show(g, i, 0); continue; }
    const [u, w] = across(v.x[i], v.z[i]), row = Math.round(w + (stands(does) ? STEP : 0) - 8.35), k = row * 12 + Math.round(u / 1.02 + 5.5);
    if (row > 1 || k < 0 || k >= MEN) continue;
    if (stands(does)) up++;
    men.push([k, i]);
  }
  for (const [k, i] of men) {
    const does = v.gesture?.[i] ?? 0, wants = PARTS[(k * 7 + 5 * Math.floor(t / DEALT)) % MEN];
    if (wants !== does && (c.tick + k) % 6 === 0 && (!stands(wants) || stands(does) || up < UP) && !watched(c, v.x[i], v.z[i])) {
      if (stands(wants) !== stands(does)) up += stands(wants) ? 1 : -1;
      show(g, i, wants);
    }
    const to = stagePoint((k % 12 - 5.5) * 1.02, 8.35 + (k >= 12 ? 1 : 0) - (stands(v.gesture?.[i] ?? 0) ? STEP : 0));
    const dx = to[0] - v.x[i], dz = to[2] - v.z[i], share = Math.min(1, 0.05 / Math.max(0.001, Math.hypot(dx, dz)));
    v.x[i] += dx * share; v.z[i] += dz * share;
    // On his feet he talks to the stage. Sitting he has a friend on one side.
    turnTo(g, i, TURN - (stands(does) ? 0.12 : 0.62) * leans(k, t), 0.13);
  }
}
