import type { MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bang, cast, doing, one, rise, seek, towards } from './cast.ts';
import { HERS } from './places.ts';
import { flat, slots } from './trial.ts';

// Who comes up her stairs while she works in the dark. They have been told that a witch lives up there. Twice two of them come to have a look,
// one with a candle and one behind him without. Then all of them in one file, and the last four have brought a beam. They carry it
// up the stairs, turn it across the landing, and push everybody who stands there back into her room.
type C = MissionContext;
/** Those who walk up by themselves, and those who carry. */
export const UP = 'stairs', CARRY = 'beam', UNLIT = 'unlit';
/** Her back yard, from the foot of the stairs outwards. They never come from the street: up there nobody would hear of them. */
const YARD: Vec3[] = [[-161.6, -25.8, 640.2], [-162, -25.8, 630], [-162, -25.8, 626.5], [-158, -25.8, 626.5]];
/** After so many seconds of her work: who comes with a candle, and who comes behind him in the dark. The first of each for one player, and so on. */
const FILE: { at: number; lit: UnitId[]; dark: UnitId[] }[] = [
  { at: 4, lit: ['levy', 'spearman'], dark: ['penitent', 'penitent'] },
  { at: 13, lit: ['spearman', 'levy'], dark: ['penitent', 'penitent'] },
  // The beam is on the stairs by then, and these come right behind it.
  { at: 24, lit: ['spearman', 'penitent', 'levy'], dark: ['penitent', 'penitent', 'penitent'] },
  { at: 41, lit: ['penitent', 'levy'], dark: ['penitent', 'penitent'] },
];
const many = (n: number, players: number) => Math.ceil(players / 2) + (n === 2 ? 1 : 0);
/** At the top of the stairs, where one sees into her room through the gap. */
const LANDING: Vec3 = [-158.8, -21.5, 649.6];
/** Those without a light keep away from it: through the big room and the other gap in the wall, and then to her. It is her they have come for. */
// At the top the brick return projects into the last step. Turn clear of it
// before splitting up, or both files spend two seconds on that one tread.
const ROUND: Vec3[] = [[-161.65, -25.8, 639.2], [-161.65, -25.8, 639.2], [-161.05, -21.5, 646.8], [-155, -21.5, 648.4], [-152.75, -21.5, 651.2], [-152.6, -21.5, 653.8], [-152.3, -21.5, 655.8], HERS];

/** The way of the beam: through the yard, up the stairs, across the big room, through the gap in the wall and into hers. */
// Below her stairs there is one opening in the partition, 3 m to the side of them: that is where they have to come through with it.
export const WAY: Vec3[] = [[-162, -25.8, 627], [-160.6, -25.8, 634], [-158.5, -25.8, 636.9], [-158.5, -25.8, 638.6], [-159.2, -25.8, 639.15], [-161, -25.8, 639.15], [-161.75, -25.8, 639.8], [-161.25, -21.5, 646.3], [-158.85, -21.5, 648.5], [-158.75, -21.5, 650.4], [-158.75, -21.5, 657]];
const LEGS = WAY.slice(1).map((p, i) => flat(p, WAY[i])), LENGTH = LEGS.reduce((a, b) => a + b, 0), HEAD = LEGS.slice(0, 7).reduce((a, b) => a + b, 0);
/** Metres a second, and half its length. */
const PACE = 2.1, HALF = 1.15;
/** A point so many metres along the way, and which way it goes there. */
export function along(s: number): { at: Vec3; dx: number; dz: number } {
  let k = 0, u = Math.max(0, Math.min(LENGTH, s));
  while (k < LEGS.length - 1 && u > LEGS[k]) u -= LEGS[k++];
  const a = WAY[k], b = WAY[k + 1], t = u / LEGS[k];
  return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], dx: (b[0] - a[0]) / LEGS[k], dz: (b[2] - a[2]) / LEGS[k] };
}
/** 0: lengthwise on their shoulders, as it has to be on the stairs. 1: across, in front of them. */
export const across = (s: number) => Math.max(0, Math.min(1, (s - HEAD - 0.6) / 2.2));

/** Where the candle is while nobody has one. */
export const DARK: Vec3 = [-162, -60, 627];
const up = (c: C) => c.players.filter((p) => p.health > 0);
/** `t` seconds of her work are done, of `all`. */
export function climbers(c: C, t: number, all: number) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view, n = counters['wire/sent'] ?? 0;
  // All of the row, not only the first of it: nobody comes out of nothing in front of somebody.
  const free = (far: number, row = 1) => YARD.find(([x, y, z]) => up(c).every((p) => flat(p.position, [x, 0, z]) > far) && Array.from({ length: row }, (_, i) => i).every((i) => hidden(g, x, y, z - i * 0.9)));
  if (n > 1 && t > 22) beam(c);
  if (n < FILE.length && t > FILE[n].at && t < all - 6 && (n !== 2 || (counters['beam/s'] ?? 0) > 12 || t > 34)) {
    const file = FILE[n], k = many(n, c.players.length), from = free(9, 2 * k) ?? (t > file.at + 5 ? free(9) : undefined);
    if (from) {
      counters['wire/sent'] = n + 1;
      file.lit.slice(0, k).forEach((unit, i) => c.act(one(UP, unit, [from[0], from[1], from[2] - i * 0.9])));
      counters['wire/came'] = c.tick;
      file.dark.slice(0, k).forEach((unit, i) => c.act(one(UNLIT, unit, [from[0] + 0.5, from[1], from[2] - (k + i) * 0.9])));
      c.act({ signal: 'wire/come' });
    }
  }
  // Whoever has the candle stops on the landing and holds it up. He waits for the other one, but not for long, and not once somebody shoots.
  const other = cast(c, UNLIT), there = other.some((i) => (counters['unlit/' + v.id[i]] ?? 0) > 4), late = since(c, 'wire/came') > 11;
  cast(c, UP).forEach((i, k) => {
    if (a.calm[i] !== 1 || a.steady[i] < 4e9) { a.steady[i] = 4e9; a.calm[i] = 1; }
    if (a.stun[i] || a.vy[i]) return;
    const key = 'lit/' + v.id[i], at: Vec3 = [v.x[i], v.y[i], v.z[i]], upstairs = at[1] > HERS[1] - 0.8;
    if (up(c).some((p) => flat(p.position, at) < (upstairs ? 4 : 7) && Math.abs(p.position[1] - at[1]) < 2) || (upstairs && (there || late || !other.length || bang(c, at, 14)))) { rise(c, UP, i); a.rage[i] = 150; return; }
    if ((counters[key] ?? 0) > 2 && !upstairs) counters[key] = 0;
    const leg = counters[key] ?? 0, to: Vec3 = leg < 3 ? ROUND[leg] : [LANDING[0] - (k % 2) * 0.9, LANDING[1], LANDING[2] - Math.floor(k / 2)];
    if (!(leg ? towards(c, i, to, 2.8) : seek(c, key, i, to, 3.4))) return;
    if (leg < 3) counters[key] = leg + 1; else doing(c, i, 'salute', HERS);
  });
  for (const i of other) {
    if (a.calm[i] !== 1 || a.steady[i] < 4e9) { a.steady[i] = 4e9; a.calm[i] = 1; }
    if (a.stun[i] || a.vy[i]) continue;
    const key = 'unlit/' + v.id[i], at: Vec3 = [v.x[i], v.y[i], v.z[i]];
    // The stairs are not much wider than he is. Whoever has missed them, or was thrown down them, starts at the foot of them again.
    if ((counters[key] ?? 0) > 2 && at[1] < HERS[1] - 1.2) counters[key] = 0;
    const leg = counters[key] ?? 0;
    // Near her, or right beside somebody who has not noticed him.
    if (flat(at, HERS) < 2.4 || up(c).some((p) => flat(p.position, at) < 2.3 && Math.abs(p.position[1] - at[1]) < 1.5)) { rise(c, UNLIT, i); a.rage[i] = 150; continue; }
    if ((leg && leg < ROUND.length - 1 ? towards(c, i, ROUND[leg], leg < 3 ? 4.2 : 3.6) : seek(c, key, i, ROUND[leg], 4.2)) && leg < ROUND.length - 1) counters[key] = leg + 1;
  }
  // The one candle. The picture draws it where this is.
  const front = slots(c, UP).filter((i) => a.hp[i] > 0).sort((i, j) => way(i) - way(j))[0], taper = g.s.props.find((p) => p.id === 'taper');
  function way(i: number) { return flat([v.x[i], 0, v.z[i]], HERS) + 4 * Math.abs(v.y[i] - HERS[1]); }
  if (taper) taper.position = front === undefined ? [...DARK] : [v.x[front] - 0.34 * Math.sin(v.yaw[front] + 0.5), v.y[front] + 1.25, v.z[front] - 0.34 * Math.cos(v.yaw[front] + 0.5)];
  // Up there in the dark nobody waits for his turn, and nobody lies down because it was loud.
  for (const group of [UP, CARRY, UNLIT]) for (const i of slots(c, group)) if (c.tick % 15 === 0 && a.hp[i] > 0 && !v.pose[i] && up(c).some((p) => flat(p.position, [v.x[i], 0, v.z[i]]) < 10 && Math.abs(p.position[1] - v.y[i]) < 2.5)) a.rage[i] = 30;
  return n;
}
/** Her fuse is out, and nobody leads them any more. Whoever was still on his way is a soldier from now on: one stood in the only way out of her corner, and she did not get to the court. */
export function climbed(c: C) {
  for (const group of [UP, UNLIT]) if (cast(c, group).length) rise(c, group);
  if (c.counters['beam/s'] !== undefined && c.counters['beam/down'] === undefined) lets(c);
}
/** They let go of the beam, and it lies where it was. */
function lets(c: C) {
  const g = host(c), it = g.s.props.find((p) => p.id === 'beam'), { at } = along(c.counters['beam/s']);
  mark(c, 'beam/down');
  if (it) it.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.6) + 0.12, at[2]];
  c.act({ signal: 'ladder/fall' });
  rise(c, CARRY);
}
function beam(c: C) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view, it = g.s.props.find((p) => p.id === 'beam');
  // An evening saved before there was one.
  if (!it) return;
  if (counters['beam/s'] === undefined) {
    const at = WAY[0];
    if (!hidden(g, ...at) || up(c).some((p) => flat(p.position, at) < 12)) return;
    counters['beam/s'] = 3;
    for (const [k, unit] of (['manAtArms', 'penitent', 'penitent', 'penitent'] as UnitId[]).entries()) c.act(one(CARRY, unit, [at[0], at[1], at[2] + 2 - k * 0.8]));
    c.act({ signal: 'push/beam' });
  }
  if (counters['beam/down'] !== undefined) return;
  const crew = cast(c, CARRY), s = counters['beam/s'];
  for (const i of crew) if (a.calm[i] !== 1) { a.steady[i] = 4e9; a.calm[i] = 1; }
  // Two can carry it, one cannot. And in her room they let go of it, because now they need their hands.
  if (crew.length < 2 || s >= LENGTH) {
    lets(c);
    return;
  }
  const turned = across(s);
  // It is longer than the landing is wide.
  if (turned > 0.4 && mark(c, 'beam/turns')) c.act({ signal: 'ram/blow' });
  let late = 0;
  crew.forEach((i, k) => {
    if (a.stun[i] || a.vy[i]) return;
    const back = (0.3 + 0.8 * k) * (1 - turned) + (0.35 + 0.95 * Math.floor(k / 2)) * turned, side = (k % 2 ? 0.6 : -0.6) * turned, p = along(s - back), to: Vec3 = [p.at[0] + p.dz * side, p.at[1], p.at[2] - p.dx * side];
    // Whoever has missed the stairs has nothing in his hands any more.
    if (Math.abs(v.y[i] - p.at[1]) > 1.6) { rise(c, CARRY, i); return; }
    if (k < 2) late = Math.max(late, flat([v.x[i], 0, v.z[i]], to));
    if (towards(c, i, to, PACE + 1)) doing(c, i, 'carry', [to[0] + p.dx * 4, to[1], to[2] + p.dz * 4]);
  });
  const { at, dx, dz } = along(s), y = g.world.groundHeight(at[0], at[2], at[1] + 0.8), wide = 0.35 + (HALF - 0.1) * turned;
  it.position = [at[0], y + 1.12, at[2]];
  // Whoever stands in front of it goes where it goes. Whoever ducks has it over him.
  let stuck = false;
  for (const p of up(c)) {
    const X = p.position[0] - at[0], Z = p.position[2] - at[2], ahead = X * dx + Z * dz, off = Math.abs(X * dz - Z * dx);
    if (p.stance === 'crouch' || p.stance === 'slide' || ahead < -0.25 || ahead > 0.6 || off > wide + 0.3 || Math.abs(p.position[1] - y) > 1.2) continue;
    const by = 0.6 - ahead, to = [p.position[0] + dx * by, p.position[2] + dz * by], floor = g.world.groundHeight(to[0], to[1], p.position[1] + 0.5);
    if (g.world.blocked(to[0], floor + 0.05, to[1], 0.28, 1.6)) { stuck = true; continue; }
    p.position = [to[0], Math.max(p.position[1], floor), to[1]];
    mark(c, 'beam/pushes');
  }
  if (late < 0.9 && !stuck) counters['beam/s'] = s + PACE / 30;
  // Not for ever.
  if (stuck && (counters['beam/stuck'] = (counters['beam/stuck'] ?? 0) + 1) > 90) counters['beam/s'] = LENGTH;
}
