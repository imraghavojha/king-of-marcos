import type { Big, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { toLocal, toWorld } from '../../../src/shared/course.ts';
import { wound } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { eachSoldier, forget, host, mark, since } from '../06-home-court/host.ts';
import { lead } from '../../../src/sim/plays.ts';
import { anim as A } from '../../../src/sim/state.ts';
import { areas, BAY8, BRINK, building, clearance, flat, floorOf, HALF, HANGS, HELD, HOARDING, inTower, levels, piles, spot, storey, TIPPING } from './places.ts';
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
const AT = { split: 4, second: 4.4, slides: 7.3, desks: 7.9, last: 11.1, turn: 19.2, still: 20, anyway: 30, goes: HANGS, down: HANGS + 3.7, /** Leave time for the last grip before closing the rim. */ lets: 5 };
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
  place: 'eight',
  catchUp: 12,
  late: SAFE,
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
const DOOR_WAITS = 35;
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

/** Where the crack can be crossed: not along the wall of the stairs, which stands on the other side of it from -8.3 to -2, nor where the crates stand at their foot. And where he waits for it. */
const OPEN = 2, BEHIND = -8.9, EDGE = HALF.crack - 0.45, LINE = 3.4;
/** The nearest place along the crack where the floor beyond it is free. He came down on a desk there, and stood on it until the act was over. */
function landing(c: C, y: number) {
  const w = host(c).world, free = (q: number) => {
    const [X, , Z] = spot(8, HALF.crack + 0.9, q), floor = w.groundHeight(X, Z, levels[7] + 1);
    return Math.abs(floor - levels[7]) < 0.12 && !w.blocked(X, floor + 0.15, Z, 0.27, 1.4);
  };
  for (let d = 0; d <= 3; d += 0.3) for (const q of [y - d, y + d]) if ((q > OPEN || q < BEHIND) && free(q)) return q;
  return y;
}
/**
 * The night guard gets over by himself. He used to be sent across over the map of ways, and that knows only level floors: he sank through the rising one and came up again
 * 2.5 m higher in one tick, and whoever had stood behind the stairs was pressed into their wall between two storeys and stayed there. So he goes to the boards as soon as the
 * stone has struck, while the floor still lies, and from the split on he takes his own steps on what is under him, and drops over the edge like everybody else. Whoever
 * comes too late for that and has slid down to seven climbs over the lip from below once it is level with him.
 */
function across(c: C, t: number) {
  const g = host(c), h = c.person('guard'), n = c.counters;
  if (!h || since(c, 'guard/follows') < 0 || h.health === 0 || h.down || n['lean/guard/over'] !== undefined) return;
  const [x, y] = inTower(h.position[0], h.position[2]), up = h.position[1] - levels[7];
  // He was on another floor when it began, or on this side of it.
  if (x > HALF.crack + 0.3 && Math.abs(up) < 0.12 && !g.s.climbs.has('guard')) {
    if (t < AT.split) return;
    mark(c, 'lean/guard/over');
    c.act({ person: 'guard', mode: 'follow' });
    return;
  }
  if (x < HALF.from - 1 || up > 4.5 || up < levels[6] - levels[7] - 5) return;
  if (t < AT.split) {
    // Not before the stone has gone through the thin walls between him and the boards.
    if (since(c, 'lean/start') >= 0.2 && Math.abs(up) < 0.3 && mark(c, 'lean/guard/boards')) c.act({ person: 'guard', to: spot(8, HALF.crack - 1.1, LINE), pace: 'run' });
    return;
  }
  if (g.s.climbs.has('guard')) return;
  h.mode = 'wait';
  delete g.s.errands.guard;
  const low = up < -0.1, open = y > OPEN || y < BEHIND;
  // The edge of seven comes up to the sill of eight. Only there can he pull himself up, and only when it has stopped.
  if (low && t >= AT.desks && Math.abs(x - HALF.crack) < 0.55 && open && up > -2) {
    mark(c, 'lean/guard');
    // The climb of a companion: first up, then across. It ends by itself if the sill is not free.
    h.mode = 'follow';
    g.s.climbs.set('guard', { to: spot(8, HALF.crack + 0.46, y), ticks: 23 });
    return;
  }
  // Something has slid in front of him: for a moment he tries it further along.
  const held = n['lean/guard/held'] ?? 0, aside = held > 8 ? (Math.floor(held / 24) % 2 ? -1 : 1) * 1.2 : 0;
  const to = open ? landing(c, low ? Math.min(y, 4) : y) + aside : y < -6 ? BEHIND - 0.4 : OPEN + 0.4;
  // Along the wall he keeps a step away from it.
  const X = open ? (low ? EDGE + 0.2 : HALF.crack + 0.9) : Math.min(x, HALF.crack - 0.8), dx = X - x, dy = to - y, far = Math.hypot(dx, dy), step = Math.min(far, 4.3 / 30) / Math.max(far, 1e-3);
  const [wx, wz] = flat(x + dx * step, y + dy * step), under = g.world.groundHeight(wx, wz, h.position[1] + 0.7), drop = h.position[1] - under;
  // Before the edge a hole is no way.
  if (drop > 0.6 && x < EDGE - 0.3) return;
  const was = n['lean/guard/x'] ?? x, went = Math.hypot(x - was, y - (n['lean/guard/y'] ?? y));
  n['lean/guard/held'] = far > 0.3 && went < 0.04 ? held + 1 : Math.max(0, held - 1);
  n['lean/guard/x'] = x; n['lean/guard/y'] = y;
  // Out over the edge the engine lets him fall (`lost` in authority.ts).
  h.position = [wx, h.falls || drop > 0.25 ? h.position[1] : under, wz];
}

export function lean(c: C) {
  if (settled(c)) return;
  // From the stairs one can already see round the boards. The men
  // waiting on the other side ride the same floor when it starts to tip.
  if (mark(c, 'breach/there')) for (const [k, y] of [2.3, 4.6, 6.2].entries()) {
    c.act({ spawn: { unit: k === 1 ? 'spearman' : 'levy', at: spot(8, HALF.crack - 0.14, y), group: 'breach' + k, fixed: true, pose: 'guard', wakes: 'hurt', yaw: Math.atan2(out[0], out[1]) } });
  }
  if (!split(c)) return gather(c);
  const t = c.piece('half'), at = (key: string, seconds: number) => t >= seconds && mark(c, 'lean/' + key);
  if (since(c, 'lean/go') > FLIGHT - 0.4 && mark(c, 'lean/start')) {
    // The stone goes through all the thin walls between the desks. After that the room is open from the windows to the crack, and nobody
    // stands behind one of them while the other half goes.
    drop(c, panels(c, 8, 8, (_, y, kind) => kind === 'partition' && y > 0), false);
    for (const piece of TIPPING) c.act({ piece, do: 'start' });
  }
  if (at('swap', 0.01)) swap(c);
  if (at('split', AT.split)) {
    // The boards hold until the second jolt. Then the way out is there, four seconds before anybody has to take it.
    c.act({ collapse: HOARDING });
    drop(c, BAY8);
    c.act({ course: 'net8', open: true });
    const guard = since(c, 'guard/follows') >= 0;
    for (const id of ['lip', 'lipBack']) c.act({ course: id + (guard ? 'Guard' : ''), open: true });
  }
  if (at('second', AT.second)) {
    c.act({ signal: 'stone/hit' });
    eachSoldier(c, (i, x, y, z) => { if (storey(y) === 6 && inTower(x, z)[0] < -10) wound(host(c), i, 400, [0, -6, 0], 'crush'); });
  }
  if (at('desks', AT.desks)) {
    c.act({ signal: 'eight/slides' });
    // The edge comes up to where the ninth floor was, so there is none any more on the other side of the gap.
    drop(c, panels(c, 9, 9, (x, y, kind) => kind === 'floor' && x > HALF.crack && x < 3 && (y > 1.5 || y < -8.3)));
  }
  if (at('last', AT.last)) c.act({ signal: 'eight/hangs' });
  across(c, t);
  breach(c, t);
  mason(c, t);
  // The impact shakes loose anyone still on the slope. It is one impulse,
  // not a line. Players can run, turn or jump, and the existing lip catches
  // a short jump. A missed edge is a fall with the usual checkpoint.
  if (at('kick', 15.8)) {
    for (const p of standing(c)) if (inHalf(c, p) && !p.stunt && landed(p))
      c.act({ throw: [out[0] * 3.2, 1.8, out[1] * 3.2], near: [...p.position], player: p.id, radius: 1, stands: true, now: true });
  }
  // Somebody in the air is not across yet, and neither is he who has come down on the slope of seven.
  const over = living(c).every((p) => landed(p) && !p.stunt && !inHalf(c, p) && !underHalf(c, p));
  if (t > AT.last + 2 && (over || t >= AT.turn + 6)) mark(c, 'lean/back');
  // They are across. What still holds on to the other half pulls the edge up behind them.
  if (since(c, 'lean/back') >= 0.3 && over && t < AT.goes - 3) for (const { id } of BRINK) if (mark(c, 'lean/' + id)) {
    c.act({ piece: id, do: 'start' });
    c.act({ course: id + 'Rim', open: true });
    for (const lip of LIPS) c.act({ course: lip, open: false });
  }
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
  if (at('goes', AT.goes)) {
    c.act({ signal: 'eight/falls' });
    const { course } = host(c).world, i = course!.piece('half');
    eachSoldier(c, (k, x, y, z) => { const [a, b, d] = toLocal(course!.pose(i), [x, y, z]); if (Math.abs(a) < 8 && Math.abs(d) < 14 && b > -0.6 && b < 15) wound(host(c), k, 1e4, [0, -6, 0], 'fall'); });
  }
  // Not under anybody's hands. The rim has tipped inwards with him by now: let go there he is pressed out to the face of the floor, and exactly under that the panels of all
  // storeys meet. There is no ground in that line before the street, and the restart would put him back up here twelve seconds earlier, to do the same again.
  const held = living(c).filter((p) => !landed(p) || p.stunt);
  if ((!held.length || t >= AT.down + AT.lets) && at('rest', AT.down)) {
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
    // First the floor groans, and then the stone comes.
    if (mark(c, 'lean/groans')) c.act({ signal: 'eight/groan' });
    if (since(c, 'lean/groans') > 2.4 && (all.every(inRoom) || since(c, 'lean/groans') > 6)) go(c);
    return;
  }
  // From here on it is about to happen, whether they came down from nine or begin in this act. Nobody misses it for a fight, a window or the stairs.
  if (acting(c) === 'lean') mark(c, 'lean/ready');
  if (all.length && since(c, 'lean/ready') >= 0 && !warned(c, 4)) {
    // The stair remains a choice. Once the party has deliberately left the
    // room, let them continue the descent without dragging them back.
    if (all.some(inRoom) || since(c, 'lean/ready') < 16) return;
    if (mark(c, 'lean/skip')) {
      for (const id of [HOARDING, piles[0].id, piles[1].id]) c.act({ collapse: id });
      drop(c, BAY8);
      c.act({ course: 'net8', open: true });
      c.act({ goto: 'cloth' });
    }
    return;
  }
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
  // Use the normal approach and catch-up window of the big moment.
  // A split party never gets manually moved to a friend's coordinates.
  if (here.length < all.length && waits < (n['guard/found'] ? 12 : DOOR_WAITS)) return;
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

/** From this step on the half is no longer part of the building. */
function swap(c: C) {
  const g = host(c), v = g.s.army.view, retired: number[] = [];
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
