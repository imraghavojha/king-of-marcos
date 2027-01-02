import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { CLOCK, T } from './board.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { scatter as sees, scattered as calmed } from '../../../src/sim/scatter.ts';
import { hidden, pictured } from '../../../src/sim/director.ts';
import { areas, benches, court, HALL, inHall, seat, table } from './places.ts';
import { eachSoldier, host, mark, since } from './host.ts';
import { another, came, COMPANY, crew, cue, halt, halted, open, type Plan } from './people.ts';
import { lines } from './lines.ts';
import { growls, mute } from './life.ts';
import { barred, forced, holds } from './ready.ts';

// Three hundred men in a yard. They march away, come home for dinner, find the door shut, and then come in by all the others.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const YARD: Vec3 = areas.camp.center, WEST: Vec3 = [470, -38, 84];
const count = (c: C, group: string) => c.alive(group);

/** The camp behind the hall: ranks round their fires, with a man in twenty five who carries something. */
export const camp: Action[] = [
  ...[-3, -2, -1, 0, 1, 2, 3].map((k): Action => ({ spawn: { at: [YARD[0] - 6 - (Math.abs(k) % 2) * 5, YARD[1], YARD[2] + k * 9], unit: 'levy', count: 28, yaw: -Math.PI / 2, pose: k % 2 ? 'sit' : 'guard', group: 'host', fixed: true } })),
  ...[-2, 0, 2].flatMap((k): Action[] => [{ spawn: { at: [YARD[0] + 1.5, YARD[1], YARD[2] + k * 9 + 4], unit: 'bearer', yaw: -Math.PI / 2, pose: 'guard', group: 'host', fixed: true } }, { spawn: { at: [YARD[0] + 1.5, YARD[1], YARD[2] + k * 9 - 4], unit: 'sergeant', yaw: Math.PI / 2, pose: 'guard', group: 'host', fixed: true } }]),
];
/** A shot outside. The yard gets up and goes round the house, and whoever is quick finds the hall nearly empty. */
export function early(c: C) {
  // Without a horn nobody calls them.
  if (mute(c) || c.noise < 60 || !c.players.some((p) => c.posture(p.id) === 'fire') || !mark(c, 'host/early')) return;
  c.act(cue('host/early'));
  if (mark(c, 'say/here')) c.act(lines.shot);
  const more: UnitId[] = ['spearman', 'levy', 'crossbowman', 'levy', 'manAtArms', 'levy', 'sergeant', 'levy', 'spearman'];
  c.act({ send: ['sergeant', 'levy', 'levy', 'levy', 'crossbowman'], from: 'dock', group: 'early', horn: true });
  // For each more of them three men who come round the other side. Fourteen at once would wait until nobody else is about.
  for (let k = 1; k < crew(c); k++) c.act({ send: more.slice(k * 3 - 3, k * 3), from: k % 2 ? 'northGate' : 'passage', group: 'early' });
  // Half of those at the table have gone to see.
  let left = 4;
  eachSoldier(c, (i) => { const a = host(c).s.army; if (left && a.groups[a.group[i]] === 'mess' && !c.players.some((p) => c.inside('hall') && p.health > 0)) { left--; c.retire(a.view.id[i]); } });
}
/** To the west, all of them, singing. Whoever does not see it hears it. */
export function march(c: C) {
  if (!mark(c, 'host/leaves')) return;
  c.act(cue('host/leaves'));
  c.act({ herd: 'host', way: [[YARD[0] - 20, YARD[1], YARD[2]], WEST], press: true, pace: 1.5, width: 22 });
}
/** Whoever is out of sight in the west is on the road. After seventy seconds the others go too, each of them once nobody has seen him for a second and a half: some crews come out into the yard while half of them are still there. */
export function gone(c: C) {
  if (c.tick % 15 || !count(c, 'host')) return;
  const g = host(c), a = g.s.army, k = c.counters, ago = since(c, 'host/leaves'), late = ago > 68.5;
  eachSoldier(c, (i, x, y, z) => {
    if (a.groups[a.group[i]] !== 'host') return;
    const id = a.view.id[i], key = 'away/' + id;
    // A shot near him takes him out of the column. ranks() has him stand in line again, and from here he marches on: 168 of them stood in the yard until the seventy seconds were over.
    if (ago > 1 && !a.herd[i] && a.view.pose[i] === 3 && a.hp[i] >= a.max[i]) a.herd[i] = 1;
    if (x < 505) c.retire(id);
    // Both, because whoever the engine still finds in a picture runs off by a way of its own instead of being gone.
    else if (!late || !hidden(g, x, y, z) || !unseen(c, x, y, z)) delete k[key];
    else if (!(key in k)) k[key] = c.tick;
    else if (c.tick - k[key] >= 45) { delete k[key]; c.retire(id); }
  });
}

// ---- They come back
/** The ram on the loading door. After a minute and fifty seconds it is through, and then they trickle in until somebody shuts the tunnel. */
export const HOLDS = 110;
/** The pose of somebody who is on his way in, see `send`. */
const MARCH = 8;
/** And of somebody who runs away. */
const FLEES = 7;
export function ram(c: C) {
  if ((c.id !== 'board' && c.id !== 'ready') || c.big !== '') return;
  mark(c, 'ram');
  const t = since(c, 'ram');
  if (t > 5 && t < HOLDS && c.tick % 135 === 0) c.act(cue('dock/ram'));
  if (t > HOLDS && mark(c, 'dock/breaks')) c.act(cue('dock/breaks'));
  if (c.tick % 15) return;
  // First a few who climb in at the back. Then the door. The next ones only when these are nearly beaten and one has had time to breathe:
  // whoever needs longer must not have it harder and harder. Who marches in counts, who still sits at dinner does not.
  const k = c.counters, n = k['ram/n'] ?? 0;
  if (c.id !== 'board') return;
  // Up to here it was only noise. And nobody comes through a door that has weights or a chain across it: that is for the dark.
  mark(c, 'ram/in');
  const free = (['weights', 'northGate'] as const).filter((d) => !barred(c, d)), from = n < 2 && free.length ? free[n % free.length] : 'dock';
  if ((from === 'dock' ? t < HOLDS : since(c, 'ram/in') < 4) || t - (k['ram/last'] ?? -99) < (n > 3 ? 30 : 18)) return;
  let many = 0;
  eachSoldier(c, (i, x, y, z) => { const p = inHall([x, y, z]), a = host(c).s.army, pose = a.view.pose[i]; if ((!pose || pose === MARCH) && Math.abs(p[0]) < 29 && Math.abs(p[2]) < 36 && p[1] > -7 && p[1] < 13 && !/^host/.test(a.groups[a.group[i]] ?? '')) many++; });
  // And for a while not when somebody is near the steps.
  const up = c.players.some((p) => { const [x, y, z] = inHall(p.position); return p.health > 0 && y > 6.6 && Math.abs(x) < 29 && Math.abs(z) < 36; });
  if (up) k['ram/up'] = (k['ram/up'] ?? 0) + 15;
  if (many > 2 + 2 * crew(c) || (up && k['ram/up'] < 60 * 30)) return;
  k['ram/n'] = n + 1;
  k['ram/last'] = t;
  const more: UnitId[] = ['levy', 'manAtArms', 'levy'], plan = n ? another(c, 'hooks', 'shields', 'smoke') : null, units: UnitId[] = plan ? COMPANY[plan] : ['levy', 'sergeant', 'levy', 'manAtArms'];
  if (plan) came(c, plan);
  c.act({ send: [...units, ...more.slice(0, crew(c) - 1)], from, group: 'ram' + (n % 4), ...(plan && { plan }) });
}
/** Nobody looks at this place: none of the players, and not the lens either while it stands somewhere by itself. Whoever has to go goes then, never in the middle of the picture. */
export function unseen(c: C, x: number, y: number, z: number): boolean {
  const g = host(c), stands = g.world.course?.state.gaze?.stands;
  // Under the floor somebody stands on, `hidden` calls everybody near him seen.
  const under = c.players.every((p) => { const [X, Y, Z] = p.position; return Y - y > 2.4 && [0.3, 1, 1.7].every((h) => [-0.8, 0, 0.8].every((s) => g.world.covered(X + s * Math.cos(p.yaw), Y + 1.6, Z - s * Math.sin(p.yaw), x, y + h, z))); });
  return (hidden(g, x, y, z) || under) && !(stands && !g.world.covered(...stands, x, y + 1.2, z));
}
/** Where the lens can hang while the board comes down: up to 4.4 m from him and two over his feet, and on any side, for it looks at the board and not where he faces. Measured in whole games. */
const AROUND = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => [2.4, 4.4].map((d) => [d * Math.cos((k * Math.PI) / 4), d * Math.sin((k * Math.PI) / 4)] as const));
/** No picture can show this place, whichever way anybody looks: there is a wall or a floor before it from everywhere round him. */
function shut(c: C, x: number, y: number, z: number): boolean {
  const { world: w } = host(c);
  return c.players.every((p) => {
    const [X, , Z] = p.position, Y = p.position[1] + 1.65;
    return AROUND.every(([dx, dz]) => {
      // A wall beside him keeps the lens on his side of it.
      const l = Math.hypot(dx, 0.4, dz), k = w.ray(X, Y, Z, dx / l, 0.4 / l, dz / l, l) < 0 ? 1 : Math.max(0, w.distance - 0.15) / l;
      return [0.54, 1.08, 1.62].every((h) => w.covered(X + dx * k, Y + 0.4 * k, Z + dz * k, x, y + h, z));
    });
  });
}
/** He goes, but only when nobody has seen the place for a second and a half. In the one step in which somebody whips round, his picture still shows what is behind him now, and twenty went at once before his eyes. */
function leaves(c: C, i: number, x: number, y: number, z: number) {
  const k = c.counters, id = host(c).s.army.view.id[i], key = 'away/' + id;
  if (!unseen(c, x, y, z)) delete k[key];
  else if (!(key in k)) k[key] = c.tick;
  // At once: the engine knows nothing of floors, takes whoever is under one for seen, sends him off by a way of its own, and there he was gone in one step after all.
  else if (c.tick - k[key] >= 45) { delete k[key]; if (c.id !== 'board' || shut(c, x, y, z)) c.retire(id, true); }
}
/** Four tons are coming down over their heads. Everybody who is on the court runs for the nearest door, and is not seen again. Twice: when it starts, and when it hits. */
export function scatter(c: C) {
  const a = host(c).s.army, groups = new Set<string>();
  eachSoldier(c, (i, x, y, z) => { const name = a.groups[a.group[i]], p = inHall([x, y, z]); if (name && !/^(host|flood|hound|pushers)/.test(name) && Math.abs(p[0]) < 28 && Math.abs(p[2]) < 44) groups.add(name); });
  for (const group of groups) { c.act({ group, pose: 'flee' }); c.counters['scatter/' + group] = c.tick; }
}
export function scattered(c: C) {
  const a = host(c).s.army;
  eachSoldier(c, (i, x, y, z) => { const ago = since(c, 'scatter/' + a.groups[a.group[i]]); if (!(ago > 1 && ago < 60)) return;
    leaves(c, i, x, y, z);
    // He only wants to get away. A shot somewhere else does not turn him round.
    if (a.view.pose[i] === FLEES) a.calm[i] = 1;
  });
}
/**
 * How many come in, group by group, and where each group is on its way to when it looks up: in hall metres, round the middle of the court and never inside a pen. From the bridge one sees
 * down the whole tunnel to the dock, so they wait beside it: two groups under the seats left and right of its mouth, two behind the first wall, two on the concourse. Its two gates are a metre
 * and a half wide and nobody runs inside somebody else, so whoever has the shortest way in goes first and furthest.
 */
const FLOOD: { count: number; from: [x: number, z: number]; to: [x: number, z: number]; pace: number }[] = [
  { count: 10, from: [-16.7, 4.4], to: [5.4, -3.2], pace: 5.2 }, { count: 8, from: [-16.7, -4.4], to: [2.6, 0.6], pace: 5.2 }, { count: 17, from: [-21.2, 4.2], to: [-0.6, 4.6], pace: 5.2 },
  { count: 15, from: [-21.6, -5.6], to: [-1.4, -4.6], pace: 5.2 }, { count: 16, from: [-27.4, 5.4], to: [-4.6, 1.8], pace: 5.4 }, { count: 16, from: [-27.4, -7.4], to: [-7.4, -0.6], pace: 5.4 },
];
/** Under the seats, inside the first gate. */
const near = (x: number) => x > -18.5;
/** The way in for whoever waits round the corner, and the two ways out. They wait behind the wall at -18.5 that closes the lower rows; the aisles close that room on both sides (`cheeks` in board.ts), so one leaves it only at its end, for the left or the right of the concourse. */
const TUNNEL = court(-20.7, 0, 0), GATE = court(-17.4, 0, 0), PUSH = court(-27.4, 0, -7.4);
/** The other doors, each round a corner at its end. Between the pens, past the steps beside them, and round the basket that stands in the middle of the way at 16.7. */
const OUT = {
  north: [court(-1.3, 0, -4), court(-1.3, 0, -15), court(-1.7, 0, -18), court(0, 0, -20), court(0, 0, -31), court(-12, 0, -35)],
  south: [court(0.4, 0, 4), court(0.6, 0, 11), court(1.7, 0, 15), court(1.7, 0, 18), court(0, 0, 20), court(0, 0, 31), court(-3, 0, 39), court(-12, 0, 41)],
  east: [court(12, 0, 0.4), court(20, 0, 0.4), court(21, 0, 9)],
};
const UNDER = { left: [court(-12, 0, 0.4), TUNNEL, court(-25.8, 0, 0.2), court(-27.2, 0, -6)], right: [court(-12, 0, 0.4), TUNNEL, court(-25.8, 0, 0.6), court(-27.2, 0, 7)] };
/** The first cable has snapped, and they stop and stare at it. They run when it tips over their heads, a second and a half before it falls: earlier, and nobody would be left for it to fall on. */
const RUN = T.tears + 1;
/** The last ones. They are not part of the crowd that sees it coming. */
const LATE = 'pushers';
/** Those on the far side of the board once it lies there. */
const BACK = 'floodback';
/** Those who ran up the seats, north and south of it. Straight to the court there is a drop of four metres before them: they go along their row to the aisle and down its steps. */
const UP = ['floodupN', 'floodupS'];
/** The board hangs over the court until here, in seconds of the piece. After that nobody has a reason to run any more. */
const CALM = T.hits + 7.5;
/**
 * They have broken in at the dock and come through the tunnel at a run, with torches, and fill the court. When the cable snaps over their
 * heads they stop and look up, see the step `snaps` in fall.ts. As it falls they belong to src/sim/scatter.ts: they run, fall over one another, and drag their friends away.
 */
/** So long the crowd waits for a place nobody sees. Whoever has none by then stays away: from here it is three seconds to the court, and when the cable snaps they have to stand there. */
const WAITS = T.level + 0.4;
/** Nobody sees somebody come here: not from where he stands, and not in his picture, which is taken from behind him and shows more than he sees over the edge of a floor. */
const empties = (c: C, at: Vec3) => unseen(c, ...at) && !c.players.some((p) => pictured(host(c), p, ...at));
export function flood(c: C) {
  const t = c.piece('board'), g = host(c), { course } = g.world;
  if (t <= 0) return;
  // Whoever was in the hall before is not in the way of all that, and is gone once there is something else to look at.
  if (t > T.snaps && mark(c, 'scatter')) scatter(c);
  if (c.tick % 15 === 0) scattered(c);
  // Under the stand, left and right of the tunnel, where nobody can see them from the bridge. Whoever hangs lower for a moment and looks in there is waited for.
  if (t > 0.05 && mark(c, 'flood')) c.act(cue('dock/breaks'));
  if (t > 0.05 && t < WAITS) FLOOD.forEach(({ count, from }, k) => {
    if (c.counters['flood/at' + k] !== undefined || !(k < 2 ? [0, -1].flatMap((x) => [-1.96, 0, 1.96].map((z) => [x, k ? z * 0.75 : z])) : k === 3 ? [[-2.4, 0], [2.4, 0], [-2.4, 2], [2.4, 2], [0, 1]] : [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5], [0, 0]]).every(([x, z]) => empties(c, court(from[0] + x, 0, from[1] + z))) || !mark(c, 'flood/at' + k)) return;
    // Between the first wall and the side of the northern aisle they stand along the wall.
    c.act({ spawn: { at: court(from[0], 0, from[1]), unit: k === 3 ? 'spearman' : 'levy', count, group: 'flood' + k, fixed: true, pose: 'guard', yaw: k === 3 ? HALL : HALL - Math.PI / 2 } });
    if (!k) for (const unit of ['sergeant', 'bearer'] as const) c.act({ spawn: { at: court(unit === 'bearer' ? -16.7 : -17.7, 0, 7), unit, group: 'flood0', fixed: true, pose: 'guard', yaw: HALL - Math.PI / 2 } });
  });
  FLOOD.forEach(({ from, to, pace }, k) => {
    const f = since(c, 'flood/at' + k);
    if (f > 0.4 + [0, 0.5, 0, 0.4, 0.2, 0.5][k] && t < T.snaps && mark(c, 'flood/' + k)) c.act({ herd: 'flood' + k, way: [court(from[0], 0, from[1]), ...(from[0] < -25 ? [court(-27.2, 0, 6.4 * Math.sign(from[1])), court(-25.8, 0, 0.4)] : []), ...(near(from[0]) ? [court(-16.2, 0, 0.4)] : [TUNNEL, GATE]), court(-11, 0, 0.4), court(to[0] * 0.5 - 4, 0, to[1] * 0.5 + 0.2), court(to[0], 0, to[1])], pace, width: 1.2 });
    // Out of the tunnel they spread.
    if (f > (k < 2 ? 3.4 : 4.8) + k * 0.6 && t < T.snaps + 1.2 && mark(c, 'flood/wide' + k)) c.act({ herd: 'flood' + k, way: [court(to[0], 0, to[1])], pace: 2.6, width: 5 });
  });
  // The room under the seats is shut as soon as the last of them is out of it. Whoever is still in there when the cable goes has stayed away.
  if (t > WAITS && c.counters['sides'] === undefined && c.tick % 5 === 0) {
    const under: number[] = [];
    eachSoldier(c, (i, x, y, z) => { const [X, Y, Z] = inHall([x, y, z]); if (Y < 0.6 && X < -12 && X > -18.6 && (Z > 1.2 || Z < -1.05) && Z < 7.6 && Z > -6.6) under.push(g.s.army.view.id[i]); });
    if ((!under.length || t > T.snaps + 0.6) && mark(c, 'sides')) { for (const id of under) c.retire(id, true); for (const piece of ['sideSouth', 'sideNorth']) c.act({ piece, do: 'start' }); }
  }
  // Whoever is round the corner is away, and nobody goes while somebody sees down the tunnel.
  if (t > RUN + 2 && c.tick % 10 === 0) eachSoldier(c, (i, x, y, z) => { const a = g.s.army, name = a.groups[a.group[i]] ?? '', at = inHall([x, y, z]); if ((name.startsWith('flood') || (name === LATE && t > T.hits + 1)) && at[0] < -14.5 && at[1] < 1) leaves(c, i, x, y, z); });
  // Those outside have heard nothing of it and still push in, just as it comes their way.
  // Where somebody sees them come they stay away, like the others.
  if (t > T.snaps + 0.2 && t < T.tears - 0.3 && c.counters['flood/late'] === undefined && [-3.5, 0, 3.5].every((z) => [-1.5, 1.5].every((x) => empties(c, court(-27.4 + x, 0, -7.4 + z)))) && mark(c, 'flood/late')) c.act({ spawn: { at: PUSH, unit: 'levy', count: 14, group: LATE, fixed: true, pose: 'guard', yaw: HALL - Math.PI / 2 } });
  if (t > T.tears + 0.2 && since(c, 'flood/late') > 1.1 && t < T.runs && mark(c, 'flood/in')) c.act({ herd: LATE, way: [PUSH, court(-27.2, 0, -6.4), court(-25.8, 0, 0.4), TUNNEL, GATE, court(-13, 0, 0.4), court(-9, 0, 0.4), court(-4, 0, 0.4)], pace: 5, width: 1.2 });
  const board = course!.piece('board');
  // Whoever is still in the tunnel cannot see it and runs on.
  for (let k = 0; k < FLOOD.length; k++) if (t > (k < 4 ? T.snaps + 1.2 : T.tears - 0.2) && mark(c, 'flood/stands' + k)) { c.act({ herd: 'flood' + k, way: null }); c.act({ group: 'flood' + k, pose: 'spectate' }); }
  if (t >= RUN && t < CALM) sees(c, 'board', {
    men: 'flood', reach: 15,
    danger: (ahead) => ({ at: toWorld(course!.pose(board, g.s.time + Math.round(ahead * 30)), [0, -1.95, 0]), half: [2.5, 2.75], yaw: HALL }),
    ways: { ...OUT, ...UNDER },
    shut: t < T.runs ? [] : ['left', 'right'],
  });
  // Those in the hall leave when nobody looks.
  if (t > CALM && mark(c, 'flood/calm')) {
    calmed(c, 'board');
    // Whoever has the board between himself and the court goes out by the tunnel. The others would lead him through four tons.
    const a = g.s.army, of = (name: string) => (a.groups.includes(name) ? a.groups.indexOf(name) : a.groups.push(name) - 1), k = of(BACK), up = UP.map(of);
    eachSoldier(c, (i, x, y, z) => { const at = inHall([x, y, z]); if (/^(flood|pushers)/.test(a.groups[a.group[i]] ?? '') && at[0] < -13) a.group[i] = at[1] < 1 ? k : up[at[2] < 0 ? 0 : 1]; });
    c.act({ herd: UP[0], way: [seat(-18.6, -4.5), seat(-18.6, -8), court(-10.4, 0, -8.3), ...OUT.north.slice(1)], pace: 3, width: 0.4 });
    c.act({ herd: UP[1], way: [seat(-20, 8.5), court(-10.4, 0, 8.6), ...OUT.south.slice(2)], pace: 3, width: 0.4 });
    c.act({ herd: BACK, way: [TUNNEL, court(-25.8, 0, 0.2), court(-27.2, 0, -6), court(-27.2, 0, -12)], pace: 4.6, width: 1.2 });
    [...FLOOD.map((_, k) => 'flood' + k), LATE].forEach((group, k) => { c.act({ herd: group, way: null }); c.act({ herd: group, way: [court(0, 0, 0), ...[OUT.north, OUT.south, OUT.east][k % 3]], pace: 4.6, width: 2.4 }); }); if (c.id === 'board') scatter(c);
  }
  if (t > CALM && c.tick % 10 === 0) eachSoldier(c, (i, x, y, z) => { const a = g.s.army; if (/^(flood|pushers)/.test(a.groups[a.group[i]] ?? '')) leaves(c, i, x, y, z); });
}

// ---- In the dark
/** The two ends of the west stand, and the foot of the south stand, straight across the court. From here it is a few steps up the rows to whoever sits there. */
const SIDES = { south: areas.endSouth.center, north: areas.endNorth.center, across: court(-1, 0, 23) } as const;
/** So long after its door one hears nothing. Then they are there: nobody sees them cross the hall, and nobody stops half way to be shot at. */
const CROSS = 6;
/** Which door one hears, who, and on which side they come up. Alone it is one group from each end, a drum, one more, and the last ten seconds; every friend brings more. */
const nights: { at: number; from: 'lobby' | 'northGate' | 'weights'; side: keyof typeof SIDES; units: UnitId[]; plan?: Plan; crew?: number }[] = [
  { at: 6, from: 'weights', side: 'south', units: ['levy', 'levy', 'sergeant'] },
  { at: 13, from: 'northGate', side: 'north', units: ['penitent', 'penitent'], crew: 2 },
  // These do not hide. A drum on the far side of the court, slowly nearer, and one hears it under everything else.
  { at: 16, from: 'weights', side: 'across', units: COMPANY.drum, plan: 'drum' },
  { at: 24, from: 'northGate', side: 'north', units: ['levy', 'manAtArms', 'levy'] },
  // They try the front once, and find it locked: by now the janitor from the north-east pen is always free. The rest take the other doors.
  { at: 26, from: 'lobby', side: 'across', units: ['levy', 'levy'] },
  { at: 29, from: 'weights', side: 'south', units: ['crossbowman', 'levy', 'levy'], crew: 3 },
  { at: 36, from: 'northGate', side: 'north', units: ['climber', 'climber'], crew: 2 },
  { at: 41, from: 'weights', side: 'south', units: ['hookman', 'levy', 'levy'] },
  { at: 48, from: 'northGate', side: 'north', units: ['spearman', 'manAtArms', 'levy'], crew: 2 },
  // They need nearly ten seconds over the court, so they are on the rows when the clock has ten left.
  { at: 56, from: 'lobby', side: 'across', units: ['bearer', 'levy', 'manAtArms', 'levy', 'levy'] },
  { at: 67, from: 'northGate', side: 'north', units: ['knight', 'levy'], crew: 3 },
];
/** With one friend one more in each group, with more friends two. With three more the last groups found no room in the hall any more. */
const FRIENDS: UnitId[] = ['levy', 'manAtArms'];
export function night(c: C) {
  mark(c, 'night');
  const t = since(c, 'night');
  nights.forEach((w, i) => {
    if ((w.crew ?? 1) > crew(c)) return;
    if (t > w.at - 3 && !(w.from === 'lobby' && w.at < 45) && mark(c, 'growls/' + i)) growls(c, w.from);
    if (t < w.at) return;
    if (mark(c, 'night/' + i)) {
      // Nine thousand times. It holds for as long as he said.
      if (w.from === 'lobby' && w.at < 45 && open(c, 'NE')) { c.act(cue('front/locked')); return; }
      if (holds(c, w.from)) return;
      c.act(cue('door/' + ['lobby', 'northGate', 'weights'].indexOf(w.from)));
      forced(c, w.from);
      mark(c, 'night/in' + i);
    }
    if (since(c, 'night/in' + i) < CROSS || !mark(c, 'night/up' + i)) return;
    came(c, w.plan);
    // Each end has its own sound: in the south a chain, in the north a shield along the seats. The drum and the last ones are loud enough.
    if (w.side === 'south') c.act(cue('end/south'));
    if (w.side === 'north') c.act(cue('end/north'));
    c.act({ send: [...w.units, ...FRIENDS.slice(0, crew(c) - 1)], from: SIDES[w.side], group: 'night' + i, ...(w.plan && { plan: w.plan }) });
  });
}
/** Seconds left on the clock. */
export const left = (c: C) => Math.max(0, CLOCK - Math.max(0, since(c, 'night')));
/** Somebody leans on the buzzer. The first time they believe it, the second time less, the third time not. Held long enough it does not matter. */
export function buzzer(c: C) {
  const k = c.counters, now = c.work('buzzer');
  const holds = now > (k['buzzer/was'] ?? 0);
  k['buzzer/was'] = now;
  if (!holds) { if (since(c, 'buzzer/at') > 1) delete k['buzzer/at']; return; }
  if (k['buzzer/at'] === undefined) { k['buzzer/times'] = (k['buzzer/times'] ?? 0) + 1; const long = [0, 4, 2, 0][Math.min(3, k['buzzer/times'])]; if (long) halt(c, long); c.act(cue('buzzer/on')); }
  k['buzzer/at'] = c.tick;
}
/** Everybody of theirs who is in the hall, whoever sent him. */
const inside = (group: string | undefined, at: Vec3) => { const [x, y, z] = inHall(at); return !!group && !/^(host|home|hound)/.test(group) && Math.abs(x) < 34 && Math.abs(z) < 44 && y > -7 && y < 13; };
/** How long the student has to lean on it. She is lighter than the four of you, and angrier. */
export const LEANS = 12;
/**
 * Whoever keeps the middle of the court clear does not have to wait for the clock. As soon as nobody of theirs is near the
 * table, the student goes down to it and leans on the buzzer. When somebody comes close she runs back up, and what she has done counts.
 */
export function student(c: C) {
  const k = c.counters, her = c.person('student');
  if (!her || !open(c, 'SE') || since(c, 'night') < 42) return;
  if (c.tick % 10 === 0) {
    let near = 99, inside = 0;
    eachSoldier(c, (i, x, y, z) => { const p = inHall([x, y, z]), a = host(c).s.army; if (a.groups[a.group[i]] !== 'hound' && Math.abs(p[0]) < 29 && Math.abs(p[2]) < 36 && Math.abs(p[1]) < 9) { inside++; near = Math.min(near, flat([x, y, z], table), flat([x, y, z], her.position)); } });
    const down = !!k['student/down'], clear = down ? near > 6 : near > 13 && inside < 4;
    if (!clear) { delete k['clear/at']; if (down) { delete k['student/down']; c.act({ person: 'student', to: benches.student, pace: 'run' }); } }
    else if (since(c, 'clear/at') < 0) k['clear/at'] = c.tick;
    else if (since(c, 'clear/at') > 1 && !down) { k['student/down'] = 1; if (mark(c, 'student/first')) c.act(lines.cover); c.act({ person: 'student', to: table, pace: 'run' }); }
  }
  if (!k['student/down'] || flat(her.position, table) > 1.2) return;
  if (mark(c, 'student/leans')) { c.act(cue('student/leans')); halt(c, 2); }
  // In her own coat she does not shiver, and is done in nine seconds.
  k.leans = (k.leans ?? 0) + (k['father/gives'] === undefined ? 1 : LEANS / 9);
}
/** Begun here by a save: whoever was in the first acts is not in the hall any more. Only the dog, once he is with his master. */
export function empty(c: C) { const a = host(c).s.army; eachSoldier(c, (i) => { if (a.groups[a.group[i]] !== 'hound' || c.counters['hound/up'] === undefined) c.retire(a.view.id[i], true); }); }
/** Light in their eyes, for as long as the old breaker holds it. */
export function breaker(c: C) {
  const t = since(c, 'breaker/at');
  // Only with somebody there to blind: with the hall still empty both blind players wasted it, and did not know on whom.
  if (t < 0 && !c.used('breaker') && c.tick % 10 === 0) {
    let any = false;
    eachSoldier(c, (i, x, y, z) => { const a = host(c).s.army; any ||= a.hp[i] > 0 && inside(a.groups[a.group[i]], [x, y, z]); });
    if ((c.prop('breaker')?.active ?? false) !== any) c.act({ setProp: 'breaker', active: any });
  }
  if (c.used('breaker') && t < 0) { c.counters['breaker/at'] = c.tick; c.act(cue('breaker/on')); halt(c, 2.6); }
  else if (t > 5 && t < 5.1) c.act(cue('breaker/off'));
  else if (t > (open(c, 'NE') ? 14 : 26)) { delete c.counters['breaker/at']; c.counters['breaker/n'] = (c.counters['breaker/n'] ?? 0) + 1; host(c).s.used = host(c).s.used.filter((id: string) => id !== 'breaker'); }
}
/** The rows are pushed out again, into whoever stands there. */
export function rowsOut(c: C) {
  if (!c.used('motor') || !mark(c, 'rows/out')) return;
  c.act(cue('seats/out'));
  for (const piece of ['slideSouth', 'slideNorth', 'rowsSouth', 'rowsNorth']) c.act({ piece, do: 'then' });
}
/** Zero. They look at each other, and then they go home. */
export function zero(c: C) {
  if (!mark(c, 'zero')) return;
  c.act(cue('buzzer/zero'));
  c.act({ weaponsLowered: true, allowRaise: true });
  const groups = new Set<string>();
  eachSoldier(c, (i, x, y, z) => { const a = host(c).s.army, name = a.groups[a.group[i]]; if (inside(name, [x, y, z])) groups.add(name); });
  for (const group of groups) c.act({ group, pose: 'guard' });
  // Two columns out in front, on the terrace, to the left and the right of the way out of the hall. They face it. The terrace ends at z 92 and at z 64, four metres above the ground.
  for (const [k, x, z, yaw] of [[0, 655, 86, 0], [1, 653, 69.5, Math.PI]]) c.act({ spawn: { at: [x, -36.2, z], unit: 'levy', count: 34, group: 'home' + k, fixed: true, pose: 'guard', yaw } });
  c.act({ spawn: { at: [658, -36.2, 82.5], unit: 'bearer', group: 'home0', fixed: true, pose: 'guard', yaw: 0 } });
  c.act({ spawn: { at: [656, -36.2, 74.8], unit: 'sergeant', group: 'home1', fixed: true, pose: 'guard', yaw: Math.PI } });
}
export function home(c: C) {
  const t = since(c, 'zero');
  // Along the terrace to the street, and north on it. Straight north the terrace ends four metres above the ground.
  for (const [k, at, z] of [[1, 18, 76.5], [0, 26, 78.5]]) if (t > at && mark(c, 'home/' + k)) c.act({ herd: 'home' + k, way: [[662, -36.2, z], [676, -36.2, 76], [682, -36.5, 62], [682, -36.4, 20], [672, -36.6, -30]], press: true, pace: 1.4, width: 8 });
  // Those in the hall go when nobody looks.
  if (t > 4 && c.tick % 20 === 0) eachSoldier(c, (i, x, y, z) => { const a = host(c).s.army; if (inside(a.groups[a.group[i]], [x, y, z]) && unseen(c, x, y, z)) c.retire(a.view.id[i]); });
}
export { halted };
