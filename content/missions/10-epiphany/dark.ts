import type { MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bang, cast, doing, one, rise, seek, tell, tread } from './cast.ts';
import { flat, slots } from './trial.ts';

// Three pulls at the cord, and each of them lights the whole street for a second. In the first one a single man stands at its far end
// and turns his head. In the second one there are twelve, half way. In the third one they are within reach, and then the light stays on.
// They walk only in the dark: whatever is lit stands still. Shooting them is no way out, somebody always steps into the gap. Holding on to the
// cord is one: while he pulls for the third time nobody lifts a hand, they only come nearer.
type C = MissionContext;
/** All of them are one group. The first is the one at the far end. */
const DARK = 'dark', ALL = 12;
/** So many of them are always out there, and no more than so many in one evening. For so many players. */
const keep = (crew: number) => 4 + 2 * crew, most = (crew: number) => 16 + 4 * crew;
const WHO: UnitId[] = ['penitent', 'penitent', 'spearman', 'levy', 'penitent', 'manAtArms', 'penitent', 'levy', 'penitent', 'spearman', 'levy', 'penitent'];
/** Where he stands from the moment the thing leaves the stage: at the east end of the street, thirty metres off. */
export const FAR_END: Vec3 = [-142.4, -26.4, 676.4];
/** Out of the side streets, from behind the stalls, round the west end of the row. All on this side of the low wall round the square: the way round that is too long for one pull. */
const FROM: Vec3[] = [[-138, -26.6, 676], [-203, -24.6, 670], [-135, -26.7, 684], [-189, -24.6, 673], [-150, -26.4, 690], [-184, -24.9, 677], [-146, -26.3, 690], [-206, -24.6, 684], [-157, -26, 680], [-183, -24.9, 684], [-166, -25.5, 686]];
/** Behind the west corner of the row: out of sight from the cord whichever way somebody looks, and 24 metres to walk. */
const SHELTER: Vec3[] = [[-190, -24.3, 664], [-188, -24.3, 662], [-190, -24.3, 662], [-190, -24.3, 661], [-137, -26.7, 690], [-205, -24.6, 678]];
const AMMO: Vec3[] = [[-172.6, -25.3, 667.4], [-167.9, -25.6, 668.9], [-168.6, -25.3, 663.2], [-172.8, -25.3, 668.6]];
/** Seconds of light after a pull that does not catch. */
export const FLASH = 1.3;
/** Where it stands when somebody pulls. */
const FRONT: Vec3 = [-170.4, -25.4, 668.6];
/** Metres from the engine: half way, and within reach. */
const HALF = 16, REACH = 2.7;
/** So far from the engine nobody of them runs after anybody. */
const AFAR = 32;
/** Each of them has a place in a half circle round the front door. The row leans, and so does the circle. */
const place = (at: Vec3, k: number, r: number): Vec3 => { const a = 0.1 + k * 0.235; return [at[0] + Math.cos(a) * r, at[1], at[2] + Math.sin(a) * r]; };
const up = (c: C) => c.players.filter((p) => p.health > 0);
const men = (c: C) => { const a = host(c).s.army; return slots(c, DARK).filter((i) => a.hp[i] > 0); };
const at = (c: C, i: number): Vec3 => { const v = host(c).s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
/** Metres between the middles of two of them: as wide as they are (src/sim/authority.ts), and a hand. */
const ROOM = 0.6;
/** Is somebody closer to that place than that? Whoever is too close already may go away from him. */
function elbows(g: ReturnType<typeof host>, i: number, x: number, z: number, room: number) {
  const a = g.s.army, v = a.view;
  for (let j = 0; j < v.count; j++) {
    if (j === i || !(a.hp[j] > 0) || Math.abs(v.x[j] - x) > room || Math.abs(v.z[j] - z) > room || Math.abs(v.y[j] - v.y[i]) > 1.4) continue;
    const d = Math.hypot(v.x[j] - x, v.z[j] - z);
    if (d < room && d < Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i])) return true;
  }
  return false;
}
/** Check the ground on which he will actually stand. A wall at the
 * written point used to push him two metres onto the street in view. */
function entrance(c: C, [x, y, z]: Vec3, distance: number) {
  const g = host(c), a = g.s.army, v = a.view;
  if (c.players.some(p => flat(p.position, [x, y, z]) <= distance)) return false;
  const floor = g.world.groundHeight(x, z, y + 0.4);
  if (Math.abs(floor - y) > 0.6 || g.world.blocked(x, floor, z, 0.3, 1.8) || !hidden(g, x, floor, z)) return false;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && Math.abs(v.y[i] - floor) < 1.2 && Math.hypot(v.x[i] - x, v.z[i] - z) < 0.6) return false;
  return true;
}
function comes(c: C, n: number, from: Vec3) {
  const a = host(c).s.army, taken = men(c).map((i) => c.counters['dark/k' + a.view.id[i]]), free = WHO.map((_, k) => k).filter((k) => !taken.includes(k));
  c.act(one(DARK, WHO[n % ALL], from));
  // The place that is nearest to where he comes from, so that nobody crosses the street in front of the others.
  const k = free.sort((p, q) => flat(place(FRONT, p, HALF), from) - flat(place(FRONT, q, HALF), from))[0];
  for (const i of cast(c, DARK)) if (a.calm[i] !== 1 || a.steady[i] < 4e9) { a.steady[i] = 4e9; a.calm[i] = 1; c.counters['dark/k' + a.view.id[i]] = k; }
}
/** He is there before anybody looks out of that door. */
export function first(c: C) {
  // Whoever has kept the stairs has little left. It lies beside the front door, on both sides of it, so that nobody has to look for it at the other end of the town.
  if (mark(c, 'dark/ammo')) AMMO.slice(0, 2 + Math.ceil(c.players.length / 2)).forEach((spot) => c.act({ reward: 'ammo', at: spot }));
  if (c.counters['dark/first'] !== undefined || c.tick % 10) return;
  const from = [FAR_END, ...FROM].find(p => entrance(c, p, 24));
  if (from && mark(c, 'dark/first')) comes(c, 0, from);
}
/** `n` pulls so far, the last of them `t` seconds ago. `engine`: where they are going. */
export function dark(c: C, engine: Vec3, n: number, t: number) {
  const { counters } = c, g = host(c), a = g.s.army;
  first(c);
  const lit = n > 0 && (t < FLASH || n > 2);
  // Whatever they do, it is not done while there is light. Those who are up and fighting are the engine's, and it holds them too.
  if (lit) {
    if (mark(c, 'dark/lit' + n)) {
      const all = men(c), eyes = n === 1 && all.length ? at(c, all[0]) : null;
      // The one time somebody could miss him.
      if (eyes) { c.act({ gaze: { at: [eyes[0], eyes[1] + 1.5, eyes[2]], pull: 0.6 } }); mark(c, 'dark/gaze'); }
      if (n > 1 && all.length) c.act({ signal: 'march/halt' });
    }
    // He has heard a bang and does not know yet what it was. Now he does.
    if (n === 1) for (const i of cast(c, DARK)) if (t > 0.35) doing(c, i, 'stand', engine);
    return;
  }
  if (counters['dark/gaze'] !== undefined && t > 2.4 && mark(c, 'dark/free')) c.act({ gaze: null });
  if (!n) return;
  // One after another, from wherever nobody looks.
  const sent = counters['dark/sent'] ?? 1, crew = c.players.length;
  // Shooting them is no way out: for as long as it is dark somebody steps into the place of whoever falls. Only the light ends it.
  const more = sent < ALL ? 4 : sent < most(crew) && men(c).length < keep(crew) ? Math.round(90 / crew) : 0;
  if (more && c.tick % more === 0) {
    const round = FROM.map((_, k) => FROM[(k + sent * 3) % FROM.length]);
    // Whoever takes somebody's place comes from close by.
    if (sent >= ALL) round.sort((p, q) => flat(p, engine) - flat(q, engine));
    // Looking straight down the street exposes every usual entrance.
    // Queue a little farther round the same two corners, one at a time.
    const available = (p: Vec3) => entrance(c, p, 13) && men(c).every((i) => flat(at(c, i), p) > 1);
    const from = round.find(available) ?? SHELTER.find(available);
    if (from) { counters['dark/sent'] = sent + 1; comes(c, sent, from); }
  }
  // Somebody shoots. Now they know who it is, and the next ones come running.
  if (c.tick - (counters['dark/shot'] ?? -99) > 8 && bang(c, engine, 40)) { counters['dark/shot'] = c.tick; counters['dark/shots'] = (counters['dark/shots'] ?? 0) + 1; }
  const loud = counters['dark/shots'] !== undefined && c.tick - counters['dark/shot'] < 240;
  // Nobody has to pull a second time for them to come. It only shows them. Then they come all at once.
  const close = n > 1 || since(c, 'dark/lit1') > 17, fights = men(c).filter((i) => !a.view.pose[i]).length;
  // The third time he pulls, and only for as long as he does: nobody lifts a hand, and all of them come up to him. Whoever holds on has the light.
  // Whoever lets go has them round him in the dark.
  const work = n > 1 ? c.work('pull' + n) : 0;
  if (work > (counters['dark/work'] ?? 0)) counters['dark/pulls'] = c.tick;
  counters['dark/work'] = work;
  const pulls = c.tick - (counters['dark/pulls'] ?? -99) < 8;
  const front = !close ? (loud ? 1 + crew : 0) : sent > ALL ? 1 + crew : 4 + 2 * crew;
  // It is the light they have come for. Whoever has run after somebody out of the street turns round, and stands at the cord when he comes back.
  if (c.tick % 10 === 0) for (const i of men(c)) if (!a.view.pose[i] && !a.stun[i] && !a.wind[i] && flat(at(c, i), engine) > AFAR && up(c).every((p) => flat(p.position, at(c, i)) > 3 || flat(p.position, engine) > AFAR + 12)) {
    pose(g, i, 'patrol');
    [a.steady[i], a.calm[i], a.rage[i]] = [4e9, 1, 0];
  }
  // The nearest of them want whoever has his hands on the cord, or runs away from it, and the others stop round the engine and wait for their turn.
  const beside = (i: number) => up(c).filter((p) => flat(p.position, engine) < 34 && Math.abs(p.position[1] - a.view.y[i]) < 2).sort((p, q) => flat(p.position, at(c, i)) - flat(q.position, at(c, i)))[0];
  const calm = cast(c, DARK).filter((i) => !a.stun[i] && !a.vy[i]), far = new Map(calm.map((i) => { const p = beside(i); return [i, p ? flat(p.position, at(c, i)) : 99]; }));
  calm.sort((i, j) => far.get(i)! - far.get(j)!).forEach((i, n) => {
    const k = counters['dark/k' + a.view.id[i]] ?? 0, d = far.get(i)!, wants = !pulls && n < front - fights && d < 30;
    // Whoever has come this far does not lie down at the first bang. For five seconds.
    if (d < (pulls ? 0.7 : wants ? (loud ? 14 : 5) : 1.5)) { rise(c, DARK, i); a.rage[i] = 150; return; }
    const to = wants ? beside(i)!.position : place(engine, k, pulls ? REACH - 0.5 + (k % 3) * 0.7 : close ? REACH + (k % 3) * 0.8 : HALF + (k % 3) * 1.6);
    const v = a.view, pace = pulls ? 3.8 : wants ? 2.4 : close ? 1.8 : 2.5, [x, y, z] = at(c, i);
    if (seek(c, 'dark/' + v.id[i], i, to, pace)) doing(c, i, 'stand', engine);
    else if (elbows(g, i, v.x[i], v.z[i], ROOM)) {
      // Not into somebody: whoever is pushed out of somebody else goes on moving when the light comes. He goes round him, or waits.
      const dx = v.x[i] - x, dz = v.z[i] - z, d = Math.hypot(dx, dz);
      // placed: back to where he stood before this step, and then the step is taken by tread().
      [v.x[i], v.y[i], v.z[i]] = [x, y, z];
      if (d > 0.001 && !tread(g, i, dx / d, dz / d, d, (X, Z) => elbows(g, i, X, Z, ROOM))) doing(c, i, 'stand', engine);
    }
  });
}
/** The light has stayed on. They stand in it, all of them at once, and see it, and see each other. Then they go. */
export function dazzled(c: C, star: Vec3) {
  const a = host(c).s.army, v = a.view, t = c.elapsed, g = host(c);
  men(c).forEach((i, n) => {
    // Those who were fighting are the last to look up.
    if (!v.pose[i] && t > 0.8 + n * 0.1) { pose(g, i, 'patrol'); a.steady[i] = 4e9; a.calm[i] = 1; }
    if (!v.pose[i] || a.stun[i] || a.vy[i]) return;
    const away = 2.6 + n * 0.35;
    if (t < away) { doing(c, i, n % 3 === 1 ? 'duck' : n % 3 === 2 && t > 1 ? 'kneel' : 'stand', star); return; }
    // Not to the west: that is the way to the star.
    const to = FROM[n % 2 ? 0 : 4];
    if (c.tick % 15 === 0 && t > away + 2 && (hidden(g, ...at(c, i)) || flat(at(c, i), to) < 2)) { g.runtime.retire(v.id[i]); return; }
    seek(c, 'dark/' + v.id[i], i, to, 3.4);
  });
  if (men(c).length) tell(c, 'march/halt');
}
