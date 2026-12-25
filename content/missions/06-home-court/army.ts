import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { CLOCK, T } from './board.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { scatter as sees, scattered as calmed } from '../../../src/sim/scatter.ts';
import { areas, benches, court, HALL, inHall, table } from './places.ts';
import { eachSoldier, host, mark, since } from './host.ts';
import { another, came, COMPANY, crew, cue, halt, halted, open, type Plan } from './people.ts';
import { lines } from './lines.ts';
import { growls, mute } from './life.ts';
import { barred, holds } from './ready.ts';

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
/** Whoever is out of sight in the west is on the road. */
export function gone(c: C) {
  if (c.tick % 15 || !count(c, 'host')) return;
  const all = since(c, 'host/leaves') > 70;
  eachSoldier(c, (i, x) => { const a = host(c).s.army; if (a.groups[a.group[i]] === 'host' && (all || x < 505)) c.retire(a.view.id[i]); });
}

// ---- They come back
/** The ram on the loading door. After a minute and fifty seconds it is through, and then they trickle in until somebody shuts the tunnel. */
export const HOLDS = 110;
/** The pose of somebody who is on his way in, see `send`. */
const MARCH = 8;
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
/** Four tons are coming down over their heads. Everybody who is on the court runs for the nearest door, and is not seen again. Twice: when it starts, and when it hits. */
export function scatter(c: C) {
  const a = host(c).s.army, groups = new Set<string>();
  eachSoldier(c, (i, x, y, z) => { const name = a.groups[a.group[i]], p = inHall([x, y, z]); if (name && !/^(host|flood|hound|pushers)/.test(name) && Math.abs(p[0]) < 28 && Math.abs(p[2]) < 44) groups.add(name); });
  for (const group of groups) { c.act({ group, pose: 'flee' }); c.counters['scatter/' + group] = c.tick; }
}
export function scattered(c: C) {
  const a = host(c).s.army;
  eachSoldier(c, (i, x, y, z) => { const ago = since(c, 'scatter/' + a.groups[a.group[i]]); if (ago >= 0 && ago < 12 && (ago > 7 || !c.players.some((p) => flat(p.position, [x, y, z]) < 26))) c.retire(a.view.id[i]); });
}
/** How many come in, group by group, and where each group is on its way to when it looks up. In hall metres, round the middle of the court and never inside a pen. */
const FLOOD: { count: number; from: number; to: [x: number, z: number]; pace: number }[] = [
  { count: 14, from: -14.2, to: [2.6, 0.6], pace: 5 }, { count: 14, from: -16.6, to: [-0.6, 4.6], pace: 4.9 }, { count: 15, from: -19, to: [-1.4, -4.6], pace: 4.8 },
  { count: 15, from: -21.6, to: [-4.6, 1.8], pace: 4.6 }, { count: 14, from: -24.4, to: [5.4, -3.2], pace: 5 }, { count: 10, from: -27, to: [-7.4, -0.6], pace: 3.6 },
];
/** The cable has snapped, and they stop and stare at it. They run when it lets go. Before that nobody would be left for it to fall on. */
const RUN = T.drops - 0.1;
/** The last ones. They are not part of the crowd that sees it coming. */
export const LATE = 'pushers';
/** The board hangs over the court until here, in seconds of the piece. After that nobody has a reason to run any more. */
const CALM = 36;
/**
 * They have broken in at the dock and come through the tunnel at a run, with torches, and fill the court. When the cable snaps over their
 * heads they stop and look up, see the step `snaps` in fall.ts. As it falls they belong to src/sim/scatter.ts: they run, fall over one another, and drag their friends away.
 */
export function flood(c: C) {
  const t = c.piece('board'), g = host(c), { course } = g.world;
  if (t <= 0) return;
  // Whoever was in the hall before is not in the way of all that, and is gone once there is something else to look at.
  if (t > T.snaps && mark(c, 'scatter')) scatter(c);
  if (c.tick % 15 === 0) scattered(c);
  // Already in the tunnel, under the stand, where nobody can see them from the bridge.
  if (t > 0.3 && mark(c, 'flood')) {
    c.act(cue('dock/breaks'));
    FLOOD.forEach(({ count, from }, k) => c.act({ spawn: { at: court(from, 0, 0.4), unit: k === 3 ? 'spearman' : 'levy', count, group: 'flood' + k, fixed: true, pose: 'guard', yaw: HALL - Math.PI / 2 } }));
    for (const unit of ['sergeant', 'bearer'] as const) c.act({ spawn: { at: court(-15.4, 0, unit === 'bearer' ? 0.9 : -0.1), unit, group: 'flood0', fixed: true, pose: 'guard', yaw: HALL - Math.PI / 2 } });
  }
  const f = since(c, 'flood');
  FLOOD.forEach(({ from, to, pace }, k) => {
    if (f > 1.6 + k * 0.45 && t < T.snaps && mark(c, 'flood/' + k)) c.act({ herd: 'flood' + k, way: [court(from, 0, 0.4), court(-11, 0, 0.4), court(to[0] * 0.5 - 4, 0, to[1] * 0.5 + 0.2), court(to[0], 0, to[1])], pace, width: 1.8 });
    // Out of the tunnel they spread.
    if (f > 4.4 + k * 0.6 && t < T.snaps && mark(c, 'flood/wide' + k)) c.act({ herd: 'flood' + k, way: [court(to[0], 0, to[1])], pace: 2.6, width: 5 });
  });
  // Whoever has got deep into the tunnel is away. Otherwise they stand there and nobody comes in or out any more.
  if (t > RUN + 2 && t < T.hits && c.tick % 10 === 0) eachSoldier(c, (i, x, y, z) => { const name = g.s.army.groups[g.s.army.group[i]] ?? '', at = inHall([x, y, z]); if (name.startsWith('flood') && at[0] < -17 && at[1] < 1) c.retire(g.s.army.view.id[i]); });
  // Those outside have heard nothing of it and still push in, just as it comes their way.
  if (t > T.runs - 6 && mark(c, 'flood/late')) c.act({ spawn: { at: court(-29, 0, 0.4), unit: 'levy', count: 14, group: LATE, fixed: true, pose: 'guard', yaw: HALL - Math.PI / 2 } });
  if (t > T.runs - 3.2 && mark(c, 'flood/in')) c.act({ herd: LATE, way: [court(-29, 0, 0.4), court(-14, 0, 0.4), court(-9, 0, 0.4), court(-4, 0, 0.4)], pace: 5, width: 2.2 });
  const board = course!.piece('board');
  if (t > T.snaps + 1.2 && mark(c, 'flood/stands')) for (let k = 0; k < FLOOD.length; k++) { c.act({ herd: 'flood' + k, way: null }); c.act({ group: 'flood' + k, pose: 'spectate' }); }
  if (t >= RUN && t < CALM) sees(c, 'board', {
    men: 'flood', reach: 15,
    danger: (ahead) => ({ at: toWorld(course!.pose(board, g.s.time + Math.round(ahead * 30)), [0, -1.95, 0]), half: [2.5, 2.75], yaw: HALL }),
    ways: { north: [court(0, 0, -15), court(0, 0, -31)], south: [court(0, 0, 15), court(0, 0, 31)], east: [court(12, 0, 0.4), court(24, 0, 0.4)], ...(t < T.runs && { tunnel: [court(-12, 0, 0.4), court(-24, 0, 0.4)] }) },
  });
  // The tunnel is shut. Whoever is still behind the board stays outside, and those in the hall leave when nobody looks.
  if (t > T.hits + 1 && mark(c, 'flood/shut')) eachSoldier(c, (i, x, y, z) => { const a = g.s.army, at = inHall([x, y, z]); if (/^(flood|pushers)/.test(a.groups[a.group[i]] ?? '') && at[0] < -14.5 && at[1] < 1) c.retire(a.view.id[i]); });
  if (t > CALM && mark(c, 'flood/calm')) { calmed(c, 'board'); for (const group of [...FLOOD.map((_, k) => 'flood' + k), LATE]) { c.act({ herd: group, way: null }); c.act({ group, pose: 'flee' }); } if (c.id === 'board') scatter(c); }
  if (t > CALM && c.tick % 30 === 0) eachSoldier(c, (i, x, y, z) => { const a = g.s.army; if (/^(flood|pushers)/.test(a.groups[a.group[i]] ?? '') && (t > T.hits + 26 || !c.players.some((p) => flat(p.position, [x, y, z]) < 14))) c.retire(a.view.id[i]); });
}

// ---- In the dark
/** The two ends of the west stand, and the foot of the south stand, straight across the court. From here it is a few steps up the rows to whoever sits there. */
const SIDES = { south: areas.endSouth.center, north: areas.endNorth.center, across: court(-1, 0, 23) } as const;
/** So long after its door one hears nothing. Then they are there: nobody sees them cross the hall, and nobody stops half way to be shot at. */
const CROSS = 6;
/** Whoever finds his door barred goes round the house to the other one, and comes up at the other end. So long it takes him. A bar buys time and
 * brings two groups at once, one at each end. It does not send anybody home. */
const ROUND = 8, OTHER = { weights: 'northGate', northGate: 'weights', lobby: 'lobby' } as const, END = { south: 'north', north: 'south', across: 'across' } as const;
/** Which door one hears, who, and on which side they come up. First the drum, which everybody looks at, and while it stands there the two ends at once: one
 * after the other they were shot one after the other. From below a bolt reaches the rows long before a blade does, so each end brings a bow. The north has further to go, so it sets off a little earlier. Then one more, and the last ten seconds; every friend brings more. */
const nights: { at: number; from: 'lobby' | 'northGate' | 'weights'; side: keyof typeof SIDES; units: UnitId[]; plan?: Plan; crew?: number }[] = [
  // These do not hide. A drum on the far side of the court, slowly nearer, and one hears it under everything else.
  { at: 6, from: 'weights', side: 'across', units: COMPANY.drum, plan: 'drum' },
  { at: 14, from: 'northGate', side: 'north', units: ['crossbowman', 'manAtArms', 'levy'] },
  { at: 18, from: 'weights', side: 'south', units: ['crossbowman', 'levy', 'sergeant'] },
  // They try the front once, and find it locked: by now the janitor from the north-east pen is always free. The rest take the other doors.
  { at: 26, from: 'lobby', side: 'across', units: ['levy', 'levy'] },
  { at: 28, from: 'northGate', side: 'north', units: ['levy', 'levy'], crew: 2 },
  { at: 31, from: 'weights', side: 'south', units: ['crossbowman', 'levy', 'levy'], crew: 3 },
  { at: 37, from: 'northGate', side: 'north', units: ['crossbowman', 'spearman', 'manAtArms'] },
  { at: 41, from: 'weights', side: 'south', units: ['hookman', 'levy', 'levy'] },
  { at: 52, from: 'northGate', side: 'north', units: ['climber', 'climber'], crew: 2 },
  // They need nearly ten seconds over the court, so they are on the rows when the clock has ten left.
  { at: 56, from: 'lobby', side: 'across', units: ['bearer', 'crossbowman', 'manAtArms', 'levy', 'levy'] },
  { at: 67, from: 'northGate', side: 'north', units: ['knight', 'levy'], crew: 3 },
];
/** Seconds before zero. */
const LAST = 2;
/** With one friend one more in each group, with more friends two. With three more the last groups found no room in the hall any more. */
const FRIENDS: UnitId[] = ['crossbowman', 'manAtArms'];
export function night(c: C) {
  mark(c, 'night');
  const t = since(c, 'night'), a = host(c).s.army;
  // They can read the clock as well: nobody draws a bow any more when the bolt would arrive after zero.
  if (left(c) < LAST) eachSoldier(c, (i) => { if (a.groups[a.group[i]]?.startsWith('night')) a.delay[i] = Math.max(a.delay[i], 30 * LAST); });
  nights.forEach((w, i) => {
    if ((w.crew ?? 1) > crew(c)) return;
    if (t > w.at - 3 && !(w.from === 'lobby' && w.at < 45) && mark(c, 'growls/' + i)) growls(c, w.from);
    if (t < w.at) return;
    const k = c.counters, turns = k['night/turns' + i] ?? 0, from = turns % 2 ? OTHER[w.from] : w.from, side = turns % 2 ? END[w.side] : w.side;
    if (mark(c, 'night/' + i) || (k['night/in' + i] === undefined && since(c, 'night/round' + i) >= ROUND)) {
      // Nine thousand times. It holds for as long as he said.
      if (w.from === 'lobby' && w.at < 45 && open(c, 'NE')) { c.act(cue('front/locked')); return; }
      if (holds(c, from)) { k['night/turns' + i] = turns + 1; k['night/round' + i] = c.tick; return; }
      c.act(cue('door/' + ['lobby', 'northGate', 'weights'].indexOf(from)));
      mark(c, 'night/in' + i);
    }
    if (since(c, 'night/in' + i) < CROSS || !mark(c, 'night/up' + i)) return;
    came(c, w.plan);
    // Each end has its own sound: in the south a chain, in the north a shield along the seats. The drum and the last ones are loud enough.
    if (side === 'south') c.act(cue('end/south'));
    if (side === 'north') c.act(cue('end/north'));
    c.act({ send: [...w.units, ...FRIENDS.slice(0, crew(c) - 1)], from: SIDES[side], group: 'night' + i, ...(w.plan && { plan: w.plan }) });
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
export function empty(c: C) { const a = host(c).s.army; eachSoldier(c, (i) => { if (a.groups[a.group[i]] !== 'hound' || c.counters['hound/up'] === undefined) c.retire(a.view.id[i]); }); }
/** Light in their eyes, for as long as the old breaker holds it. */
export function breaker(c: C) {
  const t = since(c, 'breaker/at');
  if (c.used('breaker') && t < 0) { c.counters['breaker/at'] = c.tick; c.act(cue('breaker/on')); halt(c, 2.6); }
  else if (t > 5 && t < 5.1) c.act(cue('breaker/off'));
  else if (t > (open(c, 'NE') ? 14 : 26)) { delete c.counters['breaker/at']; c.counters['breaker/n'] = (c.counters['breaker/n'] ?? 0) + 1; host(c).s.used = host(c).s.used.filter((id: string) => id !== 'breaker'); c.act({ setProp: 'breaker', active: true }); }
}
/** The rows are pushed out again, into whoever stands there. */
export function rowsOut(c: C) {
  if (!c.used('motor') || !mark(c, 'rows/out')) return;
  c.act(cue('seats/out'));
  c.act({ piece: 'rowsSouth', do: 'then' });
  c.act({ piece: 'rowsNorth', do: 'then' });
}
/** Zero. They look at each other, and then they go home. */
export function zero(c: C) {
  if (!mark(c, 'zero')) return;
  c.act(cue('buzzer/zero'));
  c.act({ weaponsLowered: true, allowRaise: true });
  const groups = new Set<string>();
  eachSoldier(c, (i, x, y, z) => { const a = host(c).s.army, name = a.groups[a.group[i]]; if (inside(name, [x, y, z])) groups.add(name); });
  for (const group of groups) c.act({ group, pose: 'guard' });
  // Two columns out in front. Past the star, past the crew, to the west.
  for (const k of [0, 1]) c.act({ spawn: { at: [655 + k * 9, -36.2, 108], unit: 'levy', count: 34, group: 'home' + k, fixed: true, pose: 'guard', yaw: 0 } });
  c.act({ spawn: { at: [658, -36.2, 104], unit: 'bearer', group: 'home0', fixed: true, pose: 'guard', yaw: 0 } });
  c.act({ spawn: { at: [660, -36.2, 104], unit: 'sergeant', group: 'home1', fixed: true, pose: 'guard', yaw: 0 } });
}
export function home(c: C) {
  const t = since(c, 'zero');
  if (t > 3) for (const k of [0, 1]) if (mark(c, 'home/' + k)) c.act({ herd: 'home' + k, way: [[655 + k * 5, -36.2, 60], [652, -36.2, 20], [642, -36.2, -30]], press: true, pace: 1.4, width: 3.4 });
  // Those in the hall go when nobody looks.
  if (t > 4 && c.tick % 20 === 0) eachSoldier(c, (i, x, y, z) => { const a = host(c).s.army; if (inside(a.groups[a.group[i]], [x, y, z]) && (t > 25 || !c.players.some((p) => p.health > 0 && flat(p.position, [x, y, z]) < 9 ))) c.retire(a.view.id[i]); });
}
export { halted };
