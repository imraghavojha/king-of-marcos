import { toLocal, toWorld, type Pose } from '../../../src/shared/course.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { start as holds } from '../../../src/shared/stunts.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { topple } from '../../../src/sim/kick.ts';
import type { Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import { RUNGS, F, RAIL, SPAN, T } from './board.ts';
import { building, court, inHall, LINE, mess, row, seat, WALK, WIDE } from './places.ts';
import { eachSoldier, host, mark, since } from './host.ts';
import { lines } from './lines.ts';
import { LATE } from './army.ts';

// The big moment. They let the scoreboard down in front of the tunnel, and the brake has not been oiled since the summer.
// The bridge tips them onto it. One cable goes, then the next: it hangs like an open door, and they hang from it by their hands, over a court full
// of soldiers. It falls to the height of a man, swings, runs along its truss and goes into the stand, across the tunnel. They fly on with the speed it had, land on the lower rows,
// and the lower rows shut: up on their feet, over the seats and over the edge of the upper stand, all of it by themselves. Nobody is drawn along a line here (reports/handoff/STUNTS.md).
type C = MissionContext;
type P = PlayerState;
const on = (x: number, z: number): Spot => ({ on: 'board', at: [x, 2, z] });
const bridge = [-1.9, -0.6, 0.6, 1.9].map((x) => court(x, WALK + 0.05, LINE));
const top = [on(-0.6, 0.6), on(0.7, 0.7), on(-0.7, -0.7), on(0.7, -0.7)];
/** Rails to hold on to as it runs, and a place at each: line, x and z on the board. Nobody has to take these, any place along them will do that is an arm's length from the next man. */
const RAILS = ['railEast', 'railNorth', 'railSouth'], HOLD: [x: number, z: number][] = [[2.02, 1.3], [0.7, -2.06], [0.7, 2.56], [2.02, -1.1]];
const rail: Spot[] = [{ line: 'railEast', u: 2.4 }, { line: 'railNorth', u: 2.9 }, { line: 'railSouth', u: 2.9 }, { line: 'railEast', u: 0.9 }];
/** Metres between two who hold on. */
const ROOM = 0.95;
/** Seconds before the blow at which it tears the rail out of his hands: one after the other. */
const LETS = [0.34, 0.6, 0.22, 0.47];
/** The board they are on, with nine metres of what lies before its nose. The view goes over it to the rows it will go into. */
const RIDE = { on: 'board', at: [-4.5, 2.4, 0.8] as Vec3, half: [7.1, 2.2, 3.2] as Vec3 };
/** Far up in the upper stand. It is never near enough to him to stand on: a point under his own feet has no direction, and the view whirled round it as he landed. */
// Along the rows towards the tunnel and not straight up them: the lens then stands over the aisle, on the free side of him, and not down among the backs of the seats.
const UPPER = court(-27, 5.2, -1);
/** Where it goes in and he flies over: the lower rows, the edge above them, and what is behind that. Its middle is beyond the place where he comes down. */
const CRASH = court(-20.5, 5.2, 3.5);
const low = [4.6, 3.6, 5.6, 6.5].map((z) => seat(-15.6, z));
const high = [5, 4, 6, 7].map((z) => seat(-21.4, z));
const poseOf = (c: C, id: string): Pose => { const w = host(c).world.course!; return w.pose(w.piece(id), host(c).s.time); };

export const big: Big = {
  place: 'bridge',
  // Nobody is put anywhere in this moment, from the first second on (reports/handoff/STUNTS.md). The brake holds half a minute for whoever is still on his way up; then it goes without him.
  waits: 30,
  steps: [
    { id: 'brake', matters: { on: 'board', at: [0, 1.85, 0.2], half: [2.5, 1.15, 2.5], pull: 1, wider: 4 }, actions: [{ signal: 'board/brake' }, { piece: 'board', do: 'start' }, lines.brake], stand: bridge, lost: Infinity, men: 'busy' },
    // They stand on it by then, so the view goes to the rope and the rails on the far side, a little under the height of their eyes. With the middle of the box under their feet
    // it looked straight down, and the lens hung between the bars of the truss.
    { id: 'snaps', after: T.snaps, matters: { on: 'board', at: [0, 2.6, -0.6], half: [2.5, 1.2, 2.4], pull: 1, wider: 5 }, actions: [{ signal: 'board/cable' }, { piece: 'span', do: 'start' }, lines.jump], stand: top, lost: Infinity, men: 'look' },
    // The second cable. They slide over the rim and hang from it, and everything they came for is under them and looks up.
    { id: 'tears', after: T.tears - T.snaps - 0.05, matters: { on: 'board', at: [-2.2, 0.6, 0], half: [1.2, 2.2, 2.4], pull: 1, wider: 6 }, actions: [{ signal: 'board/tears' }], stand: top, lost: Infinity, men: 'look' },
    { id: 'drops', after: T.drops - T.tears, matters: { on: 'board', at: [-2.2, 0.2, 0], half: [1.2, 2.2, 2.4], pull: 1, wider: 6 }, actions: [{ signal: 'board/falls' }], stand: top, lost: Infinity, men: 'busy' },
    // Up again, and it swings out over the seats it will go into.
    { id: 'swings', after: T.up - T.drops + 0.3, matters: { ...RIDE, half: [10, 2.2, 3.2], pull: 1, wider: 8 }, actions: [{ signal: 'board/swings' }], stand: top, lost: Infinity, men: 'busy' },
    // It runs, and he is on it with his back to the rail in the east. The lens is where it always is, behind him, and what comes at him over his shoulder are the rows.
    { id: 'runs', after: T.runs - T.up - 0.3 - 0.85, matters: { ...RIDE, pull: 1, wider: 6 }, actions: [{ signal: 'board/runs' }, lines.runs], stand: rail, lost: Infinity, men: 'busy' },
    // It goes in. Still from behind him: he flies on, and the lens goes with him.
    { id: 'hits', after: T.hits - T.runs + 0.85 + 0.2, matters: { at: CRASH, half: [11, 3, 4.6], pull: 0.8, wider: 6 }, actions: [], stand: low, lost: Infinity, men: 'busy' },
    // The whole block of rows that shuts, up to the edge of the upper stand that they have to get over. The view stays the way they flew.
    { id: 'shuts', after: 1.5, matters: { at: UPPER, half: [15.4, 5.3, 4.6], pull: 0.8, wider: 6 }, actions: [], stand: low, lost: Infinity, men: 'busy' },
    { id: 'quiet', after: 2.5, when: (c) => c.piece('slideSouth') > (upright(c).some(below) ? F.shut - 0.6 : F.goes + 1.2), atMost: 14, matters: { on: 'board', at: [0, 0, 0], half: [2.4, 1.8, 2.4], pull: 1, wider: 2 }, actions: [{ signal: 'court/quiet' }], stand: high, lost: Infinity, men: 'flee', lasts: 4.5 },
  ],
};

/** On the rows that shut, or under them. As soon as nobody is, they look back at it and see the last of it slam. */
const below = (p: P) => { const [X, Y, Z] = inHall(p.position); return X < -11 && X > -18.8 && Y < 8 && Z > 0.5 && Z < 8.9; };
const upright = (c: C) => c.players.filter((p) => p.health > 0);
const aboard = (pose: Pose, p: P) => { const [x, y, z] = toLocal(pose, p.position); return Math.abs(x) < 3.2 && Math.abs(z) < 3.2 && y > 0 && y < 4.5; };
/** With his feet, or whatever he lies on, on top of it. */
const onLid = (pose: Pose, p: P) => { const [x, y, z] = toLocal(pose, p.position); return Math.abs(x) < 2.7 && Math.abs(z) < 3.1 && y > 1.6 && y < 2.5; };
/** Panels under a place in hall metres go. */
export function smash(c: C, x: number, z: number, r: number, test: (kind: string, at: Vec3) => boolean) {
  const w = host(c).world, base = w.panelBase(building)!, list: number[] = [];
  for (let i = base; i < w.boxes.length && w.boxes[i].b === w.boxes[base].b; i++) { const p = inHall(w.boxes[i].panel.center as Vec3); if (w.hp[i] > 0 && Math.hypot(p[0] - x, p[2] - z) < r && test(w.boxes[i].panel.kind, p)) list.push(w.boxes[i].id); }
  if (list.length) c.act({ collapse: building, panels: list });
}
/** Whoever stands in the way of so many tons. */
function crush(c: C, hit: (at: Vec3) => boolean, push: Vec3, only = '') {
  const g = host(c), dead: number[] = [];
  eachSoldier(c, (i, x, y, z) => { if ((!only || g.s.army.groups[g.s.army.group[i]] === only) && hit(inHall([x, y, z]))) dead.push(i); });
  for (const i of dead) wound(g, i, g.s.army.boss[i] ? 200 : g.s.army.hp[i], push, 'crush');
}
/** An order to sweep counts 0.4 s later: where he will be by then. */
export const ahead = (p: P, s: number): Vec3 => [p.position[0] + p.velocity[0] * s, p.position[1], p.position[2] + p.velocity[2] * s];
/** Four tons go into the stand, and nobody on the court within a few metres of it stays on his feet: away from it, the nearer the harder. Only out onto the court: the rows on the other side are about to shut, and whoever lay in them was run through. */
function shock(c: C, x: number, z: number) {
  const g = host(c), near: [number, number, number][] = [];
  eachSoldier(c, (i, X, Y, Z) => { const p = inHall([X, Y, Z]), d = Math.hypot(p[0] - x, p[2] - z); if (d < 8 && p[1] < 6 && p[0] > Math.max(x + 0.6, -12.5)) near.push([i, (p[0] - x) / (d || 1), (p[2] - z) / (d || 1)]); });
  for (const [i, a, b] of near) {
    // Whoever only stared or ran gets up and runs on, as drop() has it: he was never meant to fight.
    const to = way(a, b), stood = g.s.army.view.pose[i];
    if (topple(g, i, to[0], to[2], 2.2) && stood) pose(g, i, 'flee');
  }
}
/** The part of a world vector that hall metres give. */
const way = (x: number, z: number, y = 0): Vec3 => { const a = court(x, 0, z), b = court(0, 0, 0); return [a[0] - b[0], y, a[2] - b[2]]; };
/** Metres a second it has at the end, how far out they come down, and what throws them up: its nose falls at 1.4 when they fly off it, so 4.3 is left. */
// 9 while the speed of the board was counted twice for whoever had just lost the rail. This is what it really does.
const RUNS = 7.9, LANDS = 15.9, KICK = 5.7;
/** Nobody lets go of the rail at the same moment as the others, nor stands on it the same way. What that makes of the kick, metres a second: outwards and up. */
const OWN = [[0.05, 0.25], [0.05, -0.1], [0.3, -0.3], [-0.15, 0.45]];
/** It stops dead, and whoever is on it does not (bodies.ts). Whoever stands beside it is thrown or staggers, the nearer the more. Told 0.4 s ahead. */
function beside(c: C, p: P) {
  const pose = poseOf(c, 'board'), [a, , b] = toLocal(pose, p.position);
  // The corner in the north comes up first and highest (LIES), so whoever stands there goes higher.
  // Its nose goes under and is thrown up by the rows, and the kick takes him over it. The rail or his own hands keep some of the speed, the more the nearer he stands to
  // the rows: so he comes down on the lower ones, below the edge of the upper stand. Near the nose it comes up fastest, and throws him higher.
  if (aboard(pose, p) || p.stunt) {
    const own = OWN[p.id % 4], z = inHall(p.position)[2];
    // It strikes askew and turns as it stops, and the south side comes round fastest: that throws everybody a little to the south, the more the further north he is. He keeps what it had to the side, 2.5 m of it.
    const side = Math.max(-1.6, Math.min(1.6, (4.2 + 0.4 * (b + 0.1) - z - 2.5) / 1.4));
    c.act({ throw: way(Math.max(0, Math.min(5.5, RUNS + own[0] - (LANDS + inHall(p.position)[0] - 0.4 * RUNS) / 1.25)), side, KICK + own[1] + (b < -1.2 ? 0.9 : 0) + Math.max(0, Math.min(1.5, 0.8 * (0.7 - a)))), player: p.id });
    return;
  }
  const d = Math.hypot(a, b), out = inHall(p.position), x = out[0] + 13, z = out[2] - 1.4, l = Math.hypot(x, z) || 1, k = Math.max(0, 1 - (d - 2.5) / 7);
  if (k < 0.1 || p.floored) return;
  c.act({ throw: way((x / l) * 4.4 * k, (z / l) * 4.4 * k, d < 4.6 ? 1.2 : 0), player: p.id, ...(d >= 4.6 && { stands: true as const }) });
}
const near = (p: P, q: P) => Math.hypot(...p.position.map((v, i) => v - q.position[i]));
/** Who has a rail in his hands. */
const held = (c: C) => upright(c).filter((p) => p.stunt?.kind === 'climb');
/** Where the next of them holds on: the free place nearest to whoever has none yet, and as soon as he has it, one for the next man. */
function nextHold(c: C, pose: Pose): Vec3 {
  const has = held(c).map((p) => toLocal(pose, p.position)), next = upright(c).filter((p) => !p.stunt && aboard(pose, p)).map((p) => toLocal(pose, p.position))[0], far = (a: number[], x: number, z: number) => Math.hypot(a[0] - x, a[2] - z);
  const free = HOLD.filter(([x, z]) => !has.some((h) => far(h, x, z) < ROOM)), [x, z] = (next ? free.sort((m, n) => far(next, ...m) - far(next, ...n))[0] : HOLD[0]) ?? HOLD[0];
  // Beyond it by a foot, so that he walks up to the rail itself. Never beyond the rail: from there the way would lead round by the court.
  return [x > 2 ? 2.3 : x, 1.98, z < -2 ? -2.3 : z];
}
/** Who hangs where on a rim, from its middle: `apart` in course.ts, the same order as in stunts.ts. */
const PLACES = [0.5, -0.5, 1.5, -1.5];
/** Runs in every tick of the acts from the board on. */
export function fall(c: C) {
  const t = c.piece('board');
  if (t <= 0) return;
  const pose = poseOf(c, 'board'), [x, y, z] = inHall(pose.p), all = upright(c).filter((p) => inHall(p.position)[1] < 13.4);
  if (mark(c, 'board/table')) c.act({ collapse: building, panels: mess });
  // Looking at the board can start the brake a full four metres before
  // the shutter. Keep both the walkway and its door until he passes, or
  // until the span itself starts to tip. A body in the doorway always wins.
  for (const [way, door, side, tips, shuts] of [['wayWest', 'shutWest', -1, 1.5, 0.8], ['wayEast', 'shutEast', 1, 2.3, 1.1]] as const) {
    if (t <= shuts || t > T.snaps + SPAN.lands) continue;
    const waiting = all.some(p => {
      const [x, y, z] = inHall(p.position), d = x * side;
      if (y < WALK - 2 || Math.abs(z - LINE) > 1.2) return false;
      return Math.abs(d - 7.8) < 0.8 || (t < T.snaps - 1 && d > 6.6 && d < 21.9);
    });
    if (waiting) continue;
    if (mark(c, 'shut/' + side)) c.act({ piece: door, do: 'start' });
    if (t > tips && mark(c, 'gone/' + side)) c.act({ piece: way, do: 'start' });
  }
  // At 1.4 s the span pitches a second time. The centre plate throws
  // whoever still has their feet on it through the opening in the rail.
  const down = c.piece('span');
  if (down > 1.46 && down < 1.8 && mark(c, 'span/jolt')) {
    const plate = poseOf(c, 'span');
    for (const p of all) {
      const [across, height, along] = toLocal(plate, p.position);
      if (!p.stunt && !p.floored && Math.abs(across) < 2.65 && Math.abs(height) < 0.16 && along < 0 && along > -2 * WIDE)
        c.act({ throw: way(-across * 1.1, -5.8), player: p.id, stands: true, now: true });
    }
  }
  // The rail holds until it hangs steep. Sooner, and whoever runs away from it all runs over the rim and falls onto the court.
  if (t > T.tears + 0.34 && mark(c, 'torn/goes')) for (const piece of ['torn', 'stub']) c.act({ piece, do: 'start' });
  // The bridge has come down, and is a heap of plates and bars that lies in nobody's way. So does the rail.
  if (down > 4.3 && down < SPAN.lands + 0.1 && c.tick % 2 === 0) { const [, Y, Z] = inHall(poseOf(c, 'span').p); if (Y < 3.4) crush(c, (p) => Math.abs(p[0] - 0.5) < 8 && Math.abs(p[2] - Z) < 1.1 && p[1] < 1.4, [0, 1, 4]); }
  if (down > SPAN.lands && mark(c, 'span/down')) for (const piece of ['shutWest', 'shutEast', 'span']) c.act({ piece, do: 'remove' });
  if (c.piece('torn') > 1.75 && mark(c, 'torn/down')) c.act({ piece: 'torn', do: 'remove' });
  if (c.piece('stub') > 1.3 && mark(c, 'stub/down')) c.act({ piece: 'stub', do: 'remove' });
  // The lid tips and they slide into each other: shoulder strikes shoulder, and each goes on a little towards the side where he will hang.
  if (t > T.tears && t < T.tears + 2.4) for (const p of all) {
    const free = (q: P) => !q.floored && (!q.stunt || q.stunt.kind === 'skid') && aboard(pose, q), key = 'bump/' + p.id, was = since(c, key);
    if (!free(p) || (was >= 0 && was < 0.5)) continue;
    const near = all.filter((q) => q !== p && free(q) && Math.hypot(...q.position.map((v, i) => v - p.position[i])) < 0.55);
    if (!near.length) continue;
    c.counters[key] = c.tick;
    const side = near.reduce((sum, q) => sum + Math.sign(PLACES[p.id % 4] - PLACES[q.id % 4]), 0);
    if (side) c.act({ throw: way(0, Math.max(-1.8, Math.min(1.8, 0.9 * side))), player: p.id, stands: true, now: true });
  }
  // Who fell off and stands under it as it comes down: it strikes him aside.
  if (t > T.drops + 0.3 && t < T.swings + 0.4) for (const p of all) {
    const [X, , Z] = toLocal(pose, p.position);
    // Only on the floor of the hall: whoever slides over the rim in this second is beside it as well, and has to get hold of it.
    if (p.floored || p.stunt || inHall(p.position)[1] > 0.8) continue;
    // Whoever it touches, with whichever corner comes first: it hangs askew, and a box in its own metres missed the one that comes down lowest.
    const course = host(c).world.course!, was = course.now; course.now = host(c).s.time;
    const hit = course.overlap(p.position[0], p.position[1], p.position[2], 0.42, 1.8) > 0 && course.found === course.piece('board'); course.now = was;
    if (!hit || !mark(c, 'under/' + p.id)) continue;
    const l = Math.hypot(X, Z) || 1;
    c.act({ throw: way((X / l) * 3.5, (Z / l) * 3.5), player: p.id, now: true });
    hurt(host(c), p, 35, [p.position[0], p.position[1] + 1.8, p.position[2]]);
  }
  // Whoever stands at a rail takes hold of it, there where he is. Nobody is brought to it, and nobody takes hold inside somebody else.
  if (t > T.up + 1 && t < T.hits - 0.8 && c.tick % 2 === 0) for (const p of all) if (!p.stunt && !p.floored && p.stance !== 'air' && aboard(pose, p)) {
    const [X, Y, Z] = toLocal(pose, p.position), course = host(c).world.course!;
    for (const id of RAILS) {
      const on = course.def.lines!.findIndex((l) => l.id === id), [from, to] = course.def.lines![on].points, k = to[0] === from[0] ? 2 : 0, u = [X, Y, Z][k] - from[k];
      if (u < 0.05 || u > to[k] - from[k] - 0.05 || Math.abs(k ? X - from[0] : Z - from[2]) > 0.45) continue;
      // Measured from where the rail will have him, not from where he reaches for it: that can be half a metre nearer to the next man.
      const place = toWorld(pose, k ? [from[0], Y, Z] : [X, Y, from[2]]);
      if (held(c).some((q) => q !== p && Math.min(near(q, p), Math.hypot(...place.map((v, i) => v - q.position[i]))) < ROOM)) continue;
      holds(p, course, 'climb', on, u, course.line(on).out);
      break;
    }
  }
  // The crowd under it is scatter's (army.ts). Those who still push in through the tunnel run into it.
  if (t > T.runs && t < T.lies + 0.2 && c.tick % 2 === 0) crush(c, (p) => Math.abs(p[0] - x) < 2.9 && Math.abs(p[2] - z) < 2.8 && p[1] < y + 1.5, [-9, 2, 0], LATE);
  if (t > T.hits - 0.2 && mark(c, 'board/hits')) c.act({ signal: 'board/hits' });
  // It stops dead, and they do not.
  if (t >= T.hits - 0.4 && mark(c, 'board/near')) for (const p of all) beside(c, p);
  if (t >= T.hits && t < T.hits + 0.3 && mark(c, 'board/shock')) shock(c, x, z);
  if (t >= T.hits - 0.07 && mark(c, 'board/stops')) for (const p of all) if (aboard(pose, p) || p.stunt) mark(c, 'flies/' + p.id);
    else if (Math.hypot(...inHall(p.position).map((n, i) => (i === 1 ? 0 : n - [x, y, z][i]))) < 3.6) hurt(host(c), p, 30, [p.position[0], p.position[1] + 0.5, p.position[2]]);
  for (const p of all) {
    const flew = since(c, 'flies/' + p.id);
    if (!(flew > 0)) continue;
    if (p.velocity[1] < -2) c.counters['falls/' + p.id] = 1;
    if (((c.counters['falls/' + p.id] && p.velocity[1] > -1 && !onLid(pose, p)) || flew > 1.8) && mark(c, 'lands/' + p.id)) {
      hurt(host(c), p, Math.max(0, Math.min(18, p.health - 25)), [p.position[0], p.position[1] - 0.5, p.position[2]]);
    }
  }
  if (t > T.lies && mark(c, 'board/lies')) c.act({ signal: 'board/lies' });
  // The rail reports world speed. The moment his boots take over, movement
  // carries him with the lid and expects speed relative to it. Counting it
  // twice made him lurch over the broken rim before the impact.
  for (const p of all) if (p.stunt?.kind === 'climb' && t > T.hits - LETS[p.id % 4] && t < T.hits + 0.5) {
    const w = host(c).world.course!;
    if (!w.def.lines![p.stunt.on].rail) continue;
    const carried = w.speedAt(w.piece('board'), p.position, host(c).s.time);
    for (let i = 0; i < 3; i++) p.velocity[i] -= carried[i];
    delete p.stunt;
    p.stance = 'stand';
    c.counters['lets/' + p.id] = c.tick;
  }
  // With nothing in his hands on a floor that shakes he reels, now to one side and now to the other, and cannot walk: his own steps would be added to what throws him, and he flew past the rows.
  for (const p of all) {
    const free = since(c, 'lets/' + p.id), n = Math.floor(free / 0.2);
    if (free >= 0 && t < T.hits - 0.08 && !p.floored && !p.stunt && mark(c, `reels/${p.id}/${n}`)) c.act({ throw: way(-0.3, (n + p.id) % 2 ? 2 : -2), player: p.id, stands: true, now: true });
  }
  // Who fell off climbs up again by the frame under the step, as long as there is time to come up before it goes in.
  if (t > T.drops && mark(c, 'board/rungs')) for (const i of RUNGS.keys()) c.act({ course: 'rungs' + i, open: true });
  if (t > T.hits - 0.65 && mark(c, 'board/rungs/off')) for (const i of RUNGS.keys()) c.act({ course: 'rungs' + i, open: false });
  if (t > T.hits - 0.2 && mark(c, 'board/rail')) for (const id of RAILS) c.act({ course: id, open: false });
  // From here on it is a wall, and nobody hangs from its rim any more.
  if (t > T.hits - 0.2 && mark(c, 'board/rim')) for (const edge of ['west', 'east', 'north', 'south']) c.act({ course: edge, open: false });
  // The blow shakes the rows loose, so whoever comes down on them lies on what will carry him off. They go when the last of them
  // is up on the upper stand, or after six and a half seconds: the gap closes behind their heels.
  if (t > T.hits - 0.05 && mark(c, 'rows/loose')) for (const piece of ['rowsSouth', 'rowsNorth']) c.act({ piece, do: 'start' });
  // Whoever is still in the air, or lies, is not up yet, however high he is.
  const slow = (p: P) => (below(p) || (!!p.floored && inHall(p.position)[0] < -8)) && (!!p.floored || inHall(p.position)[1] < row(18.7) - 0.05);
  if (t > T.hits + 1.4 && (t > T.hits + 6.5 || !all.some(slow)) && mark(c, 'rows/shut')) { c.act({ signal: 'seats/shut' }); c.act({ piece: 'joint', do: 'remove' }); for (const piece of ['slideSouth', 'slideNorth']) c.act({ piece, do: 'start' }); }
  if (c.big === 'shuts' && since(c, 'rows/shut') > 0.3 && mark(c, 'rows/up')) c.act(lines.up);
  const s = c.piece('slideSouth');
  const last = t > T.hits + 1 ? all.filter(below).map((p) => inHall(p.position)).sort((p, q) => q[0] - p[0])[0] : undefined;
  if (last) c.counters['rows/z'] = Math.round(Math.max(2.4, Math.min(6.6, last[2])) / 1.2) * 1.2;
  if (t > T.hits + 1 && mark(c, 'bannister')) c.act({ piece: 'bannister', do: 'start' });
  if (c.big === 'over' && mark(c, 'bannister/off')) c.act({ piece: 'bannister', do: 'remove' });
  // Whoever runs against the handrail puts his hands on it and goes over. So does whoever runs up against the edge of the upper stand, as long as it is no higher than he can reach.
  if (t > T.hits + 1 && s < F.shut) for (const p of all) {
    const [X, Y, Z] = inHall(p.position), key = 'over/' + p.id, k = c.counters, to = inHall([p.position[0] - Math.sin(p.yaw), p.position[1], p.position[2] - Math.cos(p.yaw)]);
    // His chest stops at the edge at -17.24: there he is slow and still wants on.
    const rail = X < -RAIL.from && X > -RAIL.to && Z > RAIL.z - 0.5 && Z < RAIL.z && Y < row(X) + RAIL.high && to[2] - Z > 0.5;
    const edge = X < -17.05 && X > -18.5 && Math.hypot(p.velocity[0], p.velocity[2]) < (X < -17.6 ? 99 : 0.8) && Z > 1.6 && Z < 7.4 && Y < row(18.7) - 0.3 && Y > row(18.7) - 1.7 && X - to[0] > 0.5;
    const wants = (rail || edge) && !p.floored && !p.stunt && host(c).s.kit[host(c).playerIndex(p.id)].frame.moveY > 0.3;
    k[key] = wants ? (k[key] ?? 0) + 1 : 0;
    if (k[key] >= 3 && p.motion && !p.motion.ticks) p.motion.buffered = 4;
  }
  // Too late: the edge of the upper stand, which does not give way, sweeps him down the rows he stands on.
  if (s > F.goes && s < F.shut + 0.3) for (const p of all) {
    const [X, Y, Z] = inHall(p.position);
    if (!p.floored && !p.stunt && !p.motion?.ticks && X < -17.5 && X > -18.7 && Y < row(18.2) - 0.45 && ((Z > 1.6 && Z < 7.4) || (Z > -6.4 && Z < -0.9)) && !(since(c, 'edge/' + p.id) < 2 && since(c, 'edge/' + p.id) >= 0)) {
            c.counters['edge/' + p.id] = c.tick;
      c.act({ throw: way(2, 0, 0.8), player: p.id, now: true });
      hurt(host(c), p, 22, [p.position[0], p.position[1] + 1, p.position[2]]);
    }
  }
  // They come out again as fast as they went in.
  const out = since(c, 'rows/out');
  if (out >= 0.4 && out < 0.4 + F.opens + 0.1 && c.tick % 2 === 0) {
    const edge = -11.6 - 6.2 * (1 - Math.min(1, (out - 0.4) / F.opens) ** 2);
    crush(c, ([X, Y, Z]) => X < edge + 0.6 && X > -18.6 && Y < 1.6 && ((Z > 1.6 && Z < 7.6) || (Z > -6.5 && Z < -0.8)), [11, 3, 0]);
  }
}
/** The way up there, a piece at a time, and to the upper rows. */
export function wayOut(c: C): Vec3 {
  if (c.big === 'shuts' || c.big === 'quiet') {
    // Up over the rows while they only shiver. Once they go there is a wall above them, and the way is along the row to the steps.
    const late = c.piece('slideSouth') > F.goes + 1.6 && upright(c).map((p) => inHall(p.position)).some((p) => p[0] < -11 && p[0] > -18.8 && p[2] < 7.4 && p[2] > 0.5);
    // Straight up from the last of them, so that he runs the way he looks. It stays there when he is up.
    return late ? court(-16.8, row(16.8) + 0.15, 8.5) : seat(-21.4, c.counters['rows/z'] || 5);
  }
  const t = c.piece('board'), pose = poseOf(c, 'board');
  if (t < T.snaps && !upright(c).some((p) => aboard(pose, p))) return court(-1.5, WALK, LINE);
  // The rail is out of his hands. Whoever ran for the stand now would add his own speed to the throw, so the arrow stays at the rail, on the side where the rows are.
  if (t > T.hits - 0.8) return toWorld(pose, [2.3, 1.98, 1.7]);
  // Not into the middle while it still hangs high: there one stands right under the truss, and so does the lens.
  // Up again: away from the side they came from, which has no rail any more, to the one in the east. The marker stands right at it: beyond it, in the air, it sends people round by the court.
  return toWorld(pose, t < T.up ? [0, 1.95, t < T.drops ? 1.6 : 0] : nextHold(c, pose));
}
/** From the floor of the hall to the bridge: aisle, top row, steps. */
export function wayUp(c: C, west = false): Vec3 {
  const p = upright(c).map((q) => inHall(q.position)).sort((a, b) => b[1] - a[1])[0];
  if (!p) return court(-1, WALK, LINE);
  // Once the bridge is broken only one of its ends leads anywhere. Whoever is up on the other one comes down again first.
  if (west && p[0] > 0 && p[1] > 0.6) return p[1] > row(26) + 0.35 ? court(25.6, row(25.6) + 0.1, 10.2) : p[1] > row(18) + 0.8 ? court(18, row(18) + 0.1, 9.4) : court(10, 0, 9.4);
  const side = west || p[0] < 8 ? -1 : 1;
  const x = Math.abs(p[0]), onSteps = p[1] > row(26) + 0.35 && Math.abs(p[0]) > 21;
  if (p[1] > WALK - 0.8) return court(-1, WALK, LINE);
  if (onSteps || (p[1] > 6.6 && Math.hypot(x - 25.6, p[2] - 10.2) < 2)) return court(side * 24, WALK, LINE);
  const foot: Vec3 = court(side * 11, 0, 9.4);
  // Under the seats: out again, by the tunnel or round the end.
  if (x > 11.4 && p[1] < row(p[0]) - 0.9) return p[2] > 13 ? court(side * 10, 0, 17) : Math.abs(p[2] - 0.4) > 0.9 ? court(side * Math.max(x, 12), 0, 0.4) : court(side * 9.5, 0, 0.4);
  if (p[1] < 0.6 && Math.hypot(x - 11, p[2] - 9.4) > 2.2) return foot;
  return p[1] < 3 ? court(side * 18, row(18) + 0.1, 9.4) : court(side * 25.6, row(25.6) + 0.1, 10.2);
}
