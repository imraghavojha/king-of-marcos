import type { Block, CourseDef, Key, Piece } from '../../../src/shared/course.ts';
import type { Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { wound } from '../../../src/sim/combat.ts';
import { LOOSE } from '../../../src/sim/rest.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { enter, exit } from '../../../src/sim/vehicles.ts';
import { host, mark } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { solid, standing } from './herd.ts';
import { areas, hall } from './places.ts';
import { TIES } from './life.ts';
import { out } from './works.ts';

// Out of the king's stable on four of his own horses: through the lobby and the corridor, down the ramp into the pool, through the
// west glass and into the low sun. Everybody sits on a real horse with both hands free. What carries it is a pen of its own that
// nobody sees, so it stays on the way whatever its rider does, and he can still move a little inside it. See PLAN.md.
type C = MissionContext;
export const HORSES = 4, GAP = 3.9;
const WADE = 19.95;
/** Measured in the real building: wide enough for a horse everywhere. Height is where the hooves are. */
const WAY: Vec3[] = [
  hall(26, -1.5), hall(12, -1.5), hall(-4, -1.5), [-1114.6, 21.09, 73.6], [-1125.6, 21.09, 64], [-1131, 21.09, 61.8], [-1135, 21.09, 62], [-1139.6, 21.09, 63.1], [-1144.4, 21.09, 62.2], [-1150, 21.09, 57.6], [-1152.6, 21.09, 54.6], [-1155, 21.09, 51.7], [-1157.5, 21.09, 49.8],
  [-1160.1, 21.09, 49.8], [-1162.1, 21.09, 51.6], [-1164.3, 21.09, 54], [-1168, 21.09, 58.2], [-1174, 21.09, 64.1], [-1178, 21.09, 68.1], [-1181, 21.09, 71.8], [-1182.5, 21.1, 73.4], [-1184.4, 21.12, 74.6], [-1186.6, 21.15, 75.2], [-1189.4, 20.3, 75.7], [-1192, WADE, 76.6], [-1195.2, WADE, 78.1], [-1197.8, WADE, 78.7],
  // Up the steps of the pool between their handrail and the wall. Straight on it went through the rail.
  [-1200, 20.12, 77.95], [-1201.5, 20.6, 76.6], [-1202.95, 21.1, 75.5], [-1204.9, 21.35, 75.05], [-1207.2, 21.55, 75.3], [-1209.6, 21.95, 75.8],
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
/** Metres to each side that the middle of a horse has. With more it went wide in the bends, through a column and the jamb of a door. */
const SLACK = 0.5;
/** Metres a tick with which somebody dead slides off a pen. */
const OFF = 0.3;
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
  return { id: 'pen' + k, at: [from.at[0], from.at[1] + 0.03, from.at[2]], yaw: from.yaw, keys, blocks: [rail([0, -0.06, 0], [1.1, 0.06, 1.85]), rail([-SLACK, 0.17, 0], [0.05, 0.2, 1.9]), rail([SLACK, 0.17, 0], [0.05, 0.2, 1.9]), rail([0, 0.17, -1.9], [1.15, 0.2, 0.05]), rail([0, 0.17, 1.9], [1.15, 0.2, 0.05])] };
};
export const stands = Array.from({ length: HORSES }, (_, k) => rider(k, 0));
/** Five without riders that run before them: metres ahead of the first, and to the side. They wait in the same row from the first look into the hall,
 * and the herd passes between the second and the third (tests/missions/herd-15.test.ts). */
export const LOOSE_ONES = [[4.6, 0.6], [8.6, -0.6], [17.4, 0.4], [21.2, -0.5], [25.2, 0.5]] as const;
/** Where one of them is, t seconds after the riders went. Null once it is over the grass. */
export function runs(k: number, t: number): { at: Vec3; yaw: number; speed: number } | null {
  const [ahead, side] = LOOSE_ONES[k];
  // Those in front go first, and on the grass they spread.
  const own = Math.max(0, t + 0.35), over = Math.max(0, t - RIDE), d = gone(own) + ahead + over * 11.5, wide = d > LONG - 62 ? 1 + (d - (LONG - 62)) * 0.09 : 1;
  if (d > LONG + 40) return null;
  const a = way(d - 1.1), b = way(d + 1.1), end = way(LONG - 2.4), last = way(LONG), out = Math.max(0, d - LONG), ex = last[0] - end[0], ez = last[2] - end[2], el = Math.hypot(ex, ez) || 1;
  const yaw = out > 0 ? Math.atan2(-ex, -ez) : Math.atan2(a[0] - b[0], a[2] - b[2]), p = way(d);
  return { at: [p[0] + (ex / el) * out + Math.cos(yaw) * side * wide, p[1], p[2] + (ez / el) * out - Math.sin(yaw) * side * wide], yaw, speed: t > 0 ? 11 : 0 };
}
const five: Piece = { id: 'five', at: hall(0, 0), blocks: LOOSE_ONES.flatMap((_, k) => solid(hall(0, 0), runs(k, -1)!)), keys: [] };
export const course: CourseDef = { pieces: [...Array.from({ length: HORSES }, (_, k) => pen(k)), standing, five] };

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
  // Back into the saddle he had. He got off one horse and sat on another in the same tick, four metres away.
  // Whoever had none: the room keeps each player's slot when somebody ahead leaves. The roster shifts.
  let v = horseOf(c, c.counters['ride/on/' + p.id] ?? p.id);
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
/** Metres from the middle of the field. Further off he is still in the house or before its door. */
const OUT = 90;
/**
 * Whoever begins after the ride, from the list of acts, begins where it ends: the four are out on the grass and nothing holds them any more. He stood in
 * the hall before a horse whose hooves were on the rails of its pen, and could not ride a metre.
 */
function arrived(c: C) {
  mark(c, 'ride/over');
  for (const piece of ['five', ...stands.map((_, k) => 'pen' + k)]) c.act({ piece, do: 'remove' });
  for (let k = 0; k < HORSES; k++) { const h = horseOf(c, k); if (h) h.throttleLocked = false; }
  // Somebody is out there on foot already: no horse comes out of nothing beside him. They wait in the hall, and nothing holds them.
  if (c.players.some((p) => Math.hypot(p.position[0] - areas.centre.center[0], p.position[2] - areas.centre.center[2]) < OUT)) return;
  for (let k = 0; k < HORSES; k++) {
    const h = horseOf(c, k), { at: [x, y, z], yaw } = rider(k, RIDE);
    if (!h) continue;
    // placed: the first tick of an act that nobody has come to by himself.
    h.position = [x, host(c).world.groundHeight(x, z, y + 1), z];
    h.yaw = yaw;
    h.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    h.velocity = [0, 0, 0];
    h.speed = 0;
    delete h.chassis;
  }
  if (c.id === 'field') c.players.forEach((_, i) => mount(c, i));
}
export function ride(c: C) {
  const g = host(c), { s } = g, t = c.piece('pen0');
  if (!['stable', 'ready', 'stampede', 'ride'].includes(c.id) && t <= 0 && s.counters['ride/over'] === undefined) arrived(c);
  // The pens keep these four on their marks. Leave them solid, but keep the
  // saddles unavailable until the court clears, including to late arrivals.
  if (c.id === 'stable' || c.id === 'ready' || c.id === 'stampede' || c.id === 'ride') {
    const ready = c.id === 'ride' || s.next === 'ride' || (c.id === 'stampede' && out(c));
    for (let k = 0; k < HORSES; k++) {
      const v = horseOf(c, k);
      if (!v) continue;
      if (!ready) c.counters['shut/' + v.id] = c.tick + 2;
      else delete c.counters['shut/' + v.id];
      if (c.big !== 'over') v.health = 150;
      // The way is hers until they are on the grass. With the reins in his hands she stood on the rail of her pen before they went, and at the steps of the pool the handrail took her off it.
      if (s.counters['ride/over'] === undefined) v.throttleLocked = true;
    }
    // The two that the grooms have tied up do not run with the herd: whoever got on one stood between the door and the cabinets.
    for (const { tag } of TIES) { const v = c.vehicle(tag); if (v) c.counters['shut/' + v.id] = c.tick + 2; }
  }
  // Whoever has got on stays on: a second press of the same key put them off again, and they stood beside the horse until the others left.
  if (c.big === 'saddles' || c.big === 'go' || riding(c)) for (const p of c.players) {
    const v = p.vehicle === null ? undefined : s.vehicles[p.vehicle], k = v?.tag?.startsWith('ride') ? +v.tag.slice(4) : -1;
    if (!v || !(k >= 0)) continue;
    c.counters['ride/on/' + p.id] = k;
    c.counters['stays/' + v.id] = c.tick + 2;
    if (c.big === 'saddles') c.counters['ride/up/' + p.id] = 1;
  }
  if (c.big === 'go' || riding(c)) c.players.forEach((_, i) => mount(c, i));
  else if (c.big === 'saddles') c.players.forEach((p, i) => { if (c.counters['ride/up/' + p.id]) mount(c, i); });
  if (!riding(c)) return;
  // The loose ones in front go through first, two seconds ahead. So every rider's own machine knows in time that the wall is gone.
  if (t > AT.pool - 2.6 && mark(c, 'ride/wall')) breaks(c, -1182.6, 22.7, 73.5, 1.2);
  if (t > AT.pool + 0.1 && mark(c, 'ride/water')) c.act({ signal: 'ride/water' });
  if (t > AT.glass - 1.7 && mark(c, 'ride/glass')) { breaks(c, -1209.5, 22.9, 75.8, 1.2); c.act({ signal: 'ride/glass' }); }
  // A horse that has got caught on something is back in its place.
  for (let k = 0; k < HORSES; k++) {
    // Where it belongs at its own tick: while its rider's line is stuck it waits, and it comes after by itself.
    const h = horseOf(c, k), late = h?.clock === undefined ? 0 : Math.max(0, s.time - h.clock) / 30, r = rider(k, Math.max(0, t - late));
    if (!h || late > 0.12) continue;
    if (Math.hypot(h.position[0] - r.at[0], h.position[2] - r.at[2]) < 1.5 && h.position[1] > r.at[1] - 0.4) {
      // Whoever danced about in front of the stand came onto its pen from the side, and went the whole way on the edge of it, a metre beside the way. She comes in step by step.
      const rx = Math.cos(r.yaw), rz = -Math.sin(r.yaw), aside = (h.position[0] - r.at[0]) * rx + (h.position[2] - r.at[2]) * rz, back = Math.sign(aside) * Math.min(0.07, Math.max(0, Math.abs(aside) - 0.3));
      // placed: seven centimetres a tick at most.
      if (back) h.position = [h.position[0] - rx * back, h.position[1], h.position[2] - rz * back];
      continue;
    }
    // placed: something has thrown her off her pen, and the others are gone before she is back by herself. She is there again at once, and for whoever sits on her that is a blink.
    h.position = [r.at[0], r.at[1] + 0.05, r.at[2]];
    h.velocity = [0, 0, 0];
    for (const id of h.occupants) if (s.players[id]) g.events.push({ type: 'brought', player: id, yaw: r.yaw });
    h.yaw = r.yaw;
    h.speed = 0;
    c.counters['ride/caught'] = (c.counters['ride/caught'] ?? 0) + 1;
  }
  // Whoever stands in the way of a horse does not stand there long. Nor on its pen: he would be carried through the whole house.
  const v = s.army.view;
  for (let k = 0; k < HORSES; k++) {
    const r = rider(k, t), c0 = Math.cos(r.yaw), s0 = Math.sin(r.yaw);
    for (let i = 0; i < v.count; i++) {
      if (v.engine[i] || Math.abs(v.y[i] - r.at[1]) > 1.6) continue;
      const x = v.x[i] - r.at[0], z = v.z[i] - r.at[2], across = x * c0 - z * s0, along = x * s0 + z * c0;
      if (!(s.army.hp[i] > 0)) {
        // Whoever lies dead on the pen slips off its side and stays where he fell: two of them went with the horse from the lobby to the pool.
        if (Math.abs(across) > 1.5 || Math.abs(along) > 2.3) continue;
        const side = across > 0 ? OFF : -OFF;
        // placed: a dead man slides off the pen, step by step.
        v.x[i] += side * c0; v.z[i] -= side * s0;
        s.army.aboard[i] = LOOSE;
        continue;
      }
      if (Math.abs(across) < 1.35 && Math.abs(along) < 2.2) wound(g, i, 400, [(across > 0 ? 5 : -5) * c0 - s0 * 3, 2.5, (across > 0 ? -5 : 5) * s0 - c0 * 3], 'vehicle');
    }
  }
  // On the grass they fall into a walk, and then the horses are theirs.
  if (t >= RIDE && mark(c, 'ride/over')) for (let k = 0; k < HORSES; k++) { c.act({ piece: 'pen' + k, do: 'remove' }); const h = horseOf(c, k); if (h) h.throttleLocked = false; }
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
    { id: 'go', after: 2.4, when: saddled, atMost: 13, matters: { at: [-1126.5, 22.6, 63.8], half: [3, 1.7, 3], pull: 1, wider: 8 }, late: seats, men: 'look', actions: [{ piece: 'five', do: 'remove' as const }, ...stands.map((_, k) => ({ piece: 'pen' + k, do: 'start' as const })), { signal: 'ride/go' }, lines.ride] },
    { id: 'corner', after: AT.door + 0.9, matters: { at: [-1153.6, 22.6, 53.4], half: [3.6, 1.7, 3.4], pull: 1, wider: 8 }, late: seats, men: 'look', actions: [{ signal: 'ride/corner' }] },
    { id: 'wall', after: AT.corner + 0.6 - AT.door - 0.9, matters: { at: [-1178.4, 22.6, 68.4], half: [1.6, 1.5, 1.6], pull: 1, wider: 8 }, late: seats, men: 'look' },
    // The wall is open by now. Said a step earlier, the line stood before bare bricks.
    { id: 'pool', after: AT.pool - 0.9 - AT.corner - 0.6, matters: { at: [-1203, 22.4, 75.8], half: [7, 2.2, 5], pull: 1, wider: 8 }, late: seats, men: 'look', actions: [lines.pool] },
    { id: 'sun', after: AT.glass - 0.2 - AT.pool + 0.9, matters: { at: [-1224, 21.4, 70], half: [6, 3.6, 7], pull: 1, wider: 10 }, late: seats, men: 'look', actions: [{ signal: 'ride/sun' }] },
    { id: 'grass', after: 2.6, matters: { at: [-1221, 24, 41], half: [7, 2.4, 6], pull: 1, wider: 8 }, late: seats, men: 'busy', actions: [{ signal: 'ride/grass' }] },
    { id: 'free', after: AT.field - AT.glass - 2, matters: { at: [-1252, 23.4, -2], half: [9, 4, 9], pull: 0.7, wider: 8 }, late: seats, men: 'busy', actions: [lines.free], lasts: RIDE - AT.field + 1.4 },
  ],
};
