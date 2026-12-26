import { toLocal, toWorld, type Pose } from '../../../src/shared/course.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { strike } from '../../../src/shared/movement.ts';
import { start as holds } from '../../../src/shared/stunts.ts';
import { contactPlayer } from '../../../src/sim/body.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { REST } from '../../../src/sim/control.ts';
import type { Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import { F, RAIL, SPAN, T } from './board.ts';
import { building, court, inHall, LINE, mess, row, seat, WALK } from './places.ts';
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
/** At the rail in the east, with both hands on it. */
const rail = [2.6, 1.7, 3.4, 0.9].map((u): Spot => ({ line: 'rail', u }));
/** The board they are on, with nine metres of what lies before its nose. The view goes over it to the rows it will go into. */
const RIDE = { on: 'board', at: [-4.5, 2.4, 0.8] as Vec3, half: [7.1, 2.2, 3.2] as Vec3 };
/** Far up in the upper stand. It is never near enough to him to stand on: a point under his own feet has no direction, and the view whirled round it as he landed. */
const UPPER = court(-27, 5.2, 4.6);
const low = [4.6, 3.6, 5.6, 6.5].map((z) => seat(-15.6, z));
const high = [5, 4, 6, 7].map((z) => seat(-21.4, z));
/** On the steps beside them, above the edge. */
const steps = [19.4, 20.4, 21.4, 22.4].map((x) => court(-x, row(x) + 0.45, 8.5));
const poseOf = (c: C, id: string): Pose => { const w = host(c).world.course!; return w.pose(w.piece(id), host(c).s.time); };

export const big: Big = {
  place: 'bridge',
  late: bridge,
  steps: [
    { id: 'brake', matters: { on: 'board', at: [0, 1.85, 0.2], half: [2.5, 1.15, 2.5], pull: 1, wider: 4 }, actions: [{ signal: 'board/brake' }, { piece: 'board', do: 'start' }, { piece: 'wayWest', do: 'start', in: 1.5 }, { piece: 'wayEast', do: 'start', in: 2.3 }, lines.brake], behind: 'cutWest', stand: bridge, lost: 4.4, men: 'busy' },
    // They stand on it by then, so the view goes to the rope and the rails on the far side, a little under the height of their eyes. With the middle of the box under their feet
    // it looked straight down, and the lens hung between the bars of the truss.
    { id: 'snaps', after: T.snaps, matters: { on: 'board', at: [0, 2.6, -0.6], half: [2.5, 1.2, 2.4], pull: 1, wider: 5 }, actions: [{ signal: 'board/cable' }, { piece: 'span', do: 'start' }, lines.jump], behind: 'cutEast', late: top, stand: top, lost: 7, men: 'look' },
    // The second cable. They slide over the rim and hang from it, and everything they came for is under them and looks up.
    { id: 'tears', after: T.tears - T.snaps - 0.05, matters: { on: 'board', at: [-2.2, 0.6, 0], half: [1.2, 2.2, 2.4], pull: 1, wider: 6 }, actions: [{ signal: 'board/tears' }], late: top, stand: top, lost: 7, men: 'look' },
    { id: 'drops', after: T.drops - T.tears, matters: { on: 'board', at: [-2.2, 0.2, 0], half: [1.2, 2.2, 2.4], pull: 1, wider: 6 }, actions: [{ signal: 'board/falls' }], late: top, stand: top, lost: 7, men: 'busy' },
    // Up again, and it swings out over the seats it will go into.
    { id: 'swings', after: T.up - T.drops + 0.3, matters: { ...RIDE, pull: 1, wider: 8 }, actions: [{ signal: 'board/swings' }], behind: 'under', late: top, stand: top, lost: 5, men: 'busy' },
    // It runs, and he is on it with his back to the rail in the east. The lens is where it always is, behind him, and what comes at him over his shoulder are the rows.
    { id: 'runs', after: T.runs - T.up - 0.3 - 0.85, matters: { ...RIDE, pull: 1, wider: 6 }, actions: [{ signal: 'board/runs' }, lines.runs], late: rail, stand: rail, lost: 5, men: 'busy' },
    // It goes in. Still from behind him: he flies on, and the lens goes with him.
    { id: 'hits', after: T.hits - T.runs + 0.85 + 0.2, matters: { at: UPPER, half: [9.5, 1.9, 4], pull: 0.8, wider: 6 }, actions: [], late: low, stand: low, lost: 14, men: 'busy' },
    // The whole block of rows that shuts, up to the edge of the upper stand that they have to get over. The view stays the way they flew.
    { id: 'shuts', after: 1.5, matters: { at: UPPER, half: [15.4, 5.3, 4.6], pull: 0.6, wider: 6 }, actions: [], late: steps, stand: low, lost: 16, men: 'busy' },
    { id: 'quiet', after: 5, when: (c) => c.piece('rowsSouth') > F.shut - 0.6, atMost: 14, matters: { on: 'board', at: [0, 0, 0], half: [2.4, 1.8, 2.4], pull: 1, wider: 2 }, actions: [{ signal: 'court/quiet' }], late: high, stand: high, lost: 24, men: 'flee', lasts: 4.5 },
  ],
};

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
/** Metres per second of a piece where he stands on it, over the tick before this one. With `ahead` over so many ticks to come. */
function poseSpeed(c: C, id: string, p: P, ahead = 0): Vec3 {
  const { world, s } = host(c), w = world.course!, i = w.piece(id), own = toLocal(w.poseAt(i, s.time), p.position), a = toWorld(w.poseAt(i, ahead ? s.time : s.time - 2), own), b = toWorld(w.poseAt(i, ahead ? s.time + ahead : s.time - 1), own), k = 30 / (ahead || 1);
  return [(b[0] - a[0]) * k, (b[1] - a[1]) * k, (b[2] - a[2]) * k];
}
/** Off his feet with this speed, and nothing leads him after that: he falls, tumbles and lies where he comes to rest. The fall is the one of felled.ts, which looks for a drop first and so throws nobody off a rim. */
function knock(c: C, p: P, v: Vec3, cause: 'floor' | 'blast', lies = 1.7) {
  const g = host(c), ticks = Math.round(lies * 30), speed = Math.hypot(v[0], v[2]);
  delete p.stunt;
  strike(p, v[0], v[2], v[1]);
  delete p.motion!.thrown;
  p.motion!.ticks = 0;
  p.floored = ticks;
  p.reloading = false;
  const kit = g.s.kit[g.playerIndex(p.id)];
  kit.reload = kit.stage = 0;
  g.s.counters[`fall/last/${p.id}`] = g.s.time;
  g.s.counters[`fall/rest/${p.id}`] = g.s.time + ticks + REST;
  contactPlayer(g, p, { what: 'fall', part: 'torso', cause, push: v, ticks, metres: speed * (0.3 + 0.18 * v[1]) });
}
/** Four tons stop within a hand's breadth. Whoever is on it has the speed it had, and what its nose throws up under him. Whoever is beside it staggers, the nearer the more. */
function blow(c: C, p: P) {
  const pose = poseOf(c, 'board'), away = toLocal(pose, p.position);
  if (aboard(pose, p) || p.stunt) {
    const v = poseSpeed(c, 'board', p), up = poseSpeed(c, 'board', p, 4)[1];
    mark(c, 'flies/' + p.id);
    // Enough to take him clear of the lid: a body that rubs along it stays behind.
    return knock(c, p, [v[0], Math.max(3.4, Math.min(3.9, up)), v[2]], 'floor');
  }
  const d = Math.hypot(away[0], away[2]), out = inHall(p.position), x = out[0] + 13, z = out[2] - 1.4, l = Math.hypot(x, z) || 1, k = Math.max(0, 1 - (d - 2.5) / 7);
  if (k < 0.1 || p.floored) return;
  const to = court(x / l, 0, z / l), from = court(0, 0, 0), push = 4.2 * k;
  if (d < 3.6) hurt(host(c), p, 30, [...pose.p]);
  if (d < 4.6) return knock(c, p, [(to[0] - from[0]) * push, 1.2, (to[2] - from[2]) * push], 'floor', 1.4);
  strike(p, (to[0] - from[0]) * push, (to[2] - from[2]) * push, 0, Math.round(8 + 10 * k));
}
/** Runs in every tick of the acts from the board on. */
export function fall(c: C) {
  const t = c.piece('board');
  if (t <= 0) return;
  const pose = poseOf(c, 'board'), [x, y, z] = inHall(pose.p), all = upright(c).filter((p) => inHall(p.position)[1] < 13.4);
  if (mark(c, 'board/table')) c.act({ collapse: building, panels: mess });
  if (t > 0.1 && t < 3.2 && c.tick % 6 === 0) for (const p of all) { const [X, Y] = inHall(p.position); if (!p.stunt && Math.abs(X) > 3.2 && Math.abs(X) < 21.8 && Y > WALK - 5) c.act({ sweep: X < 0 ? 'inWest' : 'inEast', near: ahead(p, 0.4), radius: 1.4 }); }
  // The shutters behind them. Not onto somebody: it would push him out over the rail.
  for (const [id, side, at] of [['shutWest', -1, 0.8], ['shutEast', 1, 1.1]] as const) if (t > at && (t > 3.4 || !all.some((p) => { const [X, Y] = inHall(p.position); return Y > WALK - 2 && X * side > 6.6 && X * side < 10.5; })) && mark(c, 'shut/' + side)) c.act({ piece: id, do: 'start' });
  // The rail goes with the bridge, and whoever is still up there goes with both.
  if (t > T.snaps + 1.5 && t < T.tears - 0.5 && c.tick % 6 === 0) for (const p of all) if (!p.stunt && !aboard(pose, p) && p.position[1] > court(0, 7, 0)[1] && Math.abs(inHall(p.position)[0]) < 8.6) c.act({ sweep: 'over', near: [...p.position], radius: 0.8 });
  // The rail holds until it hangs steep. Sooner, and whoever runs away from it all runs over the rim and falls onto the court.
  if (t > T.tears + 0.34 && mark(c, 'torn/goes')) c.act({ piece: 'torn', do: 'start' });
  // The bridge has come down, and is a heap of plates and bars that lies in nobody's way. So does the rail.
  const down = c.piece('span');
  if (down > 4.3 && down < SPAN.lands + 0.1 && c.tick % 2 === 0) { const [, Y, Z] = inHall(poseOf(c, 'span').p); if (Y < 3.4) crush(c, (p) => Math.abs(p[0] - 0.5) < 8 && Math.abs(p[2] - Z) < 1.1 && p[1] < 1.4, [0, 1, 4]); }
  if (down > SPAN.lands && mark(c, 'span/down')) for (const piece of ['shutWest', 'shutEast', 'span']) c.act({ piece, do: 'remove' });
  if (c.piece('torn') > 1.75 && mark(c, 'torn/down')) c.act({ piece: 'torn', do: 'remove' });
  // With one hand and then both on the rail, if it is within reach. Nobody is brought to it.
  if (t > T.runs - 2.2 && t < T.hits - 0.4 && c.tick % 2 === 0) for (const p of all) if (!p.stunt && !p.floored && p.stance !== 'air' && aboard(pose, p)) {
    const [X, , Z] = toLocal(pose, p.position), course = host(c).world.course!, on = course.def.lines!.findIndex((l) => l.id === 'rail');
    if (X > 1.55 && Z > -1.2 && Z < 2.35) holds(p, course, 'climb', on, Math.max(0.05, Math.min(2.95, Z + 0.9)), course.line(on).out);
  }
  // The crowd under it is scatter's (army.ts). Those who still push in through the tunnel run into it.
  if (t > T.runs && t < T.lies + 0.2 && c.tick % 2 === 0) crush(c, (p) => Math.abs(p[0] - x) < 2.9 && Math.abs(p[2] - z) < 2.8 && p[1] < y + 1.5, [-9, 2, 0], LATE);
  if (t > T.hits - 0.2 && mark(c, 'board/hits')) c.act({ signal: 'board/hits' });
  // It stops dead, and they do not.
  if (t >= T.hits && mark(c, 'board/stops')) for (const p of all) blow(c, p);
  // Who lies and pushes the stick is not somebody who presses against a wall: movement.ts would shove him along at a walk, lying (told to Physical bodies, 26 December).
  if (t > T.hits) for (const p of all) if (p.floored && p.motion?.pressing) delete p.motion.pressing;
  for (const p of all) {
    const flew = since(c, 'flies/' + p.id);
    if (!(flew > 0)) continue;
    if (p.velocity[1] < -2) c.counters['falls/' + p.id] = 1;
    if (((c.counters['falls/' + p.id] && p.velocity[1] > -1 && !onLid(pose, p)) || flew > 1.8) && mark(c, 'lands/' + p.id)) {
      // Seats and steps take most of his speed. The rest he slides out on them.
      p.velocity[0] *= 0.35; p.velocity[2] *= 0.35;
      hurt(host(c), p, Math.max(0, Math.min(18, p.health - 25)), [p.position[0], p.position[1] - 0.5, p.position[2]]);
    } else if (p.floored && c.counters['lands/' + p.id] && Math.abs(p.velocity[1]) < 1.5) {
      // Up the rows his own weight stops him too.
      const west = court(-1, 0, 0), middle = court(0, 0, 0), x = west[0] - middle[0], z = west[2] - middle[2], up = p.velocity[0] * x + p.velocity[2] * z, less = Math.min(up, 0.15);
      if (up > 0) { p.velocity[0] -= x * less; p.velocity[2] -= z * less; }
    }
  }
  if (t > T.lies && mark(c, 'board/lies')) c.act({ signal: 'board/lies' });
  // From here on it is a wall, and nobody hangs from its rim any more.
  if (t > T.hits - 0.2 && mark(c, 'board/rim')) for (const edge of ['west', 'east', 'north', 'south', 'rail']) c.act({ course: edge, open: false });
  // They lie there when the rows under them begin to shiver. Before those go, everybody is on his feet again, or has had the time for it.
  if (t > T.hits + 1.7 && (t > T.hits + 4.5 || !all.some((p) => p.floored)) && mark(c, 'rows/shut')) { c.act({ signal: 'seats/shut' }); c.act({ piece: 'joint', do: 'remove' }); for (const piece of ['rowsSouth', 'rowsNorth']) c.act({ piece, do: 'start' }); }
  if (c.big === 'shuts' && since(c, 'rows/shut') > 0.7 && mark(c, 'rows/up')) c.act(lines.up);
  const s = c.piece('rowsSouth');
  if (t > T.hits + 1 && mark(c, 'bannister')) c.act({ piece: 'bannister', do: 'start' });
  if (c.big === 'over' && mark(c, 'bannister/off')) c.act({ piece: 'bannister', do: 'remove' });
  // Whoever runs against the handrail puts his hands on it and goes over. So does whoever runs up against the edge of the upper stand, as long as it is no higher than he can reach.
  if (t > T.hits + 1 && s < F.shut) for (const p of all) {
    const [X, Y, Z] = inHall(p.position), key = 'over/' + p.id, k = c.counters, to = inHall([p.position[0] - Math.sin(p.yaw), p.position[1], p.position[2] - Math.cos(p.yaw)]);
    const rail = X < -RAIL.from && X > -RAIL.to && Z > RAIL.z - 0.5 && Z < RAIL.z && Y < row(X) + RAIL.high && to[2] - Z > 0.5;
    const edge = X < -17.6 && X > -18.5 && Z > 1.6 && Z < 7.4 && Y < row(18.7) - 0.3 && Y > row(18.7) - 1.7 && X - to[0] > 0.5;
    const wants = (rail || edge) && !p.floored && !p.stunt && host(c).s.kit[host(c).playerIndex(p.id)].frame.moveY > 0.3;
    k[key] = wants ? (k[key] ?? 0) + 1 : 0;
    if (k[key] >= 3 && p.motion && !p.motion.ticks) p.motion.buffered = 4;
  }
  // Too late: the edge of the upper stand, which does not give way, sweeps him down the rows he stands on.
  if (s > F.goes && s < F.shut + 0.3) for (const p of all) {
    const [X, Y, Z] = inHall(p.position);
    if (!p.floored && !p.stunt && !p.motion?.ticks && X < -17.5 && X > -18.7 && Y < row(18.2) - 0.45 && ((Z > 1.6 && Z < 7.4) || (Z > -6.4 && Z < -0.9)) && !(since(c, 'edge/' + p.id) < 2 && since(c, 'edge/' + p.id) >= 0)) {
      const v = poseSpeed(c, 'rowsSouth', p), l = Math.hypot(v[0], v[2]) || 1, push = Math.max(1.6, l);
      c.counters['edge/' + p.id] = c.tick;
      knock(c, p, [(-v[0] / l) * push, 0.8, (-v[2] / l) * push], 'floor', 1.6);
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
    const late = c.piece('rowsSouth') > F.goes + 1.6 && upright(c).map((p) => inHall(p.position)).some((p) => p[0] < -11 && p[0] > -18.8 && p[2] < 7.4 && p[2] > 0.5);
    return late ? court(-16.8, row(16.8) + 0.15, 8.5) : seat(-21.4, 5);
  }
  const t = c.piece('board'), pose = poseOf(c, 'board');
  if (t < T.snaps && !upright(c).some((p) => aboard(pose, p))) return court(-1.5, WALK, LINE);
  // Not into the middle while it still hangs high: there one stands right under the truss, and so does the lens.
  // Up again: away from the side they came from, which has no rail any more, until the one in the east stops them. The marker stands beyond that one, or they stop short of it.
  return toWorld(pose, t < T.up ? [0, 1.95, t < T.drops ? 1.6 : 0] : [5.2, 1.95, 1]);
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
