import type { Game } from './index.ts';
import type { MissionContext } from './mission.ts';
import type { SoldierView, Vec3 } from '../shared/types.ts';
import { stepTo, turnTo } from './lure.ts';
import { pose, poses } from './roles.ts';
import { anim, type State } from './state.ts';

// What a soldier does with his hands while nothing is wrong: he writes, mends a net, sleeps, saws with a friend. A mission
// says who and what, by the name of his place or by a signal, and calls gestures() in every tick. The rest is decided here:
// whoever is startled gets up out of it first, slowly with full hands, and the sleeper last. See tools/characters/army/GESTURES.md.
//
// It is an array beside `pose` in the view, so the rest of the army still sees a man who sits or stands guard. It is made
// when the first man does something, goes to every friend with the snapshot, and is in every save.

interface Kind {
  /** Number in CrowdPose of characters/army/index.ts. The client looks it up there. */
  shown: number;
  /** Where he has to get up from. */
  from: 'feet' | 'knees' | 'ground' | 'lying' | 'ledge' | 'water';
  /** He has to put something down first. */
  full?: true;
  /** He may walk with it. */
  walks?: true;
  /** Hears nothing for a while. */
  sleeps?: true;
  /** He cannot get up. A shot changes nothing about that. */
  stays?: true;
  /** What a second man does, face to face with him so many metres away. 0: he hangs over his shoulder. */
  pair?: string;
  gap?: number;
  /** Over by itself after so many ticks, which take him so many metres back. */
  once?: number;
  back?: number;
}
const kinds = {
  kneel: { shown: 8, from: 'knees' },
  cheer: { shown: 9, from: 'feet' },
  sleep: { shown: 10, from: 'lying', sleeps: true },
  cook: { shown: 11, from: 'knees', full: true },
  nap: { shown: 12, from: 'ground', sleeps: true },
  pray: { shown: 13, from: 'knees' },
  chat: { shown: 14, from: 'feet' },
  load: { shown: 15, from: 'feet', full: true },
  groom: { shown: 16, from: 'feet' },
  dice: { shown: 17, from: 'knees' },
  write: { shown: 18, from: 'ground', full: true },
  mend: { shown: 19, from: 'ground', full: true },
  stare: { shown: 20, from: 'feet' },
  haul: { shown: 21, from: 'feet', full: true },
  dazed: { shown: 22, from: 'knees' },
  phone: { shown: 23, from: 'feet' },
  /** In water deeper than he is tall. He has to be moved by whoever wants him to get anywhere. */
  swim: { shown: 33, from: 'water', walks: true },
  float: { shown: 34, from: 'water', walks: true },
  hurt: { shown: 35, from: 'lying', stays: true },
  /** In both hands, standing or on his way. */
  tray: { shown: 36, from: 'feet', full: true, walks: true },
  shield: { shown: 37, from: 'feet', full: true, walks: true },
  parcel: { shown: 38, from: 'feet', full: true, walks: true },
  shoulder: { shown: 39, from: 'feet', full: true, walks: true, pair: 'slung', gap: 0 },
  slung: { shown: 40, from: 'ground', walks: true },
  sweep: { shown: 41, from: 'feet', full: true },
  saw: { shown: 42, from: 'feet', full: true, pair: 'sawn', gap: 2.1 },
  sawn: { shown: 43, from: 'feet', full: true },
  /** On one knee before a box, which comes with him. */
  hammer: { shown: 44, from: 'knees', full: true },
  /** 0.3 m from the edge, facing out. */
  ledge: { shown: 45, from: 'ledge' },
  drink: { shown: 46, from: 'feet', full: true },
  laces: { shown: 47, from: 'knees' },
  /** One step back in fright. */
  back: { shown: 48, from: 'feet', once: 27, back: 0.5 },
  /** On one knee, holding something small up to the light. */
  tend: { shown: 49, from: 'knees' },
  /** Signs on a door or a wall 0.67 m before him. */
  chalk: { shown: 50, from: 'feet' },
  /** Giving up. mercy.ts shows them by itself, because these men are not at peace. */
  letGo: { shown: 51, from: 'feet' },
  beg: { shown: 52, from: 'knees' },
  handsUp: { shown: 53, from: 'feet', walks: true },
  /** Of their own accord, pastime.ts: at a fire, 0.95 m before him if he feeds it; two who quarrel; at the side of a car 0.42 m before him. */
  warm: { shown: 54, from: 'feet' },
  stoke: { shown: 55, from: 'knees', full: true },
  argue: { shown: 56, from: 'feet' },
  answer: { shown: 57, from: 'feet' },
  peek: { shown: 58, from: 'feet' },
  /** Backwards with a chest, and the one who pushes it, 1.86 m from him. Whoever asks for it moves them. */
  drag: { shown: 59, from: 'feet', full: true, walks: true },
  push: { shown: 60, from: 'feet', walks: true },
  /** duo.ts. Asleep on his feet with both hands on the spear, and what a friend does about it, who keeps his weapon as well. Two who bet, 1.15 m apart. */
  doze: { shown: 61, from: 'feet' },
  kick: { shown: 62, from: 'feet', once: 108 },
  bet: { shown: 63, from: 'feet' },
} as const satisfies Record<string, Kind>;
export type Gesture = keyof typeof kinds;
export const GESTURES = Object.keys(kinds) as Gesture[];
const kindOf = (g: Gesture): Kind => kinds[g];
export const shownAs = (g: Gesture) => kindOf(g).shown;

/** The view with the array of this file. Undefined until somebody in this mission does something. */
export type Gestured = SoldierView & { gesture?: Uint8Array };

type Place = Vec3 | string;
/** One line of a mission's list: who does what, and from when to when. */
export interface Cue {
  /** By his place: whoever idles closest to it, at most 3 m away. With a gesture for two the next one joins in. */
  at?: Place;
  /** Or everybody of a group. */
  group?: string;
  does: Gesture;
  /** The signal that begins it. Omitted: from the start, or as soon as he is there. A signal given again begins it again. */
  from?: string;
  /** The signal that ends it. He gets up in peace. */
  until?: string;
  /** Or so many seconds after `from`. */
  seconds?: number;
  /** What he turns to. */
  look?: Place;
}
interface Doing {
  id: number;
  slot: number;
  does: Gesture;
  /** Number of the line in the list, or -1 if a mission asked for it by hand. */
  cue: number;
  /** up: he has been startled, and does not sit down again as if nothing had happened. */
  stage: 'does' | 'late' | 'rises' | 'up';
  since: number;
  until: number;
  /** The pose that whoever startled him wanted. */
  then: number;
  /** Nobody startled him: it is over because it was finished, and he is free for the next thing. */
  peace?: true;
  yaw?: number;
  /** Something has startled him, and he has not answered it yet. */
  hears?: true;
  /** Whom he does it with. */
  mate?: number;
  /** Where he has to stand first. */
  to?: Vec3;
  x: number;
  z: number;
}
interface Doings { list: Doing[]; at: number }
/** Made when somebody asks for the first time. Plain data in g.s, so it is saved and restored with everything else. */
function doings(g: Game): Doings {
  const s = g.s as State & { gestures?: Doings };
  return (s.gestures ??= { list: [], at: -1 });
}
const GUARD = 3,
  FLEES = 7,
  WALKING = 8,
  STOREY = 1.6;
/** Ticks it takes to stand up, and the numbers of the movement in CrowdPose with empty and with full hands. The clips are as long. */
const RISE = {
  feet: [9, 0, 26],
  knees: [24, 27, 28],
  ground: [33, 29, 30],
  lying: [51, 31, 31],
  ledge: [33, 32, 32],
  water: [1, 0, 0],
} as const;
const PUTS_DOWN = 14;
/** Metres in a tick, on the way to where he has to stand. */
const PACE = 1.1 / 30;

export function show(g: Game, i: number, shown: number) {
  const v = g.s.army.view as Gestured;
  (v.gesture ??= new Uint8Array(v.id.length))[i] = shown;
}
/** Own to the man and the moment, without the shared dice. */
function own(g: Game, d: Doing) {
  let h = Math.imul(d.id + 1, 0x9e3779b1) ^ Math.imul(d.since + 3, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
const free = (g: Game, i: number) => {
  const a = g.s.army,
    v = a.view;
  return a.hp[i] > 0 && !v.engine[i] && !(v.flags[i] & 8) && !a.climb[i] && !a.thrown[i] && !a.dazed[i] && a.diver[i] !== 2;
};
/** What gesture() has noted about him: how far he is with it, and `to` while he is still on his way there. */
export const doing = (g: Game, i: number): Readonly<Pick<Doing, 'does' | 'stage' | 'to'>> | undefined => doingOf(g, i);
const doingOf = (g: Game, i: number) => (g.s as State & { gestures?: Doings }).gestures?.list.find((d) => d.slot === i && d.id === g.s.army.view.id[i]);

/** What he does with his hands right now. '' for nothing, or while he gets up. */
export function gestureOf(g: Game, i: number): Gesture | '' {
  const d = doingOf(g, i);
  return d && (d.stage === 'does' || d.stage === 'late') ? d.does : '';
}
/** How he sits or stands with it, for whoever wants to disturb him a little. bound: he cannot let go of it, or somebody else depends on him. */
export function stance(g: Game, i: number): { from: Kind['from']; full: boolean; bound: boolean } | undefined {
  const d = doingOf(g, i);
  if (!d || d.stage === 'up') return undefined;
  const k = kindOf(d.does);
  return { from: k.from, full: !!k.full, bound: d.stage !== 'does' || !!(k.once || k.stays || k.sleeps) || d.mate !== undefined };
}
/** By hand: man number i does this, or with null nothing any more. May be said in every tick, for example by a scene that leads its
 * people itself. True: he does it; with null, his hands are free. False: he is still getting up, or cannot. Do not walk him anywhere then. */
export function gesture(g: Game, i: number, does: Gesture | null, more: { cue?: number; yaw?: number; until?: number; mate?: number; to?: Vec3 } = {}) {
  const { list } = doings(g),
    { view: v, passive } = g.s.army;
  let d = doingOf(g, i);
  if (!does) {
    if (d?.stage === 'does') finish(g, d);
    else if (d?.stage === 'up') list.splice(list.indexOf(d), 1);
    else return !d;
    return d.stage === 'up';
  }
  if (d && d.does === does && d.cue === (more.cue ?? -1)) {
    if (more.yaw !== undefined) d.yaw = more.yaw;
    return d.stage === 'does';
  }
  // Only somebody who has nothing else to do.
  if (!free(g, i) || !v.pose[i] || v.pose[i] === FLEES || (d && d.stage !== 'does' && d.stage !== 'up')) return false;
  // From the ground to his feet, or with something in his hands: one after the other.
  if (d?.stage === 'does' && (kindOf(d.does).full || kindOf(d.does).from !== kindOf(does).from)) {
    finish(g, d);
    return false;
  }
  if (d) list.splice(list.indexOf(d), 1);
  d = { id: v.id[i], slot: i, does, cue: more.cue ?? -1, stage: 'does', since: g.s.time, until: more.until ?? 0, then: GUARD, yaw: more.yaw, mate: more.mate, to: more.to, x: v.x[i], z: v.z[i] };
  list.push(d);
  passive[i] = 1;
  // Nobody walks anywhere sitting.
  if (more.to && v.pose[i] !== GUARD) v.pose[i] = WALKING;
  show(g, i, more.to ? 0 : shownAs(does));
  if (kindOf(does).once) v.anim[i] = anim.getUp;
  return true;
}

/** Something has reached him, or it is simply over. `late`: ticks until he believes it. */
function rise(g: Game, d: Doing, late: number) {
  d.stage = 'late';
  d.until = g.s.time + late;
}
function finish(g: Game, d: Doing) {
  rise(g, d, 0);
  d.peace = true;
}
function risen(d: Doing) {
  const k = kindOf(d.does);
  return RISE[k.from][0] + (k.full ? PUTS_DOWN : 0);
}
/** Ticks from the moment something reaches him until he stands with empty hands: at least, at most. For tests, and for authors. */
export function slowness(does: Gesture): [least: number, most: number] {
  const k = kindOf(does),
    up = RISE[k.from][0] + (k.full ? PUTS_DOWN : 0);
  return k.sleeps ? [45 + up, 75 + up] : [4 + up, 13 + up];
}

/** Has anything about him changed that he would not have wanted? */
function disturbed(g: Game, d: Doing) {
  const a = g.s.army,
    v = a.view,
    i = d.slot;
  if (!v.pose[i] || v.pose[i] === FLEES || a.startle[i] || a.flinch[i]) return true;
  if (g.s.lures.some((l) => l.slot === i && l.stage !== 'hear')) return true;
  return !kindOf(d.does).walks && Math.hypot(v.x[i] - d.x, v.z[i] - d.z) > 0.03;
}
function over(g: Game, d: Doing) {
  show(g, d.slot, 0);
  d.stage = 'up';
}
/** On the way to where he has to stand. If there is no way, here is as good as there. */
function goes(g: Game, d: Doing, to: Vec3) {
  const v = g.s.army.view,
    i = d.slot,
    x = v.x[i],
    z = v.z[i],
    far = Math.hypot(x - to[0], z - to[2]);
  if (far > 0.05) {
    stepTo(g, i, to, Math.min(PACE, far), i);
    v.anim[i] = anim.walk;
    v.phase[i] = (v.phase[i] + 0.025) % 1;
    // Whoever carries a wall of wood needs a moment before he moves at all.
    const been = g.s.time - d.since;
    if (been < 12 || (been < 240 && Math.hypot(v.x[i] - x, v.z[i] - z) > 0.004)) return;
  }
  delete d.to;
  if (v.pose[i] === WALKING) v.pose[i] = GUARD;
  v.anim[i] = anim.idle;
  show(g, i, shownAs(d.does));
}
/** Over a shoulder one goes where the other goes. */
function rides(g: Game, d: Doing, mate: Doing) {
  const v = g.s.army.view,
    i = d.slot,
    j = mate.slot;
  // The others make room for each other. Whoever stands under a load does not.
  if (v.anim[i] !== anim.walk && v.anim[i] !== anim.run && Math.hypot(v.x[i] - d.x, v.z[i] - d.z) < 0.09) {
    v.x[i] = d.x;
    v.z[i] = d.z;
  }
  v.x[j] = v.x[i];
  v.y[j] = v.y[i];
  v.z[j] = v.z[i];
  v.yaw[j] = v.yaw[i];
  // For the engine the two are one body: authority.ts.
  g.s.counters[`saddle/${v.id[j]}`] = g.s.time;
}
/** Metres back after so many seconds. The same curve as gone() in tools/characters/army/gestures.py, or his feet slide. */
const gone = (kind: Kind, ticks: number) => {
  const u = Math.max(0, Math.min(1, (ticks / 30 - 0.07) / 0.6));
  return (kind.back ?? 0) * u * u * (3 - 2 * u);
};
function stepsBack(g: Game, d: Doing, kind: Kind) {
  const v = g.s.army.view,
    w = g.world,
    i = d.slot,
    t = g.s.time - d.since,
    by = gone(kind, t) - gone(kind, t - 1),
    x = v.x[i] + Math.sin(v.yaw[i]) * by,
    z = v.z[i] + Math.cos(v.yaw[i]) * by,
    y = w.groundHeight(x, z, v.y[i] + 0.42);
  // A wall behind him, or nothing at all.
  if (by > 0 && Math.abs(y - v.y[i]) < 0.45 && !w.blocked(x, y, z, 0.28, 1.6)) {
    v.x[i] = x;
    v.y[i] = y;
    v.z[i] = z;
  }
  if (t < (kind.once ?? 0) && v.pose[i]) return true;
  show(g, i, 0);
  v.anim[i] = anim.idle;
  return false;
}
/** One tick of one man. False: forget him. */
function tick(g: Game, d: Doing) {
  const { time, army: a, lures } = g.s,
    v = a.view,
    i = d.slot;
  if (v.id[i] !== d.id) return false;
  if (!(a.hp[i] > 0)) {
    show(g, i, 0);
    return false;
  }
  if (d.stage === 'up') return true;
  // Thrown over, lifted, or on a ladder: that is stronger than anything here.
  if (!free(g, i)) {
    over(g, d);
    return true;
  }
  const mate = d.mate === undefined ? undefined : doings(g).list.find((o) => o.id === d.mate);
  if (d.stage === 'does') {
    const kind = kindOf(d.does);
    if (kind.stays && (v.pose[i] || a.hp[i] < a.max[i])) {
      // A wound wakes a man who sits or lies about, anew in every tick. See nerve.ts. This is as well as he gets.
      a.max[i] = Math.min(a.max[i], a.hp[i]);
      if (!v.pose[i]) pose(g, i, 'guard');
      a.startle[i] = a.flinch[i] = 0;
      a.steady[i] = Math.max(a.steady[i], time + 3);
    }
    if (kind.once) return stepsBack(g, d, kind);
    const woken = disturbed(g, d),
      alone = d.mate !== undefined && mate?.stage !== 'does';
    if (!woken && ((d.until && time >= d.until) || (alone && mate?.peace))) finish(g, d);
    else if (woken || alone) rise(g, d, kindOf(d.does).sleeps ? 45 + Math.floor(own(g, d) * 31) : 4 + Math.floor(own(g, d) * 10));
    else {
      if (d.to) goes(g, d, d.to);
      else if (d.yaw !== undefined) turnTo(g, i, d.yaw, 0.12);
      if (kind.gap === 0 && mate) rides(g, d, mate);
      d.x = v.x[i];
      d.z = v.z[i];
      return true;
    }
  }
  if (d.peace && disturbed(g, d)) delete d.peace;
  // Until he is up nobody gets anything else out of him. What was wanted of him he does afterwards.
  if (v.pose[i] !== GUARD || !a.passive[i]) {
    if (v.pose[i] !== GUARD) d.then = v.pose[i];
    v.pose[i] = GUARD;
    a.passive[i] = 1;
  }
  // What he makes of it he decides on his feet: nerve.ts gets its turn when he is up.
  if (a.startle[i] || a.hp[i] < a.max[i]) d.hears = true;
  if (d.hears) a.startle[i] = 2;
  d.x = v.x[i];
  d.z = v.z[i];
  for (const l of lures) if (l.slot === i && l.stage !== 'hear') l.until++;
  for (const q of g.s.acts.squads) if (i >= q.first && i < q.first + q.count && q.pause < time + 5) q.pause = time + 5;
  if (d.stage === 'late') {
    if (time < d.until) return true;
    d.stage = 'rises';
    d.until = time + risen(d);
    const { from, full } = kindOf(d.does);
    show(g, i, d.to ? 0 : RISE[from][full ? 2 : 1]);
    // Down from the shoulder, beside him who had him on it.
    if (d.does === 'slung' && !g.world.blocked(v.x[i] + Math.cos(v.yaw[i]) * 0.7, v.y[i], v.z[i] - Math.sin(v.yaw[i]) * 0.7, 0.28, 1.6)) {
      d.x = v.x[i] += Math.cos(v.yaw[i]) * 0.7;
      d.z = v.z[i] -= Math.sin(v.yaw[i]) * 0.7;
    }
  }
  v.anim[i] = anim.getUp;
  if (time < d.until) return true;
  over(g, d);
  v.anim[i] = anim.idle;
  if (d.hears) a.startle[i] = 1;
  if (d.then === GUARD) return !d.peace;
  // Whoever wanted him gets him now.
  if (d.then === 0) {
    const { flinch, roused, calm } = a,
      was = [flinch[i], roused[i], calm[i]];
    pose(g, i, 'join');
    [flinch[i], roused[i], calm[i]] = was;
  } else pose(g, i, poses[d.then] as 'patrol');
  return !d.peace;
}

const told = (g: Game, id: string) => g.s.told.find((t) => t.id === id)?.at ?? -1;
/** Whoever idles closest to a place and is not taken. */
function idler(g: Game, at: Vec3, not: number) {
  const { view: v } = g.s.army;
  let best = -1,
    least = 3;
  for (let i = 0; i < v.count; i++) {
    if (i === not || !v.pose[i] || v.pose[i] === FLEES || Math.abs(v.y[i] - at[1]) > STOREY || !free(g, i)) continue;
    const far = Math.hypot(v.x[i] - at[0], v.z[i] - at[2]);
    if (far < least && !doingOf(g, i)) [least, best] = [far, i];
  }
  return best;
}
const facing = (g: Game, i: number, to: readonly number[]) => Math.atan2(g.s.army.view.x[i] - to[0], g.s.army.view.z[i] - to[2]);
function begin(g: Game, cue: Cue, n: number, since: number) {
  const { list } = doings(g),
    v = g.s.army.view,
    look = cue.look === undefined ? undefined : g.point(cue.look),
    until = cue.seconds ? since + Math.round(cue.seconds * 30) : 0,
    { pair } = kindOf(cue.does);
  if (cue.group !== undefined) {
    const code = g.s.army.groups.indexOf(cue.group);
    if (code > 0) for (let i = 0; i < v.count; i++) if (g.s.army.group[i] === code && !doingOf(g, i)) gesture(g, i, cue.does, { cue: n, until, yaw: look && facing(g, i, look) });
    return;
  }
  if (cue.at === undefined || list.some((d) => d.cue === n)) return;
  const at = g.point(cue.at),
    i = idler(g, at, -1);
  if (i < 0) return;
  if (!pair) {
    gesture(g, i, cue.does, { cue: n, until, yaw: look && facing(g, i, look) });
    return;
  }
  const j = idler(g, at, i);
  if (j >= 0) together(g, i, j, cue.does, { cue: n, until });
}
/** Two do something that takes two: `saw`, or `shoulder`, where the second one is carried. They go to their places first. */
export function together(g: Game, i: number, j: number, does: Gesture, more: { cue?: number; until?: number } = {}) {
  const v = g.s.army.view,
    { pair } = kindOf(does);
  if (!pair) return;
  const { gap = 0 } = kindOf(does);
  if (!gap) {
    gesture(g, i, does, { ...more, mate: v.id[j] });
    gesture(g, j, pair as Gesture, { ...more, mate: v.id[i] });
    return;
  }
  // Both of them half of what is missing between them.
  const p: Vec3 = [v.x[j], v.y[j], v.z[j]],
    q: Vec3 = [v.x[i], v.y[i], v.z[i]],
    far = Math.max(0.01, Math.hypot(p[0] - q[0], p[2] - q[2])),
    k = (far - gap) / 2 / far,
    [dx, dz] = [(p[0] - q[0]) * k, (p[2] - q[2]) * k];
  gesture(g, i, does, { ...more, yaw: facing(g, i, p), mate: v.id[j], to: [q[0] + dx, q[1], q[2] + dz] });
  gesture(g, j, pair as Gesture, { ...more, yaw: facing(g, j, q), mate: v.id[i], to: [p[0] - dx, p[1], p[2] - dz] });
}

/** A person of the mission carries a bowl in both hands, and walks slowly with it so that nothing spills, or a parcel under the arm, at the
 * pace of everybody. null: it has been given away.
 * Send him with `{ person, to, pace: 'walk' }`. */
export function carries(ctx: MissionContext | Game, id: string, what: 'bowl' | 'parcel' | null, metres = what === 'bowl' ? 0.8 : undefined) {
  const g = game(ctx),
    h: Carrier | undefined = g.runtime.person(id);
  if (!h) return;
  if (what) h.holds = what;
  else delete h.holds;
  if (what && metres !== undefined) h.pace = metres;
  else delete h.pace;
}
/** What a person of the simulation has besides the usual. Both travel with the snapshot and are saved. */
export type Carrier = NonNullable<State['people']>[number] & { holds?: 'bowl' | 'parcel'; pace?: number };
/** errands.ts has just taken him one step on at the pace of everybody. The rest of it he gives back. */
function slowly(g: Game) {
  for (const h of g.s.people as Carrier[]) {
    const e = h.pace === undefined ? undefined : g.s.errands[h.id];
    if (e && !e.run) e.done -= Math.max(0, WALK - h.pace!) / 30;
  }
}
const WALK = 1.4;
const game = (ctx: MissionContext | Game) => ('g' in ctx ? (ctx as unknown as { g: Game }).g : (ctx as Game));

/** In every tick of a mission that uses gestures, for example in an act's `done` or a beat's `when`. A second call in the same tick only adds its list. */
export function gestures(ctx: MissionContext | Game, cues: readonly Cue[] = []) {
  const g = game(ctx),
    all = doings(g),
    { time } = g.s;
  if (all.at !== time) {
    all.at = time;
    // Also while nobody does anything: a friend who is told nothing about it keeps what he saw before the last save came back.
    (g.s.army.view as Gestured).gesture ??= new Uint8Array(g.s.army.view.id.length);
    slowly(g);
    let gone = 0;
    for (const d of all.list) if (!tick(g, d)) d.id = -++gone;
    if (gone) all.list = all.list.filter((d) => d.id >= 0);
  }
  cues.forEach((cue, n) => {
    const from = cue.from === undefined ? 0 : told(g, cue.from),
      until = cue.until === undefined ? -1 : told(g, cue.until),
      on = from >= 0 && until < Math.max(from, 0) && !(cue.seconds && time >= from + cue.seconds * 30),
      mine = all.list.filter((d) => d.cue === n);
    if (!on) {
      for (const d of mine) if (d.stage === 'does') finish(g, d);
      return;
    }
    // The same signal once more, later than he was startled.
    for (const d of mine) if (d.stage === 'up' && cue.from !== undefined && from > d.since && from >= d.until) all.list.splice(all.list.indexOf(d), 1);
    if (cue.seconds) for (const d of mine) if (d.stage === 'does') d.until = from + Math.round(cue.seconds * 30);
    // Nobody there yet: it is enough to look three times a second.
    if (time - from > 1 && (time + n) % 10) return;
    if (!mine.length || cue.group !== undefined || mine.some((d) => !all.list.includes(d))) begin(g, cue, n, from);
  });
}
