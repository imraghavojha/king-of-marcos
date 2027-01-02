import { toLocal, type Pose } from '../../../src/shared/course.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { topple } from '../../../src/sim/kick.ts';
import type { Big, MissionContext } from '../../../src/sim/mission.ts';
import { CABLES, F, HOLDS, T } from './board.ts';
import { building, court, inHall, LINE, mess, row, WALK } from './places.ts';
import { eachSoldier, host, mark, since } from './host.ts';
import { on } from './small.ts';
import { lines } from './lines.ts';

// The big moment. They let the scoreboard down in front of the tunnel, and the brake has not been oiled since the summer: it slips, slips again, and sticks half way.
// Below, the court fills with soldiers. So they shoot the cables. The first one goes, and four tons hang askew. The second one goes, and it hangs like a door, lets go, falls into the crowd,
// is caught, and runs along its truss into the stand, across the tunnel. They stand beside it the whole time, on a bridge that hangs from the same truss: the floor goes under them with every
// blow, and they stay on their feet. Nobody rides on it, nobody is thrown, and nobody is drawn along a line.
type C = MissionContext;
type P = PlayerState;
const bridge = [-1.9, -0.6, 0.6, 1.9].map((x) => court(x, WALK + 0.05, LINE));
/** Where it goes in: the lower rows, the mouth of the tunnel and the crowd in it. */
const CRASH = court(-13, 2.6, 1);
/** The rows that shut. */
const ROWS = court(-15, 3, 2);
const poseOf = (c: C, id: string): Pose => { const w = host(c).world.course!; return w.pose(w.piece(id), host(c).s.time); };
const cable = (i: number) => ({ at: court(...CABLES[i].at), half: [0.5, 0.9, 0.5] as Vec3, pull: 1, wider: 2 });

export const big: Big = {
  place: 'bridge',
  // Nobody is put anywhere in this moment (reports/handoff/STUNTS.md). The brake holds half a minute for whoever is still on his way up; then it goes without him.
  waits: 30,
  steps: [
    { id: 'brake', matters: { on: 'board', at: [0, 1, 0.2], half: [2.5, 2, 2.5], pull: 1, wider: 5 }, actions: [{ signal: 'board/brake' }, { piece: 'board', do: 'start' }, { piece: 'span', do: 'start' }, lines.brake], stand: bridge, lost: Infinity, men: 'busy' },
    // It sticks. What holds it is right in front of them, and spits sparks.
    { id: 'sticks', after: CABLES[0].from - 0.4, matters: cable(0), actions: [], stand: bridge, lost: Infinity, men: 'busy' },
    { id: 'snaps', when: (c) => c.piece('board') >= T.snaps, atMost: T.snaps + HOLDS, matters: { on: 'board', at: [0, 1, 0], half: [2.5, 2.4, 2.5], pull: 1, wider: 5 }, actions: [{ signal: 'board/cable' }], stand: bridge, lost: Infinity, men: 'look' },
    { id: 'hangs', after: CABLES[1].from - T.snaps - 0.3, matters: cable(1), actions: [], stand: bridge, lost: Infinity, men: 'look' },
    { id: 'tears', when: (c) => c.piece('board') >= T.tears, atMost: T.tears - T.snaps + HOLDS, matters: { on: 'board', at: [0, -1.5, 0], half: [2.6, 3.6, 2.6], pull: 1, wider: 6 }, actions: [{ signal: 'board/tears' }, lines.runs], stand: bridge, lost: Infinity, men: 'look' },
    { id: 'drops', after: T.drops - T.tears, matters: { on: 'board', at: [0, -1, 0], half: [3, 3, 3], pull: 1, wider: 8 }, actions: [{ signal: 'board/falls' }], stand: bridge, lost: Infinity, men: 'busy' },
    { id: 'runs', after: T.runs - T.drops - 0.4, matters: { on: 'board', at: [-2, 0, 0], half: [5, 3, 3.2], pull: 1, wider: 8 }, actions: [{ signal: 'board/runs' }], stand: bridge, lost: Infinity, men: 'busy' },
    { id: 'hits', after: T.hits - T.runs + 0.4, matters: { at: CRASH, half: [5, 3, 4.6], pull: 0.8, wider: 6 }, actions: [], stand: bridge, lost: Infinity, men: 'busy' },
    // The lower rows shut behind it, and the tunnel is gone.
    { id: 'shuts', after: 3, matters: { at: ROWS, half: [5, 3.4, 5], pull: 0.6, wider: 6 }, actions: [{ signal: 'court/quiet' }], stand: bridge, lost: Infinity, men: 'flee' },
    { id: 'quiet', after: 1, when: (c) => c.piece('slideSouth') > F.goes, atMost: 12, matters: { at: ROWS, half: [5, 3.4, 5], pull: 0.4, wider: 6 }, actions: [], stand: bridge, lost: Infinity, men: 'flee', lasts: F.shut - F.goes + 0.3 },
  ],
};

/** On the rows that shut, or under them. */
const below = (p: P) => { const [X, Y, Z] = inHall(p.position); return X < -11 && X > -18.8 && Y < 8 && Z > -6.8 && Z < 8.9; };
const upright = (c: C) => c.players.filter((p) => p.health > 0);
/** Panels under a place in hall metres go. */
export function smash(c: C, x: number, z: number, r: number, test: (kind: string, at: Vec3) => boolean) {
  const w = host(c).world, base = w.panelBase(building)!, list: number[] = [];
  for (let i = base; i < w.boxes.length && w.boxes[i].b === w.boxes[base].b; i++) { const p = inHall(w.boxes[i].panel.center as Vec3); if (w.hp[i] > 0 && Math.hypot(p[0] - x, p[2] - z) < r && test(w.boxes[i].panel.kind, p)) list.push(w.boxes[i].id); }
  if (list.length) c.act({ collapse: building, panels: list });
}
/** Whoever stands in the way of so many tons. */
function crush(c: C, hit: (at: Vec3) => boolean, push: Vec3) {
  const g = host(c), dead: number[] = [];
  eachSoldier(c, (i, x, y, z) => { if (hit(inHall([x, y, z]))) dead.push(i); });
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
/** A soldier who ran up the lower rows instead of into the tunnel comes down as they shut, like one of us: he stood on the ledge that is left, 3 m up, for the rest of the evening.
 *  And whoever was pushed onto the wall of the tunnel falls in behind the board: up there he had a panel on one side and the drop on the other, and stayed as well. */
function sweeps(c: C) {
  const g = host(c), falls: [number, Vec3][] = [];
  eachSoldier(c, (i, x, y, z) => {
    const [X, Y, Z] = inHall([x, y, z]);
    if (Y < 0.8 || X > -12.5) return;
    if (X > -25 && Z > -1.5 && Z < 1.7) falls.push([i, way(0, 0.1 - Z)]);
    else if (X > -19 && Y < row(18.2) + 0.6 && Z > -6.5 && Z < 7.6) falls.push([i, way(1, 0)]);
  });
  for (const [i, to] of falls) { const ran = g.s.army.view.pose[i], l = Math.hypot(to[0], to[2]) || 1; if (topple(g, i, to[0] / l, to[2] / l, 2.4) && ran) pose(g, i, 'flee'); }
}
/** The part of a world vector that hall metres give. */
const way = (x: number, z: number, y = 0): Vec3 => { const a = court(x, 0, z), b = court(0, 0, 0); return [a[0] - b[0], y, a[2] - b[2]]; };
/** It stops dead. Whoever is on the court near it staggers, the nearer the more, and right beside it nobody stays on his feet. Told 0.4 s ahead. */
function beside(c: C, p: P) {
  const [a, , b] = toLocal(poseOf(c, 'board'), p.position), d = Math.hypot(a, b), out = inHall(p.position), x = out[0] + 13, z = out[2] - 1.4, l = Math.hypot(x, z) || 1, k = Math.max(0, 1 - (d - 2.5) / 7);
  if (k < 0.1 || p.floored || p.stunt || out[1] > 6) return;
  c.act({ throw: way((x / l) * 4.4 * k, (z / l) * 4.4 * k, d < 4.6 ? 1.2 : 0), player: p.id, ...(d >= 4.6 && { stands: true as const }) });
}
/** The clock of the board and of the bridge beside it goes to `to` seconds. Only while it hangs still, so nobody sees it jump. A start before the first tick of a game counts as none. */
function forward(c: C, to: number) {
  const { course } = host(c).world, { starts } = course!.state, by = Math.round((to - c.piece('board')) * 30);
  if (by > 0) for (const i of ['board', 'span'].map((id) => course!.piece(id))) starts[i] = Math.max(1, starts[i] - by);
}
/** It hangs there and waits for a shot, at the last moment before the cable tears. */
function waits(c: C, id: string, goes: number) {
  const k = c.counters, key = 'holds/' + id, { course } = host(c).world, { starts } = course!.state;
  if (c.piece('board') < goes - 0.2 || c.used(id) || (k[key] ?? 0) >= HOLDS * 30 || !upright(c).some((p) => inHall(p.position)[1] > WALK - 0.8)) return;
  k[key] = (k[key] ?? 0) + 1;
  for (const i of ['board', 'span'].map((id) => course!.piece(id))) starts[i]++;
}
/** The floor of the bridge goes away under their feet, towards the board. They step after it. */
const SHAKES: [at: number, metres: number][] = [[T.snaps, -1.5], [T.tears, -2.1], [T.swings, 1.4]];
/** Runs in every tick of the acts from the board on. */
export function fall(c: C) {
  const t = c.piece('board');
  if (t <= 0) return;
  // Begun after it: it lies there already.
  if (since(c, 'board/lay') >= 0 && t < T.lies && mark(c, 'board/laid')) { forward(c, T.lies - 0.2); return; }
  const pose = poseOf(c, 'board'), [x, y, z] = inHall(pose.p), all = upright(c).filter((p) => inHall(p.position)[1] < 13.4);
  if (mark(c, 'board/table')) c.act({ collapse: building, panels: mess });
  CABLES.forEach(({ id, from, goes }) => {
    const open = t > from && t < goes - 0.1;
    if (c.used(id) && open && mark(c, id)) forward(c, goes - 0.1);
    on(c, id, open && !c.used(id));
    if (open) waits(c, id, goes);
  });
  // The mark is on the cable, and "Drop the scoreboard" does not say with what: the blind player stood below it and pressed the key.
  const { objective } = host(c).s;
  if (objective?.id === 'board' && c.big !== 'over') objective.goal = CABLES.some(({ id }) => c.prop(id)?.active) ? 'Shoot the cable' : 'Drop the scoreboard';
  for (const [at, metres] of SHAKES) if (t >= at && t < at + 1 && mark(c, 'shakes/' + at)) for (const p of all) {
    const [X, Y, Z] = inHall(p.position);
    if (!p.stunt && !p.floored && Math.abs(X) < 8 && Math.abs(Y - WALK) < 0.4 && Math.abs(Z - LINE) < 1) c.act({ throw: way(0, metres), player: p.id, stands: true, now: true });
  }
  // Whoever has gone down and stands under it as it comes: it strikes him aside.
  if (t > T.drops + 0.3 && t < T.swings + 0.4) for (const p of all) {
    if (p.floored || p.stunt || inHall(p.position)[1] > 0.8) continue;
    const [X, , Z] = toLocal(pose, p.position);
    // Whoever it touches, with whichever corner comes first: it hangs askew, and a box in its own metres missed the one that comes down lowest.
    const course = host(c).world.course!, was = course.now; course.now = host(c).s.time;
    const hit = course.overlap(p.position[0], p.position[1], p.position[2], 0.42, 1.8) > 0 && course.found === course.piece('board'); course.now = was;
    if (!hit || !mark(c, 'under/' + p.id)) continue;
    const l = Math.hypot(X, Z) || 1;
    c.act({ throw: way((X / l) * 3.5, (Z / l) * 3.5), player: p.id, now: true });
    hurt(host(c), p, 35, [p.position[0], p.position[1] + 1.8, p.position[2]]);
  }
  // Whoever has not got out of the tunnel, and those who still push in through it: it goes through them.
  if (t > T.runs && t < T.lies + 0.2 && c.tick % 2 === 0) crush(c, (p) => Math.abs(p[0] - x) < 2.9 && Math.abs(p[2] - z) < 2.8 && p[1] < y + 1.5, [-9, 2, 0]);
  if (t > T.swings && mark(c, 'board/swings')) c.act({ signal: 'board/swings' });
  if (t > T.hits - 0.2 && mark(c, 'board/hits')) c.act({ signal: 'board/hits' });
  if (t >= T.hits - 0.4 && mark(c, 'board/near')) for (const p of all) beside(c, p);
  if (t >= T.hits && t < T.hits + 0.3 && mark(c, 'board/shock')) {
    shock(c, x, z);
    for (const p of all) if (Math.hypot(...inHall(p.position).map((n, i) => n - [x, 0, z][i])) < 3.6) hurt(host(c), p, 30, [p.position[0], p.position[1] + 0.5, p.position[2]]);
  }
  if (t > T.lies && mark(c, 'board/lies')) c.act({ signal: 'board/lies' });
  // The blow shakes the rows loose. They shut as soon as nobody of us is on them, or after twelve seconds.
  if (t > T.hits - 0.05 && mark(c, 'rows/loose')) for (const piece of ['rowsSouth', 'rowsNorth']) c.act({ piece, do: 'start' });
  if (t > T.hits + 1.4 && (t > T.hits + 12 || !all.some(below)) && mark(c, 'rows/shut')) { c.act({ signal: 'seats/shut' }); c.act({ piece: 'joint', do: 'remove' }); for (const piece of ['slideSouth', 'slideNorth']) c.act({ piece, do: 'start' }); }
  // Whoever stands behind them, in what is left of the tunnel.
  const s = c.piece('slideSouth');
  // Whoever is still there: the edge of the upper stand, which does not give way, sweeps him down the rows he stands on.
  if (s > F.goes && s < F.shut + 0.3) for (const p of all) {
    const [X, Y, Z] = inHall(p.position);
    if (!p.floored && !p.stunt && !p.motion?.ticks && X < -17.5 && X > -18.7 && Y < row(18.2) - 0.45 && ((Z > 1.6 && Z < 7.4) || (Z > -6.4 && Z < -0.9)) && !(since(c, 'edge/' + p.id) < 2 && since(c, 'edge/' + p.id) >= 0)) {
      c.counters['edge/' + p.id] = c.tick;
      c.act({ throw: way(2, 0, 0.8), player: p.id, now: true });
      hurt(host(c), p, 22, [p.position[0], p.position[1] + 1, p.position[2]]);
    }
  }
  if (s > F.goes && s < F.shut + 0.3 && c.tick % 3 === 0) sweeps(c);
  // They come out again as fast as they went in.
  const out = since(c, 'rows/out');
  if (out >= 0.4 && out < 0.4 + F.opens + 0.1 && c.tick % 2 === 0) {
    const edge = -11.6 - 6.2 * (1 - Math.min(1, (out - 0.4) / F.opens) ** 2);
    crush(c, ([X, Y, Z]) => X < edge + 0.6 && X > -18.6 && Y < 1.6 && ((Z > 1.6 && Z < 7.6) || (Z > -6.5 && Z < -0.8)), [11, 3, 0]);
  }
}
/** While it goes on: the cable that holds it, and nothing else. Until it is down there is nowhere to go. */
export function wayOut(c: C): Vec3 | null {
  const t = c.piece('board'), up = upright(c).some((p) => inHall(p.position)[1] > WALK - 0.8), i = CABLES.findIndex(({ id }) => c.prop(id)?.active);
  if (!up && t < T.tears) return wayUp(c);
  return i < 0 ? null : court(...CABLES[i].at);
}
/** From the bridge to the seats in the west: along it, and down the steps. Straight there the way would lead over the rail. */
export function waySeats(c: C): Vec3 | null {
  const p = upright(c).map((q) => inHall(q.position)).sort((a, b) => b[1] - a[1])[0];
  if (!p || p[1] < row(26) + 0.35) return null;
  return p[0] > -24.6 ? court(-25.6, WALK, LINE) : court(-25.6, row(25.6) + 0.1, 10.2);
}
/** From the floor of the hall to the bridge: aisle, top row, steps. */
export function wayUp(c: C, west = false): Vec3 {
  const p = upright(c).map((q) => inHall(q.position)).sort((a, b) => b[1] - a[1])[0];
  if (!p) return court(-1, WALK, LINE);
  // To the ladder it is the west end, and whoever is up in the east stand can take the bridge.
  if (west && p[1] > WALK - 0.8) return court(-24, WALK, LINE);
  if (west && p[0] > 0 && p[1] > 0.6) return p[1] > row(26) + 0.35 ? court(25.6, row(25.6) + 0.1, 10.2) : p[1] > row(18) + 0.8 ? court(18, row(18) + 0.1, 9.4) : court(10, 0, 9.4);
  const side = west || p[0] < 8 ? -1 : 1;
  const x = Math.abs(p[0]), onSteps = p[1] > row(26) + 0.35 && Math.abs(p[0]) > 21;
  if (p[1] > WALK - 0.8) return court(-1, WALK, LINE);
  // On the seats beside the steps the rail is in the way: back up to the head of the aisle first.
  if (p[1] > 5 && x > 21 && x < 25.1 && p[2] > 2 && p[2] < 9.5) return court(side * 24.4, row(24.4) + 0.1, 10.4);
  if (onSteps || (p[1] > 6.6 && x > 25 && Math.hypot(x - 25.6, p[2] - 10.2) < 2)) return court(side * 24, WALK, LINE);
  const foot: Vec3 = court(side * 11, 0, 9.4);
  // Under the seats: out again, by the tunnel or round the end.
  if (x > 11.4 && p[1] < row(p[0]) - 0.9) return p[2] > 13 ? court(side * 10, 0, 17) : Math.abs(p[2] - 0.4) > 0.9 ? court(side * Math.max(x, 12), 0, 0.4) : court(side * 9.5, 0, 0.4);
  if (p[1] < 0.6 && Math.hypot(x - 11, p[2] - 9.4) > 2.2) return foot;
  return p[1] < 3 ? court(side * 18, row(18) + 0.1, 9.4) : court(side * 25.6, row(25.6) + 0.1, 10.2);
}
