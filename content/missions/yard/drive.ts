import type { Action, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Block, Piece } from '../../../src/shared/course.ts';
import { Button as B, type InputFrame, type Vec3, type VehicleId, type VehicleState } from '../../../src/shared/types.ts';
import { hands } from '../../../src/sim/vehicles.ts';

// The driving course: one thing after the other that a car has to do, as data. ?mission=yard-drive&car=2 shows all of it in one go,
// with the player as a passenger. The same stations on a flat plain give the numbers in src/shared/CAR.md: tests/sim/driving.
// Never shown to players.

/** Metres along the course and to the right of its middle. */
type Spot = readonly [along: number, right: number];
export interface Station {
  id: string;
  /** What one should see. Whoever judges the film asks this. */
  look: string;
  kind: VehicleId;
  /** Where it starts, degrees to the right of straight on, and how fast, km/h. */
  from: Spot; turned?: number; speed: number;
  /** Lets go of it after so many seconds. */
  seconds: number;
  /** People in it besides the one who watches, and cargo in kg. */
  people?: number; cargo?: number;
  rain?: true;
  /** It steers along these points, as fast as `pace` in km/h. */
  way: readonly Spot[]; pace: number;
  /** From this many metres along on (`at`), or this many seconds on (`t`), for `lasts` seconds, the keys are these and nothing else. */
  keys?: readonly { at?: number; t?: number; lasts: number; x?: number; y?: number; hand?: true }[];
  /** What stands in its way. Men stand from the start of the station on. */
  men?: readonly { at: Spot; count: number }[];
  cars?: readonly { kind: VehicleId; at: Spot; turned: number }[];
}
/** Half a circle or less, from a spot on, with this radius to the right. */
const bend = (l: number, b: number, radius: number, degrees: number): Spot[] => Array.from({ length: Math.ceil(degrees / 6) + 1 }, (_, n) => { const a = (n * 6 * Math.PI) / 180; return [l + radius * Math.sin(a), b + radius * (1 - Math.cos(a))] as Spot; });
const GATES = [60, 78, 96, 114, 132, 150] as const;
export const STATIONS: readonly Station[] = [
  { id: 'start and brake', look: 'Squats under the gas, sinks on its nose under the brake, and rocks back once when it stands.', kind: 'pickup', from: [10, -6], speed: 0, seconds: 12, way: [[400, -6]], pace: 200, keys: [{ t: 0, lasts: 6.5, y: 1 }, { t: 6.5, lasts: 2.9, y: -1 }, { t: 9.4, lasts: 9 }] },
  { id: 'slalom', look: 'The body leans out of each turn, a moment late, and comes back through the middle. No tyre screams.', kind: 'sedan', from: [30, 3], speed: 45, seconds: 11, way: [...GATES.map((l, n) => [l, n % 2 ? 0.3 : 5.7] as Spot), [180, 3], [260, 3]], pace: 45 },
  { id: 'long bend', look: 'Leans and stays leaned, all four tyres at work, the nose pushes a little.', kind: 'pickup', from: [80, -13], speed: 58, seconds: 7, way: [[110, -13], ...bend(120, -13, 52, 62)], pace: 58 },
  { id: 'handbrake turn', look: 'The tail comes round, smoke from the rear tyres, it stops across the road and drives off the way it came.', kind: 'sedan', from: [350, 16], speed: 55, seconds: 11, way: [[300, 14], [200, 14]], pace: 45, keys: [{ t: 0, lasts: 0.8, y: 1 }, { t: 0.8, lasts: 1.5, x: 1, hand: true }] },
  { id: 'kerb', look: 'First one front wheel goes up, then the other, then the tail. Each wheel by itself, the body a moment after.', kind: 'pickup', from: [170, 3], speed: 35, seconds: 5, way: [[260, 3]], pace: 35 },
  { id: 'wet corner', look: 'The same bend in the rain with too much gas: the tail steps out, is caught, and does not snap back twice.', kind: 'pickup', from: [80, -13], speed: 50, seconds: 8, rain: true, way: [[110, -13], ...bend(120, -13, 52, 62)], pace: 50, keys: [{ t: 3, lasts: 0.8, x: 1, y: 1, hand: true }] },
  { id: 'jump', look: 'Nose up on the ramp, nose down in the air, front wheels first, springs to the stop, one bounce.', kind: 'pickup', from: [190, 3], speed: 65, seconds: 5, way: [[400, 3]], pace: 65, people: 1 },
  { id: 'fence', look: 'Planks fly, the car loses a little speed and has something to show for it.', kind: 'pickup', from: [295, 3], speed: 50, seconds: 4.5, way: [[400, 3]], pace: 50 },
  { id: 'men', look: 'One man costs little. A dozen in a row are a wall that stops it.', kind: 'pickup', from: [240, 14], speed: 50, seconds: 7, way: [[400, 14]], pace: 50, men: [{ at: [285, 14], count: 1 }, { at: [310, 14], count: 14 }] },
  { id: 'car', look: 'Hits the other one from the side: this one drops from 50 to about 20 km/h at once, that one gives way within half a second and is pushed along. Both bent where they met.', kind: 'sedan', from: [355, 14], speed: 50, seconds: 6, way: [[430, 14]], pace: 50, cars: [{ kind: 'sedan', at: [392, 15.4], turned: 90 }] },
  { id: 'bus', look: 'Heavy. Takes its time, leans long, and pushes on when it brakes.', kind: 'bus', from: [80, -13], speed: 45, seconds: 11, way: [[110, -13], ...bend(120, -13, 52, 62)], pace: 45, keys: [{ t: 7, lasts: 2.4, y: -1 }, { t: 9.4, lasts: 9 }] },
  { id: 'four on the bed side', look: 'Four people and cargo: sits low behind, steers late, brakes long.', kind: 'pickup', from: [30, 3], speed: 45, seconds: 11, people: 3, cargo: 300, way: [...GATES.map((l, n) => [l, n % 2 ? 0.3 : 5.7] as Spot), [180, 3], [260, 3]], pace: 45 },
  { id: 'over', look: 'Two wheels up a ramp: it rolls onto its side or roof, slides, and is back on its wheels after some seconds.', kind: 'suburban', from: [265, 22], speed: 62, seconds: 12, way: [[440, 22]], pace: 62, keys: [{ t: 1.6, lasts: 10 }] },
];

/** What is always there: cones for the slalom, a kerb, a ramp, and a wedge for two wheels. All in metres of the course. */
interface Thing { at: Spot; half: Vec3; up: number; pitch?: number; look: Block['look'] }
export const THINGS: readonly Thing[] = [
  ...GATES.map((l, n): Thing => ({ at: [l, 3], half: [0.16, 0.35, 0.16], up: 0.35, look: n % 2 ? 'steel' : 'wood' })),
  { at: [195, 3], half: [5, 0.07, 3], up: 0.07, look: 'concrete' },
  { at: [235, 3], half: [2.4, 0.15, 4.1], up: 0.46, pitch: 0.16, look: 'wood' },
  { at: [292, 21.1], half: [0.6, 0.15, 5], up: 0.95, pitch: 0.22, look: 'steel' },
];
export const FENCE = { along: 330, right: 3, panels: 7 };

/** The hands of whoever drives along a way. Where it is in metres of the course, `turned` in radians to the right of straight on, `t` seconds since the start. */
export function steer(s: Station, l: number, b: number, turned: number, v: number, t: number, into: InputFrame): InputFrame {
  into.buttons = 0;
  const now = s.keys?.find((k) => (k.at !== undefined ? l >= k.at && l < k.at + k.lasts * v : t >= k.t! && t < k.t! + k.lasts));
  // The point as far ahead as it drives in most of a second. On the way, not at its corners.
  const reach = Math.max(5, v * 0.75);
  let best: Spot = s.way[s.way.length - 1], near = Infinity, from: Spot = s.from;
  let before = 0;
  const legs: { a: Spot; to: Spot; at: number; long: number }[] = [];
  for (const to of s.way) { const long = Math.hypot(to[0] - from[0], to[1] - from[1]); legs.push({ a: from, to, at: before, long }); before += long; from = to; }
  let on = 0;
  for (const g of legs) { const u = Math.max(0, Math.min(1, ((l - g.a[0]) * (g.to[0] - g.a[0]) + (b - g.a[1]) * (g.to[1] - g.a[1])) / (g.long * g.long || 1))), d = Math.hypot(g.a[0] + (g.to[0] - g.a[0]) * u - l, g.a[1] + (g.to[1] - g.a[1]) * u - b); if (d < near) { near = d; on = g.at + u * g.long; } }
  for (const g of legs) if (on + reach >= g.at) { const u = Math.min(1.5, (on + reach - g.at) / (g.long || 1)); best = [g.a[0] + (g.to[0] - g.a[0]) * u, g.a[1] + (g.to[1] - g.a[1]) * u]; }
  const want = Math.atan2(best[1] - b, best[0] - l), off = Math.atan2(Math.sin(want - turned), Math.cos(want - turned));
  into.moveX = now ? (now.x ?? 0) : Math.max(-1, Math.min(1, off * (2 + v * 0.16)));
  into.moveY = now ? (now.y ?? 0) : v < s.pace / 3.6 - 0.3 ? 1 : v > s.pace / 3.6 + 1.5 ? -0.4 : 0.25;
  if (now?.hand) into.buttons = B.crouch;
  return into;
}

// ---- On the map: a wide road of concrete and asphalt, 420 m without a wall
export const PLACE = { x: 1325, z: 1050, yaw: 2.35619449 };
const S = Math.sin(PLACE.yaw), C = Math.cos(PLACE.yaw);
export const there = ([l, b]: Spot, y = -37): Vec3 => [PLACE.x - S * l + C * b, y, PLACE.z - C * l - S * b];
/** Measured on the map: how high the road is so far along. */
const ROAD: readonly (readonly [number, number])[] = [[0, -38.3], [100, -38.1], [160, -37.8], [220, -37.6], [280, -37.5], [420, -37.4]];
export const road = (l: number) => { const n = Math.max(1, ROAD.findIndex(([at]) => at >= l)), [a, y] = ROAD[n - 1], [b, z] = ROAD[n]; return y + ((z - y) * (l - a)) / (b - a); };
const piece: Piece = { id: 'things', at: there([0, 0], 0), yaw: PLACE.yaw, keys: [], blocks: THINGS.map((q): Block => ({ at: [q.at[1], road(q.at[0]) + q.up, -q.at[0]], half: q.half, pitch: q.pitch, look: q.look, surface: q.look === 'wood' ? 'wood' : 'concrete' })) };
const fence: CompiledBuilding = (() => {
  const { along, right, panels: n } = FENCE, panels = Array.from({ length: n }, (_, k): Panel => {
    const [x, y, z] = there([along, right + (k - (n - 1) / 2) * 2], road(along) + 0.6);
    return { kind: 'rail', surface: 'wood', build: 'woodPost', furnishing: true, storey: 1, center: [x, y, z], half: [1, 0.7, 0.05], yaw: PLACE.yaw, pitch: 0, health: 60, mass: 30, need: 0, supports: [], outline: null, opening: null };
  }), [x, y, z] = there([along, right], road(along));
  return { id: 150090, name: 'Fence', hero: false, enterable: false, min: [x - 9, y - 1, z - 9], max: [x + 9, y + 3, z + 9], panels };
})();

const PAUSE = 1.2;
const begins = STATIONS.map((_, n) => 2 + STATIONS.slice(0, n).reduce((t, s) => t + s.seconds + PAUSE, 0));
/** Seconds that the whole course takes. */
export const LASTS = begins[begins.length - 1] + STATIONS[STATIONS.length - 1].seconds + PAUSE;
const tag = (n: number) => 'drive/' + n;
const YAW = (degrees = 0) => PLACE.yaw - (degrees * Math.PI) / 180;
/** Which station it is after so many seconds. */
export const stationAt = (t: number) => { for (let n = STATIONS.length - 1; n >= 0; n--) if (t >= begins[n]) return n; return -1; };

/** Where a car is, seen from the course. */
export function onCourse(v: Pick<VehicleState, 'position'> & { yaw: number }): { l: number; b: number; turned: number } {
  const dx = v.position[0] - PLACE.x, dz = v.position[2] - PLACE.z;
  return { l: -dx * S - dz * C, b: dx * C - dz * S, turned: PLACE.yaw - v.yaw };
}
function lead(c: MissionContext) {
  const n = stationAt(c.elapsed);
  if (n < 0) return;
  const s = STATIONS[n], t = c.elapsed - begins[n], v = c.vehicle(tag(n));
  if (!v) {
    const actions: Action[] = [{ vehicle: s.kind, at: there(s.from, road(s.from[0]) + 0.02), yaw: YAW(s.turned), tag: tag(n) }, { weather: s.rain ? 'rain' : 'clear' }];
    for (const o of s.cars ?? []) actions.push({ vehicle: o.kind, at: there(o.at, road(o.at[0]) + 0.02), yaw: YAW(o.turned) });
    for (const m of s.men ?? []) for (let k = 0; k < m.count; k++) actions.push({ spawn: { unit: 'levy', at: there([m.at[0] + Math.floor(k / 7) * 0.9, m.at[1] + (k % 7) * 0.7 - (m.count > 1 ? 2.1 : 0)], road(m.at[0])), yaw: PLACE.yaw + Math.PI, count: 1, fixed: true, pose: 'guard' } });
    // Nobody from the station before.
    for (let i = 0; i < 200; i++) c.retire(i);
    for (const a of actions) c.act(a);
    const it = c.vehicle(tag(n))!;
    it.speed = it.driveSpeed = s.speed / 3.6;
    // The first seat is empty: the course has the wheel, and whoever watches sits beside it.
    it.occupants.push(...Array.from({ length: 1 + (s.people ?? 0) }, (_, k) => 90 + k));
    hands.set(it, { frame: { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }, wet: s.rain ? 1 : 0, cargo: s.cargo });
    for (const p of c.players) {
      const old = c.vehicle(tag(n - 1));
      if (old) {
        // Out of the way of what comes next.
        old.occupants.length = old.speed = old.driveSpeed = old.slip = 0;
        // placed: a car of the driving course, which players never see.
        old.position = there([-6, -12 + n * 2.6], road(0));
        old.yaw = YAW();
        hands.delete(old);
        delete old.chassis;
      }
      it.occupants.push(p.id);
      p.vehicle = it.id;
      p.stance = 'driving';
    }
    return;
  }
  const at = onCourse(v), own = hands.get(v)!;
  if (t < s.seconds) steer(s, at.l, at.b, at.turned, Math.max(0, v.speed), t, own.frame!);
  else { own.frame!.moveX = own.frame!.buttons = 0; own.frame!.moveY = -1; }
}

export const drive: Mission = {
  id: 'yard-drive', start: there([6, -4], road(6)), yaw: PLACE.yaw,
  weapons: ['pistol'],
  areas: { near: { center: there([90, 0]), radius: 130 }, far: { center: there([310, 0]), radius: 150 } },
  setup: [{ weather: 'clear', hour: 9.5 }, { director: false }],
  course: { pieces: [piece] }, structures: [fence],
  objectives: [{ id: 'yard-drive', kind: 'survive', seconds: 100000, update: lead }],
};
