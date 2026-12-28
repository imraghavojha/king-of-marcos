import type { MissionContext } from '../../../src/sim/mission.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import type { Piece } from '../../../src/shared/course.ts';
import { hidden } from '../../../src/sim/director.ts';
import { openPiece } from '../../../src/sim/heave.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cast, doing, one, rise, seek, towards } from './cast.ts';
import { flat, slots } from './trial.ts';

// The front door of the taproom while somebody drags four hundred pounds of iron towards it. It is heard outside. One of them looks in,
// understands, and shouts, and then two of them swing the door shut and drive a wedge under it. The way out is the other opening then, seven
// metres further on, and the others come in through it. Whoever stops the two keeps the front door, and so does whoever stands in it. Whoever
// is outside can knock the wedge away.
type C = MissionContext;
/** Those at the door, and those who come in. */
export const SHUT = 'doors', LOOKS = 'looks';
/** The hinge, how the front of the house runs, and the length of the leaf. */
const HINGE: Vec3 = [-170.72, -25.38, 666.06], ALONG = 0.146, WIDE = 1.36, OPEN = 2.85;
/** The middle of the doorway, and of the other one. */
export const SILL_A: Vec3 = [-170.05, -25.4, 665.95], SILL_B: Vec3 = [-164.05, -25.4, 665.1];
export const WEDGE: Vec3 = [-169.75, -25.4, 666.5];
/** It stands open against the front of the house. Its share is how far it is shut. */
export const leaf: Piece = {
  id: 'leaf', at: HINGE, yaw: ALONG, hinge: OPEN, keys: [{ t: 0, turn: [-OPEN, 0, 0] }],
  blocks: [{ at: [WIDE / 2, 1.14, 0], half: [WIDE / 2, 1.12, 0.04], surface: 'wood', look: 'wood' }, ...[0.35, 1.9].map((y) => ({ at: [WIDE / 2, y, 0.055] as Vec3, half: [WIDE / 2 - 0.08, 0.07, 0.02] as Vec3, surface: 'wood' as const, look: 'wood' as const }))],
};
/** From the middle of the room to the other opening, out of it, and along the front of the house to the place where her cable ends. */
const ROUND: Vec3[] = [[-168.05, -25.4, 660], [-166, -25.4, 661], [-165.75, -25.4, 663.6], [-164.2, -25.4, 663.9], [-163.95, -25.4, 666.9], [-164.6, -25.6, 667.9], [-168.6, -25.5, 668.1]];
/** Where they are when it begins to scream. */
const NEAR: Vec3[] = [[-163, -25.8, 673.5], [-172, -25.5, 676], [-157, -26, 680], [-152, -26.1, 673], [-150, -26, 678], [-183, -24.9, 684], [-166, -25.5, 686]];
/** Behind the house. */
const YARD: Vec3[] = [[-176, -25.5, 627], [-168, -25.8, 625.5], [-163, -25.8, 625.5]];
const LOOK: UnitId[] = ['crossbowman', 'levy', 'penitent', 'crossbowman', 'spearman'];
const COME: ((at: Vec3, shut: number) => boolean)[] = [(at) => at[2] > 652, (at, shut) => shut > 5 || at[2] > 661.5, (at) => at[2] > 664.8];
const up = (c: C) => c.players.filter((p) => p.health > 0);
const share = (c: C) => (c.counters['door/share'] ?? 0) / 100;
/** The front door is no way out any more. */
export const barred = (c: C) => share(c) >= 0.5;
/** The way of the thing, and the point of it that comes next. `front`: through the front door. */
export function next(c: C, at: Vec3, front: readonly Vec3[]): Vec3 {
  const end = front.at(-1)!;
  if (!barred(c) || (at[2] > 666.4 && at[0] < -167)) return front.find((p) => p[2] > at[2] + 0.4) ?? end;
  const way = at[2] < 659.6 ? [...front.filter((p) => p[2] < 660), ...ROUND, end] : [...ROUND, end];
  if (at[2] < 659.6) return way.find((p) => p[2] > at[2] + 0.4)!;
  let k = 0, best = Infinity;
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b] = [way[i], way[i + 1]], dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((at[0] - a[0]) * dx + (at[2] - a[2]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(a[0] + dx * t - at[0], a[2] + dz * t - at[2]);
    if (d < best + 0.01) [best, k] = [d, t > 0.999 || flat(b, at) < 0.45 ? Math.min(way.length - 1, i + 2) : i + 1];
  }
  return way[k];
}
function move(c: C, to: number) { c.counters['door/share'] = Math.round(Math.max(0, Math.min(1, to)) * 100); openPiece(host(c), 'leaf', share(c)); }
/** Somebody has knocked the wedge away, or the thing stands in front of it. */
export function unbar(c: C) {
  if (c.counters['door/shut'] === undefined || !mark(c, 'door/free')) return;
  c.act({ setProp: 'wedge', active: false });
  c.act({ signal: 'door/free' });
}
/** Nobody holds it, and there is no wedge under it. */
export function swing(c: C) { if (c.counters['door/free'] !== undefined && share(c) > 0) move(c, share(c) - 0.05); }
/** The thing is out. Whoever was busy with the door has nothing left to shut. */
export function out(c: C) {
  unbar(c);
  mark(c, 'door/free');
  for (const group of [SHUT, LOOKS]) rise(c, group);
}
/** `at`: where the thing is. `inside`: whoever pushes it has come in, and so nobody has to walk through a shut door. */
export function door(c: C, at: Vec3, inside: boolean) {
  const { counters } = c, g = host(c), a = g.s.army, v = a.view, crew = c.players.length;
  if (c.used('wedge')) unbar(c);
  swing(c);
  const place = (i: number): Vec3 => [v.x[i], v.y[i], v.z[i]], from = (spots = NEAR) => spots.find((p) => hidden(g, ...p) && up(c).every((q) => flat(q.position, p) > 9));
  // It screams on the floorboards. They are not far.
  if (counters['door/sent'] === undefined && c.tick % 6 === 0) {
    const spot = from();
    if (!spot || !mark(c, 'door/sent')) return;
    for (const k of [0, 1]) c.act(one(SHUT, k ? 'levy' : 'manAtArms', [spot[0] + k * 0.9, spot[1], spot[2] + k * 0.5]));
  }
  // The others: when it is half way through the room, when it has to turn, and in the street.
  const n = counters['looks/sent'] ?? 0;
  if (n < COME.length && COME[n](at, since(c, 'door/shut')) && c.tick % 6 === 0) {
    const spot = from();
    if (spot) {
      counters['looks/sent'] = n + 1;
      LOOK.slice(n, n + Math.ceil((crew + 1) / 2)).forEach((unit, k) => c.act(one(LOOKS, unit, [spot[0] + (k % 2) * 1.1, spot[1], spot[2] + Math.floor(k / 2) * 1.1])));
      // And one by the back door, as long as the thing is in the room. He has his back to it, because he pulls.
      const behind = n < 2 ? from(YARD) : undefined;
      if (behind) c.act(one(LOOKS, 'penitent', behind));
    }
  }
  for (const group of [SHUT, LOOKS]) for (const i of cast(c, group)) if (a.calm[i] !== 1 || a.steady[i] < 4e9) { a.steady[i] = 4e9; a.calm[i] = 1; }
  for (const group of [SHUT, LOOKS]) for (const i of slots(c, group)) if (c.tick % 15 === 0 && a.hp[i] > 0 && !v.pose[i] && up(c).some((p) => flat(p.position, place(i)) < 9)) a.rage[i] = 30;
  comeIn(c, at);
  const two = cast(c, SHUT), done = counters['door/shut'] !== undefined;
  if (done) return;
  // Nobody holds it any more. It swings back.
  if (!two.length) { if (share(c) > 0) move(c, share(c) - 0.03); return; }
  // Somebody stands in it, or the thing does. Then they need their hands.
  const held = up(c).some((p) => flat(p.position, SILL_A) < 1.15 && Math.abs(p.position[1] - SILL_A[1]) < 1.5) || (at[2] > 664.4 && flat(at, SILL_A) < 2.2) || at[2] > 666;
  if (held || up(c).some((p) => two.some((i) => flat(p.position, place(i)) < 1.6))) { for (const i of two) { rise(c, SHUT, i); a.rage[i] = 150; } return; }
  const turn = ALONG - OPEN * (1 - share(c)), dx = Math.cos(turn), dz = -Math.sin(turn);
  // The first looks in through the door and shouts. The other is at the leaf already.
  const looks = since(c, 'door/looks');
  two.forEach((i, k) => {
    if (a.stun[i] || a.vy[i]) return;
    // One follows the free end. The other waits beyond its arc until
    // there is room behind the leaf, then comes in on the hinge side.
    const step = Math.min(1, Math.max(0, (share(c) - 0.25) / 0.36));
    const reach = WIDE + 0.48;
    const x = k ? -1.98 * (1 - step) + (0.55 * dx - 0.59 * dz) * step : reach * dx;
    const z = k ? 1.79 * (1 - step) + (0.55 * dz + 0.59 * dx) * step : reach * dz;
    const to: Vec3 = [HINGE[0] + x, HINGE[1], HINGE[2] + Math.max(0.5, z)];
    if (!k && looks <= 0.7) {
      to[0] = SILL_A[0]; to[2] = SILL_A[2] + 1.3;
    } else if (!k && share(c) === 1) to[0] = HINGE[0] + WIDE - 0.1;
    // The last steps follow the moving edge directly. The street route
    // refreshes every nine ticks and stops half a metre short.
    const ready = flat(place(i), to) > 3 ? seek(c, 'door/' + v.id[i], i, to, 3.6) : towards(c, i, to, 3.6);
    if (!ready) return;
    if (k === 0 && at[2] > 649.5 && mark(c, 'door/looks')) c.act({ signal: 'door/looks' });
    doing(c, i, looks >= 0 && looks < 1.8 && k === 0 ? 'shout' : looks > 1.8 ? 'work' : 'stand', k === 0 && looks < 1.8 ? at : SILL_A);
  });
  if (!(looks > 1.8) || !inside) return;
  // Five shoves, and then the wedge.
  const t = counters['door/t'] = (counters['door/t'] ?? 0) + 1, beat = t % 33;
  if (share(c) < 1) {
    if (beat === 1) c.act({ signal: 'door/wedge' });
    if (beat < 14) move(c, share(c) + 0.015);
    if (share(c) >= 1) counters['door/t'] = 0;
  } else if (t === 8 || t === 30) c.act({ signal: 'door/brace' });
  else if (t > 45 && mark(c, 'door/shut')) c.act({ setProp: 'wedge', active: true });
}
/** Beside the other opening, where one does not see them from the room, and in the passage to the yard. */
const WAIT: Vec3[] = [[-162.3, -25.8, 667.6], [-161.3, -25.8, 667.9], [-162.6, -25.8, 668.7], [-161.4, -25.8, 669], [-160.4, -25.8, 668.3]], BEHIND: Vec3 = [-168.4, -25.5, 639];
/** Outside again, where one with a crossbow sees through the opening into the room. */
const THROUGH: Vec3 = [-162.2, -25.8, 670.4];
const BOW = (UNITS as readonly string[]).indexOf('crossbowman');
/** The others, and the two once they are done, want whoever has his hands full. One alone is dead before he is there, and they know it. So they wait for each other, one of them shouts, and they come through the opening and from behind in the same moment. */
function comeIn(c: C, at: Vec3) {
  const { counters } = c, a = host(c).s.army, v = a.view, all = (counters['door/shut'] === undefined ? [LOOKS] : [LOOKS, SHUT]).flatMap((group) => cast(c, group).map((i) => ({ i, group })));
  const waits = all.filter(({ i }) => counters['go/' + v.id[i]] === undefined), there = waits.filter(({ i }) => counters['there/' + v.id[i]] !== undefined);
  if (there.length) counters['door/wait'] = (counters['door/wait'] ?? 0) + 1;
  if (there.length && ((there.length === waits.length && there.length > 2) || counters['door/wait'] > 150)) {
    c.act({ signal: 'door/looks' });
    for (const { i } of there) counters['go/' + v.id[i]] = c.tick + (v.z[i] < 650 ? 0 : 40);
    counters['door/wait'] = 0;
  }
  let n = 0;
  for (const { i, group } of all) {
    if (a.stun[i] || a.vy[i]) continue;
    const id = v.id[i], here: Vec3 = [v.x[i], v.y[i], v.z[i]], p = up(c).sort((p, q) => flat(p.position, here) - flat(q.position, here))[0], go = counters['go/' + id];
    if (p && flat(p.position, here) < (go !== undefined && here[2] > 650 && here[2] < 664.2 ? 6 : 3.2) && Math.abs(p.position[1] - here[1]) < 1.5) { rise(c, group, i); a.rage[i] = 150; continue; }
    if (go === undefined || c.tick < go) {
      const spot = here[2] < 650 ? BEHIND : WAIT[n++ % WAIT.length];
      if (seek(c, 'wait/' + id, i, spot, 3.8)) { counters['there/' + id] ??= c.tick; doing(c, i, 'stand', SILL_B); }
      continue;
    }
    // He stays outside and shoots in, over the heads of the others.
    if (v.unit[i] === BOW) { if (seek(c, 'bow/' + id, i, THROUGH, 3.8)) { rise(c, group, i); a.rage[i] = 0; } continue; }
    // Through the opening first, so that nobody walks into the wedged door.
    const key = 'in/' + id, leg = counters[key] ?? 0, way: Vec3[] = [[-163.9, -25.7, 667.4], [-163.9, -25.4, 663.9]], goal = p && flat(p.position, at) < 9 ? p.position : at;
    if (here[2] < 664.6 && leg < 2 && (here[2] < 650 || here[2] > 660)) counters[key] = 2;
    if (!seek(c, key, i, leg < 2 && goal[2] < 665.5 ? way[leg] : goal, 4.4)) continue;
    if (leg < 2) counters[key] = leg + 1;
    // Nobody is there but the thing. So that is what screamed.
    else doing(c, i, 'stand', at);
  }
}
