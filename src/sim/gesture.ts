import type { Game } from './index.ts';
import type { MissionContext } from './mission.ts';
import type { SoldierView, Vec3 } from '../shared/types.ts';
import { turnTo } from './lure.ts';
import { pose } from './roles.ts';
import { anim, type State } from './state.ts';

// What a soldier does with his hands while nothing is wrong: he writes, mends a net, sleeps, saws with a friend. A mission
// says who and what, by the name of his place or by a signal, and calls gestures() in every tick. The rest is decided here:
// whoever is startled gets up out of it first, slowly with full hands, and the sleeper last. See gesture.md.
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
  /** What a second man does, face to face with him, or `on` him. */
  pair?: string;
  on?: true;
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
  /** Whom he does it with. */
  mate?: number;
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
  STOREY = 1.6;
/** Ticks it takes to stand up, and the number of the movement in CrowdPose. */
const RISE = { feet: [9, 26], knees: [24, 27], ground: [33, 28], lying: [51, 29], ledge: [27, 30], water: [1, 0] } as const;
const PUTS_DOWN = 14;

function show(g: Game, i: number, shown: number) {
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
const doingOf = (g: Game, i: number) => (g.s as State & { gestures?: Doings }).gestures?.list.find((d) => d.slot === i && d.id === g.s.army.view.id[i]);

/** What he does with his hands right now. '' for nothing, or while he gets up. */
export function gestureOf(g: Game, i: number): Gesture | '' {
  const d = doingOf(g, i);
  return d && (d.stage === 'does' || d.stage === 'late') ? d.does : '';
}
/** By hand: man number i begins this, or ends it in peace with null. May be said in every tick. False: he has been startled out of it, or can't. */
export function gesture(g: Game, i: number, does: Gesture | null, more: { cue?: number; yaw?: number; until?: number; mate?: number } = {}) {
  const { list } = doings(g),
    { view: v, passive } = g.s.army;
  let d = doingOf(g, i);
  if (!does) {
    if (d?.stage === 'does') finish(g, d);
    else if (d?.stage === 'up') list.splice(list.indexOf(d), 1);
    return true;
  }
  if (d && d.does === does && d.cue === (more.cue ?? -1)) {
    if (more.yaw !== undefined) d.yaw = more.yaw;
    return d.stage === 'does';
  }
  // Only somebody who has nothing else to do.
  if (!free(g, i) || !v.pose[i] || v.pose[i] === FLEES || (d && d.stage !== 'does' && d.stage !== 'up')) return false;
  if (d) list.splice(list.indexOf(d), 1);
  d = { id: v.id[i], slot: i, does, cue: more.cue ?? -1, stage: 'does', since: g.s.time, until: more.until ?? 0, then: GUARD, yaw: more.yaw, mate: more.mate, x: v.x[i], z: v.z[i] };
  list.push(d);
  passive[i] = 1;
  show(g, i, shownAs(does));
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
  const mate = d.mate === undefined ? undefined : doings(g).list.find((o) => o.id === d.mate && o.does === (kindOf(d.does).pair ?? o.does) || (o.id === d.mate && kindOf(o.does).pair === d.does));
  if (d.stage === 'does') {
    const woken = disturbed(g, d),
      alone = d.mate !== undefined && mate?.stage !== 'does';
    if (woken || alone) rise(g, d, kindOf(d.does).sleeps ? 45 + Math.floor(own(g, d) * 31) : 4 + Math.floor(own(g, d) * 10));
    else if (d.until && time >= d.until) finish(g, d);
    else {
      if (d.yaw !== undefined) turnTo(g, i, d.yaw, 0.12);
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
  d.x = v.x[i];
  d.z = v.z[i];
  for (const l of lures) if (l.slot === i && l.stage !== 'hear') l.until++;
  for (const q of g.s.acts.squads) if (i >= q.first && i < q.first + q.count && q.pause < time + 5) q.pause = time + 5;
  if (d.stage === 'late') {
    if (time < d.until) return true;
    d.stage = 'rises';
    d.until = time + risen(d);
    show(g, i, RISE[kindOf(d.does).from][1]);
  }
  v.anim[i] = anim.getUp;
  if (time < d.until) return true;
  over(g, d);
  v.anim[i] = anim.idle;
  if (d.then === GUARD) return !d.peace;
  // He is up, and answers whatever it was.
  if (d.then === 0) {
    const { startle, flinch, roused, calm } = a,
      was = [startle[i], flinch[i], roused[i], calm[i]];
    pose(g, i, 'join');
    [startle[i], flinch[i], roused[i], calm[i]] = was;
  } else pose(g, i, d.then === FLEES ? 'flee' : 'patrol');
  return true;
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
  if (j < 0) return;
  const p = [v.x[j], v.y[j], v.z[j]],
    q = [v.x[i], v.y[i], v.z[i]];
  gesture(g, i, cue.does, { cue: n, until, yaw: facing(g, i, p), mate: v.id[j] });
  gesture(g, j, pair as Gesture, { cue: n, until, yaw: facing(g, j, q), mate: v.id[i] });
}

/** In every tick of a mission that uses gestures, for example in an act's `done` or a beat's `when`. A second call in the same tick only adds its list. */
export function gestures(ctx: MissionContext | Game, cues: readonly Cue[] = []) {
  const g = 'g' in ctx ? (ctx as unknown as { g: Game }).g : (ctx as Game),
    all = doings(g),
    { time } = g.s;
  if (all.at !== time) {
    all.at = time;
    // Also while nobody does anything: a friend who is told nothing about it keeps what he saw before the last save came back.
    (g.s.army.view as Gestured).gesture ??= new Uint8Array(g.s.army.view.id.length);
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
