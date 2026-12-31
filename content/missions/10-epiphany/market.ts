import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { inside } from '../../../src/sim/region.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cast, doing, engage, hurt, leave, one, play, rise, seek, tell, towards, type Step } from './cast.ts';
import { lines, type Said } from './lines.ts';
import { ANSWER, areas, DOCK, JUDGE, VIEW } from './places.ts';
import { flat, say, slots, stopped } from './trial.ts';

// The market in the snow. Hood up, weapons under the coat. One learns by standing next to people who are talking, and one
// passes for one of them by doing what they do: when a name is read, everybody goes down on his knees. A sergeant walks
// about and looks under hoods. All memory is in the saved counters.
type C = MissionContext;
const by = ([x, y, z]: Vec3, dx: number, dz: number): Vec3 => [x + dx, y, z + dz];

/** Two people, what they say, and what one knows afterwards. Each of the first three gives away one place for the first shot. */
export interface Talk { id: string; at: [Vec3, Vec3]; /** Where one stands to hear it, and looks cold. */ near: Vec3; to: Vec3; says: Said[] }
export const TALKS: Talk[] = [
  { id: 'rows', at: [[-208.6, -24.7, 685.4], [-207.2, -24.7, 684.6]], near: [-211, -24.7, 687.3], to: DOCK, says: lines.rows },
  { id: 'rope', at: [[-210.4, -25.3, 705.6], [-209, -25.3, 705]], near: [-212.4, -25.4, 708], to: DOCK, says: lines.oneRope },
  { id: 'chair', at: [[-206.2, -25.9, 716.4], [-207.5, -25.9, 717.2]], near: [-209.4, -25.9, 714.3], to: [-184, -25, 706], says: lines.behind },
  { id: 'book', at: [[-204.8, -26.4, 729], [-203.6, -26.4, 728.2]], near: [-206, -26.4, 732], to: JUDGE, says: lines.book },
];
/** So close that it is no longer a conversation of two. */
const NOSE = 1.15;
/** Ticks from one line to the next, and seconds for all of it. */
const BEAT = 72, LONG = 9.6;
export const middleOf = ({ at: [a, b] }: Talk): Vec3 => [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2];
export const heard = (c: C, id: string) => c.counters['heard/' + id] !== undefined;
const known = (c: C) => TALKS.filter((t) => heard(c, t.id)).length;
/** Whoever has stood by one of them to the end knows what he has to know. */
export const listened = (c: C) => known(c) >= 1;
/** It has not begun for anybody but her. */
export const early = (c: C) => c.id === 'market';
/** The pair worth standing next to: those two who talk about the one rope, because from the roof one sees it. Whoever stops by another one hears that one. */
export function next(c: C): Vec3 {
  const near = TALKS.find((t) => !heard(c, t.id) && c.near(t.near, 3.5));
  return (near ?? TALKS.find((t) => t.id === 'rope')!).near;
}
/** The way up, and only then the place itself: a marker on a roof, seen from the street, makes people run into the wall under it. */
const FEET: Vec3[] = [[-190.25, -23, 659.5], [-219.25, -22.4, 640]];
export function roofWay(c: C): Vec3 {
  const up = c.players.filter((p) => p.health > 0);
  if (!up.length || up.some((p) => p.position[1] > -18.5)) return VIEW;
  const p = up.reduce((a, b) => (flat(a.position, VIEW) < flat(b.position, VIEW) ? a : b)).position, from = c.counters['way/roof'] === 2 ? 4 : c.counters['way/roof'] === 1 ? -4 : 0;
  // The nearer of the two, and it stays with that one until the other is a good deal nearer.
  const second = flat(p, FEET[1]) < flat(p, FEET[0]) + from;
  c.counters['way/roof'] = second ? 2 : 1;
  return FEET[second ? 1 : 0];
}

/** The wave of knees, as in crowd.ts: from this second after a name until that one somebody at `at` is down. */
const wave = (at: ArrayLike<number>) => 0.9 + flat(at, DOCK) / 14;
const LOW = 2.9;
const age = (c: C) => (c.tick - (c.counters.nameAt ?? c.tick + 1)) / 30;
export function kneeling(c: C, at: ArrayLike<number>) {
  const t = age(c), late = wave(at);
  return !stopped(c) && t > late && t < late + LOW;
}
/** Somebody who is out among them, with nothing over their head. */
const among = (p: PlayerState) => p.health > 0 && p.vehicle === null && (inside(areas.street, ...p.position) || inside(areas.lawnWest, ...p.position)) && flat(p.position, DOCK) < 48;
export const low = (p: PlayerState) => p.stance === 'crouch' || p.stance === 'slide' || p.stance === 'dive';

// ---- The sergeant
/** On the lawn, on the far side of the low wall: through the crowd he pushed them out of their places. */
const ROUND: Vec3[] = [[-203, -25.5, 711], [-207.5, -26.3, 725.4], [-200, -26.4, 723.5]];
const WALKS = 0, COMES = 1, LOOKS = 2, GOES = 3;
function hoods(c: C) {
  const { counters } = c, g = host(c), v = g.s.army.view, [boss, mate] = cast(c, 'hoods');
  if (boss === undefined) return;
  const now = counters['hoods/does'] ?? WALKS, t = since(c, 'hoods/at'), here: Vec3 = [v.x[boss], v.y[boss], v.z[boss]];
  const set = (n: number) => {
    counters['hoods/does'] = n;
    counters['hoods/at'] = c.tick;
    if (n === GOES) c.act({ signal: 'hoods/goes' });
  };
  const p = c.players[counters['hoods/who'] ?? 0] ?? c.players[0];
  if (mate !== undefined) { if (kneeling(c, here)) doing(c, mate, 'kneel', DOCK); else if (flat([v.x[mate], 0, v.z[mate]], here) > 1.9) seek(c, 'mate', mate, by(here, 0.9, 1.1), 1.7); else doing(c, mate, 'stand', now >= COMES && now < GOES ? p.position : by(here, 0, -8)); }
  if (now === WALKS) {
    if (kneeling(c, here)) { doing(c, boss, 'stand', by(here, 6 * Math.sin(age(c)), 6)); return; }
    const n = (counters['hoods/round'] ?? 0) % ROUND.length;
    if (since(c, 'hoods/stop') >= 0 && since(c, 'hoods/stop') < 4) { doing(c, boss, 'stand', by(here, 5 * Math.cos(c.tick / 25), 5 * Math.sin(c.tick / 25))); return; }
    if (seek(c, 'hoods', boss, ROUND[n], 1.25)) { counters['hoods/round'] = n + 1; counters['hoods/stop'] = c.tick; }
    return;
  }
  if (now === COMES) {
    if (!among(p)) return set(GOES);
    if (flat(here, p.position) < 1.9) { set(LOOKS); c.act({ signal: 'hoods/looks' }); c.act(lines.chair); return; }
    // From the far lawn it is sixty metres round the low wall: after fourteen seconds he used to turn back half way, again and again.
    if (t > 50) return set(GOES);
    seek(c, 'hoods', boss, p.position, 2.1);
    return;
  }
  if (now === LOOKS) {
    // He waits for something very simple.
    doing(c, boss, 'point', p.position);
    if (!among(p) || flat(here, p.position) > 7) { set(GOES); return; }
    if (t > 1 && low(p)) { c.act(lines.better); set(GOES); return; }
    // He has made up his mind about you, and it holds for the rest of the evening.
    if (t > 5) { c.act(lines.deaf); mark(c, 'hoods/deaf'); set(GOES); }
    return;
  }
  if (t > 1.4) set(WALKS); else doing(c, boss, 'stand', p.position);
}
/** Close enough to hear them breathe. Nobody goes on talking next to that. */
const watched = (c: C, at: Vec3) => { const v = host(c).s.army.view, [i] = cast(c, 'hoods'); return i !== undefined && (c.counters['hoods/does'] ?? 0) >= COMES && flat([v.x[i], 0, v.z[i]], at) < 7; };

/** Whoever stays on their feet while four hundred people kneel is the tallest thing in the Square. */
function knees(c: C) {
  const { counters } = c, name = counters.nameAt;
  if (name === undefined) return;
  c.players.forEach((p, i) => {
    const key = 'knee/' + p.id, t = age(c), late = wave(p.position);
    if (t < late + 1.2 || t > late + LOW - 0.1 || counters[key] === name || !among(p)) return;
    if (low(p)) { counters[key] = name; counters.knelt = (counters.knelt ?? 0) + 1; return; }
    if (t < late + LOW - 0.4) return;
    counters[key] = name;
    counters.stood = (counters.stood ?? 0) + 1;
    if (counters.stood === 1) c.act(lines.down);
    else if (counters['hoods/deaf'] === undefined && (counters['hoods/does'] ?? WALKS) === WALKS && cast(c, 'hoods').length) { counters['hoods/does'] = COMES; counters['hoods/at'] = c.tick; counters['hoods/who'] = i; c.act({ signal: 'hoods/comes' }); }
  });
}

// ---- What is under the coat
/** Raised, and nobody has seen it: it goes back under the coat. Seen: that was that. */
function coat(c: C) {
  const { counters } = c, { s } = host(c);
  if (s.weaponsLowered || counters['coat/seen'] !== undefined) { delete counters['coat/open']; return; }
  if (!early(c) && c.id !== 'place') return;
  counters['coat/open'] ??= c.tick;
  const v = s.army.view, aims = c.players.some((p) => p.health > 0 && (p.aiming || c.posture(p.id) === 'fire'));
  const eyes = c.players.some((p) => among(p) && [...TALKS.map((t) => t.id), 'hoods'].some((group) => cast(c, group).some((i) => flat([v.x[i], 0, v.z[i]], p.position) < 11)));
  if (eyes && since(c, 'coat/open') > 0.7) {
    mark(c, 'coat/seen');
    c.act({ signal: 'market/alarm' });
    c.act(lines.under);
    return;
  }
  if (!eyes && !aims && since(c, 'coat/open') > 2.5) { c.act({ weaponsLowered: true, allowRaise: true }); delete counters['coat/open']; }
}

/** Nobody walks up to her in the first minutes of it. A shaft goes across, and a hand on the chest behind that. */
function rail(c: C) {
  if (!early(c)) return;
  for (const p of c.players) for (const [at, r] of [[DOCK, 5.6], [JUDGE, 4.6]] as const) {
    const dx = p.position[0] - at[0], dz = p.position[2] - at[2], d = Math.hypot(dx, dz);
    if (p.health <= 0 || d > r + 0.5 || Math.abs(p.position[1] - at[1]) > 3) continue;
    // Their hands on his chest: he comes no nearer, and is walked back a step. On his own feet, so walls and people stop him as always.
    const ux = dx / Math.max(d, 0.3), uz = dz / Math.max(d, 0.3), out = p.velocity[0] * ux + p.velocity[2] * uz, back = Math.max(0, Math.min(2.6, (r - d) * 2.6)) - out;
    if (d < r && back > 0) p.velocity = [p.velocity[0] + ux * back, p.velocity[1], p.velocity[2] + uz * back];
    say(c, 'rail', lines.rail);
  }
}
/** Where the ones who have nothing to do with it run. */
const AWAY: Vec3[] = [[-232, -25.6, 713], [-262, -24.45, 694]];
export function market(c: C) {
  const { counters } = c, over = stopped(c) || counters['coat/seen'] !== undefined;
  if (mark(c, 'market')) for (const group of [...TALKS.map((t) => t.id), 'hoods']) engage(c, group);
  if (over) {
    const t = stopped(c) ? since(c, 'stopped') : since(c, 'coat/seen');
    if (t > 1 && cast(c, 'hoods').length) rise(c, 'hoods');
    for (const talk of TALKS) if (t > 0.8 && cast(c, talk.id).length) { if (stopped(c)) leave(c, talk.id, AWAY, 4.4); else rise(c, talk.id); }
    return;
  }
  // Address the person called, then listen to the judge before the next name.
  const t = age(c);
  for (const i of cast(c, 'reader')) doing(c, i, t >= 0 && t < 3 ? 'talk' : 'stand', t < 8 ? (counters.name ? ANSWER : DOCK) : JUDGE);
  coat(c);
  rail(c);
  knees(c);
  hoods(c);
  for (const talk of TALKS) one2one(c, talk);
}
/**
 * Two people who are not talking to you. They go on for as long as you stand there and mind your own business: a fire to
 * hold your hands over, a candle to choose. Whoever walks on hears the rest when they come back.
 */
function one2one(c: C, talk: Talk) {
  const { counters } = c, key = 'talk/' + talk.id, held = 'work/' + talk.id, at = middleOf(talk), men = slots(c, talk.id), done = heard(c, talk.id);
  if (hurt(c, talk.id)) { rise(c, talk.id); return; }
  const reading = kneeling(c, at), close = c.players.find((p) => p.health > 0 && talk.at.some((q) => flat(q, p.position) < NOSE));
  const free = !done && !reading && !(age(c) >= 0 && age(c) < 1.6) && !close && !watched(c, at);
  if (done && c.prop(talk.id)?.active) c.act({ setProp: talk.id, active: false });
  // As fast as people talk, however many of you hold their hands over the fire.
  const stands = c.players.some((p) => p.health > 0 && flat(p.position, talk.near) < 2.2 && Math.abs(p.position[1] - at[1]) < 2.5 && Math.hypot(p.velocity[0], p.velocity[2]) < 1);
  const was = counters[key] ?? 0, busy = free && (stands || (counters[held] ?? 0) > was), n = busy ? was + 1 : was;
  if (counters[held] !== undefined || busy) counters[held] = n;
  if (busy) {
    counters[key] = n;
    const line = n % BEAT === 12 ? talk.says[Math.floor(n / BEAT)] : undefined;
    if (line) c.act(line[1]);
    if (n >= LONG * 30 - 1) tell(c, 'heard/' + talk.id);
  }
  // Until somebody has heard them out their hands say from across the street that these two are talking. Then they only stand there.
  const chats = !done && !close && !watched(c, at), turn = Math.floor((c.tick + at[0] * 7) / 78) % 2;
  const says = talk.says[Math.min(talk.says.length - 1, Math.floor(Math.max(0, n - 12) / BEAT))][0], shows = busy && n % BEAT >= 42 && n % BEAT < 60;
  men.forEach((i, k) => {
    if (host(c).s.army.hp[i] <= 0) return;
    if (reading) { if (towards(c, i, talk.at[k])) doing(c, i, 'kneel', DOCK); return; }
    // At each other, and at what they are talking about. At whoever stands between them.
    const step: Step = close ? [0, 'stand', talk.at[k], close.position]
      : shows && k === says ? [0, 'point', talk.at[k], talk.to]
      : [0, busy ? (k === says ? 'argue' : 'answer') : chats ? (k === turn ? 'argue' : 'answer') : 'stand', talk.at[k], shows && n % BEAT > 50 ? talk.to : talk.at[1 - k]];
    play(c, talk.id, k, [step], 0);
  });
}
/** What there is to do with one's hands beside each pair. */
export const hands = TALKS.map((t) => ({ id: t.id, at: [t.near[0], t.near[1] + 0.8, t.near[2]] as Vec3, via: 'use' as const, radius: 1.9, says: 'Listen', work: LONG, actions: [] }));

// ---- Three places for the first shot
export const ROOF = 1, CHAIR = 2, ROWS = 3;
/** Where one waits for it, in each of them. */
export const waits = (how: number): Vec3 => (how === CHAIR ? [-189.6, -25, 706.8] : how === ROWS ? [-188.6, -25, 691.4] : VIEW);
/** Somebody has found a place from which it can be ended. 0: not yet. */
export function placed(c: C): number {
  for (const p of c.players) {
    if (p.health <= 0) continue;
    const [, y, z] = p.position, d = flat(p.position, DOCK);
    if (y > -20 && c.looks(DOCK, 120)) return ROOF;
    if (Math.abs(y - DOCK[1]) < 3 && z > JUDGE[2] + 1 && flat(p.position, JUDGE) < 7.5) return CHAIR;
    if (Math.abs(y - DOCK[1]) < 3 && z < 700 && d < 10) return ROWS;
  }
  return 0;
}

export const stalls: Action[] = [
  one('rows', 'looter', TALKS[0].at[0]), one('rows', 'levy', TALKS[0].at[1]),
  one('rope', 'looter', TALKS[1].at[0]), one('rope', 'spearman', TALKS[1].at[1]),
  one('chair', 'levy', TALKS[2].at[0]), one('chair', 'spearman', TALKS[2].at[1]),
  one('book', 'levy', TALKS[3].at[0]), one('book', 'penitent', TALKS[3].at[1]),
  one('hoods', 'sergeant', ROUND[0]), one('hoods', 'levy', by(ROUND[0], 0.9, 1.1)),
];
