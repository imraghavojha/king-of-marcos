import { toLocal, toWorld, type Pose } from '../../../src/shared/course.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { wound } from '../../../src/sim/combat.ts';
import type { Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import { F, SPAN, T } from './board.ts';
import { building, court, inHall, LINE, mess, row, seat, WALK } from './places.ts';
import { eachSoldier, host, mark, since } from './host.ts';
import { lines } from './lines.ts';
import { LATE } from './army.ts';

// The big moment. They let the scoreboard down in front of the tunnel, and the brake has not been oiled since the summer.
// The bridge tips them onto it. One cable goes, then the next: it hangs like an open door, and they hang from it by their hands, over a court full
// of soldiers. It falls to the height of a man, swings, runs along its truss and goes into the stand, across the tunnel. They land on the lower rows, and the lower rows shut.
type C = MissionContext;
type P = PlayerState;
const on = (x: number, z: number): Spot => ({ on: 'board', at: [x, 2, z] });
const bridge = [-1.9, -0.6, 0.6, 1.9].map((x) => court(x, WALK + 0.05, LINE));
const top = [on(-0.6, 0.6), on(0.7, 0.7), on(-0.7, -0.7), on(0.7, -0.7)];
/** At the rail in the east, with both hands on it. */
const rail = [2.6, 1.7, 3.4, 0.9].map((u): Spot => ({ line: 'rail', u }));
/** Where the lens stands while they hang from the rim: in the north west, a little over them, so that he, the board and the court under him are one picture, and near enough to see his hands. */
const ASIDE = court(-6.5, 8.5, -4.2);
/** In the rows south of where it goes in, and high enough to look over the western half of the bridge: its loose end hangs right before him at the blow. Any lower and it covers him. */
const ACROSS = court(-12.6, 7.8, 10.6);
const low = [4.6, 3.6, 5.6, 6.5].map((z) => seat(-15.6, z));
const high = [5, 4, 6, 7].map((z) => seat(-21.4, z));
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
    { id: 'tears', after: T.tears - T.snaps - 0.05, matters: { on: 'board', at: [-2.2, 0.6, 0], half: [1.2, 2.2, 2.4], pull: 1, wider: 6, stands: ASIDE }, actions: [{ signal: 'board/tears' }], late: top, stand: top, lost: 7, men: 'look' },
    { id: 'drops', after: T.drops - T.tears, matters: { on: 'board', at: [-2.2, 0.2, 0], half: [1.2, 2.2, 2.4], pull: 1, wider: 6, stands: ASIDE }, actions: [{ signal: 'board/falls' }], late: top, stand: top, lost: 7, men: 'busy' },
    // Up again, and it swings out over the seats it will go into.
    { id: 'swings', after: T.up - T.drops + 0.3, matters: { at: court(-13, 3.2, 1), half: [1.8, 2.5, 5], pull: 1, wider: 8 }, actions: [{ signal: 'board/swings' }], behind: 'under', late: top, stand: top, lost: 5, men: 'busy' },
    // They have the rail in both hands by now. The lens already stands where the crash is seen from and follows the board with them on it, so that the run and the blow are one shot, they are
    // in it, and whoever looked away has the time to turn round. Aimed at the rows it will go into, it showed those rows and nobody.
    { id: 'runs', after: T.runs - T.up - 0.3 - 0.85, matters: { on: 'board', at: [0, 0.4, 0], half: [2.4, 2, 2.4], pull: 1, wider: 2, stands: ACROSS }, actions: [{ signal: 'board/runs' }, lines.runs], late: rail, stand: rail, lost: 5, men: 'busy' },
    // It goes in. The lens stands in the rows south of it, so that one sees what it does to the stand and where it throws him.
    { id: 'hits', after: T.hits - T.runs + 0.85 + 0.2, matters: { at: court(-13, 2.8, 1.6), half: [2.6, 2.2, 2.6], pull: 1, wider: 8, stands: ACROSS }, actions: [], late: low, stand: low, lost: 9, men: 'busy' },
    // He has himself in hand again, so the lens goes back behind him. A second longer, and it showed empty seats, wherever he happened to look.
    // The gap between the rows they stand on and the edge of the upper stand, and at its end the steps.
    { id: 'shuts', after: 1.5, matters: { at: court(-17.3, 3.3, 7.4), half: [1.7, 1.5, 1.9], pull: 1, wider: 9 }, actions: [], late: low, stand: low, lost: 9, men: 'busy' },
    { id: 'quiet', after: 5.55, matters: { on: 'board', at: [0, 0, 0], half: [2.4, 1.8, 2.4], pull: 1, wider: 2 }, actions: [{ signal: 'court/quiet' }], late: high, stand: high, lost: 7, men: 'flee', lasts: 4.5 },
  ],
};

const upright = (c: C) => c.players.filter((p) => p.health > 0);
const aboard = (pose: Pose, p: P) => { const [x, y, z] = toLocal(pose, p.position); return Math.abs(x) < 3.2 && Math.abs(z) < 3.2 && y > 0 && y < 4.5; };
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
/** Where somebody is in so many seconds, if he goes on like this. */
/** An order to sweep counts 0.4 s later: where he will be by then. */
export const ahead = (p: P, s: number): Vec3 => [p.position[0] + p.velocity[0] * s, p.position[1], p.position[2] + p.velocity[2] * s];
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
  // Over the rim. Whoever has not slid there by himself is taken along, and whoever has come up too early goes down once more.
  if (t > T.tears + 0.75 && t < T.drops - 0.3 && c.tick % 6 === 0) for (const p of all) if (!p.stunt && (aboard(pose, p) || inHall(p.position)[1] > 5)) c.act({ sweep: 'catch', near: ahead(p, 0.4), radius: 1.6 });
  // The bridge has come down, and is a heap of plates and bars that lies in nobody's way. So does the rail.
  const down = c.piece('span');
  if (down > 4.3 && down < SPAN.lands + 0.1 && c.tick % 2 === 0) { const [, Y, Z] = inHall(poseOf(c, 'span').p); if (Y < 3.4) crush(c, (p) => Math.abs(p[0] - 0.5) < 8 && Math.abs(p[2] - Z) < 1.1 && p[1] < 1.4, [0, 1, 4]); }
  if (down > SPAN.lands && mark(c, 'span/down')) for (const piece of ['shutWest', 'shutEast', 'span']) c.act({ piece, do: 'remove' });
  if (c.piece('torn') > 1.75 && mark(c, 'torn/down')) c.act({ piece: 'torn', do: 'remove' });
  // Up again, nobody runs over the rim a second time: whoever is about to is at the rail in the east instead. From under the rim the lens looked into his face.
  if (t > T.up + 0.5 && t < T.runs - 1.6 && c.tick % 3 === 0) for (const p of all) if (!p.stunt && aboard(pose, p)) {
    const to = ahead(p, 0.45), [X, , Z] = toLocal(pose, to);
    if (Math.abs(X) > 2.25 || Z > 2.75 || Z < -2.25) c.act({ sweep: 'grabs', near: to, radius: 1.9 });
  }
  // Whoever steps off again after the jerk catches the rim once more, and as soon as he is up he goes to the rail in the east: it is time for that by then.
  if (t > T.up + 0.9 && t < T.runs - 1.6) for (const p of all) {
    const s = p.stunt, key = 'again/' + p.id;
    if (s?.kind === 'hang') mark(c, key);
    else if (c.tick % 3 === 0 && since(c, key) >= 0 && (!s || (s.kind === 'pull' && s.t > s.n - 8)) && aboard(pose, p)) c.act({ sweep: 'grabs', near: ahead(p, 0.4), radius: 1.9 });
  }
  // Hold on to something. Everybody has a rail in his hands before it runs.
  if (t > T.runs - 1.7 && t < T.runs + 1 && c.tick % 6 === 0) for (const p of all) if (!p.stunt && aboard(pose, p)) c.act({ sweep: 'grabs', near: ahead(p, 0.4), radius: 1.6 });
  // The crowd under it is scatter's (army.ts). Those who still push in through the tunnel run into it.
  if (t > T.runs && t < T.lies + 0.2 && c.tick % 2 === 0) crush(c, (p) => Math.abs(p[0] - x) < 2.9 && Math.abs(p[2] - z) < 2.8 && p[1] < y + 1.5, [-9, 2, 0], LATE);
  if (t > T.runs && t < T.hits - 0.6 && c.tick % 6 === 0) for (const p of all) { const [X, Y] = toLocal(pose, p.position); if (!p.stunt && !aboard(pose, p) && X > 0 && X < 7 && inHall(p.position)[1] > 1.2 && Y > -4) c.act({ sweep: 'drag', near: [...p.position], radius: 1.5 }); }
  if (t > T.hits - 0.2 && mark(c, 'board/hits')) {
    c.act({ signal: 'board/hits' });
// An order to sweep counts 0.4 s later. By then the board is where it ends.
    c.act({ sweep: 'thrown', near: court(-11.4, 5, 0.7), radius: 7 });
  }
  // Whoever still stands on it slides off after the others.
  if (t > T.hits + 0.6 && t < T.hits + 5 && c.tick % 10 === 0) for (const p of all) if (!p.stunt && aboard(pose, p)) c.act({ sweep: 'thrown', near: [...p.position], radius: 1.2 });
  if (t > T.lies && mark(c, 'board/lies')) c.act({ signal: 'board/lies' });
  // From here on it is a wall, and nobody hangs from its rim any more.
  if (t > T.hits - 0.2 && mark(c, 'board/rim')) for (const edge of ['west', 'east', 'north', 'south', 'rail']) c.act({ course: edge, open: false });
  // They have hardly landed when the rows under them begin to shiver, a second before anybody looks.
  if (t > T.hits + 1.7 && mark(c, 'rows/shut')) { c.act({ signal: 'seats/shut' }); c.act({ piece: 'joint', do: 'remove' }); for (const piece of ['rowsSouth', 'rowsNorth']) c.act({ piece, do: 'start' }); }
  if (t > T.hits + 2.4 && mark(c, 'rows/up')) c.act(lines.up);
  // Nobody runs off the rows and down onto the court between the crash and the calm: down there is nothing but the way back.
  if (t > T.hits + 2 && (c.big === 'hits' || c.big === 'shuts') && c.tick % 6 === 0) for (const p of all) { const at = inHall(p.position); if (!p.stunt && at[0] > -14.6 && at[0] < -9 && at[2] > 0.5 && at[2] < 8) c.act({ sweep: 'up', near: ahead(p, 0.4), radius: 1.2 }); }
  const s = c.piece('rowsSouth');
  // They run by themselves. Whoever is still on the rows when these have begun to go is pulled along.
  if (s > F.goes + 0.5 && s < F.shut + 1 && c.tick % 6 === 0) for (const p of all) { const at = inHall(p.position); if (!p.stunt && at[0] > -18.8 && at[0] < -9 && at[2] > 0.5 && at[2] < 7.6) c.act({ sweep: 'up', near: ahead(p, 0.4), radius: 2.4 }); }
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
    // Along the row to the steps, and up there.
    const on = upright(c).map((p) => inHall(p.position)).filter((p) => p[0] < -11 && p[0] > -19.4 && p[2] < 7.4 && p[2] > 0.5);
    return on.length ? court(-16.8, row(16.8) + 0.15, 8.5) : seat(-21.4, 5);
  }
  const t = c.piece('board'), pose = poseOf(c, 'board');
  if (t < T.snaps && !upright(c).some((p) => aboard(pose, p))) return court(-1.5, WALK, LINE);
  // Not into the middle while it still hangs high: there one stands right under the truss, and so does the lens.
  return toWorld(pose, [0, 1.95, t < T.drops ? 1.6 : 0]);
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
