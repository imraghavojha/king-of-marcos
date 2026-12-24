import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { CLOCK, T } from './board.ts';
import { areas, benches, court, inHall, table } from './places.ts';
import { eachSoldier, host, mark, since } from './host.ts';
import { crew, cue, halt, halted, open } from './people.ts';
import { lines } from './lines.ts';

// Three hundred men in a yard. They march away, come home for dinner, find the door shut, and then come in by all the others.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const YARD: Vec3 = areas.camp.center, WEST: Vec3 = [470, -38, 84];
const count = (c: C, group: string) => c.alive(group);

/**
 * A whole group moves as one. The runtime takes an order for a herd that names its pace for the order { pace } and does nothing
 * else, so the pace is set on the herd itself. `walk`: at a walk, shoulder to shoulder. Otherwise they run.
 */
function moves(c: C, group: string, way: Vec3[], pace: number, width: number, walk = false) {
  c.act({ herd: group, way, press: walk, width });
  const { s } = host(c), k = s.army.groups.indexOf(group), herd = s.herds.find((h) => h.group === k);
  if (herd) herd.pace = pace;
}
/** The camp behind the hall: ranks round their fires, with a man in twenty five who carries something. */
export const camp: Action[] = [
  ...[-3, -2, -1, 0, 1, 2, 3].map((k): Action => ({ spawn: { at: [YARD[0] - 6 - (Math.abs(k) % 2) * 5, YARD[1], YARD[2] + k * 9], unit: 'levy', count: 28, yaw: -Math.PI / 2, pose: k % 2 ? 'sit' : 'guard', group: 'host', fixed: true } })),
  ...[-2, 0, 2].flatMap((k): Action[] => [{ spawn: { at: [YARD[0] + 1.5, YARD[1], YARD[2] + k * 9 + 4], unit: 'bearer', yaw: -Math.PI / 2, pose: 'guard', group: 'host', fixed: true } }, { spawn: { at: [YARD[0] + 1.5, YARD[1], YARD[2] + k * 9 - 4], unit: 'sergeant', yaw: Math.PI / 2, pose: 'guard', group: 'host', fixed: true } }]),
];
/** A shot outside. The yard gets up and goes round the house, and whoever is quick finds the hall nearly empty. */
export function early(c: C) {
  if (c.noise < 60 || !c.players.some((p) => c.posture(p.id) === 'fire') || !mark(c, 'host/early')) return;
  c.act(cue('host/early'));
  c.act(lines.shot);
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
  moves(c, 'host', [[YARD[0] - 20, YARD[1], YARD[2]], WEST], 1.5, 22, true);
}
/** Whoever is out of sight in the west is on the road. */
export function gone(c: C) {
  if (c.tick % 15 || !count(c, 'host')) return;
  const all = since(c, 'host/leaves') > 70;
  eachSoldier(c, (i, x) => { const a = host(c).s.army; if (a.groups[a.group[i]] === 'host' && (all || x < 505)) c.retire(a.view.id[i]); });
}

// ---- They come back
/** The ram on the loading door. After a minute and a quarter it is through, and then they trickle in until somebody shuts the tunnel. */
export const HOLDS = 75;
export function ram(c: C) {
  if (c.id !== 'board' || c.big !== '') return;
  mark(c, 'ram');
  const t = since(c, 'ram');
  if (t > 5 && t < HOLDS && c.tick % 135 === 0) c.act(cue('dock/ram'));
  if (t > HOLDS && mark(c, 'dock/breaks')) c.act(cue('dock/breaks'));
  const waves: UnitId[][] = [['levy', 'sergeant', 'levy', 'manAtArms'], ['pavise', 'crossbowman', 'levy', 'levy'], ['penitent', 'penitent', 'penitent'], ['hookman', 'levy', 'levy', 'spearman']];
  // First a few who climb in at the back. Then the door.
  const n = t < 14 ? -1 : t < HOLDS ? Math.floor((t - 14) / 40) : 3 + Math.floor((t - HOLDS) / 16);
  if (n >= 0 && mark(c, 'ram/' + n)) c.act({ send: [...waves[n % 4], ...waves[(n + 1) % 4].slice(0, crew(c) - 1)], from: t < HOLDS ? (n % 2 ? 'northGate' : 'weights') : 'dock', group: 'ram' });
}
/** Four tons are coming down over their heads. Everybody who is on the court runs for the nearest door, and is not seen again. */
function scatter(c: C) {
  const a = host(c).s.army, groups = new Set<string>();
  eachSoldier(c, (i, x, y, z) => { const name = a.groups[a.group[i]], p = inHall([x, y, z]); if (name && !/^(host|flood)/.test(name) && Math.abs(p[0]) < 28 && Math.abs(p[2]) < 38) groups.add(name); });
  for (const group of groups) { c.act({ group, pose: 'flee' }); c.counters['scatter/' + group] = 1; }
}
function scattered(c: C) {
  const a = host(c).s.army;
  eachSoldier(c, (i, x, y, z) => { if (c.counters['scatter/' + a.groups[a.group[i]]] && (since(c, 'scatter') > 7 || !c.players.some((p) => flat(p.position, [x, y, z]) < 26))) c.retire(a.view.id[i]); });
}
/** While the board hangs over the court the door gives, and they fill it. */
export function flood(c: C) {
  const t = c.piece('board');
  if (t <= 0) return;
  if (mark(c, 'scatter')) scatter(c);
  if (t < T.snaps && c.tick % 15 === 0) scattered(c);
  if (t > T.snaps + 1 && mark(c, 'flood')) {
    c.act(cue('dock/breaks'));
    for (let k = 0; k < 5; k++) c.act({ spawn: { at: [areas.dock.center[0] - 3 - k * 4, YARD[1], areas.dock.center[2]], unit: 'levy', count: 16, group: 'flood' + k, fixed: true, pose: 'guard', yaw: -Math.PI / 2 } });
    c.act({ spawn: { at: 'concourse', unit: 'sergeant', group: 'flood0', fixed: true, pose: 'guard', yaw: -Math.PI / 2 } });
    c.act({ spawn: { at: 'concourse', unit: 'bearer', group: 'flood0', fixed: true, pose: 'guard', yaw: -Math.PI / 2 } });
  }
  const f = since(c, 'flood');
  for (let k = 0; k < 5; k++) if (f > 0.4 + k * 1.1 && f < 14 && mark(c, 'flood/' + k)) moves(c, 'flood' + k, [areas.dock.center, court(-20, 0, 0.4), court(-11, 0, 0.4), court([4, 7, 0, 9, 3][k], 0, [-4, 6, -9, 1, 11][k])], 4.6, 1.6);
  // The door is shut. Those in front of it run, those behind it stand in the yard and look at four tons of steel.
  if (t > T.hits && mark(c, 'flood/shut')) {
    for (let k = 0; k < 5; k++) c.act({ herd: 'flood' + k, way: null });
    eachSoldier(c, (i, x, y, z) => { const a = host(c).s.army, at = inHall([x, y, z]); if (a.groups[a.group[i]]?.startsWith('flood') && at[0] < -13.5) c.retire(a.view.id[i]); });
    for (let k = 0; k < 5; k++) c.act({ group: 'flood' + k, pose: 'flee' });
  }
  if (t > T.hits + 9 && c.tick % 30 === 0) eachSoldier(c, (i, x, y, z) => { const a = host(c).s.army; if (a.groups[a.group[i]]?.startsWith('flood') && (t > T.hits + 26 || !c.players.some((p) => flat(p.position, [x, y, z]) < 14))) c.retire(a.view.id[i]); });
}

// ---- In the dark
/** From where, and who. The doors take turns, and with more of them there are more doors at once. */
const nights: { at: number; from: 'lobby' | 'northGate' | 'weights'; units: UnitId[]; crew?: number }[] = [
  { at: 7, from: 'weights', units: ['levy', 'levy', 'sergeant'] },
  { at: 12, from: 'northGate', units: ['penitent', 'penitent'], crew: 2 },
  { at: 19, from: 'northGate', units: ['levy', 'levy', 'manAtArms'] },
  { at: 27, from: 'lobby', units: ['crossbowman', 'pavise', 'levy'], crew: 3 },
  { at: 33, from: 'lobby', units: ['sergeant', 'levy', 'levy', 'levy', 'levy'] },
  { at: 40, from: 'weights', units: ['climber', 'climber'], crew: 2 },
  { at: 47, from: 'weights', units: ['spearman', 'levy', 'levy'] },
  { at: 54, from: 'northGate', units: ['hookman', 'levy', 'levy', 'levy'], crew: 4 },
  { at: 60, from: 'lobby', units: ['bearer', 'levy', 'levy', 'manAtArms', 'levy'] },
  { at: 68, from: 'northGate', units: ['knight', 'levy'], crew: 2 },
];
export function night(c: C) {
  mark(c, 'night');
  const t = since(c, 'night');
  nights.forEach((w, i) => {
    if (t < w.at || (w.crew ?? 1) > crew(c) || !mark(c, 'night/' + i)) return;
    // Nine thousand times. It holds for as long as he said.
    if (w.from === 'lobby' && w.at < 45 && open(c, 'NE')) { c.act(cue('front/locked')); return; }
    c.act(cue('door/' + ['lobby', 'northGate', 'weights'].indexOf(w.from)));
    c.act({ send: w.units, from: w.from, group: 'night' });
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
const THEIRS = ['night', 'ram', 'west', 'south', 'dogs', 'front', 'early'];
/** How long the student has to lean on it. She is lighter than the four of you, and angrier. */
export const LEANS = 12;
/**
 * Whoever keeps the middle of the court clear does not have to wait for the clock. As soon as nobody of theirs is near the
 * table, the student goes down to it and leans on the buzzer. When somebody comes close she runs back up, and what she has done counts.
 */
export function student(c: C) {
  const k = c.counters, her = c.person('student');
  if (!her || !open(c, 'SE') || since(c, 'night') < 32) return;
  if (c.tick % 10 === 0) {
    let near = 99, inside = 0;
    eachSoldier(c, (_, x, y, z) => { const p = inHall([x, y, z]); if (Math.abs(p[0]) < 29 && Math.abs(p[2]) < 36 && Math.abs(p[1]) < 9) { inside++; near = Math.min(near, flat([x, y, z], table), flat([x, y, z], her.position)); } });
    const down = !!k['student/down'], clear = down ? near > 6 : near > 13 && inside < 4;
    if (!clear) { delete k['clear/at']; if (down) { delete k['student/down']; c.act({ person: 'student', to: benches.student, pace: 'run' }); } }
    else if (since(c, 'clear/at') < 0) k['clear/at'] = c.tick;
    else if (since(c, 'clear/at') > 1 && !down) { k['student/down'] = 1; if (mark(c, 'student/first')) c.act(lines.cover); c.act({ person: 'student', to: table, pace: 'run' }); }
  }
  if (!k['student/down'] || flat(her.position, table) > 1.2) return;
  if (mark(c, 'student/leans')) { c.act(cue('student/leans')); halt(c, 2); }
  k.leans = (k.leans ?? 0) + 1;
}
/** Begun here by a save: whoever was in the first acts is not in the hall any more. */
export function empty(c: C) { eachSoldier(c, (i) => c.retire(host(c).s.army.view.id[i])); }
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
  for (const group of THEIRS) c.act({ group, pose: 'guard' });
  // Two columns out in front. Past the star, past the crew, to the west.
  for (const k of [0, 1]) c.act({ spawn: { at: [652 + k * 9, -36.2, 108], unit: 'levy', count: 34, group: 'home' + k, fixed: true, pose: 'guard', yaw: 0 } });
  c.act({ spawn: { at: [656, -36.2, 104], unit: 'bearer', group: 'home0', fixed: true, pose: 'guard', yaw: 0 } });
  c.act({ spawn: { at: [660, -36.2, 104], unit: 'sergeant', group: 'home1', fixed: true, pose: 'guard', yaw: 0 } });
}
export function home(c: C) {
  const t = since(c, 'zero');
  if (t > 3) for (const k of [0, 1]) if (mark(c, 'home/' + k)) moves(c, 'home' + k, [[652 + k * 5, -36.2, 60], [650, -36.2, 20], [640, -36.2, -30]], 1.4, 3.4, true);
  // Those in the hall go when nobody looks.
  if (t > 4 && c.tick % 20 === 0) eachSoldier(c, (i, x, y, z) => { const a = host(c).s.army; if (THEIRS.includes(a.groups[a.group[i]]) && (t > 25 || !c.players.some((p) => p.health > 0 && flat(p.position, [x, y, z]) < 9 ))) c.retire(a.view.id[i]); });
}
export { halted };
