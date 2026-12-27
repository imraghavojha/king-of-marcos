import type { Block, CourseDef, Key, Piece } from '../../../src/shared/course.ts';
import type { Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { wound } from '../../../src/sim/combat.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { enter, exit } from '../../../src/sim/vehicles.ts';
import { host, mark } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { hall } from './places.ts';

// Out of the king's stable on four of his own horses: through the lobby and the corridor, down the ramp into the pool, through the
// west glass and into the low sun. Everybody sits on a real horse with both hands free. What carries it is a pen of its own that
// nobody sees, so it stays on the way whatever its rider does, and he can still move a little inside it. See PLAN.md.
type C = MissionContext;
export const HORSES = 4, GAP = 3.9;
const WADE = 19.95;
/** Measured in the real building: wide enough for a horse everywhere. Height is where the hooves are. */
const WAY: Vec3[] = [
  hall(26, -1.5), hall(12, -1.5), hall(-4, -1.5), [-1114.6, 21.09, 73.6], [-1125.6, 21.09, 64], [-1131, 21.09, 61.8], [-1138, 21.09, 62.6], [-1144.4, 21.09, 62], [-1150, 21.09, 57.6], [-1152.6, 21.09, 54.6], [-1155, 21.09, 51.7], [-1158.6, 21.09, 50],
  [-1161.7, 21.09, 51.7], [-1164, 21.09, 54], [-1168, 21.09, 58.2], [-1174, 21.09, 64.1], [-1178, 21.09, 68.1], [-1181.2, 21.09, 71.6], [-1184, 21.12, 74.2], [-1186.6, 21.15, 75.2], [-1189.4, 20.3, 75.7], [-1192, WADE, 75.9], [-1198.4, WADE, 76], [-1200.8, 20.5, 76], [-1202.4, 21.2, 75.9], [-1206.4, 21.45, 75.8], [-1209.6, 21.95, 75.8],
  [-1213, 21.2, 76], [-1217.4, 18.3, 76.6], [-1222, 17.55, 75.4], [-1225.5, 17.8, 70], [-1223.6, 18.8, 61], [-1220, 20.3, 51], [-1220.6, 21.7, 41.5], [-1228, 21.86, 30], [-1241, 21.88, 14], [-1250, 21.8, 0], [-1258, 21.8, -8],
];
const step = 0.5, points: Vec3[] = [], at: number[] = [0];
{
  // A smooth line through them, and how far along it every point is.
  const get = (i: number) => WAY[Math.max(0, Math.min(WAY.length - 1, i))];
  for (let i = 0; i < WAY.length - 1; i++) for (let k = 0; k < 10; k++) {
    const t = k / 10, [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    points.push([0, 1, 2].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t)) as Vec3);
  }
  points.push([...WAY[WAY.length - 1]]);
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][2] - points[i - 1][2]));
}
/** Metres from its beginning to its end. */
export const LENGTH = at[at.length - 1];
const LONG = LENGTH;
/** The way, d metres from its beginning. */
export function way(d: number): Vec3 {
  if (d <= 0) return [...points[0]];
  if (d >= LONG) return [...points[points.length - 1]];
  let i = 1;
  while (at[i] < d) i++;
  const t = (d - at[i - 1]) / Math.max(1e-6, at[i] - at[i - 1]);
  return [0, 1, 2].map((n) => points[i - 1][n] + (points[i][n] - points[i - 1][n]) * t) as Vec3;
}
/** Metres along the way where it passes a place. */
const passes = (x: number, z: number) => { let best = 0, m = Infinity; for (let i = 0; i < points.length; i++) { const d = Math.hypot(points[i][0] - x, points[i][2] - z); if (d < m) { m = d; best = at[i]; } } return best; };
const FIRST = passes(hall(9, -1.5)[0], hall(9, -1.5)[2]), POOL = passes(-1187, 75.3), GLASS = passes(-1209.5, 75.8), GRASS = passes(-1222, 75.4);
/** Metres a second at a place: out of a stand, slower round the corner and in the water, and then let go. */
const pace = (d: number) => {
  const run = Math.min(1, 0.12 + (d - FIRST) / 9), corner = Math.min(...[[-1155, 51.7], [-1161.7, 51.7]].map(([x, z]) => Math.abs(d - passes(x, z)))), bend = corner < 9 ? 0.7 + 0.3 * (corner / 9) : 1;
  return Math.max(1.2, (d < POOL ? 9.8 : d < GLASS ? 8.6 : d < GRASS ? 10.4 : 12.2) * Math.min(1, 0.16 + (LONG - d) / 16) * Math.max(0.12, run) * bend);
};
/** Where the first of them is, every tenth of a second. */
const track: number[] = [FIRST];
while (track[track.length - 1] < LONG - 0.5) track.push(track[track.length - 1] + pace(track[track.length - 1]) / 10);
export const RIDE = (track.length - 1) / 10;
/** Metres along the way of the first horse, t seconds after they went. */
export const gone = (t: number) => { const k = Math.max(0, Math.min(track.length - 1, t * 10)), i = Math.min(track.length - 2, Math.floor(k)); return track[i] + (track[i + 1] - track[i]) * (k - i); };
const reach = (d: number) => track.findIndex((v) => v >= d) / 10;
/** Seconds at which the first horse gets there. */
export const AT = { door: reach(passes(-1134.4, 61.5)), corner: reach(passes(-1158.6, 50)), pool: reach(POOL), glass: reach(GLASS), grass: reach(GRASS), field: reach(passes(-1220.6, 41.5)) };
/** Horse k at second t: where, and which way. */
export function rider(k: number, t: number): { at: Vec3; yaw: number } {
  const d = gone(t) - k * GAP, a = way(d - 1.1), b = way(d + 1.1), p = way(d);
  return { at: p, yaw: Math.atan2(a[0] - b[0], a[2] - b[2]) };
}
const rail = (at: Vec3, half: Vec3): Block => ({ at, half, look: 'none', surface: 'dirt' });
const pen = (k: number): Piece => {
  const from = rider(k, 0), keys: Key[] = [];
  let last = from.yaw, turned = 0;
  for (let t = 0.1; t <= RIDE + 0.001; t += 0.1) {
    const r = rider(k, t);
    turned += Math.atan2(Math.sin(r.yaw - last), Math.cos(r.yaw - last));
    last = r.yaw;
    keys.push({ t: +t.toFixed(2), move: [r.at[0] - from.at[0], r.at[1] - from.at[1], r.at[2] - from.at[2]], turn: [turned, 0, 0], ease: 'linear' });
  }
  // Level all the way, or the horse would slide out of it on every ramp. Low rails: they hold the hooves, and nobody shoots into them.
  return { id: 'pen' + k, at: [from.at[0], from.at[1] + 0.03, from.at[2]], yaw: from.yaw, keys, blocks: [rail([0, -0.06, 0], [1.1, 0.06, 1.85]), rail([-1.15, 0.17, 0], [0.05, 0.2, 1.9]), rail([1.15, 0.17, 0], [0.05, 0.2, 1.9]), rail([0, 0.17, -1.9], [1.15, 0.2, 0.05]), rail([0, 0.17, 1.9], [1.15, 0.2, 0.05])] };
};
export const course: CourseDef = { pieces: Array.from({ length: HORSES }, (_, k) => pen(k)) };
export const stands = Array.from({ length: HORSES }, (_, k) => rider(k, 0));
/** The spare saddles stay along the wall, clear of the aisle and the lens. */
export const stable = (k: number, crew: number) => k < crew ? stands[k] : { at: hall(9 + k * GAP, -10), yaw: 0.777 + Math.PI };

// ---- The simulation's side
/** Panels it goes through, by place, because their numbers change with every build: the wall of the pool and one bay of the west glass. */
function breaks(c: C, x: number, y: number, z: number, r: number) {
  const w = host(c).world, broken = new Map<number, number[]>();
  for (const j of w.around(x, z, r)) {
    const { panel, owner, b } = w.boxes[j], [a, h, d] = panel.center;
    if (owner !== j || !(w.hp[j] > 0) || Math.abs(h - y) > 1.6 || Math.hypot(a - x, d - z) > r || !(panel.furnishing || ['door', 'window', 'partition', 'wall'].includes(panel.kind))) continue;
    broken.set(b, [...(broken.get(b) ?? []), j - w.panelBase(b)!]);
  }
  for (const [b, panels] of broken) c.act({ collapse: b, panels });
}
const horseOf = (c: C, k: number) => c.vehicle('ride' + k);
/** In the saddle of the horse that is his. Whoever gets off in the middle of it sits again before he has touched the floor. */
function mount(c: C, i: number) {
  const g = host(c), p = g.s.players[i];
  if (p.health <= 0 || (p.vehicle !== null && g.s.vehicles[p.vehicle].tag?.startsWith('ride'))) return;
  // The room keeps each player's slot when somebody ahead leaves. The roster shifts.
  const saved = c.counters['ride/seat/' + p.id];
  let v = saved === undefined ? horseOf(c, p.id) : g.s.vehicles[saved];
  if (!v || v.occupants.length) {
    for (let k = 0; k < HORSES; k++) {
      v = horseOf(c, k);
      if (v && !v.occupants.length) break;
    }
  }
  if (!v || v.occupants.length) return;
  if (p.vehicle !== null) exit(g, p);
  // Whoever has only just let go of the reins never left. For anybody else it is a blink.
  const far = Math.hypot(p.position[0] - v.position[0], p.position[2] - v.position[2]) > 3;
  p.position = [v.position[0], v.position[1], v.position[2]];
  p.velocity = [0, 0, 0];
  // The nearest one with an empty saddle is the one he stands in.
  if (!enter(g, p)) return;
  // In the saddle and not in the middle of the horse, exactly where the game will have him a tick later, or the picture jumps half a metre and back.
  const side = -handling.horse.width * 0.48, fore = 0.4, dx = -Math.sin(v.yaw), dz = -Math.cos(v.yaw);
  p.position = [v.position[0] - dz * side + dx * fore, v.position[1] + 0.15, v.position[2] + dx * side + dz * fore];
  if (far) { p.yaw = v.yaw; g.events.push({ type: 'brought', player: p.id, yaw: p.yaw }); }
}
export const riding = (c: C) => c.piece('pen0') > 0 && c.counters['ride/over'] === undefined;
const saddled = (c: C) => {
  const on = c.players.filter((p) => p.vehicle !== null && String(host(c).s.vehicles[p.vehicle]?.tag ?? '').startsWith('ride')).length;
  if (!on) return false;
  // Four seconds of one horse dancing under its rider, and the others go too.
  return on === c.players.length || (c.counters['ride/waits'] = (c.counters['ride/waits'] ?? 0) + 1) > 120;
};
export function ride(c: C) {
  const g = host(c), { s } = g, t = c.piece('pen0');
  if (c.id === 'ride' && c.big !== 'over') {
    // Turn only the horses that have riders into vehicles. A late arrival
    // starts beside the file at its current beat, never back in the hall.
    for (let k = 0; k < c.players.length; k++) {
      if (!horseOf(c, k)) {
        const { at, yaw } = rider(k, t);
        c.act({ vehicle: 'horse', at, yaw, tag: 'ride' + k });
      }
      // While they wait, an early rider could steer out through the low rails
      // and be snapped four metres back at the horn. Release with the first step.
      const v = horseOf(c, k);
      if (v) v.throttleLocked = t === 0;
    }
  }
  if (c.big !== '' && c.big !== 'over') for (let k = 0; k < HORSES; k++) { const v = horseOf(c, k); if (v) v.health = 150; }
  if (c.big === 'go' || riding(c)) c.players.forEach((p, i) => {
    mount(c, i);
    if (p.vehicle === null) return;
    const tag = s.vehicles[p.vehicle].tag;
    if (!tag?.startsWith('ride')) return;
    // Keep each rider on their own horse, even if two let go together.
    c.counters['ride/seat/' + p.id] = p.vehicle;
    // Start only occupied pens. Use the leader's exact departure tick even
    // if the rider joined after the start, so the other horses need not move.
    const course = g.world.course!, starts = course.state.starts;
    starts[course.piece('pen' + tag.slice(4))] ||= starts[course.piece('pen0')];
  });
  if (!riding(c)) return;
  // The loose ones in front go through first, two seconds ahead. So every rider's own machine knows in time that the wall is gone.
  if (t > AT.pool - 2.6 && mark(c, 'ride/wall')) breaks(c, -1182.6, 22.7, 73.5, 1.2);
  if (t > AT.pool + 0.1 && mark(c, 'ride/water')) c.act({ signal: 'ride/water' });
  if (t > AT.glass - 1.7 && mark(c, 'ride/glass')) { breaks(c, -1209.5, 22.9, 75.8, 1.2); c.act({ signal: 'ride/glass' }); }
  // A horse that has got caught on something is back in its place.
  for (let k = 0; k < HORSES; k++) {
    if (!c.piece('pen' + k)) continue;
    // Where it belongs at its own tick: while its rider's line is stuck it waits, and it comes after by itself.
    const h = horseOf(c, k), late = h?.clock === undefined ? 0 : Math.max(0, s.time - h.clock) / 30, r = rider(k, Math.max(0, t - late));
    if (!h || late > 0.12 || (Math.hypot(h.position[0] - r.at[0], h.position[2] - r.at[2]) < 1.5 && h.position[1] > r.at[1] - 0.4)) continue;
    h.position = [r.at[0], r.at[1] + 0.05, r.at[2]];
    h.yaw = r.yaw;
    h.speed = 0;
    c.counters['ride/caught'] = (c.counters['ride/caught'] ?? 0) + 1;
  }
  // Whoever stands in the way of a horse does not stand there long. Nor on its pen: he would be carried through the whole house.
  const v = s.army.view;
  for (let k = 0; k < HORSES; k++) {
    if (!c.piece('pen' + k)) continue;
    const r = rider(k, t), c0 = Math.cos(r.yaw), s0 = Math.sin(r.yaw);
    for (let i = 0; i < v.count; i++) {
      if (!(s.army.hp[i] > 0) || v.engine[i] || Math.abs(v.y[i] - r.at[1]) > 1.6) continue;
      const x = v.x[i] - r.at[0], z = v.z[i] - r.at[2], across = x * c0 - z * s0, along = x * s0 + z * c0;
      if (Math.abs(across) < 1.35 && Math.abs(along) < 2.2) wound(g, i, 400, [(across > 0 ? 5 : -5) * c0 - s0 * 3, 2.5, (across > 0 ? -5 : 5) * s0 - c0 * 3], 'vehicle');
    }
  }
  // On the grass they fall into a walk, and then the horses are theirs.
  if (t >= RIDE && mark(c, 'ride/over')) for (let k = 0; k < HORSES; k++) c.act({ piece: 'pen' + k, do: 'remove' });
}
const seat = (k: number): Spot => ({ on: 'pen' + k, at: [0, 0.05, 0] });
const seats = Array.from({ length: HORSES }, (_, k) => seat(k)), beside: Spot[] = stands.map(({ at, yaw }) => [at[0] - Math.cos(yaw) * 1.7, at[1], at[2] + Math.sin(yaw) * 1.7]);
const row: Vec3 = [(stands[0].at[0] + stands[2].at[0]) / 2, 22.4, (stands[0].at[2] + stands[2].at[2]) / 2];
export const theRide: Big = {
  place: 'horses',
  late: beside,
  steps: [
    // The hall is empty but for four that were saddled for the king, and somebody is closing the doors.
    { id: 'saddles', matters: { at: row, half: [4, 1.5, 4], pull: 1, wider: 3 }, stand: beside, men: 'busy', actions: [{ signal: 'ride/saddles' }] },
    { id: 'go', after: 4, when: saddled, atMost: 13, matters: { at: [-1126.5, 22.6, 63.8], half: [3, 1.7, 3], pull: 1, wider: 8 }, late: seats, men: 'look', actions: [{ piece: 'pen0', do: 'start' }, { signal: 'ride/go' }, lines.ride] },
    { id: 'corner', after: AT.door + 0.9, matters: { at: [-1153.6, 22.6, 53.4], half: [3.6, 1.7, 3.4], pull: 1, wider: 8 }, late: seats, men: 'look', actions: [{ signal: 'ride/corner' }] },
    { id: 'wall', after: AT.corner + 0.6 - AT.door - 0.9, matters: { at: [-1178.4, 22.6, 68.4], half: [1.6, 1.5, 1.6], pull: 1, wider: 8 }, late: seats, men: 'look', actions: [lines.pool] },
    { id: 'pool', after: AT.pool - 0.9 - AT.corner - 0.6, matters: { at: [-1203, 22.4, 75.8], half: [7, 2.2, 5], pull: 1, wider: 8 }, late: seats, men: 'look' },
    { id: 'sun', after: AT.glass - 0.2 - AT.pool + 0.9, matters: { at: [-1224, 21.4, 70], half: [6, 3.6, 7], pull: 1, wider: 10 }, late: seats, men: 'look', actions: [{ signal: 'ride/sun' }] },
    { id: 'grass', after: 2.6, matters: { at: [-1221, 24, 41], half: [7, 2.4, 6], pull: 1, wider: 8 }, late: seats, men: 'busy', actions: [{ signal: 'ride/grass' }] },
    { id: 'free', after: AT.field - AT.glass - 2, matters: { at: [-1252, 23.4, -2], half: [9, 4, 9], pull: 0.7, wider: 8 }, late: seats, men: 'busy', actions: [lines.free], lasts: RIDE - AT.field + 1.4 },
  ],
};
