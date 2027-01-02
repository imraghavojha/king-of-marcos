import { along, toLocal, toWorld } from '../../../src/shared/course.ts';
import { HANG, OFF, start as onLine } from '../../../src/shared/stunts.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import { wound } from '../../../src/sim/combat.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { course, DOWN, DROPS, LANDS, LIP, onSpan, PAST, PIER_AT, rampAt, REACH, SPAN, TOP, Z } from './flyover.ts';
import { lines } from './lines.ts';

// The deck. The new exit gives way under the truck: first the trestle in front of it with the shield wall on it, then the span
// itself. It hangs nose down over the edge, everybody climbs out through the back window, over the bed and up the slab while the
// household shoots across the gap, somebody holds out a hand, and the truck goes. After the train in Uncharted 2; see NOTES.md.
//
// The engine moves the slab, the truck and whoever climbs on them. This file sees to it that nobody misses it: whatever they came
// in is that truck, whoever is on foot gets hold of it, whoever slips gets hold again, and everybody has his own part of the lip.
type C = MissionContext;
const QUARTER = Math.PI / 2, STUCK = LIP - 11;
const piece = (id: string) => course.pieces!.findIndex((p) => p.id === id);
const line = (id: string) => course.lines!.findIndex((l) => l.id === id);
const rungs = (id: string, from: number, apart: number): Spot[] => [0, 1, 2, 3].map((i) => ({ line: id, u: from + i * apart }));
const four = (on: string, z: number, y = 0): Spot[] => [-1.2, 1.2, -2.4, 2.4].map((x) => ({ on, at: [x, y, z] as Vec3 }));
// The people on the span and those slipping off its edge. A driver
// elsewhere neither grabs the cab nor keeps the slab waiting for him.
const onDeck = (c: C) => c.players.filter((p) => {
  if (p.health <= 0) return false;
  if (p.vehicle !== null) return p.vehicle === c.counters['deck/car'] || onSpan(host(c).s.vehicles[p.vehicle].position);
  const [x, y, z] = p.position;
  return onSpan(p.position) || (x > LIP - SPAN - 2 && x < LIP + 2 && y > TOP - 13 && Math.abs(z - Z) < 8 && (y < TOP - 3 || !!p.stunt || lifted(p)));
});
const lifted = (p: PlayerState) => !p.stunt && p.vehicle === null && p.position[0] > LIP - 0.2 && p.position[1] > TOP - 0.6;
const hanging = (p: PlayerState) => !!p.stunt && ['hang', 'held', 'pull', 'lift'].includes(p.stunt.kind);
/** In the metres of the span. */
const local = (c: C, at: Vec3) => toLocal(host(c).world.course!.pose(piece('span'), c.tick), at);
/** What they are on: the road that is now a wall. The view is led up it. */
const wall = { on: 'span', at: [0, 0.8, -4.5] as Vec3, half: [4.4, 2.4, 7.5] as Vec3, pull: 0.9, wider: 7, back: 0.8 };
/** Below them, from the lip down to the road. */
const depth = { at: [LIP - 9.5, TOP - 6.4, Z] as Vec3, half: [10.5, 7, 5] as Vec3, pull: 1, wider: 10, back: 0.8 };
/**
 * The hole, from behind the lip. It begins eight metres beyond the edge, where one can look in from two steps back, and ends at the far side: a box whose front lies in the road, or just behind the edge,
 * is half hidden for everybody. No deeper than eight metres: what is below that, the edge hides from whoever stands two steps back. And its middle lies low, because the view is led there: led higher, the camera sinks and sees nothing.
 */
const gap = { at: [LIP - 14.5, TOP - 3.5, Z] as Vec3, half: [6.5, 4.5, 5] as Vec3, pull: 1, wider: 10, back: 0.8 };
const seats = rungs('cab', 0.1, 0.7);
/** Ticks after the trestle has gone at which those on foot run for it. The slab drops after 132. */
const RUN = 30;

export const big: Big = {
  place: 'span',
  late: four('span', -5),
  steps: [
    {
      // A warning, and time to turn round for whoever would not look. Nothing has given yet but the plank under a wheel.
      id: 'groans',
      matters: { on: 'span', at: [0, 1.2, -SPAN], half: [4.6, 2.2, 12], pull: 0.7 },
      actions: [{ signal: 'deck/groans' }, lines.moves],
      stand: four('span', -8),
    },
    {
      id: 'gives', after: 2.6,
      matters: { on: 'span', at: [0, 1.2, -SPAN], half: [4.6, 2.2, 12], pull: 0.8 },
      actions: [{ piece: 'span', do: 'start' }],
      stand: four('span', -8),
    },
    {
      id: 'trestle', after: 3.4,
      matters: { on: 'span', at: [0, -0.5, -SPAN - 3], half: [4.6, 3, 12], pull: 0.9, wider: 8, back: 1.2 },
      actions: [{ piece: 'trestle', do: 'start' }, { signal: 'deck/trestle' }],
      stand: four('span', -8),
    },
    {
      id: 'hangs', after: 4.4,
      matters: { on: 'truck', at: [0, 0.9, 0.4], half: [1.6, 1.3, 3.2], pull: 0.95, wider: 7, back: 0.8 },
      actions: [{ piece: 'scaffold', do: 'start' }, { piece: 'truck', do: 'start' }, { course: 'cab', open: true }, { course: 'slab', open: true }, lines.still],
      stand: four('span', -9),
      men: 'busy',
    },
    {
      // The windscreen is full of road.
      id: 'abyss', after: 2.8,
      matters: { at: [LIP - 10, TOP - 9, Z], half: [8.5, 4.5, 6], pull: 1, wider: 12, back: 0.2 },
      actions: [],
      stand: seats,
      men: 'busy',
    },
    { id: 'climb', after: 2.6, matters: wall, actions: [lines.window], stand: seats },
    { id: 'slips', after: 2.5, matters: wall, actions: [lines.climb], stand: rungs('slab', 0.6, 0.8) },
    {
      // As soon as the first of them has the lip, and the others are off it.
      id: 'truck', after: 1, atMost: 14, when: (c) => onDeck(c).some((p) => hanging(p) || lifted(p)) && !onDeck(c).some((p) => p.stunt?.on === line('cab') && p.stunt.kind === 'climb'),
      // One hears it before it goes, and looks down.
      matters: depth,
      actions: [{ piece: 'truck', do: 'then', in: 1.1 }, { signal: 'deck/falls' }],
      stand: rungs('slab', 0.6, 0.8),
      men: 'busy',
    },
    { id: 'hand', after: 3, matters: { ...wall, wider: 2 }, actions: [], stand: rungs('slab', 0.6, 0.8) },
    {
      id: 'falls', after: 0.8, atMost: 14, when: (c) => onDeck(c).every(lifted),
      matters: gap,
      // Whoever was up first has been looking elsewhere, and turning round takes more than a second. So it lets go only then.
      actions: [{ piece: 'span', do: 'then', in: 1.4 }, { piece: 'rim', do: 'start', in: 1.4 }],
      stand: four('ramp', 2.4),
      men: 'flee',
    },
    {
      id: 'look', after: 4.4, atMost: 11, when: (c) => onDeck(c).every(lifted),
      matters: { at: [2606, -16.4, Z], half: [9, 6, 6], pull: 1, wider: 6, back: 0.8 },
      actions: [{ signal: 'deck/over' }],
      stand: four('ramp', 2.4),
      men: 'flee',
      lasts: 8,
    },
  ],
};

/** They all sit in a car that has died out there, and nothing has dropped yet. A mark twenty metres further on said that they had not done it. */
export const sits = (c: C) => ['groans', 'gives', 'trestle', 'hangs'].includes(c.big ?? '') && c.players.every((p) => p.health <= 0 || (p.vehicle !== null && onSpan(host(c).s.vehicles[p.vehicle].position)));
/** What the goal says from the first crack on: that it is blocked, and what there is to do. Until the next act begins there is nothing else. */
export const word = (c: C) => (c.big ? (isUp(c) ? '' : 'Hold on') : undefined);
/** They have all been pulled up: no goal and no mark behind his back before the next act. */
export const isUp = (c: C) => c.big === 'over' || (['hand', 'falls', 'look'].includes(c.big ?? '') && !onDeck(c).some((p) => !lifted(p)));
/** Where one has to go now. */
export const wayOut = (c: C): Vec3 | null => (!c.big || c.big === 'over' ? null : ['abyss', 'climb', 'slips', 'truck', 'hand', 'falls', 'look'].includes(c.big) ? [LIP + 3, TOP, Z] : standing(c) ?? [LIP - SPAN - 12, TOP, Z]);
/** Whoever is on foot belongs in the truck. */
function standing(c: C): Vec3 | null {
  const car = c.counters['deck/car'];
  // The first rider must not send the walkers onto the falling trestle.
  if (!c.players.some((p) => p.health > 0 && p.vehicle === null)) return null;
  return car === undefined ? [STUCK, TOP, Z] : [...host(c).s.vehicles[car].position];
}
/**
 * Who goes down with the trestle falls nine metres. The engine forgets that for a man who is stunned, and stuns him again on every slope he lies on:
 * also on the trestle itself, which comes to rest askew. Two of them lay there for good, seven metres down and six above the ground.
 */
export function fell(c: C) {
  if (c.tick % 10) return;
  const g = host(c), a = g.s.army, v = a.view, [trestle, pier] = ['trestle', 'pier'].map((id) => a.groups.indexOf(id));
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || (a.group[i] !== trestle && a.group[i] !== pier)) continue;
    // Those from the pier may have walked down. Who lies stunned and still down there has not.
    const lies = a.stun[i] > 0 && !a.thrown[i] && Math.abs(a.vy[i]) < 1 && v.y[i] < TOP - 5;
    if (lies || (a.group[i] === trestle && v.y[i] < TOP - 8.5)) wound(g, i, 150, [0, -4, 0], 'fall');
  }
}
/** The men know what they have built it with. As soon as somebody is out on the new span, whoever is up there backs off it, and it is quiet when it cracks. */
export function shy(c: C) {
  if (c.big || c.id !== 'out') return;
  const near = c.players.filter((p) => p.health > 0 && p.position[1] > TOP - 4 && Math.abs(p.position[2] - Z) < 8 && p.position[0] > PIER_AT - 4);
  if (!near.length) return;
  const a = host(c).s.army, v = a.view, out = near.some((p) => onSpan(p.position)), up: number[] = [];
  for (let i = 0; i < v.count; i++)
    if (a.hp[i] > 0 && !v.pose[i] && v.y[i] > TOP - 6 && v.x[i] > PIER_AT - 16 && v.x[i] < LIP + 50 && Math.abs(v.z[i] - Z) < 5.4) up.push(i);
  // Somebody of theirs who knows says so, while whoever comes up the ramp is still on the way.
  if (up.length && near.some((p) => p.position[0] < LIP + 26) && mark(c, 'said/part')) c.act(lines.part);
  // The engine waits twelve seconds for somebody to look, and starts from nothing whenever they step off. Here their seconds out there add up.
  const g = host(c), waits = g.s.acts.big;
  if (out && waits?.since) {
    c.counters['span/all'] = (c.counters['span/all'] ?? 0) + 1;
    waits.since = Math.min(waits.since, g.s.time - c.counters['span/all']);
  }
  // Nor does anybody come across to whoever is about to step out. On foot at the top of the stair, they used to be fought back down it by the whole wall, for minutes.
  const about = out || near.some((p) => p.position[1] > TOP - 1.5 && p.position[0] < LIP + 16);
  if (about) for (const i of up) if (out || (v.x[i] > LIP - SPAN - 1 && v.x[i] < LIP + 3)) a.panic[i] = Math.max(a.panic[i], 60);
}
/** What one hears and feels while it only groans: the same as the cues of a piece that moves, but nothing moves yet. */
function groans(c: C) {
  if (c.big !== 'groans') return;
  const g = host(c), age = g.s.time - g.s.acts.big!.since;
  const cue = ([[2, 'creak', 0.7, -8], [26, 'crack', 0.3, -13], [48, 'creak', 0.9, -11]] as const).find(([t]) => t === age);
  if (cue) g.events.push({ type: 'heave', piece: 'span', what: cue[1], position: [LIP + cue[3], TOP, Z], energy: cue[2], seed: 0.37 });
}
/** The truck on the span: the one somebody drove there. If they came on foot, the motel's own comes up behind them. */
function caught(c: C) {
  const { counters } = c, cars = host(c).s.vehicles;
  if (counters['deck/car'] !== undefined) return cars[counters['deck/car']];
  const car = cars.filter((v) => v.health > 0 && v.held === undefined && onSpan(v.position)).sort((a, b) => b.occupants.length - a.occupants.length)[0];
  if (car) {
    counters['deck/car'] = car.id;
    // From now on it is the piece of the course that has this name.
    car.tag = 'deck';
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
/** He has got hold of the truck, or of the bars in the slab. */
function hold(c: C, p: PlayerState, id: 'cab' | 'slab', u: number) {
  const g = host(c), k = g.world.course!, on = line(id);
  if (p.vehicle !== null) exit(g, p);
  p.motion = newMotion();
  delete p.floored;
  p.velocity = [0, 0, 0];
  p.stance = 'mantle';
  onLine(p, k, 'climb', on, u, k.line(on).out);
  p.yaw = g.s.kit[g.s.players.indexOf(p)].frame.yaw = -QUARTER;
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
}
/** The hold next to him, on the truck or on the slab. */
function nearest(c: C, p: PlayerState, ids: readonly ('cab' | 'slab')[] = ['cab', 'slab']) {
  const k = host(c).world.course!;
  let best = { id: ids[0], u: 0.05, d: Infinity };
  for (const id of ids) {
    const l = k.line(line(id));
    for (let u = 0.05; u < l.length; u += 0.1) {
      const at = along(l.points, l.along, u).at, d = Math.hypot(at[0] - p.position[0], at[1] - p.position[1], at[2] - p.position[2]);
      if (d < best.d) best = { id, u, d };
    }
  }
  return best;
}
/** A hand has him, or he has the lip. Each has his own part of it. */
function reach(c: C, p: PlayerState, x: number) {
  const taken = new Set(c.players.filter((q) => q !== p && hanging(q)).map((q) => q.stunt!.on)), free = course.edges!.map((e, i) => ({ i, x: e.a[0] + REACH / 2 })).filter((e) => !taken.has(e.i));
  // Alone there is always a hand.
  const best = free.sort((a, b) => Math.abs(a.x - x) + (a.i > 1 ? 1.5 : 0) - Math.abs(b.x - x) - (b.i > 1 ? 1.5 : 0))[0];
  // The bars that spring up may have knocked him over on his way down. On his back he would be let go of again in every tick, and only sink.
  delete p.floored;
  const u = Math.max(0.4, Math.min(REACH - 0.4, x - best.x + REACH / 2));
  // The slab may still be well below the players holding the rim. A hang
  // begins within arm's reach. From further down, spring off the slab first.
  const rise = TOP - HANG - p.position[1];
  const distance = Math.hypot(LIP - OFF - p.position[0], rise, Z - course.edges![best.i].a[0] - u - p.position[2]);
  const ticks = rise > 0.12 ? Math.max(12, Math.min(26, Math.ceil(distance * 6))) : 0;
  p.stunt = { kind: ticks ? 'leap' : 'hang', on: best.i, u, t: 0, n: ticks, face: -QUARTER };
  p.velocity = [0, 0, 0];
  p.stance = 'mantle';
}
/** A second catch may be metres from the first. Let the arms take the
 * weight at this handhold before starting the timed pull from it. */
function pull(c: C, p: PlayerState) {
  const s = p.stunt!;
  // Finish the leap first. A companion holding him handles the lift in heave.ts.
  if (s.kind !== 'hang') return;
  const e = host(c).world.course!.edge(s.on);
  const x = e.a[0] + e.tx * s.u + e.ox * OFF, z = e.a[2] + e.tz * s.u + e.oz * OFF;
  const y = e.a[1] + e.ty * s.u - HANG;
  if (Math.hypot(p.position[0] - x, p.position[1] - y, p.position[2] - z) < 0.12)
    p.stunt = { ...s, kind: 'pull', t: 0, n: 30 };
}
/**
 * The leaning road throws him along, step by step and on his own feet, up past the truck or down to it, to where the first grip is. His own keys still count and whatever stands in his way stops him.
 * `truck`: how far north of the middle it stands. He goes by on his own side of it.
 */
function stumble(c: C, p: PlayerState, i: number, truck: number) {
  const pose = host(c).world.course!.pose(piece('span')), [x, , z] = local(c, p.position), below = z < -5.6 || (z < -4.8 && Math.abs(x) > 1.2);
  const side = Math.abs(x - truck) > 0.4 ? (x > truck ? 1 : -1) : truck > 0 ? -1 : 1, way = below ? PAST : DOWN, found = way.find((q) => (below ? q[1] > z + 0.3 : q[1] < z - 0.3)) ?? way.at(-1)!;
  // To the side first, and then past it: straight at the corner behind the truck he ran against its nose.
  const next = below && z < -7 && x * side < 2.2 ? [PAST[0][0], z + 0.8] as const : found;
  // Each beside the next one, or they are all in one another behind the tailgate.
  const to = toWorld(pose, [next[0] * side + (i ? (i % 2 ? 0.66 : -0.66) * Math.ceil(i / 2) : 0), 0.02, next[1]]), dx = to[0] - p.position[0], dz = to[2] - p.position[2], d = Math.hypot(dx, dz);
  const fast = (next === way.at(-1) ? Math.min(5.5, d * 5) : 5.5) / (d || 1), a = dx * fast - p.velocity[0], b = dz * fast - p.velocity[2], much = Math.hypot(a, b), part = Math.min(1, 2 / (much || 1));
  if (much > 0.15) c.act({ throw: [a * part, 0, b * part], player: p.id, near: [...p.position], radius: 1.5, stands: true, now: true });
}
export function moment(c: C) {
  const now = c.big;
  if (!now || now === 'over') return;
  const g = host(c), { counters } = c, step = (id: string) => big.steps.findIndex((s) => s.id === id), order = step(now);
  const car = caught(c), crew = onDeck(c);
  groans(c);
  // Four seconds after it has let go, and not before: until then it has the word.
  if (now === 'look' && g.s.time - g.s.acts.big!.since > 45 && mark(c, 'said/liked')) c.act(lines.liked);
  // They ran up behind the truck, and stay behind the edge.
  if (mark(c, 'deck/friends')) for (const [id, kind, side] of [['walt', 'neighbour', 1.4], ['teo', 'student', -1.4]] as const) {
    c.act({ person: id, kind, at: rampAt(26, side) });
    c.act({ person: id, to: [LIP + 3.2, TOP, Z - side], pace: 'run' });
  }
  // From the first crack on a wheel is stuck in it, eight metres from the shields. Nobody backs out of this one, and nobody rolls on.
  for (const v of g.s.vehicles) if (v.held === undefined && onSpan(v.position)) {
    v.throttleLocked = true;
    if (v.position[0] > STUCK + 3.5) continue;
    if (Math.abs(v.speed) > 3 && mark(c, 'deck/wheel')) c.act({ signal: 'deck/wheel' });
    v.speed *= 0.7;
    v.position[0] = Math.max(STUCK, v.position[0]);
  }
  // Stepped off the side while it only groans: he would miss the best of it from below. The engine fetches somebody alone after six seconds, and that is two parts later.
  if (order < step('hangs')) for (const [i, p] of crew.entries()) {
    if (p.vehicle !== null || p.stunt || p.position[1] > TOP - 3) continue;
    p.position = [LIP - 8, TOP, Z + [-1.2, 1.2, -2.4, 2.4][i % 4]];
    p.velocity = [0, 0, 0];
    p.motion = newMotion();
    p.stance = 'stand';
    p.yaw = g.s.kit[g.s.players.indexOf(p)].frame.yaw = QUARTER;
    g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
  }
  // It leans, and the next thing it does is drop. Whoever is still in front of the truck then has nothing to hold on to: he runs, and is seen to run.
  // He used to be at the tailgate in five ticks, from seven metres off.
  if (now === 'trestle' && g.s.time - g.s.acts.big!.since >= RUN && c.tick % 3 === 0) for (const [i, p] of crew.entries()) if (p.vehicle === null && !p.stunt && !p.floored) stumble(c, p, i, car ? local(c, car.position)[0] : 0);
  // Everybody runs from the edge, but those on the pier have none to run to: they went down the leaning trestle and lay dead at its foot. They duck behind what they have.
  if (now === 'falls' || now === 'look') {
    const a = g.s.army, v = a.view, pier = a.groups.indexOf('pier');
    for (let i = 0; i < v.count; i++) if (a.group[i] === pier && a.hp[i] > 0 && v.pose[i] !== poses.indexOf('guard') && !a.stun[i] && v.y[i] > TOP - 0.6) pose(g, i, 'guard');
  }
  if (!car || car.held === undefined) return;

  // It has dropped, and everybody is on it: whoever sat in it by themselves, the others with both hands on the tailgate.
  if (mark(c, 'deck/held')) crew.filter((p) => !lifted(p) && (!p.stunt || p.vehicle !== null)).forEach((p, i) => {
    const near = p.vehicle === null ? nearest(c, p) : undefined;
    // On foot he takes what is next to him, and nobody takes what somebody else has.
    if (near && !crew.some((q) => q !== p && q.stunt?.kind === 'climb' && q.stunt.on === line(near.id) && Math.abs(q.stunt.u - near.u) < 0.65)) hold(c, p, near.id, near.u);
    else hold(c, p, 'cab', 2.9 - i * 0.65);
  });
  if (order >= step('truck')) mark(c, 'deck/away');
  const landed = since(c, 'deck/away') > DROPS + 1.1;
  for (const [i, p] of crew.entries()) {
    const s = p.stunt;
    // Whoever stops to shoot back is pushed on by the next jolt, one behind the other. The truck is no place to stay.
    if (s?.kind === 'climb' && s.t > (s.on === line('cab') ? 75 : 110) && order >= step('climb')) p.stunt = { ...s, u: s.u + 0.028 };
    // First the truck passes them, then somebody pulls them up.
    if (!landed && (s?.kind === 'held' || s?.kind === 'hang')) p.stunt = { ...s, t: Math.min(s.t, s.kind === 'held' ? 20 : 40) };
    if (s?.kind === 'climb' && s.on === line('slab')) counters['up/' + p.id] = Math.max(counters['up/' + p.id] ?? 0, s.u);
    if (hanging(p)) mark(c, 'hung/' + p.id);
    // Hand over hand is one thing, jumping about below the edge another: he lands where he was. And nobody hangs there for ever.
    if (s && (hanging(p) || s.kind === 'leap') && landed && since(c, 'hung/' + p.id) > 5.5 && !['pull', 'lift'].includes(s.kind)) {
      pull(c, p);
      continue;
    }
    // Two on one hand would be passed to and fro between them.
    if ((s?.kind === 'hang' || s?.kind === 'held') && crew.some((q) => q !== p && hanging(q) && q.stunt!.on === s.on && (q.id < p.id || q.stunt!.kind === 'pull' || q.stunt!.kind === 'lift'))) reach(c, p, local(c, p.position)[0]);
    if (p.stunt && p.stunt.kind !== 'skid' || lifted(p) || p.position[0] > LIP + 0.5) continue;
    // Let go, or thrown off.
    // After reaching the rim, a slip is another catch, not a return all
    // the way to the climbing line on the slab.
    if (counters['hung/' + p.id] !== undefined) reach(c, p, Z - p.position[2]);
    else if (order >= step('truck')) reach(c, p, i % 2 ? 1 : -1);
    // Where he was, and a hand's breadth higher: whoever hammers on the jump key gets up as well.
    else hold(c, p, 'slab', Math.min(3.9, Math.max(0.4 + i * 0.7, counters['up/' + p.id] !== undefined ? counters['up/' + p.id] + 0.15 : nearest(c, p, ['slab']).u)));
  }
  // Everybody is over it. The last bars spring up behind them, and nobody steps off backwards.
  if (order >= step('falls') && crew.every(lifted) && mark(c, 'deck/rods')) c.act({ piece: 'rods', do: 'start' });
  if (landed && mark(c, 'deck/boom')) {
    c.act({ blast: [car.position[0], car.position[1] + 0.8, car.position[2]], radius: 5, kind: 'propane', damage: 260 });
    c.act({ signal: 'deck/boom' });
    // What burns there from now on is a wreck of the stage. The piece would go up again with the slab.
    car.health = 0;
    c.act({ piece: 'truck', do: 'remove' });
  }
}
/** Afterwards they go home on foot like everybody else. */
export function afterwards(c: C) {
  // Whoever jumps off the broken edge and catches it climbs up again by himself. If he does not, somebody takes his hand.
  for (const p of c.players) {
    const key = 'lip/' + p.id, s = p.stunt;
    if (!s || !['hang', 'held', 'leap'].includes(s.kind) || p.position[0] > LIP + 1 || Math.abs(p.position[2] - Z) > 6) { if (!s) delete c.counters[key]; continue; }
    c.counters[key] ??= c.tick;
    if (since(c, key) < 4) continue;
    pull(c, p);
    if (p.stunt?.kind === 'pull') delete c.counters[key];
  }
  if (mark(c, 'deck/home')) for (const id of ['walt', 'teo']) if (c.person(id)) c.act({ person: id, to: 'court', pace: 'run' });
}
