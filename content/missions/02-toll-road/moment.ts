import { toLocal, toWorld } from '../../../src/shared/course.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { BARS, course, LANDS, LIP, onSpan, rampAt, REACH, SPAN, TOP, Z } from './flyover.ts';
import { lines } from './lines.ts';

// The deck. The new exit gives way under the truck: first the trestle in front of it with the shield wall on it, then the span
// itself. It hangs nose down on a few bars, everybody climbs out through the back window, over the bed and up the slab while the
// household shoots across the gap, somebody holds out a hand, and the truck goes. After the train in Uncharted 2; see NOTES.md.
//
// The engine moves the slab and whoever stands on it. This file does what only this truck needs: it dies, it lies straight against
// the bars, it is left by the window, and nobody is lifted over the lip before it has fallen.
type C = MissionContext;
const QUARTER = Math.PI / 2, HALF_TURN = Math.PI;
const piece = (id: string) => course.pieces!.findIndex((p) => p.id === id);
const line = (id: string) => course.lines!.findIndex((l) => l.id === id);
const four = (on: string, z: number, y = 0): Spot[] => [-1.2, 1.2, -2.4, 2.4].map((x) => ({ on, at: [x, y, z] as Vec3 }));
const alive = (c: C) => c.players.filter((p) => p.health > 0);
const lifted = (p: PlayerState) => !p.stunt && p.vehicle === null && p.position[0] > LIP - 0.2 && p.position[1] > TOP - 0.6;
const hanging = (p: PlayerState) => !!p.stunt && ['hang', 'held', 'pull', 'lift'].includes(p.stunt.kind);
/** In the metres of the span, or of the one that takes its place. */
const local = (c: C, at: Vec3) => { const k = host(c).world.course!; return toLocal(k.pose(piece(since(c, 'deck/last') >= 0 ? 'last' : 'span'), c.tick), at); };

export const big: Big = {
  place: 'span',
  late: four('span', -5),
  steps: [
    {
      id: 'gives',
      matters: { on: 'span', at: [0, 1.2, -SPAN], half: [4.6, 2.2, 12], pull: 0.7 },
      actions: [{ piece: 'span', do: 'start' }, { piece: 'bars', do: 'start' }, lines.moves],
      stand: four('span', -8),
    },
    {
      id: 'trestle', after: 3.4,
      matters: { on: 'span', at: [0, -0.5, -SPAN - 3], half: [4.6, 3, 12], pull: 0.9, wider: 8, back: 1.2 },
      actions: [{ piece: 'trestle', do: 'start' }, { signal: 'deck/trestle' }],
      stand: four('span', -8),
    },
    {
      // Whoever ran back off the span is on it again when it drops.
      id: 'hangs', after: 4.4, lost: 8,
      matters: { on: 'span', at: [0, 0.4, -SPAN + 1.5], half: [4, 1.8, 5], pull: 0.8, wider: 6 },
      actions: [{ piece: 'scaffold', do: 'start' }, lines.still],
      stand: four('span', -9),
    },
    {
      id: 'window', after: 4.6,
      matters: { on: 'span', at: [0, 1, -6], half: [3.2, 1.4, 7], pull: 1, wider: 4 },
      actions: [lines.window],
      stand: four('span', -9.5),
    },
    {
      id: 'climb', after: 2.2, atMost: 9, when: (c) => alive(c).every((p) => p.stunt?.kind !== 'squeeze'),
      matters: { on: 'span', at: [0, 1, -4.5], half: [4.2, 2.2, 6], pull: 0.9, wider: 3 },
      actions: [lines.climb],
      stand: four('span', -9.5),
      lost: 40,
    },
    {
      id: 'falls', after: 1.6, atMost: 16,
      when: (c) => { const up = (p: PlayerState) => hanging(p) || lifted(p); return alive(c).every(up) || (alive(c).some(up) && mark(c, 'deck/first') && false) || since(c, 'deck/first') > 4; },
      matters: { at: [2616.5, -25, Z], half: [10.5, 7, 5], pull: 1, wider: 8, back: 0.6 },
      actions: [{ piece: 'last', do: 'start' }, { piece: 'rim', do: 'start' }, { signal: 'deck/falls' }],
      stand: four('ramp', 2.4),
      men: 'flee',
    },
    {
      id: 'look', after: 5, atMost: 10, when: (c) => alive(c).every(lifted),
      matters: { at: [2606, -16.4, Z], half: [9, 6, 6], pull: 1, wider: 6, back: 0.8 },
      actions: [lines.liked, { signal: 'deck/over' }],
      stand: four('ramp', 2.4),
      men: 'flee',
      lasts: 8,
    },
  ],
};

/** Where one has to go now. */
export const wayOut = (c: C): Vec3 | null => (!c.big || c.big === 'over' ? null : ['window', 'climb', 'falls', 'look'].includes(c.big) ? [LIP + 3, TOP, Z] : standing(c) ?? [LIP - SPAN - 12, TOP, Z]);
/** Whoever is on foot belongs in the truck. */
function standing(c: C): Vec3 | null {
  const car = c.counters['deck/car'];
  return car === undefined || c.players.some((p) => p.vehicle === car) ? null : [...host(c).s.vehicles[car].position];
}
/** The truck on the span: the one somebody drove there. If they came on foot, the motel's own comes up behind them. */
function caught(c: C) {
  const { counters } = c, cars = host(c).s.vehicles;
  if (counters['deck/car'] !== undefined) return cars[counters['deck/car']];
  const car = cars.filter((v) => v.health > 0 && !v.gone && onSpan(v.position)).sort((a, b) => b.occupants.length - a.occupants.length)[0];
  if (car) {
    counters['deck/car'] = car.id;
    delete car.route;
    return car;
  }
  if (!c.big || !mark(c, 'deck/sent')) return;
  // Nobody is at the wheel any more: he has jumped, and it goes on without him.
  const spare = ['spare', 'truck'].map((tag) => c.vehicle(tag)).find((v) => v && v.health > 0 && !v.occupants.length) ?? (c.act({ vehicle: 'pickup', at: rampAt(14), yaw: QUARTER, tag: 'other' }), c.vehicle('other')!);
  spare.position = [...rampAt(14)];
  spare.yaw = QUARTER;
  spare.speed = 9;
  spare.route = [[LIP - 9, TOP, Z]];
  spare.waypoint = 0;
  spare.cruise = 9;
  c.act(lines.behindYou);
}
/** Out of the back window: over the bed, one behind the other. */
function out(c: C, p: PlayerState, i: number) {
  const g = host(c);
  exit(g, p);
  p.motion = newMotion();
  p.velocity = [0, 0, 0];
  p.stunt = { kind: 'squeeze', on: line('window'), u: 0.05 + i * 0.55, t: 0, n: 0, face: -QUARTER };
  p.yaw = g.s.kit[g.s.players.indexOf(p)].frame.yaw = -QUARTER;
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
}
/** A hand has him, or he has the lip. Each has his own part of it. */
function reach(c: C, p: PlayerState, x: number) {
  const taken = new Set(c.players.filter((q) => q !== p && hanging(q)).map((q) => q.stunt!.on)), free = course.edges!.map((e, i) => ({ i, x: e.a[0] + REACH / 2 })).filter((e) => !taken.has(e.i));
  // Alone there is always a hand.
  const best = free.sort((a, b) => Math.abs(a.x - x) + (a.i > 1 ? 1.5 : 0) - Math.abs(b.x - x) - (b.i > 1 ? 1.5 : 0))[0];
  p.stunt = { kind: 'hang', on: best.i, u: Math.max(0.4, Math.min(REACH - 0.4, x - best.x + REACH / 2)), t: 0, n: 0, face: -QUARTER };
  p.velocity = [0, 0, 0];
  p.stance = 'mantle';
}
/** Off the side of the slab in the jolt: he has got hold of the tailgate. */
function tailgate(c: C, p: PlayerState, i: number) {
  p.motion = newMotion();
  p.velocity = [0, 0, 0];
  p.stunt = { kind: 'squeeze', on: line('window'), u: 2.4 + i * 0.4, t: 0, n: 0, face: -QUARTER };
  host(c).events.push({ type: 'brought', player: p.id, yaw: -QUARTER });
}

/** Whoever has run back off the span misses it otherwise: the head of the ramp has tipped under them, and they are on it again. */
function back(c: C, p: PlayerState, i: number) {
  const k = host(c).world.course!;
  p.position = toWorld(k.pose(piece('span'), c.tick), [i % 2 ? 1.4 : -1.4, 0.05, -5 - i]);
  p.velocity = [0, 0, 0];
  p.motion = newMotion();
  delete p.stunt;
  p.stance = 'stand';
  p.yaw = host(c).s.kit[host(c).s.players.indexOf(p)].frame.yaw = QUARTER;
  host(c).events.push({ type: 'brought', player: p.id, yaw: QUARTER });
}

export function moment(c: C) {
  const now = c.big;
  if (!now || now === 'over') return;
  const g = host(c), { counters } = c, k = g.world.course!, order = big.steps.findIndex((s) => s.id === now), step = (id: string) => big.steps.findIndex((s) => s.id === id);
  const car = caught(c), last = since(c, 'deck/last');
  // They ran up behind the truck, and stay behind the edge.
  if (mark(c, 'deck/friends')) for (const [id, kind, side] of [['walt', 'neighbour', 1.4], ['teo', 'student', -1.4]] as const) {
    c.act({ person: id, kind, at: rampAt(26, side) });
    c.act({ person: id, to: [LIP + 3.2, TOP, Z - side], pace: 'run' });
  }
  // From the first crack on a wheel is stuck in it. Nobody backs out of this one.
  for (const v of g.s.vehicles) if (onSpan(v.position)) v.throttleLocked = true;
  if (car && counters['deck/boom'] === undefined && last < 0) {
    // It slides, and comes to lie straight.
    if (order >= step('trestle')) {
      const at = local(c, car.position), long = Math.max(BARS + 1, at[2]);
      if (Math.abs(at[0]) > 0.02) {
        const to = toWorld(k.pose(piece('span'), c.tick), [at[0] * 0.94, at[1], long]);
        car.position[0] = to[0];
        car.position[2] = to[2];
      }
      const off = Math.atan2(Math.sin(car.yaw - QUARTER), Math.cos(car.yaw - QUARTER));
      car.yaw -= Math.abs(off) > 2 ? (off - Math.sign(off) * HALF_TURN) * 0.06 : off * 0.06;
    }
    if (order >= step('hangs') && car.health > 70) car.health = 70;
    if (order >= step('window')) {
      const riders = alive(c).filter((p) => p.vehicle === car.id);
      riders.forEach((p, i) => out(c, p, i));
      if (!car.occupants.length) car.health = 0;
    }
  }
  // Nobody drives off the slab in another car either.
  if (order >= step('window')) for (const p of alive(c)) if (p.vehicle !== null) exit(g, p);

  if (order >= step('climb')) for (const p of alive(c)) {
    if (p.stunt?.kind === 'held' && last < LANDS + 0.5) p.stunt = { ...p.stunt, t: Math.min(p.stunt.t, 20) };
    if (p.stunt?.kind === 'hang' && last < LANDS + 0.5) p.stunt = { ...p.stunt, t: Math.min(p.stunt.t, 40) };
    // Two on one hand would be passed to and fro between them.
    if (hanging(p) && c.players.some((q) => q.id < p.id && hanging(q) && q.stunt!.on === p.stunt!.on)) reach(c, p, local(c, p.position)[0]);
    if (p.stunt || lifted(p) || p.position[0] > LIP + 0.5) continue;
    const at = local(c, p.position);
    if (last > 0.9 || (at[2] > -1.5 && at[2] < 1 && Math.abs(at[0]) < 5)) reach(c, p, at[0]);
  }
  // Whoever stops in the window to shoot back is pushed on by the next jolt. The truck is no place to stay.
  if (order >= step('window')) for (const p of alive(c)) if (p.stunt?.kind === 'squeeze' && p.stunt.t > 80) p.stunt = { ...p.stunt, u: p.stunt.u + 0.025 };
  // The jolt that ends with the slab hanging throws whoever stands on it. Nobody goes over the side.
  if (order >= step('hangs') && order <= step('climb') && since(c, 'deck/hangs') > 1.6) alive(c).forEach((p, i) => {
    if (p.stunt || p.vehicle !== null || lifted(p)) return;
    const at = local(c, p.position);
    if (at[1] < -1.2 || Math.abs(at[0]) > 4.8 || at[2] < -SPAN - 0.5) tailgate(c, p, i);
  });
  if (now === 'hangs' && mark(c, 'deck/hangs')) alive(c).forEach((p, i) => { if (p.vehicle === null && p.position[0] > LIP - 1.5 && p.position[0] < LIP + 60 && p.position[1] > TOP - 8) back(c, p, i); });
  // Everybody is over it. The last bars spring up behind them, and nobody steps off backwards.
  if (last > LANDS && alive(c).every(lifted) && mark(c, 'deck/rods')) c.act({ piece: 'rods', do: 'start' });
  if (now === 'falls' || last >= 0) {
    if (last < 0 && c.piece('last') > 0 && mark(c, 'deck/last')) for (const id of ['span', 'bars']) c.act({ piece: id, do: 'remove' });
    if (car && last > 1 && (car.position[1] < TOP - 12.4 || last > LANDS) && mark(c, 'deck/boom')) {
      c.act({ blast: [car.position[0], car.position[1] + 0.8, car.position[2]], radius: 5, kind: 'propane', damage: 260 });
      c.act({ signal: 'deck/boom' });
    }
  }
}
/** Afterwards they go home on foot like everybody else. */
export function afterwards(c: C) {
  if (mark(c, 'deck/home')) for (const id of ['walt', 'teo']) if (c.person(id)) c.act({ person: id, to: 'court', pace: 'run' });
}
