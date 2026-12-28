import type { Big, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { toLocal, toWorld } from '../../../src/shared/course.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { wound } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { inside } from '../../../src/sim/region.ts';
import { eachSoldier, forget, host, mark, since } from '../06-home-court/host.ts';
import { lead } from '../../../src/sim/plays.ts';
import { anim as A } from '../../../src/sim/state.ts';
import { areas, BAY8, BRINK, building, clearance, floorOf, HALF, HANGS, HELD, HOARDING, inTower, levels, moves, piles, spot, storey, TIPPING } from './places.ts';
import { lines } from './lines.ts';
import { crowned, drop, fell, hurl, living, standing, warned } from './tower.ts';

// Half the tower leans over the ponds, with everybody in it. After the collapsing hotel in Uncharted 2; row 9 of docs/SETPIECES.md.
//
// Eight is a room with no way on: desks on the stairs they came down, and boards across the floor. When the last of them is in it a
// stone hits the pond side. The building splits along the boards, and the pond half of four storeys goes over in three steps, each
// twice as far as the last. Behind the split is the way out: up the slope past desks and men who slide the other way, and over the
// gap, down onto the half that still stands. Then it goes. These are the real floors and
// walls: the piece `half` takes them out of the building when it starts.
type C = MissionContext;
/** Seconds of the piece. The jolts have to match the keys of `half` in places.ts. */
const AT = { split: 4, second: 4.4, slides: 7.3, desks: 7.9, last: 11.1, haul: 19.2, still: 20, anyway: 30, goes: HANGS, down: HANGS + 3.7, /** Nobody hangs from the edge for longer than this, or he is set on eight. */ lets: 5 };
/**
 * What the picture is about: the torn edge, as much of it as is seen past the wall of the stairs. It rises while the half goes over. Whoever has crossed has
 * the open storey of seven in front of him in the end, and no longer eight. Then the edge on his own side stands up as high as his chest: what counts is what he sees above it.
 */
const torn = (up: number, half: number) => ({ on: 'half', at: [7.2, up, -8.9] as Vec3, half: [0.4, half, 4] as Vec3 });
/** On the half that stays, clear of its edge. */
const SAFE = [0, 1, 2, 3].map((i) => spot(8, 2 + 0.9 * (i % 2), 2.6 + 1.3 * i, 0.1));
/**
 * The moment as the engine knows it: what the picture is about, where a restart puts them, and when the next part begins. All that
 * moves is further down. The last part ends when the half is down: lean() goes on to the next act then.
 */
export const MOMENT: Big = {
  // Up at the boards, on either side of them: a ladder comes down behind. The marker leads there, and nobody has to look for it.
  place: 'cracks',
  late: [0, 1, 2, 3].map((i) => spot(8, -6.5 + i, 3 + i, 0.1)),
  steps: [
    // Their men understand it first, and run. So nobody has to turn his back on it for a fight. When all of it slides they shoot again.
    { id: 'splits', matters: { ...torn(5.5, 1.75), pull: 0.65, wider: 2 }, stand: [0, 1, 2, 3].map((i) => spot(8, -6.5 + i, 3 + i, 0.1)), men: 'flee' },
    // Whoever dies in this one begins again on the half that stays, and does not have to wait for the first jolt a second time.
    { id: 'slides', after: 0, when: (c) => c.piece('half') >= AT.slides, matters: { ...torn(3.5, 2), pull: 0.9, wider: 5, back: 0.6 }, stand: SAFE },
    { id: 'hangs and falls', after: 0, when: (c) => since(c, 'lean/back') >= 0, matters: { ...torn(3, 2.2), pull: 0.9, wider: 5, back: 0.6 }, stand: SAFE, men: 'flee', lasts: 90 },
  ],
};
export const LIPS = ['lip', 'lipGuard', 'lipBack', 'lipBackGuard'];
const RIMS = BRINK.map(({ id }) => id + 'Rim');
/** The stone is this long in the air, and the piece needs 0.4 s to begin. */
const FLIGHT = 1.6;
/** Whoever has dropped past the man behind the door on nine has this long to go back up for him. */
const DOOR_WAITS = 75, FETCHED = 9;
/** And this long the crown has to come down in its own time. After that it goes with the house: whoever stands here with nothing to do walks out of a window. */
const CROWN = 12;

/** The tower has split, or it cannot any more because somebody is already further down. */
export const split = (c: C) => since(c, 'lean/go') >= 0;
/** It is over, and the floors above may fall again. */
export const settled = (c: C) => since(c, 'lean/rest') >= 0 || since(c, 'lean/skip') >= 0;
/** The seconds in which it leans, or -1. */
export const leaning = (c: C) => (split(c) && !settled(c) ? c.piece('half') : -1);

const landed = (p: PlayerState) => !!p.stunt || (p.stance !== 'air' && Math.abs(p.velocity[1]) < 3);
/** On eight, and off the stairs. Their landing is part of the room: only the flights are shut off when the half goes. */
function inRoom(p: PlayerState) {
  const [x, y] = inTower(p.position[0], p.position[2]);
  return floorOf(p) === 8 && !(x < -4.6 && x > -9.6 && y < -1.45 && y > -8.5);
}
/** On the half that moves, or in it, or where it comes down. */
function inHalf(c: C, p: PlayerState) {
  const { course } = host(c).world, i = course!.piece('half'), [x, y, z] = toLocal(course!.pose(i), p.position);
  if (p.stunt && p.stunt.kind !== 'skid') return false;
  return Math.abs(x) < 7.9 && Math.abs(z) < 14 && y > -0.6 && y < 15;
}
/** Under it, on the pond side of six: whoever lies there really fell. */
const underHalf = (c: C, p: PlayerState) => !p.stunt && !inHalf(c, p) && floorOf(p) >= 6 && floorOf(p) <= 7 && inTower(p.position[0], p.position[2])[0] < HALF.crack - 0.4;
/** He looks towards the torn edge, at any part of it: from close by it fills the picture although its middle is off to one side. */
function faces(c: C, p: PlayerState): boolean {
  const { course } = host(c).world, pose = course!.pose(course!.piece('half')), { at, half } = torn(4, 0);
  return [-0.7, 0, 0.7].some((k) => {
    const [x, , z] = toWorld(pose, [at[0], at[1], at[2] + k * half[2]]), off = Math.atan2(p.position[0] - x, p.position[2] - z) - p.yaw;
    return Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.5;
  });
}
/**
 * All who are still up here face it, and have for half of the time, the last seconds included in which it is already out of sight.
 * Whoever has looked elsewhere gets it for longer. Four never look the same way for long, so after a while half of them will do.
 */
function watched(c: C, t: number) {
  const n = c.counters, up = standing(c).filter((p) => floorOf(p) >= 7), hung = since(c, 'lean/back');
  if (hung < 0) return false;
  const facing = up.filter((p) => {
    if (!faces(c, p)) return false;
    const key = 'lean/faced/' + p.id;
    n[key] = (n[key] ?? 0) + 1;
    return n[key] > 15 * (hung + 5);
  });
  return facing.length >= up.length * (up.length > 1 && t > AT.still + 8 ? 0.5 : 1);
}
/** Sets somebody among the others, as if a friend had him by the collar. */
function haul(c: C, p: PlayerState, at: Vec3) {
  const g = host(c), seat = g.s.vehicles.find((v) => v.occupants.includes(p.id));
  if (seat) seat.occupants.splice(seat.occupants.indexOf(p.id), 1);
  // A copy: he walks on in it, and the place itself stays where it is.
  p.position = [...at];
  p.velocity = [0, 0, 0];
  p.health = Math.max(60, p.health);
  p.stance = 'crouch';
  p.vehicle = null;
  p.netTicks = 0;
  delete p.stunt;
  p.motion = newMotion();
  delete c.counters['air/' + p.id];
  // His picture is another one now, and does not fly after him through a floor.
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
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

/**
 * Out of a window while it is about to happen, or while it does: nobody dies of that. He would only begin again and be out of the same
 * window three seconds later. The nets are slower than this, and the gap has its own hands.
 */
function caught(c: C) {
  living(c).forEach((p, i) => { if (p.velocity[1] < -9 && floorOf(p) < 8 && clearance(p.position[0], p.position[2]) > 0) haul(c, p, spot(8, 2 + 0.9 * (i % 2), 2.6 + 1.3 * i, 0.1)); });
}
/** He has had enough of the eighth floor and takes the stairs as soon as nobody looks. What is left of his floor falls a little later. */
function masonGoes(c: C) {
  const him = c.person('mason'), g = host(c);
  if (!him || him.hang || !(since(c, 'mason/up') > 14)) return;
  const [x, y, z] = him.position;
  if (!c.sees(him.position, 60) || g.world.groundHeight(x, z, y + 0.5) < y - 1) g.s.people = g.s.people.filter((h) => h !== him);
}
export function lean(c: C) {
  masonGoes(c);
  if (settled(c)) return;
  // From the stairs one can already see round the boards. The men
  // waiting on the other side ride the same floor when it starts to tip.
  if (mark(c, 'breach/there')) for (const [k, y] of [2.3, 4.6, 6.2].entries()) {
    c.act({ spawn: { unit: k === 1 ? 'spearman' : 'levy', at: spot(8, HALF.crack - 0.14, y), group: 'breach' + k, fixed: true, pose: 'guard', wakes: 'hurt', yaw: Math.atan2(out[0], out[1]) } });
  }
  if (acting(c) === 'lean') caught(c);
  if (!split(c)) { comesDown(c); return gather(c); }
  const t = c.piece('half'), at = (key: string, seconds: number) => t >= seconds && mark(c, 'lean/' + key);
  if (since(c, 'lean/go') > FLIGHT - 0.4 && mark(c, 'lean/start')) {
    // The stone goes through all the thin walls between the desks. After that the room is open from the windows to the crack, and nobody
    // stands behind one of them while the other half goes.
    drop(c, panels(c, 8, 8, (_, y, kind) => kind === 'partition' && y > 0), false);
    for (const piece of TIPPING) c.act({ piece, do: 'start' });
  }
  if (at('swap', 0.01)) swap(c);
  if (at('split', AT.split)) {
    c.act({ setProp: 'planks', active: false });
    // The boards hold until the second jolt. Then the way out is there, four seconds before anybody has to take it.
    c.act({ collapse: HOARDING });
    drop(c, BAY8);
    c.act({ course: 'net8', open: true });
    const guard = since(c, 'guard/follows') >= 0;
    for (const id of ['lip', 'lipBack']) c.act({ course: id + (guard ? 'Guard' : ''), open: true });
    if (guard) c.act({ person: 'guard', to: spot(8, 1.6, 3.2), pace: 'run' });
  }
  // The landing is part of the room, but its walls hide everything. The jolts shake whoever is in there out of it.
  if (t < AT.last) living(c).forEach((p, i) => {
    const [x, y] = inTower(p.position[0], p.position[2]);
    if (c.tick % 15 === i && floorOf(p) === 8 && landed(p) && !p.stunt && x < -4.6 && x > -9.6 && y < -1.45 && y > -8.5) c.act({ sweep: 'landing', near: [...p.position], radius: 1.1 });
  });
  if (at('second', AT.second)) {
    c.act({ signal: 'stone/hit' });
    eachSoldier(c, (i, x, y, z) => { if (storey(y) === 6 && inTower(x, z)[0] < -10) wound(host(c), i, 400, [0, -6, 0], 'crush'); });
  }
  if (at('desks', AT.desks)) {
    c.act({ signal: 'eight/slides' });
    // The edge comes up to where the ninth floor was, so there is none any more on the other side of the gap.
    drop(c, panels(c, 9, 9, (x, y, kind) => kind === 'floor' && x > HALF.crack && x < 3 && (y > 1.5 || y < -8.3)));
    const guard = c.person('guard');
    if (guard && since(c, 'guard/follows') >= 0 && inTower(guard.position[0], guard.position[2])[0] < 0) mark(c, 'lean/guard');
  }
  if (at('last', AT.last)) c.act({ signal: 'eight/hangs' });
  climbs(c);
  breach(c, t);
  mason(c, t);
  // Nobody goes down with it. Whoever is still on it is drawn up the slope and across by the others, without a cut. Only who lies under it is set back.
  if (t > AT.last + 2 && t < AT.goes) living(c).forEach((p, i) => {
    if (underHalf(c, p) && landed(p) && t >= AT.haul) return haul(c, p, spot(8, 1.6 + 0.9 * (i % 2), 2.6 + 1.3 * i, 0.1));
    if (!inHalf(c, p) || c.tick % 15 !== i) return;
    const { course } = host(c).world, below = toLocal(course!.pose(course!.piece('half')), p.position)[1] < 2.6;
    // From seven there is no way up on one's own legs. On eight there is, and he has the time for it.
    if (below || t >= AT.haul) c.act({ sweep: below ? 'acrossBelow' : 'across', near: [...p.position], radius: 0.4 });
  });
  // Somebody in the air is not across yet, and neither is he who has come down on the slope of seven.
  const over = living(c).every((p) => landed(p) && !p.stunt && !inHalf(c, p) && !underHalf(c, p));
  if (t > AT.last + 2 && (over || t >= AT.haul + 6)) mark(c, 'lean/back');
  // They are across. What still holds on to the other half pulls the edge up behind them.
  if (since(c, 'lean/back') >= 0.3 && over && t < AT.goes - 3) for (const { id } of BRINK) if (mark(c, 'lean/' + id)) {
    c.act({ piece: id, do: 'start' });
    c.act({ course: id + 'Rim', open: true });
    for (const lip of LIPS) c.act({ course: lip, open: false });
  }
  // Whoever has fallen on to six or seven is pulled up once, or he would miss the end. If he goes down again he means it.
  if (since(c, 'lean/back') >= 0 && t < AT.goes) living(c).forEach((p, i) => { if (floorOf(p) < 8 && landed(p) && !p.stunt && !inHalf(c, p) && mark(c, 'lean/up/' + p.id)) haul(c, p, spot(8, 2 + 0.9 * (i % 2), 2.6 + 1.3 * i, 0.1)); });
  // Whoever hangs there and does not get up is taken by the collar, later if there is a friend who could give him a hand. From below he sees little of it, and once the edge has come up there is no way over it.
  if (t >= AT.desks) living(c).forEach((p, i) => {
    const key = 'lean/hangs/' + p.id;
    if (p.stunt?.kind !== 'hang') return forget(c, key);
    mark(c, key);
    if (since(c, key) > (living(c).length > 1 ? 3.5 : 1.8)) { forget(c, key); haul(c, p, SAFE[i % 4]); }
  });
  // It hangs until they have faced it for a breath, and nobody has to: after `anyway` it goes all the same. Whoever is looking for the way on would only wait. Nothing moves in between, so the
  // clock of the piece can jump, 0.4 s before the fall, for every machine to hear of it in time.
  if (t < AT.goes - 1 && !watched(c, t)) c.counters['lean/turned'] = c.tick;
  if (t >= AT.still + 1.5 && t < AT.goes - 1 && (since(c, 'lean/turned') > 1.2 || t > AT.anyway) && since(c, 'mason/up') > 1.2 && over && mark(c, 'lean/seen')) {
    const { course } = host(c).world;
    // Never before the first tick: 0 means that it has not begun, and whoever starts the game in this act and is quick would see the half jump back up.
    for (const id of TIPPING) course!.state.starts[course!.piece(id)] = Math.max(1, c.tick - Math.round((AT.goes - 0.4) * 30));
  }
  // Follow the widening gap from the low break where the mason hung. Staying at the edge
  // would put the lower floors between the view and the landing.
  if (t >= AT.goes - 0.4) {
    const course = host(c).world.course!, { gaze } = course.state;
    if (gaze?.on === 'half') {
      const [x, , z] = course.pose(course.piece('half')).p, out = HALF.x - inTower(x, z)[0];
      c.act({ gaze: { ...gaze, stands: spot(8, -0.85 - out, 4.3, 2.45), at: [0, 6, 0] } });
    }
  }
  // The last chance. By now somebody has been drawn across three times and has walked back down each time.
  if (t >= AT.goes - 0.6 && t < AT.goes + 0.2) living(c).forEach((p, i) => { if (inHalf(c, p) || (p.stunt?.kind === 'swept' && inTower(p.position[0], p.position[2])[0] < HALF.crack)) haul(c, p, spot(8, 1.6 + 0.9 * (i % 2), 2.6 + 1.3 * i, 0.1)); });
  if (at('goes', AT.goes)) {
    c.act({ signal: 'eight/falls' });
    const { course } = host(c).world, i = course!.piece('half');
    eachSoldier(c, (k, x, y, z) => { const [a, b, d] = toLocal(course!.pose(i), [x, y, z]); if (Math.abs(a) < 8 && Math.abs(d) < 14 && b > -0.6 && b < 15) wound(host(c), k, 1e4, [0, -6, 0], 'fall'); });
  }
  // Not under anybody's hands. The rim has tipped inwards with him by now: let go there he is pressed out to the face of the floor, and exactly under that the panels of all
  // storeys meet. There is no ground in that line before the street, and the restart would put him back up here twelve seconds earlier, to do the same again.
  const held = living(c).filter((p) => !landed(p) || p.stunt);
  if ((!held.length || t >= AT.down + AT.lets) && at('rest', AT.down)) {
    for (const p of held) haul(c, p, SAFE[living(c).indexOf(p) % 4]);
    // The lip was for whoever jumped short. From now on over the edge is a way down, and nobody is caught on it.
    for (const id of [...LIPS, ...RIMS, 'reach']) c.act({ course: id, open: false });
    for (const { id } of BRINK) if (since(c, 'lean/' + id) >= 0) c.act({ piece: id, do: 'then' });
    if (since(c, 'guard/follows') >= 0) c.act({ person: 'guard', mode: 'follow' });
    c.act({ goto: 'cloth' });
  }
}

const acting = (c: C) => host(c).mission.acts![host(c).s.step]?.id;
/** Until all of them are in the room. */
function gather(c: C) {
  const all = living(c), here = all.filter((p) => inRoom(p) && landed(p)), n = c.counters;
  // It has begun. Whoever was put into this act from outside finds everything as if he had come down here.
  if (c.big) {
    crowned(c);
    mark(c, 'lean/ready');
    // Whoever is on the stairs comes out of them on his own back: they shake him out.
    all.forEach((p, i) => {
      if (inRoom(p) || p.stunt?.kind === 'swept' || p.stunt?.kind === 'rise') return;
      if (Math.abs(p.position[1] - areas.cracks.center[1]) > 3) haul(c, p, spot(8, -6.5 + i, 3 + i, 0.1));
      else if (c.tick % 15 === i) c.act({ sweep: 'landing', near: [...p.position], radius: 1.1 });
    });
    // First the floor groans, and then the stone comes.
    if (mark(c, 'lean/groans')) c.act({ signal: 'eight/groan' }), c.act({ setProp: 'planks', active: true });
    if (since(c, 'lean/groans') > 2.4 && (all.every(inRoom) || since(c, 'lean/groans') > 6)) go(c);
    return;
  }
  // From here on it is about to happen, whether they came down from nine or begin in this act. Nobody misses it for a fight, a window or the stairs.
  if (acting(c) === 'lean') mark(c, 'lean/ready');
  if (all.length && since(c, 'lean/ready') >= 0 && !warned(c, 4)) return fetch(c, all);
  // A fall is no decision: he can come back up the hill stairs, and then the boards are down. After a while he has made up his mind.
  const under = all.some((p) => floorOf(p) < 8 && landed(p));
  if (!under) forget(c, 'lean/under');
  else mark(c, 'lean/under'), (n['lean/fell'] = 1);
  if (under && since(c, 'lean/under') < 25 && !warned(c, 4)) return;
  if (n['lean/fell'] && all.some((p) => floorOf(p) === 8 && landed(p) && !inRoom(p)) && mark(c, 'lean/boards')) c.act({ collapse: HOARDING });
  if (!all.length || warned(c, 4) || under) {
    // Somebody is further down already, so nobody may be shut in up here. Whoever is still falling out of a window is not.
    if (all.length && mark(c, 'lean/skip')) {
      for (const id of [HOARDING, piles[0].id, piles[1].id]) c.act({ collapse: id });
      drop(c, BAY8);
      c.act({ course: 'net8', open: true });
      c.act({ goto: 'cloth' });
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
      // Whoever is up at the door with somebody behind it is busy.
      if (!n['guard/found'] && floorOf(p) > 8 && waits < DOOR_WAITS) continue;
      if (waits > 25 || (waits > 7 && still > 7)) haul(c, p, spot(8, Math.min(-3, friend[0] + 0.9), Math.max(1.6, Math.min(10, friend[1])), 0.1));
    }
    return;
  }
  // The men in the room first, and nothing half fallen above it.
  // Whoever drops in here before he has been at that door is still called back up to it for a while.
  // What lies on the stairs of his side of the boards gives way: there is a way back up to nine.
  const side = inTower(here[0].position[0], here[0].position[2])[0] < HALF.crack ? 1 : 0;
  if (!n['guard/found'] && waits > 2 && mark(c, 'lean/desks/' + side)) {
    c.act({ collapse: piles[side].id });
    c.act({ signal: 'eight/desks/' + side });
  }
  // He is on his last round up there, and the marker leads back to him. Whoever does not care for that has to be patient.
  const round = n['guard/found'] && since(c, 'guard/follows') < 0 && since(c, 'guard/found') < 45;
  if (round || waits < (n['guard/found'] ? 3 : DOOR_WAITS) || (!fell(c, 2) && waits < CROWN) || !standing(c).length) return;
  // The act has the moment in it. Its own rules lead the view to the boards and begin when somebody looks there.
  mark(c, 'lean/ready');
  if (acting(c) !== 'lean') c.act({ goto: 'lean' });
}
/** One of them is up at the boards. Whoever does nothing meanwhile does not keep him waiting, and after a while nobody does. */
function fetch(c: C, all: readonly PlayerState[]) {
  const there = all.filter((p) => inside(areas.cracks, ...p.position)), n = c.counters;
  // Down the hill stairs or through a hole after all of them were in here: it is about to happen, so he is fetched before it does.
  for (const [i, p] of all.entries()) {
    const key = 'lean/off/' + p.id;
    if (!landed(p)) continue;
    if (floorOf(p) >= 8) delete n[key];
    else if ((n[key] = (n[key] ?? 0) + 1) > 30 * FETCHED) delete n[key], haul(c, p, spot(8, -5.4 + 0.6 * i, 3 + 1.1 * i, 0.1));
  }
  // The boards have two sides, and from the other one it takes somebody a while to see what is being asked of him. Longer with a sword in front of him.
  const { army: a } = host(c).s, v = a.view, busy = all.some((p) => { for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && Math.abs(v.y[i] - p.position[1]) < 2 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 7) return true; return false; });
  if (!there.length && since(c, 'lean/ready') > (busy ? 40 : 24) && (since(c, 'lean/pulled') < 0 || since(c, 'lean/pulled') > 6)) {
    forget(c, 'lean/pulled');
    mark(c, 'lean/pulled');
    all.forEach((p, i) => haul(c, p, spot(8, -5.4 + 0.6 * i, 3 + 1.1 * i, 0.1)));
    n['lean/pulls'] = (n['lean/pulls'] ?? 0) + 1;
    // The engine counts from the moment somebody stands there, and anew whenever he runs off. Whoever has done that twice does not get another twelve seconds.
    const { big } = host(c).s.acts;
    if (n['lean/pulls'] > 2 && big && big.step < 0) big.since = Math.max(1, c.tick - 12 * 30);
    return;
  }
  if (!there.length || !mark(c, 'lean/at') && since(c, 'lean/at') < 4) return;
  for (const [i, p] of all.entries()) if (!there.includes(p) && (since(c, 'lean/at') > 14 || c.tick - (c.counters['still/' + p.id] ?? c.tick) > 4 * 30)) haul(c, p, spot(8, -5.4 + 0.6 * i, 3 + 1.1 * i, 0.1));
}
/** The men who come through the boards as they break. In the order in which they stand along the crack. */
function breach(c: C, t: number) {
  const g = host(c), a = g.s.army, b = a.view, { course } = g.world;
  if (t < AT.split || t > AT.goes) return;
  const desks = course!.piece('things'), desk = course!.loose(desks)[HELD], slope = course!.pose(desks);
  for (let k = 0; k < 3; k++) {
    const code = a.groups.indexOf('breach' + k), i = Array.from({ length: b.count }, (_, n) => n).find((n) => a.group[n] === code && a.hp[n] > 0);
    if (code < 0 || i === undefined || a.thrown[i]) continue;
    if (b.pose[i]) pose(g, i, 'join');
    // Out of the breach and down on to the slope, towards whoever is there. The first jolt gets them in the middle of it.
    if (t < 5.4) lead(g, { men: {} }, i, spot(8, [-2.7, -3.6, -2.9][k], [2.3, 4.7, 6.2][k]), 4.4);
    // Then two of them only try to keep their feet, with one hand on the floor, and the third has a desk.
    else if (k) { if (t < AT.desks - 0.5) lead(g, { men: {} }, i, [b.x[i], b.y[i], b.z[i]], 0, A.brace, Math.atan2(out[0], out[1])); }
    else if (!desk.off && since(c, 'breach/down') < 0) {
      const at = toWorld(slope, [desk.at[0] + 0.72, desk.at[1], desk.at[2]]), goes = Math.hypot(desk.vx, desk.vz);
      if (since(c, 'breach/holds') < 0 && lead(g, { men: {} }, i, at, 3.4, undefined) > 0.25) continue;
      mark(c, 'breach/holds');
      [b.x[i], b.y[i], b.z[i]] = at;
      b.yaw[i] = Math.atan2(at[0] - desk.at[0], at[2] - desk.at[2]);
      a.vx[i] = a.vz[i] = a.vy[i] = a.wind[i] = a.panic[i] = 0;
      b.anim[i] = goes > 0.2 ? A.knockdown : A.brace;
      if (goes > 0.2) { a.stun[i] = 12; mark(c, 'breach/goes'); }
      // It has gone into the windows, with him in front of it.
      else if (since(c, 'breach/goes') > 0.3) { mark(c, 'breach/down'); wound(g, i, 400, [0, -2, 0], 'crush'); }
    }
  }
}
/** He put the boards up and shut himself in behind them, with a light. When they go he goes over the edge, and hangs there until somebody gives him a hand. */
function mason(c: C, t: number) {
  const him = c.person('mason');
  if (t >= AT.split - 0.4 && t < AT.goes && !him && mark(c, 'mason/there')) c.act({ person: 'mason', kind: 'neighbour', at: spot(8, 1.5, 4.3) });
  if (!him) return;
  if (t >= 5.2 && mark(c, 'mason/looks')) c.act({ person: 'mason', to: spot(8, HALF.crack + 0.45, 4.3), pace: 'walk' });
  if (t >= AT.desks) {
    const k = Math.min(1, (t - AT.desks) / 0.5);
    // The last stride can end half a metre short of the mark. Start the fall
    // at his planted feet and keep that point through a checkpoint.
    if (k < 1) {
      const n = c.counters, to = spot(8, HALF.crack - 0.34, 4.3, -2);
      if (mark(c, 'mason/slips')) {
        delete host(c).s.errands.mason;
        [n['mason/x'], n['mason/y'], n['mason/z']] = him.position;
      }
      const across = Math.min(1, k * 1.6), u = across * across * (3 - 2 * across);
      him.position = [n['mason/x'], n['mason/y'], n['mason/z']].map((v, i) => v + (to[i] - v) * (i === 1 ? k * k : u)) as Vec3;
    }
    else if (mark(c, 'mason/hangs')) c.act({ course: 'reach', open: true }), c.act({ person: 'mason', hang: 'reach' }), c.act({ signal: 'mason/hangs' });
  }
  if (since(c, 'mason/hangs') > 0.5 && him.hang && c.near(him.position, 9) && since(c, 'lean/back') > 0.4 && mark(c, 'said/overHere')) c.act(lines.overHere);
  // Nobody gives him a hand: he gets up by himself, and it takes him long. See handTick() in src/sim/heave.ts.
  if (him.hang && since(c, 'lean/back') > 12) c.counters['hang/mason'] = Math.max(901, c.counters['hang/mason'] ?? 0);
  if (since(c, 'mason/hangs') > 0.5 && !him.hang && mark(c, 'mason/up')) {
    c.act({ signal: 'mason/up' });
    c.act({ course: 'reach', open: false });
  }
  // Keep his landing foot fixed while his hands and knees clear the lip.
  if (since(c, 'mason/up') >= 0.9 && mark(c, 'mason/leaves')) c.act({ person: 'mason', to: spot(8, 3.2, 5.4), pace: 'walk' });
}
/** Towards the ponds, down the slope. */
const out = (() => { const a = spot(8, 0, 0), b = spot(8, -1, 0); return [a[0] - b[0], a[2] - b[2]]; })();
function go(c: C) {
  mark(c, 'lean/go');
  c.act({ signal: 'stone/loose' });
  hurl(c, 'engineWest', spot(8, -15, 9.2, 1.4), FLIGHT);
}

/** The night guard gets across as well, on his own legs and in sight: up the slope and over the edge, one step after another. */
function climbs(c: C) {
  const guard = c.person('guard');
  if (since(c, 'lean/guard') < 0 || since(c, 'lean/guard/over') >= 0 || !guard) return;
  guard.mode = 'wait';
  delete host(c).s.errands.guard;
  // The tilted slab can leave him a metre below the sill. Lift
  // on its outside first, keeping the mason's grip clear to the right.
  if (guard.position[1] < levels[7] && inTower(guard.position[0], guard.position[2])[0] < HALF.crack) {
    moves(guard, spot(8, HALF.crack - 0.36, 3.2, 0.04), 0.13);
    return;
  }
  if (moves(guard, spot(8, 1.6, 3.2), 0.13) && mark(c, 'lean/guard/over')) guard.mode = 'follow';
}
/** Whoever follows them and could not get down a hole stands on the floor above. While nobody sees either place he takes the stairs. */
function comesDown(c: C) {
  const guard = c.person('guard');
  if (!guard || since(c, 'guard/follows') < 0 || c.tick % 10 || Math.abs(guard.position[1] - levels[7]) < 1.5 || !living(c).some((p) => floorOf(p) === 8 && landed(p)) || c.sees(guard.position, 40)) return;
  const { world } = host(c), to = [[1.6, 3.2], [1.6, 6], [3, 3.2], [3, 6], [5, 3.2], [1.6, 0.5], [5, 6], [7, 3.2]].map(([x, y]) => spot(8, x, y)).find((q) => !c.sees(q, 40) && !world.blocked(q[0], q[1] + 0.1, q[2], 0.3, 1.6) && Math.abs(world.groundHeight(q[0], q[2], q[1] + 0.6) - q[1]) < 0.4);
  // placed: neither the floor he leaves nor the one he comes to is seen by anybody.
  if (to) guard.position = to;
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
  // The outer wall of six on that side.
  drop(c, panels(c, 6, 6, (x, _, kind) => x < -10 && /wall|window|partition/.test(kind)), false);
  c.act({ collapse: piles[1].id });
  c.act({ signal: 'eight/goes' });
  eachSoldier(c, (i, x, y, z) => {
    const [a, b] = inTower(x, z), level = storey(y);
    if (level < 7 || a > HALF.crack) return;
    if (a > -9.5 && a < -4.7 && b < -1.6 && b > -8.4) retired.push(v.id[i]);
    // Whoever sat or worked on it has other things to do now.
    else if (v.pose[i] && !g.s.army.groups[g.s.army.group[i]]?.startsWith('breach')) pose(g, i, 'join');
  });
  for (const id of retired) c.retire(id, true);
}
