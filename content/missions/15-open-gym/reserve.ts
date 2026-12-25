import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { doing, rise } from '../10-epiphany/cast.ts';
import { many } from '../nearer.ts';
import { areas } from './places.ts';

// Three and four players. The same men as before, but the lawn no longer stands and watches while two of them hold the door against four guns:
// whoever hears the fight comes, one group at once and the other from the second side a little later. With one or two nothing here runs.
type C = MissionContext;
type Side = 'west' | 'east';
const WATCH = 'hall/watch';

const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const up = (p: PlayerState) => p.health > 0;

/** Who stands outside (blanco.ts, population), and where. */
const LAWN: Record<string, Vec3> = { door: areas.portal.center as Vec3, colours: areas.fire.center as Vec3, readmen: areas.slope.center as Vec3 };
/** With three and four they do not wait at the fire, 26 m out, where they were shot on the way, but in the corner between the portal and the
 *  east wing, eleven metres from the door and out of sight of it. */
export const CORNER: Vec3[] = [[-1320.5, 23.35, 217.5], [-1319.5, 23.35, 218.5], [-1319, 23.4, 217], [-1318, 23.45, 218.6], [-1317.6, 23.5, 219.8], [-1317, 23.5, 218]];
/** The men of a group stand somewhere else from now on. Only if nobody can see it, here or there. */
export function stand(c: C, group: string, at: readonly Vec3[], yaw?: number): boolean {
  const g = host(c), v = g.s.army.view, list = men(c, group, false), clear = (x: number, y: number, z: number) => g.s.time < 3 || hidden(g, x, y, z);
  if (!list.length || !list.every((i) => clear(v.x[i], v.y[i], v.z[i])) || !at.every((p) => clear(...p))) return false;
  list.forEach((i, k) => {
    const [x, y, z] = at[k % at.length];
    [v.x[i], v.z[i]] = [x, z];
    v.y[i] = g.world.groundHeight(x, z, y + 0.6);
    if (yaw !== undefined) v.yaw[i] = yaw;
    for (const q of g.s.acts.squads) if (i >= q.first && i < q.first + q.count) q.posts.splice((i - q.first) * 3, 3, x, v.y[i], z);
  });
  return true;
}
/** Seconds after the first of them has drawn: the next group, and the last one from the other side. */
const FIRST = 1.5, SECOND = 9;
/** Whoever comes up to them on foot, metres. Riders are past before anybody has put his cup down. */
const PASSES = 20;

const spot = (c: C, k: string) => (k === 'colours' && c.counters['lawn/corner'] !== undefined ? CORNER[0] : LAWN[k]);
const men = (c: C, group: string, awake: boolean) => { const a = host(c).s.army, k = a.groups.indexOf(group), v = a.view, out: number[] = []; if (k > 0) for (let i = 0; i < v.count; i++) if (a.group[i] === k && a.hp[i] > 0 && !v.pose[i] === awake) out.push(i); return out; };
/** Long before anybody comes up here. In every act, until it has worked. */
export function corner(c: C) {
  if (many(c) && c.id !== 'ridge' && c.id !== 'last' && c.tick % 10 === 1 && c.counters['lawn/corner'] === undefined && c.counters['lawn/call'] === undefined && stand(c, 'colours', CORNER, 0.6)) mark(c, 'lawn/corner');
}
export function lawn(c: C, inside: (p: PlayerState) => boolean) {
  if (!many(c)) return;
  const names = Object.keys(LAWN), n = c.counters, out = c.players.filter((p) => up(p) && !inside(p));
  if (n['lawn/call'] === undefined) { if (names.some((k) => men(c, k, true).length)) mark(c, 'lawn/call'); else return; }
  if (!out.length) return;
  const far = (k: string) => Math.min(...out.map((p) => flat(p.position, spot(c, k))));
  const at = names.filter((k) => men(c, k, false).length).sort((a, b) => far(a) - far(b));
  const t = since(c, 'lawn/call');
  for (const k of at) if (out.some((p) => p.vehicle === null && flat(p.position, spot(c, k)) < PASSES)) call(c, k);
  if (at[0] && t > FIRST && mark(c, 'lawn/first')) call(c, at[0]);
  else if (at[0] && t > SECOND && mark(c, 'lawn/second')) call(c, at[0]);
}
const call = (c: C, group: string) => c.act({ group, pose: 'join' });

type March = (c: C, i: number, to: Vec3, pace: number) => boolean;
/** Round the landing of the third floor, five to eight metres from the stair and out of sight of it, one on each side. */
export const LANDING: Record<Side, { at: Vec3; spots: Vec3[] }> = {
  west: { at: [-1339.8, 26.53, 223.9], spots: [[-1345.5, 26.53, 224.5], [-1331.5, 26.53, 223.5], [-1340.5, 26.53, 218]] },
  east: { at: [-1274.3, 26.53, 268.2], spots: [[-1278.5, 26.53, 270.5], [-1266.5, 26.53, 266.5], [-1282.5, 26.53, 266.5]] },
};
/**
 * Those of the watch who would only stand behind the others at the head of the stair, where one man at a time sees anybody: they wait on
 * the floor below, beside the stair that is loud, and come from three sides at once when somebody stands on the landing.
 * True while they have that to do. `free`: who has no other job, the archers left out.
 */
export function landing(c: C, i: number, free: number[], side: Side | null, march: March): boolean {
  if (!many(c) || !side) return false;
  const k = free.indexOf(i), { at, spots } = LANDING[side];
  if (k < 0 || k >= spots.length) return false;
  if (c.players.some((p) => up(p) && Math.abs(p.position[1] - at[1]) < 0.9 && flat(p.position, at) < 4)) mark(c, 'landing/' + side);
  const t = since(c, 'landing/' + side), v = host(c).s.army.view;
  // Not from another floor: whoever is still on his way there goes on to where he has to be.
  if (t >= 0 && Math.abs(v.y[i] - at[1]) < 0.6) { rise(c, WATCH, i); return true; }
  if (march(c, i, spots[k], 3.7)) doing(c, i, 'salute', at);
  return true;
}
