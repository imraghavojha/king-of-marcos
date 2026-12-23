import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { CHARGE_RADIUS, chargeAt } from '../shared/charges.ts';
import { UNITS } from '../shared/constants.ts';
import { unit as U, counter } from './state.ts';
import { explode } from './combat.ts';
import { pose } from './roles.ts';

// A man with his arm drawn back and fire in his hand is the most dangerous thing in the street,
// mostly for the men around him. Hit the pot and it bursts over their heads.

/** The blast knocks them about, the burning oil does the killing. */
const REACH = 3,
  BLAST = 60,
  BURN = 75;
const at: Vec3 = [0, 0, 0];

/** Distance along the shot to the charge in man i's hand, or -1. Only while his wind-up runs. */
export function chargeOnPath(g: Game, i: number, o: Vec3, d: Vec3, past: Float32Array | null) {
  const a = g.s.army,
    b = a.view,
    u = b.unit[i];
  if (!a.wind[i] || a.hp[i] <= 0 || (u !== U.firePot && u !== U.sapper && !(u === U.lantern && !a.deployed[i]))) return -1;
  if (!chargeAt(UNITS[u], b.phase[i], past ? past[0] : b.x[i], past ? past[1] : b.y[i], past ? past[2] : b.z[i], b.yaw[i], at)) return -1;
  const x = at[0] - o[0],
    y = at[1] - o[1],
    z = at[2] - o[2],
    t = x * d[0] + y * d[1] + z * d[2],
    room = CHARGE_RADIUS * CHARGE_RADIUS - (x * x + y * y + z * z - t * t);
  return room < 0 ? -1 : t - Math.sqrt(room);
}

/** It goes off where he holds it. */
export function burst(g: Game, i: number, by: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    u = b.unit[i],
    o: Vec3 = [0, 0, 0];
  chargeAt(UNITS[u], b.phase[i], b.x[i], b.y[i], b.z[i], b.yaw[i], o);
  a.wind[i] = 0;
  a.delay[i] = Math.max(a.delay[i], 90);
  if (u === U.lantern) {
    a.deployed[i] = 1;
    counter(s, 'lampShot');
  }
  counter(s, 'chargeShot');
  counter(s, 'chargeShot/' + UNITS[u]);
  g.events.push({ type: 'chargeShot', soldier: b.id[i], unit: UNITS[u], position: [...o], by });
  if (u === U.sapper) {
    explode(g, o, 4, 'dynamite', 145);
    return;
  }
  for (let j = 0; j < b.count; j++)
    if (
      a.hp[j] > 0 &&
      !b.engine[j] &&
      (b.x[j] - o[0]) ** 2 + (b.y[j] + 1 - o[1]) ** 2 + (b.z[j] - o[2]) ** 2 < REACH * REACH &&
      (j === i || !g.world.covered(...o, b.x[j], b.y[j] + 1, b.z[j]))
    ) {
      // Nobody stands on guard while he burns.
      if (b.pose[j]) pose(g, j, 'join');
      a.burn[j] = BURN;
      b.flags[j] |= 4;
    }
  const fires = s.fires.length;
  explode(g, o, REACH, 'firePot', BLAST);
  // It bursts in the air but the oil burns on the ground.
  for (let k = fires; k < s.fires.length; k++)
    if (s.fires[k].position === o) s.fires[k].position = [o[0], g.world.groundHeight(o[0], o[2], o[1]), o[2]];
}
