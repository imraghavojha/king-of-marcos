import type { MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { hidden } from '../../../src/sim/director.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { breach } from './breach.ts';
import { alleyWall, barAt, bars, doorways, HERS, lookout, middle, start, through } from './places.ts';
import { brought, flat, say, slots, stopped } from './trial.ts';
import { lines } from './lines.ts';

// House to house. What lives in the row while they fight through it: the charge, the ram, the bulbs, the men on the lawn.
type C = MissionContext;
const standing = (c: C) => c.players.filter((p) => p.health > 0);
/** The nearest of them, and the same one until somebody else is four metres nearer. Two who stand equally far off would otherwise
 *  have the marker thrown from one to the other in every tick. */
export function nearest(c: C, key: string, to: Vec3) {
  const all = standing(c), was = all.find((p) => p.id === c.counters[key]), best = [...all].sort((a, b) => flat(a.position, to) - flat(b.position, to))[0];
  const p = was && best && flat(was.position, to) < flat(best.position, to) + 4 ? was : best;
  if (p) c.counters[key] = p.id;
  return p;
}

/** The army has pulled the front wall of one roof down with its own hooks, long before anybody came. */
export function opened(c: C) {
  if (mark(c, 'lookout')) breach(c, [...lookout, ...through]);
}
/** The Guild left one charge in the alley wall. Light it, get clear, and the wall goes four seconds later. */
export function fuse(c: C) {
  if (!c.used('charge')) return;
  if (mark(c, 'fuse')) c.act({ signal: 'wall/fuse' });
  if (since(c, 'fuse') < 4 || !mark(c, 'fuse/out')) return;
  breach(c, alleyWall);
  c.act({ signal: 'wall/through' });
  c.act({ blast: alleyWall[0], radius: 3.2, kind: 'dynamite', damage: 150 });
}

const BLOWS = [0, 5, 10];
/**
 * Their set piece. It happens once, in whichever bar somebody has been for 25 s: three blows, five seconds apart, against
 * the wall on the side where nobody stands. At the third it comes in, and they come with it.
 */
export function ram(c: C) {
  const { counters } = c;
  if (counters['ram/wall'] === undefined) {
    if (c.id !== 'houses') return;
    for (const p of standing(c)) {
      const k = barAt(p.position), key = 'stay/' + p.id;
      if (k < 0 || counters[key + '/in'] !== k) { counters[key + '/in'] = k; counters[key] = 0; continue; }
      if (++counters[key] < 25 * 30) continue;
      const choice = pick(c, k);
      if (!choice) continue;
      [counters['ram/wall'], counters['ram/door'], counters['ram/from']] = choice;
      mark(c, 'ram');
      c.act({ signal: 'ram/begins' });
      // Where, for whoever draws it.
      c.act({ signal: 'ram/at' + (counters['ram/wall'] * 2 + counters['ram/door']) });
      return;
    }
    return;
  }
  const t = since(c, 'ram'), at = doorways[counters['ram/wall']][counters['ram/door']];
  if (t < 0 || counters['ram/in'] !== undefined) return;
  BLOWS.forEach((s, i) => {
    if (t < s || !mark(c, 'ram/' + i)) return;
    c.act({ signal: 'ram/blow' + (i + 1) });
    if (i === 1) say(c, 'ram', lines.ram);
    if (i < 2) return;
    mark(c, 'ram/in');
    const [x, y, z] = at, side = counters['ram/from'] > counters['ram/wall'] ? 1 : -1, crew = c.players.length;
    breach(c, [at]);
    c.act({ signal: 'ram/through' });
    // Whoever stood by it is thrown off his feet. It must not kill him.
    c.act({ blast: [x - side * 0.6, y - 0.6, z], radius: 2.4, kind: 'boulder', damage: 26 });
    const men: UnitId[] = ['porter', 'manAtArms', 'levy', 'manAtArms', 'levy', 'spearman', 'levy', 'penitent', 'levy'];
    men.slice(0, 3 + crew * 2 - (crew > 2 ? 1 : 0)).forEach((unit, n) => c.act({
      spawn: { unit, at: [x + side * (1.5 + Math.floor(n / 2) * 1.25), y - 1.3, z + (n % 2 ? 0.75 : -0.75)], group: 'ram', fixed: true, yaw: side > 0 ? Math.PI / 2 : -Math.PI / 2 },
    }));
  });
}
/** The boarded opening furthest from everybody in this bar, with nobody on its other side. */
function pick(c: C, k: number): [number, number, number] | null {
  const g = host(c);
  let best: [number, number, number] | null = null, far = 3.5;
  for (const wall of [k - 1, k]) {
    if (wall < 0 || wall >= doorways.length) continue;
    const other = wall === k ? k + 1 : k - 1;
    if (standing(c).some((p) => barAt(p.position) === other)) continue;
    doorways[wall].forEach((at, d) => {
      const near = Math.min(...standing(c).filter((p) => barAt(p.position) === k).map((p) => flat(p.position, at)));
      const whole = g.world.boxes.some((q, i) => q.panel.kind === 'wall' && g.world.hp[i] > 0 && flat(q.panel.center, at) < 0.6 && Math.abs(q.panel.center[1] - at[1]) < 1);
      const seen = !hidden(g, at[0] + (other > k ? 2 : -2), at[1] - 1.3, at[2]);
      if (whole && !seen && near > far) [best, far] = [[wall, d, other], near];
    });
  }
  return best;
}

/** A house in which nobody of theirs is left gets its light back, one after the other. From the street one can count them. */
export function bulbs(c: C) {
  const { counters } = c;
  for (const p of standing(c)) { const k = barAt(p.position); if (k >= 0) counters['been/' + k] ??= c.tick; }
  if (c.tick % 15 || !stopped(c)) return;
  const a = host(c).s.army, v = a.view, held = bars.map(() => false);
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.group[i]) { const k = barAt([v.x[i], v.y[i], v.z[i]]); if (k >= 0) held[k] = true; }
  bars.forEach((id, k) => {
    if (counters['been/' + k] === undefined || held[k] || c.tick - counters['been/' + k] < 90) return;
    const last = Math.max(-999, ...bars.map((_, j) => counters['bulb/' + j] ?? -999));
    if (c.tick - last > 40 && mark(c, 'bulb/' + k)) c.act({ signal: 'bulb/' + id });
  });
}
/** Somebody is with her. Or right below, where there is no floor and no stair any more, and then she talks to them through the hole. */
export function withHer(c: C, r: number) {
  if (c.near(HERS, r)) { c.counters['hers/with'] = c.tick; return true; }
  const under = standing(c).some((p) => flat(p.position, HERS) < 9 && p.position[1] < HERS[1] + 6), n = (c.counters['hers/under'] = under ? (c.counters['hers/under'] ?? 0) + 1 : 0);
  return n > 12 * 30;
}
/** Nobody comes back from out there on his own: to the north everything goes down and nothing up again, and in every other
 *  direction there is a whole county. Nearer by there are back yards one can jump into and not climb out of: whoever goes
 *  round in one small circle, far from everything, is in one. The friends would wait. Whoever drives is on a trip, not lost. */
const OUT = 150, AWAY = 70, CIRCLE = 9, MIDDLE: Vec3 = [-180, -25, 680];
export function stray(c: C) {
  if (c.tick % 30) return;
  const { counters } = c;
  c.players.forEach((p) => {
    const key = 'stray/' + p.id, far = flat(p.position, MIDDLE), [x0, , z0] = p.position, out = z0 <= 565 || far >= OUT;
    if (p.health <= 0 || p.vehicle !== null || (!out && far < AWAY)) { delete counters[key]; return; }
    if (!out && (counters[key] === undefined || !(Math.hypot(counters[key + '/x'] - x0, counters[key + '/z'] - z0) <= CIRCLE))) [counters[key], counters[key + '/x'], counters[key + '/z']] = [0, x0, z0];
    counters[key] = (counters[key] ?? 0) + 1;
    const long = out ? 20 : 45;
    if (counters[key] === long - 16) c.act(lines.stray);
    if (counters[key] < long) return;
    delete counters[key];
    const [x, y, z] = start;
    p.position = [x + (p.id % 2), host(c).world.groundHeight(x + (p.id % 2), z, y + 0.6), z];
    p.velocity = [0, 0, 0];
    p.netTicks = 0;
    brought(c, p, MIDDLE);
    c.act({ signal: 'moment/hauled' });
  });
}
/** Are her stairs still there, and the floor they lead to? A charge takes them away like everything else in this street. */
export const stairs = (c: C) => ([[641.5, -24.4], [643.5, -23], [645.2, -21.9], [646.6, -21.5], [647.4, -21.5]] as const).every(([z, y]) => host(c).world.groundHeight(-161.4, z, y + 0.6) > y - 0.7);
const TOP: Vec3 = [-161.5, -21.6, 646.6], BELOW: Vec3 = [-158.5, -25.8, 642.5];
/** The way in to her: under her window, below her, in the middle of the room, the foot of the stairs. */
const UPWARDS: Vec3[] = [[-155.3, -25.9, 661.6], [-157.4, -25.9, 657], [-156.9, -25.9, 649], [-162.6, -25.8, 639.4]];
/** Down again, for whoever is in her room or on the roof over it while something waits on the ground: by the stairs they came up.
 *  An arrow straight through two floors only keeps them where they are. */
export function down(c: C, to: Vec3): Vec3 {
  const p = nearest(c, 'way/down', to), [x, y, z] = p?.position ?? to;
  // On the way up to her nobody is sent down.
  if (UPWARDS.includes(to) || to[1] > -24 || x < -166 || z > 667 || !stairs(c)) return to;
  // On the sill nobody is in and nobody is out: it is what he was before. With one line for both the marker once turned round in every tick, for eighteen minutes.
  const n = c.counters, sill = Math.abs(x + 155) < 2.5 && z > 662 && z < 665.6, inside = sill && n['way/inside'] !== undefined ? n['way/inside'] === 1 : barAt([x, y, z]) === 2;
  n['way/inside'] = inside ? 1 : 0;
  if (y > -20.6) return [-154.5, -21.5, 641.4];
  // The room below lies right under this one. So first to where they begin, and as soon as somebody stands there, on down.
  if (inside && y > -21.7 && flat([x, 0, z], TOP) > 2.2) return TOP;
  // Past the foot of them, into the room: whoever is told halfway or on the last step that they are there turns round, and again, and again.
  if (y > (inside ? -25.6 : -22.8)) return BELOW;
  // And then out by the front door. Next door is behind a wall, and the way over the roof is no longer.
  return inside && to[2] > 645 && barAt(to) !== 2 ? [-155, -25.9, 666] : to;
}
/** How to get to her: in under her window, through the wall, and up the stairs at the back. Or over the roofs, for whoever is up there. */
export function toHers(c: C): Vec3 {
  const p = nearest(c, 'way/hers', HERS);
  if (!p || p.position[1] > -24.4) return HERS;
  const [x, y, z] = p.position;
  if (barAt(p.position) !== 2) return UPWARDS[0];
  // Nothing left to walk up: right below her, where she hears them. See withHer.
  if (!stairs(c)) return UPWARDS[1];
  if (z > 650.7) return UPWARDS[2];
  // Right to the foot of it, past the corner of the banister. From the first step on it says up, and keeps saying it.
  return x < -161.1 && (z < 640.4 || (y > -25.6 && z < 648)) ? [-161.5, -21.6, 647.4] : UPWARDS[3];
}
/** She is at her window, and she has done this every winter for nineteen years. */
export function hers(c: C) {
  if (c.counters['hers/there'] === undefined || since(c, 'hers/there') < 1.6 || !mark(c, 'hers/lit')) return;
  c.act({ signal: 'bulb/hers' });
}
/** Said to somebody who has the window in front of him. After nine seconds whoever still looks away is told all the same: it is where he has to go. */
export function points(c: C) {
  const t = since(c, 'hers/lit');
  if (t < 0.4 || c.id !== 'houses' || c.counters['say/light']) return;
  const sees = c.players.some((p) => {
    const x = HERS[0] - p.position[0], z = HERS[2] - p.position[2], d = Math.hypot(x, z);
    return p.health > 0 && -x * Math.sin(p.yaw) - z * Math.cos(p.yaw) > d * 0.7;
  });
  if ((sees || t > 9) && mark(c, 'say/light')) c.act(lines.light);
}
/** What has happened and stays so, said again every few seconds. Whoever joins late, or comes back after a fall, was not there to hear it. */
export function remind(c: C) {
  if (c.tick % 120 !== 60) return;
  const { counters } = c, now = { over: 'stopped', hers: 'hers/lit', canvas: 'canvas', ring: 'ring/down', dome: 'dome/hit', mast: 'mo/hits', door: 'opened', gap: 'fuse/out', ...Object.fromEntries(bars.map((id, k) => [id, 'bulb/' + k])), ...Object.fromEntries(bars.map((id, k) => ['free-' + id, 'free/' + k])) };
  for (const [name, key] of Object.entries(now)) if (counters[key] !== undefined) c.act({ signal: 'now/' + name });
}
export const lit = (c: C) => c.counters['hers/lit'] !== undefined;

/** Forty men in ranks. They look at the street, and eight at a time they do something about it. */
export function lawn(c: C) {
  if (!stopped(c) || c.counters['post/0'] === undefined || c.tick % 30 || c.id !== 'houses' || c.counters['files/off'] !== undefined) return;
  const seen = standing(c).find((p) => p.position[1] < -22 && barAt(p.position) < 0 && (c.inside('street') || c.inside('lawnWest')) && p.position[2] > 676);
  if (!seen) return;
  const n = c.counters['lawn/files'] ?? 0, g = host(c), a = g.s.army;
  if (n >= 2 || (n && since(c, 'lawn/last') < 26) || c.alive('lawn') - (40 - n * 8) > 6) return;
  c.counters['lawn/files'] = n + 1;
  c.counters['lawn/last'] = c.tick;
  if (!n) say(c, 'lawn', lines.lawn);
  c.act({ signal: 'lawn/file' });
  slots(c, 'lawn').slice(n * 8, n * 8 + 8).forEach((i) => { if (a.hp[i] > 0 && a.view.pose[i]) { a.steady[i] = 0; pose(g, i, 'join'); } });
}
/** Up there nobody can reach them, so somebody throws a line. */
export function hooks(c: C) {
  const { counters } = c;
  if (c.id !== 'houses') return;
  const high = standing(c).length > 0 && standing(c).every((p) => p.position[1] > -19.5);
  counters.high = high ? (counters.high ?? 0) + 1 : Math.max(0, (counters.high ?? 0) - 3);
  if (counters.high < 40 * 30 || (counters.hooks ?? 0) >= 4) return;
  counters.high = 12 * 30;
  counters.hooks = (counters.hooks ?? 0) + 1;
  say(c, 'hooks', lines.hooks);
  c.act({ send: ['hookman', 'levy', 'hookman'], from: standing(c)[0].position[0] < -188 ? 'streetWest' : 'streetEast', group: 'hooks' });
}
/** Nobody told the kitchen that there is a war on. They hold up their hands and are out of the back door. */
export const KITCHEN = ['cook', 'boy1', 'boy2', 'boy3'];
export function kitchen(c: C) {
  if (c.counters.kitchen !== undefined) return;
  const near = c.near(middle.barfish, 8.5);
  if (!near && !(since(c, 'stopped') > 9)) return;
  mark(c, 'kitchen');
  if (near) c.act(lines.cook);
  KITCHEN.forEach((person, i) => c.act({ person, to: [-236 + i * 1.3, -23.5, 612], pace: 'run' }));
}
