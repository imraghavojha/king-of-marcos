import { ANIMS } from '../../../src/shared/constants.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { eachSoldier, host, mark, since, user } from './host.ts';
import { calm, cue, does, flat, move, nearest, on, pressed, rest, squad, up, type C } from './small.ts';
import { march, scattered, unseen } from './army.ts';
import { BARS, BEAT, HORN } from './life.ts';
import { GATE } from './lead.ts';
import { areas, court } from './places.ts';
import { lines } from './lines.ts';

// The way in. Two hundred men in a yard march off every afternoon when a horn goes, and the horn hangs on a post while the one who blows
// it warms his hands. So one of us blows it. The yard goes, as planned. Those in the hall take it for a call, and they come to where it
// was blown. Where that is, the crew has decided a moment ago without knowing it.
export const has = (c: C, n = 0) => since(c, HORNS[n].have) >= 0;
/** The end of the lane. The wall stops there, and they sit below it, all of them. And the corner of the house in the north. */
export const OVERLOOK: Vec3 = [568.6, -36.1, 111], CORNER: Vec3 = [571, -36.1, 46];
/** The second one hangs with the guard in the north. Alone one does without it. */
export const POST2: Vec3 = [607.4, -35.2, 39.4];
const HORNS: { prop: string; blow: string; have: string; at: Vec3; spot: Vec3 }[] = [
  { prop: 'horn', blow: 'blow', have: 'horn/have', at: HORN, spot: OVERLOOK },
  { prop: 'horn2', blow: 'blow2', have: 'horn/have2', at: POST2, spot: CORNER },
];
/** With more than one of us the yard waits for the other one to answer: one from the lane, one from the north, as every day. */
export const needs = (c: C) => (c.players.length > 1 ? 2 : 1);
const sounded = (c: C, n: number) => since(c, 'horn/sounded' + n) >= 0;
const open = (c: C) => HORNS.map((_, n) => n).slice(0, needs(c)).filter((n) => !sounded(c, n));
/** Anywhere outside. Between the houses it used to do nothing, and whoever had the horn in his hand stood there with it and could not blow it. */
const heard = (p: Vec3) => flat(p, areas.court.center) > 26;
/** Seconds after which the second one is blown by itself: nobody waits for ever for a friend who does something else. */
const ANSWERS = 25;
/** Seconds since the yard has its call, or -1. */
export const blown = (c: C) => since(c, 'horn/blown');
/** Where it was blown last. */
const called = (c: C): Vec3 => { const k = c.counters; return [k['horn/x'] ?? HORN[0], k['horn/y'] ?? -36.1, k['horn/z'] ?? HORN[2]]; };
/** The four doors of the hall, and where somebody stands who has just come out of each. The front is glass, so nobody goes in there who has a choice. */
const DOORS: { id: string; at: Vec3; out: Vec3; from: number }[] = [
  { id: 'south', at: GATE, out: [600.4, -36.05, 98.4], from: 0 },
  { id: 'dock', at: areas.dock.center, out: [574, -36.1, 81.6], from: 12 },
  { id: 'north', at: areas.northGate.center, out: [599.8, -36.1, 46], from: 12 },
  { id: 'front', at: areas.front.center, out: [631.5, -36.1, 78.9], from: 40 },
];
/** Round the front, out on the grass, where the men at the glass doors do not look. */
const LAWN: Vec3 = [648, -36.2, 62];
/** Where to go. First off their posts with them, then to where they are heard. Whoever wants to shares it out and does not need the arrow. */
export function wayHorn(c: C): Vec3 {
  const all = up(c), d = (at: Vec3) => Math.min(...all.map((p) => flat(p.position, at)));
  if (!all.length || !has(c)) return HORN;
  if (needs(c) > 1 && !has(c, 1)) {
    if (d(LAWN) < 8 || all.some((p) => p.position[2] < 58)) mark(c, 'horn/lawn');
    return since(c, 'horn/lawn') >= 0 ? POST2 : LAWN;
  }
  const n = open(c)[0] ?? 0, near = (p: Vec3) => HORNS.some((h) => flat(h.spot, p) < 14), blow = open(c).map((i) => c.prop(HORNS[i].blow)).find((p) => p?.active && near(p.position));
  if (blow) return blow.position;
  // Together they go to the nearer end of the house.
  const by = c.players.find((p) => p.id === c.counters['horn/by' + n] && p.health > 0) ?? all[0];
  return HORNS.map((h) => h.spot).sort((p, q) => flat(by.position, p) - flat(by.position, q))[0];
}
/** Into the hall: the nearest door they are not just coming out of. Whoever has once stood in it goes on, and the arrow with him. */
export function wayIn(c: C): Vec3 {
  const k = c.counters, all = up(c), d = (at: Vec3) => Math.min(...all.map((p) => flat(p.position, at)));
  if (!all.length) return GATE;
  const cost = (i: number) => d(DOORS[i].at) + (i === 3 && blown(c) > 7 ? 0 : DOORS[i].from) + (k['horn/door'] === i ? 60 : 0), best = DOORS.map((_, i) => i).sort((a, b) => cost(a) - cost(b))[0];
  // Two doors as far away as each other must not pull at him by turns.
  if (k['in/door'] === undefined || cost(best) < cost(k['in/door']) - 14) { k['in/door'] = best; delete k['in/on']; }
  if (d(DOORS[k['in/door']].at) < 6) k['in/on'] = 1;
  return k['in/on'] ? areas.court.center : DOORS[k['in/door']].at;
}
/** Off the post, and then wherever whoever has it goes. Nobody hears four years of marching band in the first two notes. */
export function blow(c: C) {
  const k = c.counters, { objective } = host(c).s;
  // "Blow their horn" with the horn already in his hand, and a mark 75 m away, told nobody what was left to do.
  if (objective?.id === 'yard' && has(c)) objective.goal = needs(c) > 1 && !has(c, 1) ? 'Take the second horn' : 'Blow the horn there';
  if (blown(c) < 0 && since(c, 'horn/waits') > ANSWERS) { cue(c, 'horn/call'); mark(c, 'horn/blown'); }
  // Hers hangs there all the time. It is the men beside it.
  const hers = user(c, 'horn2'); if (pressed(c, 'horn2') && mark(c, 'horn/have2')) { cue(c, 'horn/have2'); if (hers) k['horn/by1'] = hers.id; }
  on(c, 'horn2', needs(c) > 1 && !has(c, 1) && blown(c) < 0);
  HORNS.forEach((h, n) => {
    if (!has(c, n) || sounded(c, n) || blown(c) >= 0) return on(c, h.blow, false);
    k['horn/by' + n] ??= nearest(c, h.at)?.id ?? 0;
    const by = c.players.find((p) => p.id === k['horn/by' + n] && p.health > 0) ?? up(c)[0];
    if (by && k['horn/on' + n] !== by.id) { k['horn/on' + n] = by.id; cue(c, `horn/on/${n * 10 + by.id}`); }
    if (by && c.tick % 3 === 0) move(c, h.blow, [by.position[0], by.position[1] + 1.1, by.position[2]]);
    on(c, h.blow, !!by && heard(by.position) && !c.used(h.blow));
    // Whoever carries it is down. It lies there, and anybody picks it up.
    if (!by) return;
    if (c.work(h.blow) > 0.12 && mark(c, 'blow/toot')) cue(c, 'horn/toot');
    if (c.work(h.blow) > 0.45 && mark(c, 'blow/laugh')) cue(c, 'horn/answer');
    if (!c.used(h.blow)) return;
    [k['horn/x'], k['horn/y'], k['horn/z']] = by.position;
    mark(c, 'horn/sounded' + n);
    cue(c, 'horn/call');
    if (!open(c).length) mark(c, 'horn/blown');
    else { cue(c, 'horn/waits'); mark(c, 'horn/waits'); }
  });
}
/** Two hundred men do not get up because of one shot, and not on the march. Whoever is hit does. */
export function ranks(c: C) {
  const a = host(c).s.army, v = a.view, n = a.groups.indexOf('host');
  if (n < 1 || c.tick % 5) return;
  for (let i = 0; i < v.count; i++) if (a.group[i] === n && a.hp[i] >= a.max[i] && !v.pose[i]) v.pose[i] = 3;
}
/** On foot from place to place, by a way that is there. They have eyes on it: this is a round like any other. */
function walks(c: C, id: string, way: Vec3[], calm = false) {
  const { land, s } = host(c), n = s.army.groups.indexOf(id), stops = way.map((p) => land.near(p, 6)).filter((i) => i >= 0);
  if (n < 1 || !stops.length) return;
  // Whoever is called out of a door comes by himself and is a squad of his own. All of them go, one behind the other: only the first did, and the others stood in the gateway
  // for the rest of the evening, where nobody got past them.
  let late = 0;
  for (const q of s.acts.squads) if (s.army.group[q.first] === n && !q.awake) Object.assign(q, { going: 'walk', stops: [...stops], stop: 0, way: [], done: 0, pause: c.tick + 20 * late++, calm });
}
const SHIFT: UnitId[] = ['sergeant', 'levy', 'spearman', 'levy', 'crossbowman', 'levy', 'manAtArms', 'levy'];
/** Somebody has one of them in front of him, in the open, or so near (`close`) that he hears them behind his back. */
export function inView(c: C, groups: string[], far: number, close: number) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && groups.includes(a.groups[a.group[i]] ?? '') && up(c).some((p) => {
    const x = v.x[i] - p.position[0], z = v.z[i] - p.position[2], d = Math.hypot(x, z);
    return d < close || d < far && -x * Math.sin(p.yaw) - z * Math.cos(p.yaw) > d * 0.6 && !g.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.4, v.z[i]);
  })) return true;
  return false;
}
/** What comes of it. */
export function answered(c: C) {
  const t = blown(c);
  if (t < 0) return;
  if (t > 1.3) march(c);
  // Whoever has been fighting us drops it, too: it is not for them to ask why they are called.
  if (t > 1.1 && mark(c, 'horn/calls')) for (const group of ['host', 'early', 'rounds', 'north']) if (c.alive(group)) { if (group === 'host') { rest(c, group); c.act({ group, pose: 'guard' }); } else { c.act({ group, pose: 'flee' }); mark(c, 'scatter/' + group); } }
  if (c.tick % 15 === 0 && t < 60) scattered(c);
  // Said over an empty hall both were only words. Whoever neither sees nor hears them is told nothing.
  if (t > 4 && t < 40 && c.tick % 6 === 0 && inView(c, ['host', 'early', 'rounds', 'north'], 110, 80) && mark(c, 'say/march')) c.act(lines.march);
  const at = called(c), k = c.counters;
  if (t > 3 && t < STAY && k.shift === undefined && (t < 3.1 || c.tick % 6 === 0)) comes(c);
  if (t > 3.2 && k.shift !== undefined && mark(c, 'shift/goes')) {
    const round: Vec3[] = [at, [at[0] + 5, at[1], at[2] - 3], [at[0] + 2, at[1], at[2] + 4]];
    for (const g of SHIFTS) walks(c, g, round);
    // Whoever stands at the front stands there because of the two hundred. They go and ask the one whose horn it is.
    walks(c, 'porch', [[HORN[0] - 3, -36.1, HORN[2] - 3], [HORN[0] - 5, -36.1, HORN[2] + 2]]);
    if (out(c)) walks(c, 'jailer', [[HORN[0] - 4, -36.1, HORN[2] - 1], [HORN[0] - 9, -36.1, HORN[2] + 1]], true);
  }
  if (t > 7.4 && t < STAY && c.tick % 6 === 3 && inView(c, SHIFTS, 45, 30) && mark(c, 'say/here')) c.act(lines.shot);
  if (c.id === 'doors' && t > 12 && !c.near('court', 24) && mark(c, 'say/other')) c.act([lines.back, lines.bread, lines.north, lines.front][k['in/door'] ?? 3]);
  // They have found nobody, and the soup gets cold.
  if (t > STAY && mark(c, 'shift/back')) { if (out(c)) walks(c, 'jailer', [DOORS[k['horn/door'] ?? 0].at, ...BEAT], true); for (const g of SHIFTS) walks(c, g, [at, DOORS[k['horn/door'] ?? 0].at, court(-3, 0, 3), court(2, 0, 8), court(-4, 0, -8)]); }
  if (c.tick % 15 === 0 && !['yard', 'doors', 'keys', 'pens'].includes(c.id)) for (const g of [...SHIFTS, 'porch']) away(c, g);
}
/** How long they stand about where it was blown, and look at each other. */
const STAY = 40, SHIFTS = ['shift0', 'shift1'];
/** Out of the south gate and round the corner. */
const LANE: Vec3 = [606, -36.1, 106];
/** Out of the very door the crew was going for. */
function comes(c: C) {
  const k = c.counters, units = SHIFT.slice(0, [4, 5, 6, 8][Math.min(4, c.players.length) - 1]);
  const place = ({ out: p, id }: typeof DOORS[number], n: number): Vec3 =>
    [p[0] + (n % 2) * 0.9 - 0.45, p[1], p[2] + (id === 'south' ? -1 : 1) * (n >> 1) * 1.1];
  // The last pair can be three metres nearer than the door. If every
  // exit is watched, keep the men at their table and try again.
  const i = [k['in/door'] ?? 0, 0, 1, 2, 3].find(d => units.every((_, n) => unseen(c, ...place(DOORS[d], n))));
  if (i === undefined) return;
  mark(c, 'shift');
  const { out: doorstep, id } = DOORS[i];
  k['horn/door'] = i;
  // They are the ones who sat at the table. Whoever is in the hall already sees them sit there still.
  const inside = up(c).some((p) => flat(p.position, areas.court.center) < 24), a = host(c).s.army;
  let left = 4;
  if (!inside) eachSoldier(c, (n) => { if (left && a.groups[a.group[n]] === 'mess' && c.alive('mess') > 4 && unseen(c, a.view.x[n], a.view.y[n], a.view.z[n])) { left--; c.retire(a.view.id[n]); } });
  units.forEach((unit, n) => c.act({ spawn: { at: place(DOORS[i], n), unit, group: SHIFTS[n >> 2], pose: 'guard', wakes: 'seen', yaw: 0, fixed: true } }));
  // And he with the shoes is sent across to ask whose horn that was. He has the keys of the whole house on his belt, and he takes them along.
  const man = calm(c, 'jailer');
  if (man && !inside && since(c, 'keys/have') < 0 && unseen(c, ...man.at)) {
    const v = a.view, from = unseen(c, ...LANE) ? LANE : doorstep;
    [v.x[man.i], v.y[man.i], v.z[man.i]] = from;
    delete k['laces/at'];
    mark(c, 'shoe/out');
  }
  cue(c, 'shift/' + id);
}
/** He is somewhere out there, and what is on his belt as well. */
export const out = (c: C) => since(c, 'shoe/out') >= 0 && !!calm(c, 'jailer') && since(c, 'shoe/home') < 0;
/** His lace, without anybody to help him. Every sixteen seconds, and for ten. */
const OPENS = 16, KNEELS = 10;
export function shoe(c: C) {
  const k = c.counters, man = calm(c, 'jailer');
  if (!out(c) || !man) return;
  if (since(c, 'shift/back') > 0 && flat(man.at, BARS) < 14) { mark(c, 'shoe/home'); return; }
  const t = since(c, 'shoe/out') - 7, at = t % (OPENS + KNEELS);
  if (t < 0 || at < OPENS) { if (k['shoe/at'] !== undefined) { delete k['shoe/at']; does(c, 'jailer', 'patrol'); } return; }
  if (mark(c, 'shoe/at')) cue(c, 'shoe/kneels');
  man.q.pause = Math.max(man.q.pause, c.tick + 5);
  host(c).s.army.view.anim[man.i] = KNEEL;
}
const KNEEL = ANIMS.indexOf('kneel');
function away(c: C, id: string) {
  const q = squad(c, id), { army } = host(c).s, v = army.view;
  if (!q || q.awake) return;
  for (let i = q.first; i < q.first + q.count; i++) if (army.hp[i] > 0 && unseen(c, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i]);
}
/** Whoever walks straight past the post and in gets the hall as it is, all of it. At four somebody else blows it. */
export function atFour(c: C) {
  if (blown(c) >= 0 || c.elapsed < 9 || !['keys', 'pens'].includes(c.id) || since(c, 'host/leaves') >= 0) return;
  cue(c, 'horn/call');
  march(c);
  if (since(c, 'host/early') < 0 && mark(c, 'say/march')) c.act(lines.march);
}
