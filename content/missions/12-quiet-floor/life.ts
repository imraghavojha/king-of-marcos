import type { MissionContext } from '../../../src/sim/mission.ts';
import type { ANIMS } from '../../../src/shared/constants.ts';
import { Button, type PlayerState, type UnitId, type Vec3 } from '../../../src/shared/types.ts';
import { lure } from '../../../src/sim/lure.ts';
import { anim } from '../../../src/sim/state.ts';
import type { World } from '../../../src/sim/world.ts';
import { fit, unfit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, BROTHERS, type Mark } from './places.ts';
import { along, alarmed, own, ring, ropeCut, sees, slot, sounds, step, stride, wayTo, type Sound } from './ears.ts';

// Ten small things that go on in this library whether anybody comes or not. docs/LIFE.md says what they are for, NOTES.md has a line for
// each. Every one of them makes a sound or takes one away. src/client/stage/missions/12-life.ts draws what they have in their hands.
// The men in them keep to the rules of ears.ts: a sound rings nothing, a man does. But whoever has his hands full puts it down first.
type C = MissionContext;
type Doing = (typeof ANIMS)[number] | 'sit';
/** What one man does in one step: where, how, and what he looks at. */
type Do = [at: Vec3, how: Doing, looks?: Vec3];
interface Man {
  unit: UnitId; at: Vec3; yaw: number;
  /** Where he runs to. Without it he has nothing to do with the bell. */
  rope?: Mark;
  /** Seconds until he has put down what he holds. */
  slow?: number;
}
interface Play {
  id: string;
  men: Man[];
  /** Over and over. All of them take a step together, and whoever has to walk does that first. */
  loop: { for: number; men: Do[]; cue?: string }[];
}

// ---- Where things are. The stage reads them too. The house is turned by eight degrees, and so is everything in it.
const TURN = 0.139, SOUTH = Math.PI + TURN, NORTH = TURN, WEST = Math.PI / 2 + TURN;
const by = ([x, y, z]: Vec3, dx: number, dz: number, up = 0): Vec3 => [x + dx, y + up, z + dz];
/** Four, the first table on the way from the bell. He sits on its north side, and the book he looks things up in lies on the counter. */
export const EXAM = { at: [-402.2, 13, 36.4] as Vec3, page: [-402.1, 13.76, 37.2] as Vec3, stands: [-409.8, 13, 36.2] as Vec3, book: [-409.9, 13.8, 34.8] as Vec3 };
const LONG = 58.5;
/** Four, from beside the lifts to the stair in the south-east. It is where everybody goes who wants to get up. */
export const CARRY: Vec3[] = [[-395.9, 13, 23], [-395.9, 13, 29.6], [-396.9, 13, 32.6], [-397, 13, 46.5], [-394.3, 13, 57.5], [-390.6, 13, 63], [-387.4, 13, 66], [-385.6, 13, 79.4]];
export const CHESTS = 4;
/** They stand in a row, and each is set down a little before the last one. */
export const waits = (k: number) => 6.65 - 1.9 * k, ends = (k: number) => LONG - 1.1 * k;
/** Then it is pushed to the window, so that nobody falls over it. */
const PUSH = 1.9;
export const pushed = (k: number, far = PUSH): Vec3 => { const { at } = along(CARRY, ends(k)); return [at[0] + far * 0.99, at[1], at[2] - far * 0.139]; };
/** Five, on the floor under the window. */
export const SLEEPER: Vec3 = [-393.9, 17.4, 47.5];
/** Three, the two aisles beside the open stair, and what is missing there. It lies among the returned ones on two. */
export const GAP: Vec3 = [-405, 9.9, 14.8], VOLUME: Vec3 = [-393.6, 4.1, 21.5];
/** Two, a slot in the wall to the breezeway, for books that come back when nobody is there. */
export const SLOT: Vec3 = [-394.3, 4.1, 31], OUTSIDE: Vec3 = [-394.4, 3.18, 32.3], INSIDE: Vec3 = [-394.2, 3.18, 29.9], CART: Vec3 = [-394.4, 3.18, 22.1], BEHIND: Vec3 = [-392.6, 3.18, 40.6];
export const BOOKS = 12;
/** Two, at the foot of the open stair. */
export const SHOES: Vec3 = [-400.7, 3.18, 20.6];
/** Two, the counter where one asks, and where they speak from into every room. */
export const MIC: Vec3 = [-409.4, 4.3, 18.6], SPEAKER: Vec3 = [-402, 5.8, 30.5];
/** Four, the last window before the stair. Whoever plays the other colours sits in a tower on the far side of the Quad. */
export const CHESS = { at: [-384.7, 13, 66] as Vec3, board: [-384.05, 13.76, 66] as Vec3, wax: [-389.5, 13, 59.5] as Vec3, far: [-306, 17, 72] as Vec3 };
/** On the half landing between four and five, with his ear to the wall. */
export const TALLY: Vec3 = [-383.5, 15.2, 89.2];
/** Six, an empty hall and one table that somebody sits at. */
export const PHONES = { at: [-407.6, 21.8, 9.7] as Vec3, plug: [-407.2, 22.65, 8.9] as Vec3 };
const aisle = (k: number, x: number): Vec3 => [x, 8.6, (k ? 16.7 : 14.2) - 0.139 * (x + 407)];
const search = (k: number, x: number): Play['loop'] => [{ for: 3, men: [[aisle(k, x), 'spot', by(aisle(k, x), 0, -2)]] }, { for: 3, men: [[aisle(k, x), 'spot', by(aisle(k, x), 0, 2)]] }];
const looksOut = (k: number): Play['loop'] => [{ for: 2.4, men: [[aisle(k, -403), 'idle', aisle(k, -390)]], cue: 'life/priest/looks' }];

export const plays: Play[] = [
  {
    // It is an exam from 2019. He copies it, because it is written down. But the third answer is wrong, and he cannot copy that.
    id: 'exam', men: [{ unit: 'lantern', at: EXAM.at, yaw: SOUTH, rope: 'rope4', slow: 2 }],
    loop: [
      { for: 13, men: [[EXAM.at, 'operate', EXAM.page]], cue: 'life/exam/writes' }, { for: 3, men: [[EXAM.at, 'idle', EXAM.page]], cue: 'life/exam/doubts' },
      { for: 8, men: [[EXAM.stands, 'operate', EXAM.book]], cue: 'life/exam/looks-up' }, { for: 1.4, men: [[EXAM.stands, 'shout', EXAM.book]] },
      { for: 5, men: [[EXAM.at, 'operate', EXAM.page]], cue: 'life/exam/corrects' }, { for: 4, men: [[EXAM.at, 'point', EXAM.page]] },
      { for: 9, men: [[EXAM.at, 'operate', EXAM.page]], cue: 'life/exam/writes' },
    ],
  },
  {
    // One volume of forty is missing, and he does not sleep before he has it. His lamp comes out between the shelves and goes in again.
    id: 'priest', men: [{ unit: 'lantern', at: aisle(1, -411.6), yaw: -1.43, rope: 'rope3' }],
    loop: [
      ...search(1, -408.5), ...looksOut(1), ...search(1, -405.2), ...looksOut(1), ...search(0, -408.5), ...looksOut(0),
      { for: 4, men: [[aisle(0, -405), 'operate', GAP]], cue: 'life/priest/gap' }, { for: 3, men: [[aisle(0, -405), 'pray', GAP]] }, ...looksOut(0),
    ],
  },
  {
    // White has a lamp in this window, black one across the Quad. They have been at it for nine nights, and neither knows who the other is.
    id: 'chess', men: [{ unit: 'lantern', at: CHESS.at, yaw: -1.43, rope: 'rope4', slow: 1 }],
    loop: [
      { for: 4, men: [[CHESS.at, 'point', CHESS.far]], cue: 'life/chess/sends' }, { for: 6, men: [[CHESS.at, 'idle', CHESS.far]] },
      { for: 5, men: [[CHESS.at, 'spot', CHESS.far]], cue: 'life/chess/answers' }, { for: 3, men: [[CHESS.at, 'operate', CHESS.board]], cue: 'life/chess/moves' },
      { for: 11, men: [[CHESS.at, 'pray', CHESS.board]] }, { for: 5, men: [[CHESS.wax, 'operate', by(CHESS.wax, -2, 0)]], cue: 'life/chess/wax' },
      { for: 4, men: [[CHESS.at, 'idle', CHESS.board]] },
    ],
  },
  // Kneels on the other side of the slot and takes what comes through it for a gift. He has never asked himself from whom.
  { id: 'novice', loop: [], men: [{ unit: 'surgeon', at: INSIDE, yaw: SOUTH }] },
  // Somebody has left a player on this table with half a charge in it. It is the only music in the house, and it is all his.
  { id: 'phones', loop: [], men: [{ unit: 'lantern', at: PHONES.at, yaw: NORTH }] },
  // These two have no list. What they do depends on what they carry, and on who wakes him.
  { id: 'chest', loop: [], men: [{ unit: 'porter', at: along(CARRY, waits(0) + 0.95).at, yaw: SOUTH, rope: 'rope4', slow: 2.6 }, { unit: 'porter', at: along(CARRY, waits(0) - 0.95).at, yaw: SOUTH, rope: 'rope4', slow: 3.2 }] },
  { id: 'sleeper', loop: [], men: [{ unit: 'surgeon', at: SLEEPER, yaw: WEST }] },
];
const play = (id: string) => plays.find((p) => p.id === id)!;

// ---- What a man can do
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const tenth = (n: number) => Math.round(n * 10) / 10;
const name = (id: string, k: number) => `life/${id}/${k}`;
const man = (c: C, id: string, k = 0) => { const i = slot(c, name(id, k)); return i >= 0 && host(c).s.army.hp[i] > 0 ? i : -1; };
const place = (c: C, i: number): Vec3 => { const v = host(c).s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
function turn(c: C, i: number, to: ArrayLike<number>, share = 0.2) {
  const v = host(c).s.army.view, d = Math.atan2(v.x[i] - to[0], v.z[i] - to[2]) - v.yaw[i];
  if (flat(place(c, i), to) > 0.05) v.yaw[i] = wrap(v.yaw[i] + wrap(d) * share);
}
function does(c: C, i: number, how: Doing, looks?: Vec3) {
  const v = host(c).s.army.view, a = how === 'sit' ? anim.idle : anim[how];
  v.pose[i] = how === 'sit' ? 1 : how === 'carry' || how === 'brace' ? 3 : 4;
  if (v.anim[i] !== a) v.phase[i] = 0;
  v.anim[i] = a;
  v.phase[i] = (v.phase[i] + 0.02) % 1;
  if (looks) turn(c, i, looks);
}
/** Nothing in between, at the height of a knee and of a head, and a floor all the way. */
function open(w: World, a: Vec3, b: Vec3) {
  const n = Math.ceil(flat(a, b) / 0.25);
  for (let k = 1; k < n; k++) {
    const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n, z = a[2] + ((b[2] - a[2]) * k) / n;
    if (w.blocked(x, y + 0.15, z, 0.28, 1.5) || Math.abs(w.groundHeight(x, z, y + 0.5) - y) > 0.3) return false;
  }
  return true;
}
const known = new WeakMap<object, Map<string, Vec3[]>>();
/** Straight, or round the furniture with the corners cut. The same for the same two points. */
function way(c: C, from: Vec3, to: Vec3): Vec3[] {
  const { land, world } = host(c);
  if (!land) return [from, to];
  let ways = known.get(land);
  if (!ways) known.set(land, (ways = new Map()));
  const key = [...from, ...to].map((v) => v.toFixed(2)).join(), old = ways.get(key);
  if (old) return old;
  let out = [from, to];
  if (!open(world, from, to)) {
    const all = [from, ...wayTo(c, from, to).slice(1), to];
    out = [from];
    for (let k = 0; k < all.length - 1; ) {
      let far = k + 1;
      for (let j = Math.min(all.length - 1, k + 30); j > far; j--) if (open(world, all[k], all[j])) far = j;
      out.push(all[(k = far)]);
    }
  }
  ways.set(key, out);
  return out;
}
/** One pace towards it, by a way that he has kept in mind. True when he is there. */
export function walks(c: C, i: number, key: string, to: Vec3, pace = 1.05, how: Doing = 'walk') {
  const n = c.counters, v = host(c).s.army.view;
  if (flat(place(c, i), to) < 0.09) return true;
  if (n[key + '/u'] !== to[0] || n[key + '/w'] !== to[2]) {
    [n[key + '/u'], n[key + '/w'], n[key + '/d']] = [to[0], to[2], 0];
    [n[key + '/x'], n[key + '/y'], n[key + '/z']] = [tenth(v.x[i]), v.y[i], tenth(v.z[i])];
  }
  const old = v.yaw[i], d = (n[key + '/d'] += pace / 30), end = step(c, i, way(c, [n[key + '/x'], n[key + '/y'], n[key + '/z']], to), d, pace > 2), turned = v.yaw[i] - old;
  v.pose[i] = 3;
  v.yaw[i] = wrap(old + wrap(turned) * 0.2);
  if (!end && how !== 'walk') v.anim[i] = anim[how as (typeof ANIMS)[number]];
  return end;
}
/** From where he stands now he looks for his way again. */
const halts = (c: C, key: string) => { delete c.counters[key + '/u']; };
/** A thing that can be used while `on`, and where it is just now. */
function lies(c: C, id: string, on: boolean, at?: Vec3) {
  const q = c.prop(id);
  if (!q) return;
  if (q.active !== on) c.act({ setProp: id, active: on });
  if (at && q.position.some((v, k) => Math.abs(v - at[k]) > 0.004)) c.act({ moveProp: id, at });
}

// ---- Ears, as in ears.ts, for men with something in their hands
const STOPPED = 1, LAYS = 2, GOES = 3, PULLS = 4, WAITS = 5;
const hears = (at: Vec3, s: Sound) => { const up = Math.abs(s.at[1] - at[1]); return up < 2.6 ? flat(at, s.at) < s.reach : s.reach > 25 && up < 7 && flat(at, s.at) < s.reach * 0.5; };
/** One of them on the ground, whom nobody has found yet. */
function body(c: C, i: number): Vec3 | undefined {
  const { s, world } = host(c), a = s.army, v = a.view;
  for (let k = 0; k < v.count; k++) {
    if (a.hp[k] > 0 || Math.abs(v.y[k] - v.y[i]) > 2 || !/^(monk|life)\//.test(a.groups[a.group[k]] ?? '')) continue;
    const id = 'found/' + a.groups[a.group[k]].replace('monk/', ''), dx = v.x[k] - v.x[i], dz = v.z[k] - v.z[i], d = Math.hypot(dx, dz);
    if (c.counters[id] || d > 8 || (d > 1.5 && -dx * Math.sin(v.yaw[i]) - dz * Math.cos(v.yaw[i]) < d * 0.4) || world.covered(v.x[i], v.y[i] + 1.5, v.z[i], v.x[k], v.y[k] + 0.4, v.z[k])) continue;
    c.counters[id] = 1;
    return place(c, k);
  }
}
const onTheirWay = (c: C) => [...BROTHERS.map((b) => c.counters['ear/' + b.id]).filter((s) => s === 2 || s === 3), ...plays.flatMap((p) => p.men.map((_, k) => c.counters[name(p.id, k) + '/ear'])).filter((s) => s >= LAYS && s < WAITS)].length;
/** True while he has something else on his mind than his work. `deaf`: he has his head under a table. */
function minds(c: C, id: string, k: number, now: Sound[], deaf = false): boolean {
  const g = host(c), a = g.s.army, v = a.view, n = c.counters, i = man(c, id, k), key = name(id, k), ear = key + '/ear', m = play(id).men[k];
  if (i < 0) return true;
  own(c, i);
  if (alarmed(c)) {
    // It is dark, somebody shoots, and he has a pen. When the candles burn again he goes on.
    delete n[ear];
    halts(c, key);
    does(c, i, 'cower');
    return true;
  }
  if (g.s.lures.some((l) => l.slot === i) || a.stun[i] || a.dazed[i]) { halts(c, key); return true; }
  if (!m.rope) return false;
  const at = place(c, i), hurt = a.hp[i] < a.max[i], loud = deaf ? undefined : now.find((s) => hears(at, s)), seen = deaf ? undefined : sees(c, i), t = (c.tick - (n[ear + '/t'] ?? 0)) / 30;
  const set = (s: number) => { n[ear] = s; n[ear + '/t'] = c.tick; };
  if (n[ear] === undefined) {
    const dead = deaf || (c.tick + k) % 6 ? undefined : body(c, i);
    if (!loud && !seen && !hurt && !dead) return false;
    set(STOPPED);
    halts(c, key);
    n[ear + '/s'] = hurt || dead || (loud && loud.reach > 25) ? 120 : 0;
    const to = seen?.position ?? loud?.at ?? dead;
    if (to) turn(c, i, to, 1);
    if (dead) c.act({ signal: 'monk/finds-him' });
    does(c, i, 'idle');
    c.act({ signal: 'monk/stops' });
    c.act({ signal: `life/${id}/stops` });
  } else if (n[ear] === STOPPED) {
    if (seen || (loud && t > 0.8)) { n[ear + '/s'] += 2; turn(c, i, seen?.position ?? loud!.at, 1); } else n[ear + '/s'] = Math.max(0, n[ear + '/s'] - 0.6);
    does(c, i, 'idle');
    if (n[ear + '/s'] >= 74 && t > 1 && onTheirWay(c) < 2) {
      set(LAYS);
      mark(c, `life/${id}/spoiled`);
      c.act({ signal: `life/${id}/spoiled` });
    } else if (t > 5) {
      delete n[ear];
      c.act({ signal: 'monk/writes' });
      return false;
    }
  } else if (n[ear] === LAYS) {
    // First what he holds. That is the second one has.
    does(c, i, 'kneel');
    if (t >= (m.slow ?? 0)) { set(GOES); halts(c, key); c.act({ signal: 'monk/goes' }); }
  } else if (n[ear] === GOES) {
    if (!walks(c, i, key, areas[m.rope].center, hurt ? 2.9 : 2.2)) return true;
    set(ropeCut(c) ? WAITS : PULLS);
    if (ropeCut(c)) c.act({ signal: 'monk/finds' });
  } else {
    if (n[ear] === PULLS && ropeCut(c)) { set(WAITS); c.act({ signal: 'monk/finds' }); return true; }
    does(c, i, n[ear] === PULLS ? 'operate' : 'flee');
    if (t > (n[ear] === PULLS ? 1.4 : 26)) { const how = n[ear] === PULLS ? 'bell' : 'horn'; delete n[ear]; ring(c, how); }
  }
  return true;
}

/** Takes them through their steps. */
function onward(c: C, p: Play, pace?: number) {
  const n = c.counters, key = 'life/' + p.id, now = p.loop[(n[key + '/step'] ??= 0)];
  n[key + '/t'] ??= 0;
  const there = now.men.map(([at, how, looks], k) => {
    const i = man(c, p.id, k);
    if (!walks(c, i, name(p.id, k), at, pace)) return false;
    does(c, i, how, looks);
    return true;
  });
  if (!there.every(Boolean)) return;
  if (n[key + '/t']++ === 0 && now.cue) c.act({ signal: now.cue });
  if (n[key + '/t'] < now.for * 30) return;
  n[key + '/t'] = 0;
  n[key + '/step'] = (n[key + '/step'] + 1) % p.loop.length;
  if (n[key + '/step'] === 0) n[key + '/round'] = (n[key + '/round'] ?? 0) + 1;
}

// ---- Where one may be loud for once
/** Something louder than a foot, for whoever is this near to it. */
interface Cover { at: Vec3; reach: number }
export function covers(c: C): Cover[] {
  const n = c.counters, out: Cover[] = [], i = man(c, 'sleeper');
  if (n['life/chest/loud'] === 1) out.push({ at: chestAt(c), reach: 5.5 });
  if (since(c, 'life/chest/crash') >= 0 && since(c, 'life/chest/crash') < 4) out.push({ at: chestAt(c), reach: 22 });
  if (i >= 0 && snores(c)) out.push({ at: SLEEPER, reach: 7.5 });
  if (speaks(c)) for (const y of [3.18, 8.6, 13]) out.push({ at: [SPEAKER[0], y, SPEAKER[2]], reach: 80 });
  if (music(c)) out.push({ at: PHONES.at, reach: 30 });
  return out;
}
/** A foot under something louder is not heard, by anybody. A shot is. For whatever listens through the mission: see index.ts. */
export function hushed(c: C): C {
  const all = covers(c), soft = (p: PlayerState) => barefoot(c, p) && Math.hypot(p.velocity[0], p.velocity[2]) > fit(5.5);
  const under = (p: PlayerState) => all.some((m) => Math.abs(p.position[1] - m.at[1]) < 2.4 && flat(p.position, m.at) < m.reach);
  if (!c.players.some((p) => under(p) || soft(p))) return c;
  // The same players in everything else: whoever hurts one of them hurts him.
  const players = c.players.map((p) => {
    const share = under(p) ? 0 : soft(p) ? 4 / unfit(Math.hypot(p.velocity[0], p.velocity[2])) : 1;
    return share < 1 ? new Proxy(p, { get: (t, k) => (k === 'velocity' ? t.velocity.map((v) => v * share) : Reflect.get(t, k)) }) : p;
  });
  return new Proxy(c as object, { get: (t, k) => { if (k === 'players') return players; const v = Reflect.get(t, k, t); return typeof v === 'function' ? v.bind(t) : v; } }) as C;
}
/** What only the blind man hears in this tick: somebody calls. He is told like of anything that falls, and nobody else is. */
export function called(c: C, blind: (c: C) => void) {
  const { events } = host(c), at = c.counters['life/sleeper/calls'] === c.tick - 1 ? SLEEPER : c.counters['life/phones/loud'] === c.tick - 60 ? below : null;
  const fake = at && { type: 'clatter' as const, kind: 'brick' as const, position: [...at] as Vec3, reach: 15 };
  if (fake) events.push(fake);
  blind(hushed(c));
  if (fake) events.splice(events.indexOf(fake), 1);
}

/** Under the table on six, one floor down. */
const below: Vec3 = [PHONES.at[0], SLEEPER[1], PHONES.at[2]];

// ---- 1. The exam
function exam(c: C, now: Sound[]) {
  const n = c.counters, key = 'life/exam', p = play('exam'), i = man(c, 'exam'), searching = since(c, key + '/misses') >= 0 && since(c, key + '/misses') < 26, away = n[key + '/step'] === 2 && (n[key + '/t'] ?? 0) > 0;
  // It lies there alone while he looks something up. And after him, of course.
  lies(c, 'exam', !c.used('exam') && (i < 0 || away));
  if (i < 0 || minds(c, 'exam', 0, now, searching)) return;
  if (c.used('exam') && n[key + '/step'] > 2 && mark(c, key + '/misses')) c.act({ signal: key + '/misses' });
  if (!searching) return onward(c, p);
  // Under the table, behind it, under the table. He has his back to everybody and has forgotten that there is a bell.
  const t = since(c, key + '/misses'), at = t < 9 || t > 17 ? EXAM.at : by(EXAM.at, 2.9, -0.4);
  if (walks(c, i, name('exam', 0), at)) does(c, i, t > 23 ? 'pray' : 'cower', by(EXAM.page, t < 9 || t > 17 ? 0 : 2.9, 0));
}

// ---- 2. Two men and a chest of books
const COMES = 0, LIFTS = 1, CARRIES = 2, RESTS = 3, STACKS = 4, SPILLS = 5, DONE = 6;
const SETS = [19, 32, 45];
/** Where the one is that they have in hand, or go for. */
export function chestAt(c: C): Vec3 {
  const n = c.counters, k = n['life/chest/n'] ?? 0, far = n['life/chest/push'] ?? 0;
  return far ? pushed(k, far) : by(along(CARRY, n['life/chest/d'] ?? waits(k)).at, 0, 0, n['life/chest/s'] === CARRIES ? 0.5 : 0);
}
function chest(c: C, now: Sound[]) {
  const n = c.counters, key = 'life/chest', men = [man(c, 'chest', 0), man(c, 'chest', 1)];
  n[key + '/s'] ??= COMES;
  n[key + '/d'] ??= waits(0);
  const s = n[key + '/s'], t = (c.tick - (n[key + '/since'] ?? 0)) / 30, kneels = s === SPILLS;
  const set = (to: number, cue?: string) => { n[key + '/s'] = to; n[key + '/since'] = c.tick; if (cue) c.act({ signal: `${key}/${cue}` }); };
  n[key + '/loud'] = 0;
  const many = n[key + '/n'] ?? 0;
  const busy = men.map((_, k) => minds(c, 'chest', k, now, kneels)), alone = s === COMES && men.every((i) => i < 0 || flat(place(c, i), chestAt(c)) > 6);
  // With nobody near it, its strap can be cut half through.
  lies(c, 'strap', alone && !c.used('strap') && men.every((i) => i >= 0) && many < CHESTS, by(chestAt(c), 0, 0, 0.3));
  if (busy.some(Boolean)) {
    // One of them has something on his mind: down with it, and the other one waits.
    if (s === CARRIES) set(RESTS, 'down');
    men.forEach((i, k) => { if (i >= 0 && !busy[k]) does(c, i, 'idle', men[1 - k] >= 0 ? place(c, men[1 - k]) : undefined); });
    return;
  }
  const d = n[key + '/d'], hands = [along(CARRY, d + 0.95).at, along(CARRY, d - 0.95).at], middle = along(CARRY, d).at, ahead = along(CARRY, d + 3).at;
  const at = (pace?: number) => men.map((i, k) => walks(c, i, name('chest', k), hands[k], pace)).every(Boolean);
  if (s === COMES) {
    if (at(1.25)) set(LIFTS);
  } else if (s === LIFTS) {
    men.forEach((i) => does(c, i, 'kneel', middle));
    if (t > 2.2) set(CARRIES, 'up');
  } else if (s === CARRIES) {
    n[key + '/loud'] = 1;
    const together = men.every((i, k) => flat(place(c, i), hands[k]) < 0.12);
    const next = (n[key + '/d'] = Math.min(ends(many), d + (together ? 0.85 / 30 : 0)));
    men.forEach((i, k) => {
      const v = host(c).s.army.view, q = along(CARRY, next + (k ? -0.95 : 0.95));
      halts(c, name('chest', k));
      stride(c, i, q.at, false);
      does(c, i, 'carry', ahead);
      v.phase[i] = (v.phase[i] + 0.012) % 1;
    });
    if (c.used('strap') && next > 16.5 && mark(c, key + '/crash')) {
      set(SPILLS, 'crash');
      const g = host(c);
      lure(g, chestAt(c), 26);
      // They need not look round for it.
      g.s.lures = g.s.lures.filter((l) => !men.includes(l.slot));
    } else if (next >= ends(many)) set(STACKS, 'down');
    else if (SETS.some((r) => d < r && next >= r)) set(RESTS, 'down');
  } else if (s === RESTS) {
    if (!at()) return;
    // The one in front turns round, stretches, and has the whole floor before his eyes that they have come by.
    does(c, men[0], t < 1 || t > 4.6 ? 'kneel' : 'idle', t < 1 || t > 4.6 ? middle : by(middle, 0, -9));
    does(c, men[1], t < 1 || t > 4.6 ? 'kneel' : 'flinch', middle);
    if (t > 6) set(CARRIES, 'up');
  } else if (s === STACKS) {
    const far = n[key + '/push'] ?? 0, side = (k: number, more: number) => by(pushed(many, far + more), k ? -0.05 : 0.05, k ? -0.36 : 0.36);
    if (far < PUSH) {
      if (!far && !men.map((i, k) => walks(c, i, name('chest', k), side(k, -0.8))).every(Boolean)) return;
      if (men.every((i, k) => flat(place(c, i), side(k, -0.8)) < 0.12)) n[key + '/push'] = Math.min(PUSH, far + 0.5 / 30);
      men.forEach((i, k) => { halts(c, name('chest', k)); stride(c, i, side(k, -0.8), false); does(c, i, 'brace', side(k, 3)); });
      return;
    }
    // A hand flat on the lid, both of them. It is a psalter each, and forty times that.
    if ((n[key + '/rest'] = (n[key + '/rest'] ?? 0) + 1) < 60) return men.forEach((i, k) => does(c, i, 'pray', side(k, 3)));
    n[key + '/n'] = many + 1;
    c.act({ signal: `${key}/stacked/${many + 1}` });
    n[key + '/rest'] = 0;
    set(many + 1 < CHESTS ? COMES : DONE);
    if (many + 1 < CHESTS) { n[key + '/push'] = 0; n[key + '/d'] = waits(many + 1); }
  } else if (s === SPILLS) {
    // Forty volumes, and each has a place in the row.
    const all = 30, here = by(middle, k0(t) * 0.8, 0.9), there = by(middle, -0.9, -k0(t + 4) * 0.8);
    [here, there].forEach((to, k) => { if (walks(c, men[k], name('chest', k), to, 0.8)) does(c, men[k], 'kneel', middle); });
    if (t > all) set(RESTS, 'gathered');
  } else {
    // That was the last one. They sit down beside it, with their backs to the window, and one of them is asleep at once.
    [by(pushed(CHESTS - 1), -0.1, -1.1), by(pushed(CHESTS - 1), -0.2, -2)].forEach((to, k) => { if (walks(c, men[k], name('chest', k), to)) does(c, men[k], 'sit', by(to, -6, 1)); });
  }
}
/** Every seven seconds he shuffles half a metre on. */
const k0 = (t: number) => (Math.floor(t / 7) % 3) - 1;

// ---- 3. The sleeper
/** Eight seconds of it, and five in which one hears everything. Under a blanket he sleeps on his side, and it never stops. */
export function snores(c: C) {
  const wakes = since(c, 'life/sleeper/wakes');
  return !alarmed(c) && !(wakes >= 0 && wakes < 25) && (covered(c) || (c.tick / 30) % 13 < 8);
}
/** The blanket stays on for a minute and a half. */
export const covered = (c: C) => { const t = since(c, 'life/sleeper/covered'); return t >= 0 && t < 90; };
function sleeper(c: C) {
  const n = c.counters, key = 'life/sleeper', i = man(c, 'sleeper'), him = c.boss('archivist'), wakes = since(c, key + '/wakes');
  if (i < 0) return lies(c, 'blanket', false);
  own(c, i);
  const up = wakes >= 0 && wakes < 25, on = covered(c), g = host(c);
  lies(c, 'blanket', !on && !up && !alarmed(c));
  const put = (cue: string) => { n[key + '/covered'] = c.tick; c.act({ signal: `${key}/${cue}` }); };
  if (c.used('blanket')) {
    g.s.used.splice(g.s.used.indexOf('blanket'), 1);
    if (!on) put('covered');
  }
  // Whoever hears that well knows who it is. He pulls it up again, every time he comes past.
  const j = him ? g.s.army.view.id.indexOf(him.id) : -1;
  if (j >= 0 && !on && !up && Math.abs(g.s.army.view.y[j] - SLEEPER[1]) < 2 && flat(place(c, j), SLEEPER) < 4.4) put('father');
  if (since(c, key + '/covered') === 90) c.act({ signal: key + '/slips' });
  if (alarmed(c)) return does(c, i, 'cower');
  if (!up) {
    // Not a step beside him. Something that falls, somebody who runs into him, a shot.
    const bang = g.events.some((e) => (e.type === 'clatter' && Math.abs(e.position[1] - SLEEPER[1]) < 2.4 && flat(e.position, SLEEPER) < 7) || (e.type === 'shot' && Math.abs(e.origin[1] - SLEEPER[1]) < 6 && flat(e.origin, SLEEPER) < 20));
    if (!bang && g.s.army.hp[i] >= g.s.army.max[i]) return does(c, i, 'sit', by(SLEEPER, -6, 1));
    n[key + '/wakes'] = c.tick;
    delete n[key + '/covered'];
    c.act({ signal: key + '/wakes' });
    return;
  }
  // The last to wake up. He says one word into the dark, as if to somebody who sits beside his bed, and somebody comes.
  if (wakes === 4) { n[key + '/calls'] = c.tick; c.act({ signal: key + '/calls' }); }
  does(c, i, wakes < 2.5 ? 'sit' : wakes < 4 ? 'flinch' : wakes < 6 ? 'shout' : 'sit', by(SLEEPER, -6, 1));
}

// ---- 4. The priest and the missing volume
function priest(c: C, now: Sound[]) {
  const n = c.counters, key = 'life/priest', i = man(c, 'priest'), back = c.used('gap'), reads = since(c, key + '/finds') >= 0;
  lies(c, 'volume', !c.used('volume'));
  lies(c, 'gap', c.used('volume') && !back);
  // Whoever has read twelve years for one page does not hear a foot.
  if (i < 0 || minds(c, 'priest', 0, now, reads)) return;
  if (!reads && back && n[key + '/step'] === GAPS && n[key + '/t'] > 60 && mark(c, key + '/finds')) c.act({ signal: key + '/finds' });
  if (!reads) return onward(c, play('priest'), 0.95);
  if (since(c, key + '/finds') < 3) return does(c, i, 'cheer', GAP);
  if (walks(c, i, name('priest', 0), aisle(0, -409.4))) does(c, i, 'sit', aisle(0, -420));
}
const GAPS = play('priest').loop.findIndex((s) => s.cue === 'life/priest/gap');

// ---- 5. The slot
/** She has them from the time before. Nobody is there to stamp them, and still she brings them back, because of the date. */
const GUARDED = 11, HOME: Vec3 = [-352, -3.7, 58];
function slotted(c: C, now: Sound[]) {
  const n = c.counters, key = 'life/slot', g = host(c), i = man(c, 'novice');
  if (mark(c, key)) c.act({ person: 'returns', kind: 'neighbour', at: BEHIND });
  const her = c.person('returns'), given = n[key + '/given'] ?? 0;
  const falls = () => { n[key + '/inside'] = (n[key + '/inside'] ?? 0) + 1; c.act({ signal: key + '/falls' }); };
  // What a player pushes through is louder, because he has no practice, and it falls when he wants it to.
  lies(c, 'slot', (n[key + '/pushed'] ?? 0) < 3);
  if (c.used('slot')) {
    g.s.used.splice(g.s.used.indexOf('slot'), 1);
    n[key + '/pushed'] = (n[key + '/pushed'] ?? 0) + 1;
    falls();
    c.act({ signal: `${key}/pushed/${n[key + '/pushed']}` });
    lure(g, SLOT, 16);
    g.s.lures = g.s.lures.filter((l) => l.slot !== i);
  }
  if (her && since(c, key + '/home') < 0) {
    // 0 behind the pillar, 1 on her way, 2 at the slot, 3 on her way back.
    const s = n[key + '/s'] ?? 0, t = (c.tick - (n[key + '/since'] ?? c.tick)) / 30, set = (to: number) => { n[key + '/s'] = to; n[key + '/since'] = c.tick; };
    n[key + '/since'] ??= c.tick;
    const gate = slot(c, 'monk/gate'), v = g.s.army.view, free = gate < 0 || !(g.s.army.hp[gate] > 0) || Math.hypot(v.x[gate] - OUTSIDE[0], v.z[gate] - OUTSIDE[2]) > GUARDED, loud = alarmed(c) || now.some((q) => q.reach > 9 && hears(her.position as Vec3, q));
    const goes = (to: Vec3, pace: number) => {
      const at = her.position, d = flat(at, to);
      if (d < 0.05) return true;
      const m = Math.min(1, pace / 30 / d);
      her.position = [at[0] + (to[0] - at[0]) * m, 3.18, at[2] + (to[2] - at[2]) * m];
      return false;
    };
    if (loud && s !== 4 && s !== 0) { set(4); c.act({ signal: key + '/runs' }); }
    if (s === 0 && t > 9 && free && !loud) { if (given >= BOOKS) { n[key + '/home'] = c.tick; c.act({ person: 'returns', to: HOME, pace: 'walk' }); c.act({ signal: key + '/home' }); } else { set(1); c.act({ signal: key + '/comes' }); } }
    else if (s === 1 && goes(OUTSIDE, 1.5)) { set(2); c.act({ signal: key + '/pushes' }); }
    else if (s === 2 && t > 2.4) { n[key + '/given'] = given + 1; falls(); set(3); c.act({ signal: key + '/back' }); }
    else if (s === 3 && goes(BEHIND, 1.5)) { set(0); c.act({ signal: key + '/hides' }); }
    else if (s === 4 && goes(BEHIND, 3.6) && t > 20 && !loud) { set(0); c.act({ signal: key + '/hides' }); }
  }
  // Inside: catch, thank, carry, lay down.
  if (i < 0 || minds(c, 'novice', 0, now, true)) return;
  const step = n[key + '/novice'] ?? 0, t = (c.tick - (n[key + '/novice/t'] ?? 0)) / 30, next = (to: number, cue?: string) => { n[key + '/novice'] = to; n[key + '/novice/t'] = c.tick; if (cue) c.act({ signal: `${key}/${cue}` }); };
  if (step === 0) {
    if (!walks(c, i, name('novice', 0), INSIDE)) return;
    does(c, i, 'kneel', SLOT);
    if ((n[key + '/inside'] ?? 0) > (n[key + '/carried'] ?? 0)) next(1, 'thanks');
  } else if (step === 1) { does(c, i, 'pray', SLOT); if (t > 3) next(2, 'carries'); }
  else if (step === 2) { if (walks(c, i, name('novice', 0), CART, 0.9, 'carry')) { n[key + '/carried'] = (n[key + '/carried'] ?? 0) + 1; next(3, 'laid/' + Math.min(BOOKS, n[key + '/carried'])); } }
  else { does(c, i, 'operate', VOLUME); if (t > 3) next(0); }
}

// ---- 6. Shoes
/** Whoever has left his at the stair runs as softly as others walk. */
const barefoot = (c: C, p: PlayerState) => !!c.counters['life/shoes/' + p.id];
function shoes(c: C) {
  const g = host(c), n = c.counters;
  lies(c, 'shoes', true);
  if (!c.used('shoes')) return;
  g.s.used.splice(g.s.used.indexOf('shoes'), 1);
  // His own, and not those of a friend who stands nearer.
  const presses = (p: PlayerState) => (g.s.kit[g.playerIndex(p.id)]?.frame.buttons ?? 0) & Button.use ? 0 : 1;
  const who = c.players.filter((p) => p.health > 0 && Math.abs(p.position[1] - SHOES[1]) < 2).sort((p, q) => presses(p) - presses(q) || flat(p.position, SHOES) - flat(q.position, SHOES))[0];
  if (!who) return;
  n['life/shoes/' + who.id] = barefoot(c, who) ? 0 : 1;
  c.act({ signal: `life/shoes/${barefoot(c, who) ? 'off' : 'on'}/${who.id}` });
}

// ---- 7. The voice. The current has been gone for a week, but this has a battery, and nobody has found it.
const VOICE = 11, TIMES = 4;
export function speaks(c: C) { const t = since(c, 'life/voice'); return t >= 0 && t < VOICE && !c.used('micShot'); }
function voice(c: C) {
  const n = c.counters, said = n['life/voice/n'] ?? 0, dead = c.used('micShot'), quiet = !speaks(c);
  lies(c, 'mic', !dead && quiet && said < TIMES);
  lies(c, 'micShot', !dead);
  if (dead) { if (mark(c, 'life/voice/dead')) c.act({ signal: 'life/voice/dead' }); return; }
  n['life/voice/next'] ??= c.tick + 100 * 30;
  const pressed = c.used('mic');
  if (pressed) host(c).s.used.splice(host(c).s.used.indexOf('mic'), 1);
  if (said >= TIMES || !quiet || !(pressed || c.tick >= n['life/voice/next'])) return;
  n['life/voice'] = c.tick;
  n['life/voice/n'] = said + 1;
  n['life/voice/next'] = c.tick + 150 * 30;
  // "The library closes in fifteen minutes." In ten. In five. And then that it is closed, and good night.
  c.act({ signal: `life/voice/${said + 1}` });
  // On each of the three floors, and not on the one above them.
  for (const y of [3.18, 8.6, 13]) lure(host(c), [SPEAKER[0], y, SPEAKER[2]], 14);
}

// ---- 8. Chess by lamplight
function chess(c: C, now: Sound[]) {
  const n = c.counters, key = 'life/chess', i = man(c, 'chess'), stares = since(c, key + '/stares') >= 0 && since(c, key + '/stares') < 34, away = n[key + '/step'] === 5 && (n[key + '/t'] ?? 0) > 0;
  lies(c, 'board', !c.used('board') && (i < 0 || away));
  if (i < 0 || minds(c, 'chess', 0, now, stares)) return;
  if (c.used('board') && n[key + '/step'] === 6 && n[key + '/t'] > 30 && mark(c, key + '/stares')) c.act({ signal: key + '/stares' });
  if (!stares) return onward(c, play('chess'));
  // That was not where it stood. It is better there. It is mate in three, and he has not touched it.
  const t = since(c, key + '/stares');
  if (t === 26) c.act({ signal: key + '/mate' });
  does(c, i, t < 4 ? 'flinch' : t < 14 ? 'pray' : t < 26 ? 'kneel' : 'point', t < 26 ? CHESS.board : CHESS.far);
}

// ---- 9. The one who counts
function tally(c: C, now: Sound[]) {
  const n = c.counters, key = 'life/tally', g = host(c), him = c.boss('archivist'), j = him ? g.s.army.view.id.indexOf(him.id) : -1, v = g.s.army.view;
  if (mark(c, key)) c.act({ person: 'tally', kind: 'student', at: TALLY });
  const p = c.person('tally'), gave = c.used('lookout');
  if (!p || since(c, key + '/out') >= 0) return lies(c, 'lookout', false);
  // Somebody makes a noise on his stair, or it rings: then he was never there.
  const loud = alarmed(c) || now.some((s) => s.reach > 8 && Math.abs(s.at[1] - TALLY[1]) < 2.9 && flat(s.at, TALLY) < 16);
  if (loud) { if (since(c, key + '/hides') < 0 || since(c, key + '/hides') >= 45) c.act({ signal: key + '/hides' }); n[key + '/hides'] = c.tick; }
  const hides = since(c, key + '/hides') >= 0 && since(c, key + '/hides') < 45;
  lies(c, 'lookout', !gave && !hides);
  if (gave && mark(c, key + '/gives')) c.act({ reward: 'bottle', at: by(TALLY, -0.9, -0.5) });
  if (hides) { n[key + '/says'] = 0; return; }
  // He comes no nearer to the door above than the end of his round. Everybody else needs luck to know when.
  const near = j >= 0 && g.s.army.hp[j] > 0 && Math.hypot(v.x[j] - areas.southUp.center[0], v.z[j] - 84) < (n[key + '/says'] === 2 ? 38 : 33), says = near ? 2 : 1;
  if (n[key + '/says'] !== says) { n[key + '/says'] = says; c.act({ signal: key + (near ? '/holds' : '/waves') }); }
  // Take the stair to the exit when the landing is clear.
  if (gave && since(c, key + '/gives') > 40 && !c.near(TALLY, 16) && !c.sees(TALLY, 60)) {
    const at: Vec3 = [-372, 0, 58];
    c.act({ person: p.id, to: [at[0], g.world.groundHeight(at[0], at[2], 3), at[2]], pace: 'run' });
    n[key + '/out'] = c.tick;
    c.act({ signal: key + '/out' });
  }
}

// ---- 10. The only music in the house
/** Out of a speaker as big as a thumbnail, and in this hall it is an orchestra. */
function music(c: C) { const t = since(c, 'life/phones/loud'); return t >= 0 && t < 9; }
function phones(c: C, now: Sound[]) {
  const n = c.counters, key = 'life/phones', i = man(c, 'phones'), pulled = c.used('plug');
  lies(c, 'plug', !pulled && !alarmed(c));
  if (pulled && mark(c, key + '/loud')) c.act({ signal: key + '/loud' });
  if (since(c, key + '/loud') === 9) c.act({ signal: key + '/off' });
  if (i < 0 || minds(c, 'phones', 0, now, true)) return;
  const t = since(c, key + '/loud');
  if (t < 0) {
    // He keeps time on the table, and every half minute he forgets himself and hums.
    const beat = (c.tick / 30) % 30;
    if (c.tick % 900 === 0) c.act({ signal: key + '/hums' });
    return does(c, i, beat < 4 ? 'cheer' : beat < 16 ? 'sit' : 'operate', PHONES.plug);
  }
  // Which of the buttons is it. Not that one. Nine seconds are long.
  if (t < 9) return does(c, i, t < 1 ? 'flinch' : 'operate', PHONES.plug);
  does(c, i, t < 14 ? 'cower' : 'pray', PHONES.plug);
}

/** All of it, every tick, in every act that has the house in it. */
export function life(c: C) {
  if (mark(c, 'life')) for (const p of plays) p.men.forEach(({ unit, at, yaw }, k) => c.act({ spawn: { unit, at, group: name(p.id, k), pose: 'work', yaw, fixed: true, contingent: 'lantern' } }));
  const now = sounds(hushed(c));
  exam(c, now);
  chest(c, now);
  sleeper(c);
  priest(c, now);
  slotted(c, now);
  shoes(c);
  voice(c);
  chess(c, now);
  tally(c, now);
  phones(c, now);
}
/** What of it can be used. When, is decided above. */
export const things = [
  { id: 'exam', says: 'Take the page', at: by(EXAM.page, 0, 0, 0.1), via: 'use' as const, radius: 1.7, actions: [{ signal: 'life/exam/taken' }] },
  { id: 'strap', says: 'Cut the strap', at: by(CARRY[0], 0, 0, 0.3), via: 'use' as const, radius: 1.9, work: 1.5, actions: [{ signal: 'life/chest/cut' }] },
  { id: 'blanket', says: 'Cover him', at: by(SLEEPER, 0, 0, 0.4), via: 'use' as const, radius: 1.8, actions: [] },
  { id: 'volume', says: 'Take the book', at: VOLUME, via: 'use' as const, radius: 1.8, actions: [{ signal: 'life/priest/volume' }] },
  { id: 'gap', says: 'Put the book back', at: GAP, via: 'use' as const, radius: 1.7, actions: [{ signal: 'life/priest/back' }] },
  { id: 'slot', says: 'Push a book through', at: by(SLOT, 0, 0.6), via: 'use' as const, radius: 1.6, repeat: true, actions: [] },
  { id: 'shoes', says: 'Your shoes', at: by(SHOES, 0, 0, 0.3), via: 'use' as const, radius: 1.7, repeat: true, actions: [] },
  { id: 'mic', says: 'Make an announcement', at: MIC, via: 'use' as const, radius: 1.9, repeat: true, actions: [] },
  { id: 'micShot', at: MIC, via: 'shot' as const, radius: 0.3, actions: [] },
  { id: 'board', says: 'Move a piece', at: by(CHESS.board, 0, 0, 0.1), via: 'use' as const, radius: 1.7, actions: [{ signal: 'life/chess/moved' }] },
  { id: 'lookout', says: 'Take his bottle', at: by(TALLY, 0, 0, 1.1), via: 'use' as const, radius: 1.9, actions: [{ signal: 'life/tally/takes' }] },
  { id: 'plug', says: 'Pull the plug', at: PHONES.plug, via: 'use' as const, radius: 1.8, actions: [] },
];
