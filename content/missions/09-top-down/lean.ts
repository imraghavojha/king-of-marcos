import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { toLocal, toWorld } from '../../../src/shared/course.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { wound } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { eachSoldier, host, mark, since } from '../06-home-court/host.ts';
import { areas, BAY8, building, floorOf, HALF, HANGS, HOARDING, inTower, piles, spot, storey, TIPPING } from './places.ts';
import { drop, fell, hurl, living, standing, warned } from './tower.ts';

// Half the tower leans over the ponds, with everybody in it. After the collapsing hotel in Uncharted 2; row 9 of docs/SETPIECES.md.
//
// Eight is a room with no way on: desks on the stairs they came down, and boards across the floor. When the last of them is in it a
// stone hits the pond side. The building splits along the boards, and the pond half of four storeys goes over in three steps, each
// twice as far as the last. Behind the split is the way out: up the slope past desks and men who slide the other way, and over the
// gap, down onto the half that still stands. Then it goes. These are the real floors and
// walls: the piece `half` takes them out of the building when it starts.
type C = MissionContext;
/** Seconds of the piece. The jolts have to match the keys of `half` in places.ts. */
const AT = { split: 0.8, second: 4.4, desks: 7.9, last: 11.1, haul: 19.2, still: 20, goes: HANGS, down: HANGS + 3.7 };
/** The strip of wall on the torn edge, in the metres of the half. The way out is beside it, and in the end it goes down. */
const EDGE = { on: 'stub', at: [7.2, 5.8, -9.4] as Vec3 };
export const LIPS = ['lip', 'lipGuard', 'lipBack', 'lipBackGuard'];
/** The stone is this long in the air, and the piece needs 0.4 s to begin. */
const FLIGHT = 1.6;

/** The tower has split, or it cannot any more because somebody is already further down. */
export const split = (c: C) => since(c, 'lean/go') >= 0;
/** It is over, and the floors above may fall again. */
export const settled = (c: C) => since(c, 'lean/rest') >= 0 || since(c, 'lean/skip') >= 0;
/** The seconds in which it leans, or -1. */
export const leaning = (c: C) => (split(c) && !settled(c) ? c.piece('half') : -1);

const landed = (p: PlayerState) => !!p.stunt || (p.stance !== 'air' && Math.abs(p.velocity[1]) < 3);
/** On eight, and off the stairs. */
function inRoom(p: PlayerState) {
  const [x, y] = inTower(p.position[0], p.position[2]);
  return floorOf(p) === 8 && !(x < -4.6 && x > -9.6 && y < -1.2 && y > -8.4);
}
/** On the half that moves, or in it, or where it comes down. */
function inHalf(c: C, p: PlayerState) {
  const { course } = host(c).world, i = course!.piece('half'), [x, y, z] = toLocal(course!.pose(i), p.position);
  if (p.stunt && p.stunt.kind !== 'skid') return false;
  return (Math.abs(x) < 8 && Math.abs(z) < 14 && y > -0.6 && y < 15) || (floorOf(p) >= 6 && inTower(p.position[0], p.position[2])[0] < HALF.crack - 0.2);
}
/** He, or this part of all who are on their feet up here, looks towards the strip of wall. */
function faces(c: C, part: number, one?: PlayerState): boolean {
  const { course } = host(c).world, [x, , z] = toWorld(course!.pose(course!.piece(EDGE.on)), EDGE.at), all = one ? [one] : standing(c).filter((p) => floorOf(p) >= 7);
  const there = all.filter((p) => { const off = Math.atan2(p.position[0] - x, p.position[2] - z) - p.yaw; return Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.5; }).length;
  return there > 0 && there >= all.length * part;
}
/**
 * All who are still up here face it, and have for half of the time. Whoever has looked elsewhere gets it hanging there for longer.
 * Four never look the same way for long, so after a while half of them will do.
 */
function watched(c: C, t: number) {
  const n = c.counters, up = standing(c).filter((p) => floorOf(p) >= 7);
  const facing = up.filter((p) => {
    if (!faces(c, 0, p)) return false;
    const key = 'lean/faced/' + p.id;
    n[key] = (n[key] ?? 0) + 1;
    return n[key] > 15 * t;
  });
  return facing.length >= up.length * (up.length > 1 && t > AT.still + 8 ? 0.5 : 1);
}
/** Sets somebody among the others, as if a friend had him by the collar. */
function haul(c: C, p: PlayerState, at: Vec3) {
  const g = host(c), seat = g.s.vehicles.find((v) => v.occupants.includes(p.id));
  if (seat) seat.occupants.splice(seat.occupants.indexOf(p.id), 1);
  p.position = at;
  p.velocity = [0, 0, 0];
  p.health = Math.max(60, p.health);
  p.stance = 'crouch';
  p.vehicle = null;
  p.netTicks = 0;
  delete p.stunt;
  p.motion = newMotion();
  delete c.counters['air/' + p.id];
  c.act({ signal: 'eight/hauled' });
}
/** Panels that still stand. By position, because panel numbers change with the model. */
function panels(c: C, from: number, to: number, take: (x: number, y: number, kind: string) => boolean) {
  const w = host(c).world, list: number[] = [];
  for (const [i, q] of w.boxes.entries()) {
    // A desk has the number of the floor it stands on, and nobody here wants that floor for it.
    if (q.b !== building || q.owner !== i) continue;
    const { kind, center, half } = q.panel, n = storey(/floor|roof|stair/.test(kind) ? center[1] + 0.3 : center[1] - half[1] + 0.3);
    if (n >= from && n <= to && take(...inTower(center[0], center[2]), kind)) list.push(q.id);
  }
  return list;
}

export function lean(c: C) {
  if (settled(c)) return;
  if (!split(c)) return gather(c);
  const t = c.piece('half'), at = (key: string, seconds: number) => t >= seconds && mark(c, 'lean/' + key);
  if (since(c, 'lean/go') > FLIGHT - 0.4 && mark(c, 'lean/start')) {
    // The stone goes through the thin walls between the desks.
    drop(c, panels(c, 8, 8, (x, _, kind) => kind === 'partition' && x < HALF.crack), false);
    for (const piece of TIPPING) c.act({ piece, do: 'start' });
  }
  if (at('swap', 0.01)) swap(c);
  if (at('split', AT.split)) {
    // The way out is there three seconds before anybody has to take it.
    c.act({ collapse: HOARDING });
    drop(c, BAY8);
    c.act({ course: 'net8', open: true });
    const guard = since(c, 'guard/follows') >= 0;
    for (const id of ['lip', 'lipBack']) c.act({ course: id + (guard ? 'Guard' : ''), open: true });
    if (guard) c.act({ person: 'guard', to: spot(8, 1.6, 3.2), pace: 'run' });
  }
  if (at('second', AT.second)) {
    c.act({ signal: 'stone/hit' });
    c.act({ gaze: { ...EDGE, step: 'slides', pull: 0.5, wider: 8, back: 0.5 } });
    eachSoldier(c, (i, x, y, z) => { if (storey(y) === 6 && inTower(x, z)[0] < -10) wound(host(c), i, 400, [0, -6, 0], 'crush'); });
  }
  if (at('desks', AT.desks)) {
    c.act({ signal: 'eight/slides' });
    // The edge comes up to where the ninth floor was, so there is none any more on the other side of the gap.
    drop(c, panels(c, 9, 9, (x, y, kind) => kind === 'floor' && x > HALF.crack && x < 3 && (y > 1.5 || y < -8.3)));
    const guard = c.person('guard');
    if (guard && since(c, 'guard/follows') >= 0 && inTower(guard.position[0], guard.position[2])[0] < 0) guard.position = spot(8, 1.6, 3.2);
  }
  if (at('last', AT.last)) c.act({ signal: 'eight/hangs' });
  // Nobody goes down with it. Whoever is still on it is pulled across.
  if (t >= AT.haul) living(c).forEach((p, i) => { if (inHalf(c, p)) haul(c, p, spot(8, 1.6 + 0.9 * (i % 2), 2.6 + 1.3 * i, 0.1)); });
  if (t > AT.last + 2 && (t >= AT.haul || !living(c).some((p) => inHalf(c, p))) && mark(c, 'lean/back')) {
    c.act({ gaze: { ...EDGE, step: 'hangs and falls', pull: 0.9, wider: 9, back: 0.6 } });
  }
  // It hangs until they have faced it for a breath, and nobody has to: at HANGS it goes anyway. Nothing moves in between, so the
  // clock of the piece can jump, 0.4 s before the fall, for every machine to hear of it in time.
  if (t < AT.goes - 1 && !watched(c, t)) c.counters['lean/turned'] = c.tick;
  if (t >= AT.still + 4 && t < AT.goes - 1 && since(c, 'lean/turned') > 2.5 && mark(c, 'lean/seen')) {
    const { course } = host(c).world;
    for (const id of TIPPING) course!.state.starts[course!.piece(id)] = c.tick - Math.round((AT.goes - 0.4) * 30);
  }
  if (at('goes', AT.goes)) {
    c.act({ signal: 'eight/falls' });
    const { course } = host(c).world, i = course!.piece('half');
    eachSoldier(c, (k, x, y, z) => { const [a, b, d] = toLocal(course!.pose(i), [x, y, z]); if (Math.abs(a) < 8 && Math.abs(d) < 14 && b > -0.6 && b < 15) wound(host(c), k, 1e4, [0, -6, 0], 'fall'); });
  }
  if (at('rest', AT.down)) {
    c.act({ gaze: null });
    // The lip was for whoever jumped short. From now on over the edge is a way down, and nobody is caught on it.
    for (const id of LIPS) c.act({ course: id, open: false });
    if (since(c, 'guard/follows') >= 0) c.act({ person: 'guard', mode: 'follow' });
    c.act({ checkpoint: true });
  }
}

/** Until all of them are in the room. */
function gather(c: C) {
  const all = living(c), here = all.filter((p) => inRoom(p) && landed(p)), n = c.counters;
  if (!all.length || warned(c, 4) || all.some((p) => floorOf(p) < 8 && landed(p))) {
    // Somebody is further down already, so nobody may be shut in up here. Whoever is still falling out of a window is not.
    if (all.length && mark(c, 'lean/skip')) {
      for (const id of [HOARDING, piles[0].id, piles[1].id]) c.act({ collapse: id });
      drop(c, BAY8);
      c.act({ course: 'net8', open: true });
    }
    return;
  }
  if (!here.length) return;
  mark(c, 'lean/first');
  const waits = since(c, 'lean/first');
  // Whoever is on his way gets the time for it. Whoever has put the thing down does not keep three others waiting.
  if (here.length < all.length) {
    const friend = inTower(here[0].position[0], here[0].position[2]);
    for (const p of all) {
      if (inRoom(p)) continue;
      const still = (c.tick - (n['still/' + p.id] ?? c.tick)) / 30;
      if (waits > 25 || (waits > 7 && still > 7)) haul(c, p, spot(8, Math.min(-3, friend[0] + 0.9), Math.max(1.6, Math.min(10, friend[1])), 0.1));
    }
    return;
  }
  // The men in the room first, and nothing half fallen above it.
  if (waits < 3 || !fell(c, 2) || !standing(c).length) return;
  // Not behind anybody's back: the view is led to the boards first, and it begins when they look there, or after a while all the same.
  if (mark(c, 'lean/warns')) {
    c.act({ gaze: { ...EDGE, step: 'splits', pull: 0.6, wider: 4 } });
    c.act({ signal: 'eight/groan' });
  }
  if (!faces(c, 0.5)) n['lean/averted'] = c.tick;
  const led = since(c, 'lean/warns');
  if (led < 1.5 || (led < 8 && since(c, 'lean/averted') < 0.7)) return;
  mark(c, 'lean/go');
  c.act({ signal: 'stone/loose' });
  hurl(c, 'engineWest', spot(8, -15, 9.2, 1.4), FLIGHT);
  c.act({ checkpoint: true });
}

/** From this step on the half is no longer part of the building. */
function swap(c: C) {
  const g = host(c), v = g.s.army.view, retired: number[] = [];
  // Whoever has gone back up the stairs in the last second is back in the room.
  living(c).forEach((p, i) => { if (!inRoom(p)) haul(c, p, spot(8, -6.5 + i, 2.2 + i, 0.1)); });
  // The guard, if nobody has found him: his corner of nine goes with it. He took the back stairs.
  const guard = c.person('guard');
  if (guard && since(c, 'guard/found') < 0 && mark(c, 'guard/left')) {
    guard.position = [...areas.loom.center];
    c.act({ person: 'guard', mode: 'wait' });
  }
  // Whatever is left on top of it goes.
  drop(c, panels(c, 11, 12, (x) => x < HALF.crack - 0.05), false);
  // The outer wall of six on that side, and the walls on the other side somebody would jump against.
  drop(c, panels(c, 6, 6, (x, _, kind) => x < -10 && /wall|window|partition/.test(kind)), false);
  drop(c, panels(c, 8, 8, (x, y, kind) => kind === 'partition' && x > -3.5 && x < 2 && y > 0), false);
  c.act({ collapse: piles[1].id });
  c.act({ signal: 'eight/goes' });
  eachSoldier(c, (i, x, y, z) => {
    const [a, b] = inTower(x, z), level = storey(y);
    if (level < 7 || a > HALF.crack) return;
    if (a > -9.5 && a < -4.7 && b < -1.6 && b > -8.4) retired.push(v.id[i]);
    // Whoever sat or worked on it has other things to do now.
    else if (v.pose[i]) pose(g, i, 'join');
  });
  for (const id of retired) c.retire(id);
}
