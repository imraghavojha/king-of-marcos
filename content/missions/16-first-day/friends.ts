import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { wound } from '../../../src/sim/combat.ts';
import type { Campaign } from '../campaign.ts';
import { host, mark } from '../06-home-court/host.ts';
import { climbing } from './ladders.ts';

/** Everybody earlier missions set free, and where each of them stands. The stage draws them, this lets them hit something. */
export interface Friend { id: string; role: string; from?: keyof NonNullable<Campaign['freed']>; at: Vec3; bow?: boolean }
export const FRIENDS: Friend[] = [
  { id: 'cook', role: 'cook', from: 'kitchen', at: [-347.4, -3.7, 45.4] },
  { id: 'groundsman', role: 'mechanic', from: 'stadium', at: [-341.2, -3.7, 48.2] },
  { id: 'guard', role: 'prisoner', from: 'court', at: [-321.4, -6.9, 39.4] },
  { id: 'forward', role: 'neighbour', from: 'court', at: [-318.9, -6, 50.4] },
  { id: 'swimmer', role: 'neighbour', from: 'river', at: [-320.4, -6.8, 34.6] },
  { id: 'player1', role: 'owner', from: 'theatre', at: [-318.7, -5.7, 48.7], bow: true },
  { id: 'player2', role: 'student', from: 'theatre', at: [-320.2, -6.2, 56.8], bow: true },
  { id: 'binder', role: 'roommate', from: 'binder', at: [-322.8, -6.8, 36.6], bow: true },
];
/** They come up behind the players, four times. */
export const STEPS: Vec3[] = [[0, 0, 0], [31, -2, -8], [78, -3.4, -14], [122, -3.4, -23]];
export const here = (f: Friend, freed: Campaign['freed']) => !f.from || freed?.[f.from] !== false;
export function stands(f: Friend, step: number): Vec3 {
  const [x, y, z] = STEPS[step], wide = step ? 1.35 : 1;
  return [f.at[0] + x, f.at[1] + y, 43 + (f.at[2] - 43) * wide + z];
}

export function friends(c: MissionContext, freed: Campaign['freed']) {
  const g = host(c), { counters } = c, a = g.s.army, v = a.view;
  // As far as the first player who is still on his feet, once there is a way out.
  if (counters.open !== undefined && c.tick % 15 === 0) {
    const x = Math.max(...c.players.filter((p) => p.health > 0).map((p) => p.position[0]), -400);
    const step = x > -196 ? 3 : x > -244 ? 2 : x > -300 ? 1 : 0;
    if (step > (counters.friends ?? 0)) {
      counters.friends = step;
      if (mark(c, 'friends/' + step)) c.act({ signal: 'friends/' + step });
    }
  }
  if (c.tick % 24 || counters.lamps === undefined) return;
  if (c.near('yard', 14)) counters.helped = c.tick;
  // The breath in the middle is for them as well.
  if (counters.seen !== undefined && c.tick - counters.seen < 5.2 * 30) return;
  const k = (counters.shooter = ((counters.shooter ?? -1) + 1) % FRIENDS.length), f = FRIENDS[k];
  if (!here(f, freed)) return;
  const [x, y, z] = stands(f, counters.friends ?? 0), eye = g.world.groundHeight(x, z, y + 1.5) + 1.5;
  let best = -1, near = 46 * 46;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.pose[i] || v.engine[i] || (a.passive[i] && !climbing(c, v.id[i])) || a.boss[i]) continue;
    // Whoever is at one of you is yours. They hold the places where you are not.
    if (k % 4 && c.near([v.x[i], v.y[i], v.z[i]], 13)) continue;
    // And whoever is on his way to one of you gets there: `fray.ts` says who.
    if (counters.open === undefined && c.tick - (counters['fray/' + v.id[i]] ?? -99) < 30) continue;
    const d = (v.x[i] - x) ** 2 + (v.z[i] - z) ** 2;
    if (d < near && !g.world.covered(x, eye, z, v.x[i], v.y[i] + 1.2, v.z[i])) [best, near] = [i, d];
  }
  if (best < 0) return;
  c.act({ signal: 'friend/' + f.id });
  // They are a cook and a swimmer. In the dark they hit nobody out in the field, and before the wall is decided that is where most of them are:
  // eight good shots emptied it before anybody arrived. At their own piece of wall every second shot is a good one.
  // Fifteen seconds without one of you, and it begins to give.
  const luck = g.random() % 6;
  if (luck > (c.tick - (counters.helped ?? counters.lamps) < 15 * 30 || counters.open !== undefined ? 2 : 0) || (counters.open === undefined && near > 17 * 17)) return;
  const d = Math.sqrt(near) || 1;
  wound(g, best, f.bow ? 70 : 52, [((v.x[best] - x) / d) * 3, 1, ((v.z[best] - z) / d) * 3], 'bullet');
}
