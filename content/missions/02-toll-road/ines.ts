import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { OwnCar } from '../../../src/shared/parked.ts';
import type { UnitId, Vec3, VehicleState } from '../../../src/shared/types.ts';
import { outline, withinVehicle } from '../../../src/shared/vehicle.ts';
import { lure } from '../../../src/sim/lure.ts';
import { anim as A } from '../../../src/sim/state.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, deck, NORTH, panel } from './places.ts';
import { lines } from './lines.ts';

// One of the eleven is missing. Ines has sat locked in her car since yesterday, in the queue that came from the south, and two men knock
// at her window and are very polite about it. Four ways to her: from car to car while they warm their hands, behind a horn that sticks at
// the other end, straight down the middle with a receipt, or loud. And then she opens the door, and the alarm goes off.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** The road south of the bridge falls a little. */
const south = (side: number, along: number): Vec3 => deck(side, along, -25.98 + (along + 100) * 0.0075 - (side > 6 ? 0.1 : 0));
export const SEDAN = south(9, -150);
/** Cars that stand where the queue stopped: [metres across, metres along, turn]. Southbound on the left, northbound on the right, the shoulder stays free. */
export const stopped: [number, number, number][] = [
  [-25, -108, 0.04], [-25.4, -117, -0.06], [-24.6, -128, 0.1], [-25, -140, 0], [-19.4, -112, 0.05], [-19.8, -123, -0.12], [-19.2, -133, 0.03], [-19.6, -147, 0.08], [-19.4, -160, -0.04],
  [-11.6, -127, 1.1],
  [-5.4, -110, 0.02], [-5, -121, 0.14], [-5.6, -134, -0.05], [-5, -147, 0.03], [-5.4, -159, 0], [-0.9, -115, -0.08], [-1, -128, 0.05], [-0.9, -152, 0.04], [3.4, -108, 0], [3.2, -120, -0.1], [3.6, -131, 0.06],
];
export const stoppedAt = stopped.map(([side, a]) => south(side, a));
/** Which way each of them faces. */
export const stoppedYaw = (k: number) => NORTH + (stopped[k][0] < -15 ? Math.PI : 0) + stopped[k][2];
const KINDS = ['midsize00', 'hatch90', 'estate', 'compact10', 'crossover', 'economy', 'coupe'];
export const southQueue: OwnCar[] = stoppedAt.map((at, k) => ({ at, yaw: stoppedYaw(k), seed: 7103 + k * 1319, model: KINDS[(k * 3) % KINDS.length], mood: k % 4 === 2 ? 1 : 0 }));
/** The one whose horn sticks. */
export const HORN = 0;
/** Where the two warm their hands, with their backs to her. */
export const DRUM_FIRE = south(2.2, -141);
const KNOCK = [south(7, -150.3), south(6.6, -148.9)], WARM = [south(3.1, -142.3), south(4, -141.6)];
/** Seconds: at the window, on the way, at the fire, and back. */
export const ROUND = { knocks: 15, goes: 22, warm: 35, back: 42 } as const;
export const roundAt = (seconds: number) => { const t = seconds % ROUND.back; return t < ROUND.knocks ? 'knocks' : t < ROUND.goes ? 'goes' : t < ROUND.warm ? 'warm' : 'back'; };

export const CREW = ['knock', 'trunks', 'seats', 'lanterns'] as const;
const man = (unit: UnitId, at: Vec3, looksAt: Vec3, group: string, pose: 'guard' | 'work' = 'work'): Action => ({ spawn: { unit, at, group, yaw: Math.atan2(at[0] - looksAt[0], at[2] - looksAt[2]), pose, fixed: true } });
/** Who goes through the cars. They look into them, and not at the bank. */
export const pickers: Action[] = [
  man('levy', KNOCK[0], SEDAN, 'knock', 'guard'), man('porter', KNOCK[1], SEDAN, 'knock', 'guard'),
  man('looter', south(-17.2, -124.4), south(-19.8, -124.4), 'trunks'), man('looter', south(-19.4, -119.8), south(-19.8, -123), 'trunks'),
  man('looter', south(1.2, -115), south(-0.9, -115), 'seats'), man('porter', south(-3, -117.4), south(-0.9, -115), 'seats'),
];
export const patrolWay: Vec3[] = [south(-13.5, -112), south(-13.5, -140), south(-13.5, -164), south(6.4, -165), south(6.4, -128), south(6.4, -106)];
export const props = [
  { id: 'ines/window', at: [SEDAN[0], SEDAN[1] + 1.7, SEDAN[2]] as Vec3, via: 'use' as const, radius: 3.7, says: 'Knock on window', work: 0.8, actions: [] as Action[] },
  { id: 'horn/stuck', at: [stoppedAt[HORN][0], stoppedAt[HORN][1] + 1.7, stoppedAt[HORN][2]] as Vec3, via: 'use' as const, radius: 3.2, says: 'Lean on the horn', work: 0.5, actions: [] as Action[] },
];
export const closed: Action[] = [{ vehicle: 'sedan', at: SEDAN, yaw: NORTH, tag: 'ines' }, ...props.map(({ id }): Action => ({ setProp: id, active: false }))];

export const opened = (c: C) => c.counters['ines/open'] !== undefined;
export const inesHome = (c: C) => c.counters['ines/home'] !== undefined;
/** She stands in front of him. */
export const inesAtWalt = (c: C) => { const a = c.person('ines'), b = c.person('walt'); return !!a && !!b && inesHome(c) && flat(a.position, b.position) < 4.5; };
const DOOR = areas.bar.center as Vec3, TABLE: Vec3 = [2375.8, -28.1, -361.2];
/** Nobody drives it as long as somebody sits in it who will not open. */
const LOCKED = 90;

/** Men who are up, near a place. */
export function threat(c: C, at: Vec3, metres: number) {
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && Math.abs(v.x[i] - at[0]) < metres && Math.abs(v.z[i] - at[2]) < metres && Math.abs(v.y[i] - at[1]) < 2.5) return true;
  return false;
}
/** Somebody with a receipt who walks like somebody with a receipt. */
export const paid = (c: C) => c.counters['life/receipt/used'] !== undefined && c.counters['life/receipt/void'] === undefined && !c.players.some((p) => p.health > 0 && Math.hypot(p.velocity[0], p.velocity[2]) > fit(6.2));

/** What they see, and what they do as long as they see nothing. */
function posts(c: C) {
  const g = host(c), a = g.s.army, v = a.view, codes = CREW.map((id) => a.groups.indexOf(id)), pass = paid(c), t = c.tick / 30, does = roundAt(t);
  if (c.counters['life/receipt/used'] !== undefined && c.noise > 24 && c.near(south(-6, -135), 75)) mark(c, 'life/receipt/void');
  let k = 0, up = false;
  for (let i = 0; i < v.count; i++) {
    const group = a.group[i], n = codes.indexOf(group);
    if (n < 0 || group < 0 || !(a.hp[i] > 0)) { if (n === 0 && group >= 0) k++; continue; }
    if (!v.pose[i]) { up = true; if (n === 0) k++; continue; }
    // Rain in their eyes, and a lantern in front of them. Whoever has paid is nobody's business at all.
    if (pass) a.wits[i] = 0;
    else if (c.tick % 6 === 0 && a.wits[i] < 80) a.wits[i] = Math.max(0, a.wits[i] - 3);
    if (n !== 0) continue;
    const me = k++ % 2;
    if (a.wits[i] >= 25 || a.startle[i] || a.flinch[i] || g.s.lures.some((l) => l.slot === i)) continue;
    const to = does === 'knocks' || does === 'back' ? KNOCK[me] : WARM[me], look = does === 'knocks' || does === 'back' ? SEDAN : DRUM_FIRE, dx = to[0] - v.x[i], dz = to[2] - v.z[i], way = Math.hypot(dx, dz);
    if (way > 0.1) {
      const step = Math.min(way, 1.5 / 30);
      v.x[i] += (dx / way) * step; v.z[i] += (dz / way) * step; v.y[i] = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4);
      v.anim[i] = A.walk; v.phase[i] = (v.phase[i] + 0.033) % 1; v.yaw[i] = Math.atan2(-dx, -dz);
      continue;
    }
    // He knocks, waits as long as one waits, and knocks again.
    const anim = does === 'knocks' ? (me === 0 && t % 5 < 1.6 ? A.operate : A.idle) : A.idle;
    if (v.anim[i] !== anim) v.phase[i] = 0;
    v.anim[i] = anim; v.phase[i] = (v.phase[i] + 0.024) % 1; v.yaw[i] = Math.atan2(v.x[i] - look[0], v.z[i] - look[2]);
  }
  if (up && !opened(c) && mark(c, 'ines/seen')) c.act({ signal: 'ines/seen' });
}
/** Everybody up, whatever they were doing. */
const wake = (c: C) => CREW.forEach((group) => c.act({ group, pose: 'join' }));

function stepsOut(c: C, at: Vec3) {
  const g = host(c), ride = g.s.vehicles[c.counters['ines/in'] - 1], door = ride && doorOf(c, ride, 1), x = door ? door[0] : at[0] - 0.786 * 1.9, z = door ? door[2] : at[2] - 0.619 * 1.9;
  delete c.counters['ines/in'];
  c.act({ person: 'ines', kind: 'neighbour', at: [x, g.world.groundHeight(x, z, at[1] + 1.2), z] });
  c.act({ signal: 'ines/afoot' });
  if (mark(c, 'said/inesWalks')) c.act(lines.inesWalks);
}
/** The next corner on the short way round a car to its door. The errands plan a street, and lose her against its side when the door is three metres off. */
function round(ride: VehicleState & { yaw: number }, from: Vec3, to: Vec3): Vec3 {
  const { wide, front, back } = outline[ride.kind], w = wide + 0.35, [x, , z] = ride.position, co = Math.cos(ride.yaw), si = Math.sin(ride.yaw);
  const inner = (p: ArrayLike<number>): [number, number] => [(p[0] - x) * co - (p[2] - z) * si, -(p[0] - x) * si - (p[2] - z) * co];
  const at = (a: number[], b: number[], k: number) => a[1] + (b[1] - a[1]) * k / 12;
  const through = (a: number[], b: number[]) => { for (let k = 0; k <= 12; k++) if (Math.abs(a[0] + (b[0] - a[0]) * k / 12) < wide + 0.2 && at(a, b, k) < front + 0.2 && at(a, b, k) > -back - 0.2) return true; return false; };
  const a = inner(from), b = inner(to);
  if (!through(a, b)) return to;
  const side = Math.sign(a[0]) || 1, l = front + 0.4, m = -back - 0.4, end = Math.abs(l - a[1]) + Math.abs(l - b[1]) <= Math.abs(m - a[1]) + Math.abs(m - b[1]) ? l : m, far = [Math.sign(b[0]) * w, end], near = [side * w, end];
  const [across, fore] = through(a, far) ? near : far;
  return [x + co * across - si * fore, from[1], z - si * across - co * fore];
}
/** Free ground beside a car, at a door: on `side` of it if there is room (1 is the passenger's), else on the other one. */
function doorOf(c: C, ride: VehicleState & { yaw: number }, side: number): Vec3 | undefined {
  const g = host(c), [x, y, z] = ride.position, co = Math.cos(ride.yaw), si = Math.sin(ride.yaw);
  for (const k of [side, -side]) {
    // She sits on the right. On the left she comes out close to the door: farther than 1.6 m in one step the picture does not walk her, and she jumps.
    const across = k * (outline[ride.kind].wide + (k > 0 ? 0.51 : 0.27));
    for (const fore of [0, -0.8, 0.8]) {
      const X = x + co * across - si * fore, Z = z - si * across - co * fore, Y = g.world.groundHeight(X, Z, y + 0.55);
      if (Math.abs(Y - y) > 1 || g.world.blocked(X, Y, Z, 0.24, 1.65, true) || g.world.covered(x, y + 1, z, X, Y + 1, Z)) continue;
      if (g.s.vehicles.some(v => v !== ride && Math.abs(v.position[1] - Y) < 2 && withinVehicle(v, X, Z, 0.3))) continue;
      if (c.players.some(p => p.vehicle === null && flat(p.position, [X, Y, Z]) < 0.65)) continue;
      return [X, Y, Z];
    }
  }
}
// The arrival marker reaches the car park. The table is still on the
// far side of the dining room. Choose the clear door nearest the entrance.
function arrives(c: C) {
  const g = host(c), h = c.person('ines'), ride = g.s.vehicles[c.counters['ines/in'] - 1];
  if (!h && ride) {
    const [x, , z] = ride.position, at = doorOf(c, ride, (DOOR[0] - x) * Math.cos(ride.yaw) - (DOOR[2] - z) * Math.sin(ride.yaw) >= 0 ? 1 : -1);
    if (!at) return;
    c.act({ person: 'ines', kind: 'neighbour', at });
  }
  if (!mark(c, 'ines/home')) return;
  delete c.counters['ines/in'];
  delete g.s.errands.ines;
  if (h || ride) c.act({ person: 'ines', to: TABLE, pace: 'walk' });
  else c.act({ person: 'ines', kind: 'neighbour', at: TABLE });
  const v = c.vehicle('ines');
  if (v?.held === LOCKED) delete v.held;
  c.act({ signal: 'ines/home' });
}
/** Metres a second at seventy-four, with somebody's horn behind her. */
const RUNS = 2.7, BESIDE = 24;
/** She is in a car, or on foot on her way back. Either way she arrives, also if nobody goes with her. */
function onTheWay(c: C) {
  const g = host(c), n = c.counters, inside = n['ines/in'];
  if (inside !== undefined) {
    const v = g.s.vehicles[inside - 1];
    if (!v?.health) return stepsOut(c, v?.position ?? SEDAN);
    if (flat(v.position, DOOR) < 27 && Math.abs(v.speed) < 3) return arrives(c);
    if (v.occupants.length) n['ines/driven'] = c.tick;
    else if (since(c, 'ines/open') > 5 && !(since(c, 'ines/driven') >= 0 && since(c, 'ines/driven') < 4)) stepsOut(c, v.position);
    return;
  }
  const h = c.person('ines');
  if (!h) return stepsOut(c, SEDAN);
  if (flat(h.position, DOOR) < 4) return arrives(c);
  const ride = g.s.vehicles.find((v) => v.health > 0 && v.occupants.length > 0 && Math.abs(v.speed) < 3 && flat(v.position, h.position) < 5.5 && Math.abs(v.position[1] - h.position[1]) < 2);
  if (ride) {
    // To its door first, on her own feet: from up to five metres away she was on the seat in one step. Not for ever, if something is in the way.
    const door = doorOf(c, ride, 1), far = door ? flat(h.position, door) : 0;
    if (door && far > 0.25 && (n['ines/boards'] = (n['ines/boards'] ?? 0) + 1) < 150) {
      const next = round(ride, h.position, door), d = Math.max(0.001, flat(h.position, next)), step = Math.min(d, RUNS / 30), X = h.position[0] + (next[0] - h.position[0]) / d * step, Z = h.position[2] + (next[2] - h.position[2]) / d * step, Y = g.world.groundHeight(X, Z, h.position[1] + 0.5);
      // Past anything else that stands there the errands know the way.
      if (!g.s.vehicles.some((v) => withinVehicle(v, X, Z, v === ride ? 0.1 : 0.2) && Math.abs(v.position[1] - Y) < 1.5) && !g.world.blocked(X, Y, Z, 0.2, 1.6, true)) { delete g.s.errands.ines; h.mode = 'wait'; h.position = [X, Y, Z]; }
      else if (!g.s.errands.ines || n['ines/boards'] % 20 === 1) { c.act({ person: 'ines', to: door, pace: 'run' }); if (g.s.errands.ines) g.s.errands.ines.pace = RUNS; }
      return;
    }
    delete n['ines/boards'];
    n['ines/in'] = ride.id + 1; n['ines/driven'] = c.tick;
    delete g.s.errands.ines;
    g.s.people = g.s.people.filter((p) => p.id !== 'ines');
    c.act({ signal: 'ines/in/' + ride.id });
    return;
  }
  delete n['ines/boards'];
  const e = g.s.errands.ines;
  if (!e) { if (c.tick % 30 === 0 || h.mode !== 'wait') c.act({ person: 'ines', to: DOOR, pace: 'run' }); return; }
  // She waits for whoever came for her, and ducks when one of them is at arm's length. Not for ever.
  const waits = !c.near(h.position, BESIDE) && (n['ines/waits'] = (n['ines/waits'] ?? 0) + 1) < 900, ducks = threat(c, h.position, 1.8) && (n['ines/ducks'] = (n['ines/ducks'] ?? 0) + 1) < 240;
  e.pace = waits || ducks ? 0 : RUNS;
}

/** Lives in every act from the start of hers. Later than that she has come by herself. */
export function ines(c: C) {
  const g = host(c), car = c.vehicle('ines');
  if (car && !opened(c) && !inesHome(c) && car.held === undefined) car.held = LOCKED;
  if (inesHome(c)) return;
  if (!['line', 'strip', 'ines'].includes(c.id)) return arrives(c);
  if (c.id !== 'ines') return;
  posts(c);
  if (!opened(c)) {
    for (const id of ['ines/window', 'horn/stuck']) if (!c.used(id) && !c.prop(id)!.active) c.act({ setProp: id, active: true });
    if (c.used('horn/stuck')) {
      mark(c, 'horn/at');
      // Fourteen seconds, and whoever hears it walks over to see which one of them it was.
      if (since(c, 'horn/at') < 14 && c.tick % 60 === 0) { c.act({ signal: 'cars/horns' }); lure(g, stoppedAt[HORN], 62); }
    }
    if (car?.health && !c.used('ines/window')) return;
    mark(c, 'ines/open');
    for (const { id } of props) c.act({ setProp: id, active: false });
    if (car?.held === LOCKED) delete car.held;
    if (g.s.objective) g.s.objective.goal = 'Bring Ines back';
    if (!car?.health) return stepsOut(c, car?.position ?? SEDAN);
    c.counters['ines/in'] = car.id + 1;
    c.act({ signal: 'ines/open' });
    mark(c, 'ines/rang');
    c.act({ signal: 'car/alarm' });
    c.act(lines.inesOpens);
    // She has never used the button for that. Everybody turns round, and then they have understood.
    lure(g, SEDAN, 60);
    return;
  }
  if (since(c, 'ines/rang') > 3.2 && mark(c, 'ines/alarm')) {
    mark(c, 'life/receipt/void');
    wake(c);
    c.act(lines.inesAlarm);
  }
  onTheWay(c);
}
/** For whoever drives: down the shoulder to where nothing stands any more, and there off the road, before the tree at its edge. */
export const shoulder: Vec3 = deck(9, -97, -26);
/** Then between the bank and the restaurant, past the thin tree there. */
export const besideTree: Vec3 = [2446, -29.8, -364.2];
