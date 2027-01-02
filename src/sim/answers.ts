import type { Game } from './index.ts';
import { inHand } from './hand.ts';
import type { PlayerState, UnitId, Vec3 } from '../shared/types.ts';
import type { Pressure } from './mission.ts';
import type { Goal, Option, Sentence } from './choice.ts';
import { levelOf } from './difficulty.ts';
import { hidden } from './director.ts';
import { along, spot, wake, type Squad } from './population.ts';
import { anim, unit as U, type State } from './state.ts';
import type { HabitId } from '../shared/habits.ts';
import { habitOf, LESSON } from './habits.ts';
import { HOLD, hold } from './nerve.ts';
import { guardOf } from './pressure.ts';
import { fit } from '../shared/stride.ts';
import { onWay, type Walk } from './legs.ts';

// What the army does about a habit: section 3 of docs/DIRECTOR.md. One can see it before it works, it makes sense for
// men with swords, and it opens another door. It changes who comes and how they stand, never how strong they are, and
// no way of playing becomes useless: a grenade still kills whoever stands beside it. They only stop standing beside it.
// Nothing here brings anybody. The director does, and asks answered() before and placed() afterwards.

export interface Answer {
  /** An answer has the name of the habit it is for. */
  id: HabitId;
  /** For designers, hints and the lab: what a player sees, and what it opens. */
  shows: string;
  opens: string;
  /** Said by a friend, once in a mission, a second after a soldier's shout. */
  line: string;
  /** What a group that carries it wants. Left out: whatever the director has in mind. */
  goal?: Goal;
}
/** In the order in which they are preferred when two habits are equally strong. */
export const ANSWERS: readonly Answer[] = [
  {
    id: 'still',
    shows: 'Arms go up, pots fly, and a grey wall stands between you and them. Then they come.',
    opens: 'They cannot see you either. Leave, and they storm an empty corner. The throwers stand in front.',
    line: 'Smoke! They can’t see us either. Move!',
  },
  {
    id: 'far',
    shows: 'A wall of planks on wheels comes first, the others walk behind it.',
    opens: 'It is slow, open from the sides, and puts them all in one spot.',
    line: 'They’re all bunched up behind that thing. Throw something!',
  },
  {
    id: 'roof',
    shows: 'Two in the group look up all the time, and two carry ropes and climb.',
    opens: 'Whoever looks up sees badly what is in front of him. Nobody watches the street or the doors.',
    line: 'They’re watching the roofs. Nobody’s watching the street.',
  },
  {
    id: 'blast',
    shows: 'They walk four metres apart, wide across the street.',
    opens: 'No shield wall, and nobody covers his neighbour: guns, boots, a car.',
    line: 'They’re keeping apart now. So pick them off.',
  },
  {
    id: 'officer',
    shows: 'An ordinary man wears the officer’s coat and shouts. The real one walks behind without it, and the others look at him.',
    opens: 'While the coat shouts, nobody strikes. The real one walks behind, and when he falls they break.',
    line: 'He shouts, but they all look at that other one!',
  },
  {
    id: 'run',
    goal: 'hold',
    shows: 'Dogs and spears stand across the way you are going.',
    opens: 'They all stand still in front of you. The way round is empty, and dogs die from one hit.',
    line: 'Dogs up ahead. They put them all in front.',
  },
  {
    id: 'wheels',
    goal: 'hold',
    shows: 'A block of spears stands across the road and does not step aside.',
    opens: 'They stand shoulder to shoulder and look down the road. Get out and come from the side.',
    line: 'Spears across the road. Get out, go around the side!',
  },
  {
    id: 'indoors',
    goal: 'door',
    shows: 'They go for one way out and lean on it. Smoke rises in front of the other.',
    opens: 'Nobody comes in while they lean there: walk up to them, or go through the smoke.',
    line: 'They’re shutting us in. Hit that door!',
  },
];
export const answer = (id: HabitId) => ANSWERS.find((a) => a.id === id)!;

/** A group that carries something. */
interface Bearers {
  /** They live here. The director did not send them, so they have only what they had. */
  home?: true;
  id: HabitId;
  slots: number[];
  ids: number[];
  /** Whom it is meant for. */
  player: number;
  /** Tick at which somebody could see them for the first time. */
  shown?: number;
  /** He came round a corner and stood before them. */
  met?: boolean;
  /** They follow a plan that is the answer by itself. */
  own?: boolean;
  /** The pots have flown. */
  thrown?: boolean;
  /** Where he stood when they flew: x, z, and until when they believe it. */
  corner?: number[];
}
interface Mask {
  /** Ids and slots of the man in the coat and of the man who gives the orders. */
  worn: number;
  real: number;
  coat: number;
  slot: number;
  cry: number;
}
/** They run to a way out and lean on it. */
interface Bar extends Walk {
  first: number;
  ids: number[];
  to: Vec3;
  other?: Vec3;
  until: number;
  there: boolean;
}
export interface Army {
  /** The one habit they answer now. */
  on: { id: HabitId; player: number } | null;
  /** Encounters with an answer since one came without. */
  row: number;
  /** Tick since which the director has been asked for such a group and has found no place for it. */
  asked: number;
  /** Over nought while places are rare: two more for every look in vain, one less for every one that found some. Then nobody looks for long. */
  vain?: number;
  reviewed: number;
  mood: string;
  /** Told already in this mission. */
  said: HabitId[];
  /** Since when there is something to tell and nobody with the breath to shout it. */
  tried: Partial<Record<HabitId, number>>;
  /** What a friend is about to say. */
  lines: { at: number; line: string }[];
  bearers: Bearers[];
  masks: Mask[];
  bars: Bar[];
  /** Whose arm is up while he waits: slot, id, until. */
  arms: number[][];
  /** Pots in the air: tick, x, y, z. */
  pots: number[][];
  /** The small sight at the beginning: still to come, this one, or none any more. */
  omen: { id: HabitId; at: Vec3 } | 'wanted' | 'done';
  /** Tick of the last answer that anybody took on. */
  last: number;
  /** For the lab: what became of the groups that came while there was something to answer, and why the last one asked for was none. */
  tally: Record<string, number>;
  why: string;
}
export function army(g: Game): Army {
  const s = g.s as State & { answers?: Army };
  return (s.answers ??= { on: null, row: 0, asked: 0, reviewed: -9999, mood: '', said: [], tried: {}, lines: [], bearers: [], masks: [], bars: [], arms: [], pots: [], omen: 'wanted', last: -9999, tally: {}, why: '' });
}

const switches = (g: Game): Pressure => g.mission.acts?.[g.s.step]?.pressure ?? {};
/** How strong a habit has to be on this level: 4, 3 or 2 fights with evidence. */
export function threshold(g: Game) {
  return LESSON * levelOf(g).evidence;
}
const signal = (g: Game, id: HabitId, what: 'seen' | 'over', at?: Vec3) => g.events.push({ type: 'mission', id: g.mission.id, phase: `answer/${id}/${what}`, ...(at && { at }) });

const REVIEW = 30 * 45;
/** They talk it over when the director starts again after a rest, and otherwise every 45 s. One answer at a time. */
function review(g: Game) {
  const s = g.s,
    m = army(g),
    { answers = true, learn = true } = switches(g),
    least = threshold(g) - 0.001,
    mood = s.acts.mood,
    fresh = mood === 'build' && m.mood !== 'build';
  m.mood = mood;
  if (!fresh && s.time - m.reviewed < REVIEW) return;
  m.reviewed = s.time;
  const may = (id: HabitId) => learn && !!answers && (answers === true || answers.includes(id)),
    best = ANSWERS.map(({ id }) => ({ id, ...habitOf(g, id) }))
      .filter((o) => may(o.id) && o.share >= least)
      .sort((a, b) => b.share - a.share)[0];
  if (m.on) {
    const now = habitOf(g, m.on.id);
    // The habit has faded, or another has become the stronger one.
    if (may(m.on.id) && now.share >= least && (!best || best.share <= now.share)) return void (m.on.player = now.player);
    // One can hear them give it up, if one has seen it.
    if (m.said.includes(m.on.id)) {
      const i = nearest(g, () => true, 60);
      if (i >= 0) shout(g, i);
      signal(g, m.on.id, 'over', i < 0 ? undefined : place(g, i));
    }
    m.on = null;
  }
  if (best) m.on = { id: best.id, player: best.player };
}
const place = (g: Game, i: number): Vec3 => [g.s.army.view.x[i], g.s.army.view.y[i], g.s.army.view.z[i]];
/** He lifts his arm and shouts. Whoever fights does it by himself, see standing() in nerve.ts. Whoever waits does not. */
function shout(g: Game, i: number) {
  const { view: v } = g.s.army;
  army(g).arms.push([i, v.id[i], g.s.time + 30]);
  // The army has already animated this tick. Start with the signal,
  // even if the speaker is interrupted before the next army update.
  if (!v.pose[i]) {
    hold(g, i, HOLD.shout, 30);
    v.anim[i] = anim.cheer;
    v.phase[i] = 0;
  }
}
function lift(g: Game, { arms, bearers }: Army) {
  const { hp, view: v } = g.s.army;
  for (let n = arms.length - 1; n >= 0; n--) {
    const [i, id, until] = arms[n];
    if (g.s.time > until || v.id[i] !== id) {
      arms.splice(n, 1);
      continue;
    }
    if (!(hp[i] > 0) || beside(g, i)) {
      arms.splice(n, 1);
      // Cut off in the middle of it, or no longer himself. The next one takes it up.
      const group = bearers.find((b) => b.slots.some((slot, j) => slot === i && b.ids[j] === id));
      const next = group && until - g.s.time > 8 ? nearest(g, (k) => bearers.some((b) =>
        b.id === group.id && b.slots.some((slot, j) => slot === k && b.ids[j] === v.id[k])), 70) : -1;
      if (next >= 0) shout(g, next);
      continue;
    }
    if (!v.pose[i]) {
      // Somebody woke him while he shouted. He goes on on his feet.
      if (!g.s.army.hold[i] && !g.s.army.flinch[i] && !g.s.army.stun[i] && !g.s.army.wind[i]) hold(g, i, HOLD.shout, until - g.s.time + 1);
      continue;
    }
    v.anim[i] = anim.cheer;
    v.phase[i] = (v.phase[i] + 0.03) % 1;
  }
}
/** With an enemy closer than this he has no breath for it, nor in a rage or on the run: standing() in nerve.ts stops him. */
const BREATH = 5;
/** In a rage or on the run. */
const beside = ({ s: { army: a } }: Game, i: number) => !!(a.panic[i] || a.rage[i]);
/** The closest man on his feet who can still shout, for any of the players. */
function nearest(g: Game, ok: (i: number) => boolean, reach: number) {
  const { flinch, hp, passive, shaken, wind, view: v } = g.s.army;
  let best = -1,
    least = reach;
  for (let i = 0; i < v.count; i++) {
    if (!(hp[i] > 0) || wind[i] || beside(g, i) || flinch[i] || shaken[i] || (passive[i] && !v.pose[i]) || v.engine[i] || v.unit[i] === U.dog || !ok(i)) continue;
    // On the march his legs decide what he looks like.
    if (v.pose[i] && (v.anim[i] === anim.walk || v.anim[i] === anim.run)) continue;
    const d = Math.min(...g.s.players.map((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2])));
    if (d < least && (d >= BREATH || v.pose[i])) [least, best] = [d, i];
  }
  return best;
}

/** The answer the next group may carry: never in the first fight of a mission, and in two encounters of three. */
export function carried(g: Game) {
  const { on, row, last, bearers } = army(g);
  // Never two at once, whoever brings the second: as long as men of another answer stand there, there is no new one.
  if (on && bearers.some((b) => b.id !== on.id && b.slots.some((i, k) => g.s.army.view.id[i] === b.ids[k] && !g.s.army.exiting[i] && g.s.army.hp[i] > 0))) return null;
  // After a minute and a half without one nobody remembers how many there were in a row.
  return begun(g) && (row < 2 || g.s.time - last > 2700) ? on : null;
}
/** There has been a fight already, with men the director sent or with those of the act before. */
const begun = (g: Game) => g.s.director.waves > 0 || g.s.step > 0;
/**
 * Between options() and compose(): the list, changed if the next encounter may carry an answer, otherwise the same list.
 * Whoever can carry it does, with his own men behind him. Whoever cannot, horses, dogs and groups with a plan, comes as
 * ever once the answer has been seen. An answer that sent them home every time would be a present to the habit.
 */
export function answered(g: Game, all: Option[]): Option[] {
  let from = all;
  const on = carried(g),
    { goals } = switches(g),
    m = army(g),
    no = (why: string) => ((m.why = why), all);
  if (!on) return no(!begun(g) ? 'first fight' : m.row < 2 ? 'another one is still there' : 'two in a row');
  const { goal } = answer(on.id),
    was = g.s.acts.said.slice(-2);
  // Never two at once: as long as men of the last answer stand there, nobody brings another one.
  if (m.bearers.some((b) => b.id !== on.id)) return no('another one is still there');
  // What an act does not want does not happen for an answer either, and nothing is repeated for one.
  if (goal && ((goals && !goals.includes(goal)) || !available(g, goal))) return no('not in this act');
  if (goal && was.some((x) => x.goal === goal)) return no('the same goal again');
  // A group whose own idea is this answer needs no other clothes, only the right errand.
  const born = (o: Option) => !!o.plan && o.plan === BORN[on.id],
    fit = (o: Option) => (born(o) ? o.goals.filter((x) => x === (goal ?? 'kill')) : goal ? [goal] : o.goals.filter((x) => fights(on.id, x))),
    can = (o: Option) => (born(o) || able(o.units, o.plan)) && fit(o).length > 0;
  // All of them have a plan of their own, or horses. Then the men on foot of one of them come without it.
  if (!from.some(can)) from = [...all, ...all.filter((o) => o.plan).map((o) => ({ ...o, plan: undefined, units: o.units.filter((u) => FEET.has(u)), goals: ['kill', 'cut'] as Goal[] })).filter((o) => o.units.length > 1)];
  if (!from.some(can)) return no('nobody can');
  m.asked ||= g.s.time;
  // There may be no place for a post just now. Better an ordinary group than none.
  if (g.s.time - m.asked > patience(g)) return no('no place');
  m.why = 'somebody else was sent';
  // Until it has been seen once, only those who can carry it. Half of all groups cannot, and nobody would ever see it.
  return (m.said.includes(on.id) ? from : from.filter(can)).map((o) => (can(o) ? { ...o, units: born(o) ? o.units : dress(on.id, o.units), goals: fit(o) } : o));
}
/** Groups with a plan that do of their own accord what an answer asks for. */
const BORN: Partial<Record<HabitId, string>> = { still: 'smoke' };
/** Who can be part of any group. */
const FEET = new Set<UnitId>(['levy', 'spearman', 'manAtArms', 'crossbowman', 'sergeant', 'knight', 'longbowman']);
/** Horses and dogs keep no distance, throw nothing, bar no door and follow no officer. A plan needs its own men. */
const able = (units: readonly UnitId[], plan?: string) => !plan && !units.some((u) => u === 'dog' || u === 'cavalry');
/** Ticks the director looks for a place for a group with an answer. Then an ordinary one comes. */
const WAIT = 420;
/**
 * And where places are rare. With 420 ticks before every ordinary group a quarter of all groups stayed away from whoever shoots from far, and his
 * habit paid. The answers that nearly always find a place, against runners and drivers, go on being looked for as long as ever.
 */
const AGAIN = 60;
export const patience = (g: Game) => (army(g).vain ? AGAIN : WAIT);
/** Whoever carries off a crate or a torch has no hands for anything else. And nobody lies in wait for a man who does not move. */
const FIGHTS: readonly Goal[] = ['kill', 'cut', 'hold'];
const fights = (id: HabitId, goal: Goal) => FIGHTS.includes(goal) && (id !== 'still' || goal !== 'hold');
/** A door only matters to somebody who is in a house. */
const available = (g: Game, goal: Goal) => goal !== 'door' || g.s.players.some((p) => p.health > 0 && indoors(g, p));
const indoors = (g: Game, p: PlayerState) => {
  const i = g.land.near(p.position, 2);
  return i >= 0 && g.land.kind(i) === 'room';
};
/** The first three carry it already: the director cuts groups to size from the front. */
function dress(id: HabitId, own: readonly UnitId[]): UnitId[] {
  const plain = own.filter((u) => u !== 'sergeant' && u !== 'bearer');
  if (id === 'far') return ['mantlet' as UnitId, ...own];
  if (id === 'roof') return ['climber', 'crossbowman', 'climber', ...own];
  if (id === 'run') return ['dog', 'spearman', 'dog', ...own];
  if (id === 'wheels') return ['spearman'];
  if (id === 'officer') return ['sergeant', plain[0] ?? 'spearman', plain[1] ?? 'levy', ...plain.slice(2)];
  return [...own];
}
/** Is this a group that answered() has changed? A second front that was announced before is not. */
function carries(id: HabitId, { units, goal, plan, band }: Sentence) {
  if (plan) return plan === BORN[id];
  if (band === 'mob' || (goal !== 'door' && !FIGHTS.includes(goal)) || (id === 'still' && goal === 'hold')) return false;
  const n = (u: string) => units.filter((x) => x === u).length;
  if (id === 'run') return goal === 'hold' && n('dog') > 1 && n('spearman') > 0;
  if (!able(units)) return false;
  if (id === 'far') return n('mantlet') > 0;
  if (id === 'roof') return n('crossbowman') > 0 && n('climber') > 1;
  if (id === 'wheels') return goal === 'hold' && n('spearman') === units.length;
  if (id === 'officer') return units[0] === 'sergeant' && units.length > 2;
  return id !== 'indoors' || goal === 'door';
}
/** Straight after muster() has put this sentence on the ground. Gives the men their orders. Never adds anybody. */
export function placed(g: Game, x: Sentence) {
  const m = army(g),
    a = g.s.army,
    v = a.view,
    on = carried(g),
    q = g.s.acts.squads.at(-1);
  m.asked = 0;
  const became = on && q && carries(on.id, x) ? 'answer' : m.why || 'not asked: ' + x.band;
  if (m.on) m.tally[became] = (m.tally[became] ?? 0) + 1;
  if (became === 'answer') m.vain = Math.max(0, (m.vain ?? 0) - 1);
  else if (became === 'no place') m.vain = Math.min(4, (m.vain ?? 0) + 2);
  m.why = '';
  if (!on || !q || !carries(on.id, x)) {
    m.row = 0;
    return;
  }
  appoint(g, on, q, x.target, !!x.plan);
}
/** From now on these men do what the answer says. Never adds anybody, and never makes anybody stronger. */
function appoint(g: Game, on: { id: HabitId; player: number }, q: Squad, target: number | undefined, own: boolean, home?: true) {
  const m = army(g),
    a = g.s.army,
    v = a.view,
    { id } = on,
    slots = Array.from({ length: q.count }, (_, k) => q.first + k).filter((i) => a.hp[i] > 0);
  m.row = g.s.time - m.last > 2700 ? 1 : m.row + 1;
  m.last = g.s.time;
  // Their plan throws the pots for them.
  m.bearers.push({ id, slots, ids: slots.map((i) => v.id[i]), player: on.player, ...(own && { own: true }), ...(home && { home }) });
  if (m.bearers.length > 6) m.bearers.shift();
  // Orders the soldiers understand by themselves, see front.ts and wits.ts.
  if (id === 'blast') slots.forEach((i, n) => (a.apart[i] = n + 1));
  // Two look up: the crossbow, and one of those who have no rope. In a small group a climber has to.
  if (id === 'roof') for (const i of [...slots].sort((n, k) => +(v.unit[n] === U.climber) - +(v.unit[k] === U.climber)).slice(0, 2)) a.skyward[i] = 1;
  if (id === 'indoors') bar(g, q, target ?? on.player);
  if (id !== 'officer' || slots.length < 3) return;
  const worn = slots.find((i) => v.unit[i] === U.sergeant) ?? slots[0],
    rest = slots.filter((i) => i !== worn),
    real = rest[1];
  // An ordinary man in a better coat. He is not made of anything stronger than the others.
  a.hp[worn] = a.max[worn] = a.max[real];
  a.morale[real] = 90;
  m.masks.push({ worn: v.id[worn], real: v.id[real], coat: worn, slot: real, cry: g.s.time });
  if (m.masks.length > 4) m.masks.shift();
}
/** Is this man under orders of an answer? Then those come before the way his contingent fights. */
export const bears = (g: Game, i: number) => !!(g.s as { answers?: Army }).answers?.bearers.some((b) => b.slots.some((slot, k) => slot === i && b.ids[k] === g.s.army.view.id[i]));
/** What men who live here can do with what they have: no planks, no dogs, no stakes. */
const AT_HOME = new Set<HabitId>(['still', 'blast', 'roof', 'indoors', 'officer']);
/**
 * The director sends two or three groups in a mission that could carry an answer. Most fights are with men who live there.
 * So a group nearby that has not noticed anybody yet may hear of it too, and then stands the way the answer wants.
 */
function hear(g: Game) {
  const on = carried(g),
    m = army(g),
    { s } = g,
    { army: a } = s,
    v = a.view;
  if (!on || !AT_HOME.has(on.id) || m.bearers.length || s.time - m.last < 600 || s.weaponsLowered || s.duel?.accepted || (s.acts.big && !s.acts.big.over && s.acts.big.step >= 0)) return;
  const p = s.players[g.playerIndex(on.player)] ?? s.players[0];
  if (!p?.health || (on.id === 'indoors' && !indoors(g, p))) return;
  let best: Squad | undefined,
    least = 60;
  for (const q of s.acts.squads) {
    if (q.awake || q.calm || q.count < 3) continue;
    const men = Array.from({ length: q.count }, (_, k) => q.first + k).filter((i) => a.hp[i] > 0),
      d = men.length ? Math.hypot(v.x[men[0]] - p.position[0], v.z[men[0]] - p.position[2]) : Infinity;
    // Closer than this he would see them change their minds, and it is to be seen before it matters.
    if (d < 16 || d >= least || men.length < 3 || men.some((i) => v.engine[i] || a.boss[i] || a.band[i] || a.herd[i] || v.flags[i] & 8 || v.unit[i] === U.dog) || Math.abs(v.y[men[0]] - p.position[1]) > 8) continue;
    // A false officer needs a coat.
    if (on.id === 'officer' && !men.some((i) => v.unit[i] === U.sergeant)) continue;
    [best, least] = [q, d];
  }
  if (!best) return;
  m.tally['at home'] = (m.tally['at home'] ?? 0) + 1;
  appoint(g, on, best, on.player, false, true);
}

/** Is he the one they follow? Asked when he falls. Replaces the question whether he looks like an officer. */
export function leads(g: Game, soldier: number, unit: UnitId | number) {
  const masks = (g.s as { answers?: Army }).answers?.masks;
  if (masks?.length) for (const m of masks) if (m.worn === soldier || m.real === soldier) return m.real === soldier;
  return unit === 'sergeant' || unit === 'bearer' || unit === U.sergeant || unit === U.bearer;
}

/** Has one of the players the thing in front of him? */
function visible(g: Game, i: number, reach: number) {
  const v = g.s.army.view;
  return g.s.players.some((p) => {
    const dx = v.x[i] - p.position[0],
      dz = v.z[i] - p.position[2],
      d = Math.hypot(dx, dz);
    return (
      p.health > 0 &&
      d < reach &&
      -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) > d * 0.6 &&
      !g.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.4, v.z[i])
    );
  });
}

const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Squares under the open sky at two sides of the house he is in: his ways out. */
function exits(g: Game, p: PlayerState): Vec3[] {
  const { land, s } = g,
    k = s.players.indexOf(p),
    field = g.crowd.far(land, k, s.acts.wide[k] ?? -1),
    out: Vec3[] = [];
  for (let n = 0; n < Math.min(field.count, 1800) && out.length < 2; n += 3) {
    const i = field.seen[n];
    if (field.cost[i] < 5 || land.kind(i) === 'room') continue;
    if (field.cost[i] > 32) break;
    const at = land.point(i);
    if (!out.length || flat(at, out[0]) >= 9) out.push(at);
  }
  return out;
}
const RUN = 3.6,
  PATIENCE = 30 * 22;
function bar(g: Game, q: Squad, target: number) {
  const s = g.s,
    v = s.army.view,
    p = s.players.find((o) => o.id === target),
    [to, other] = p ? exits(g, p) : [],
    start = g.land.near(place(g, q.first), 3),
    goal = to ? g.land.near(to, 5) : -1;
  if (start < 0 || goal < 0) return;
  g.land.spread(start, 420, goal);
  const way = g.land.route(goal);
  // No way there: then they are soldiers like the others.
  if (!way || way.length < 6) return;
  q.going = undefined;
  q.calm = true;
  s.army.calm.fill(1, q.first, q.first + q.count);
  army(g).bars.push({ first: q.first, ids: Array.from(v.id.subarray(q.first, q.first + q.count)), way: [...way], done: 0, to: [...to], other, until: s.time + 1500, there: false });
}
/** They have eyes for nothing else. Any wound, or a player who walks up to them, and they turn on him. */
function lean(g: Game) {
  const s = g.s,
    { bars, pots } = army(g),
    { hp, view: v } = s.army;
  for (let n = bars.length - 1; n >= 0; n--) {
    const b = bars[n],
      q = s.acts.squads.find((o) => o.first === b.first && v.id[o.first] === b.ids[0]),
      men = b.ids.map((_, k) => b.first + k).filter((i, k) => v.id[i] === b.ids[k] && hp[i] > 0),
      met = s.players.some((p) => p.health > 0 && flat(p.position, b.there ? b.to : place(g, men[0] ?? b.first)) < 3);
    if (!q || q.awake || !men.length || met || s.time > b.until || men.some((i) => !v.pose[i])) {
      if (q && !q.awake && men.length) wake(g, q);
      bars.splice(n, 1);
      continue;
    }
    q.pause = s.time + 30;
    if (b.there) {
      for (const i of men) {
        v.anim[i] = anim.brace;
        v.phase[i] = (v.phase[i] + 0.03) % 1;
        v.yaw[i] = Math.atan2(v.x[i] - b.to[0], v.z[i] - b.to[2]) + (i & 1 ? 1 : -1) * Math.PI * 0.5;
      }
      continue;
    }
    const at = onWay(b, RUN, undefined, { x: v.x[men[0]], z: v.z[men[0]] });
    if (at === null || !along(b.way, at)) {
      b.there = true;
      b.until = s.time + PATIENCE;
      if (b.other) for (const x of [-1.6, 1.6]) pots.push([s.time + 15, b.other[0] + x, b.other[1] + 1, b.other[2]]);
      continue;
    }
    // The way was found on the ground plan. If something has come to lie or stand across it since, a stage, a tower, they are soldiers like the others again.
    const shut = men.some((i, rank) => {
      if (!along(b.way, Math.max(0, at - rank * 1.25))) return false;
      const d = Math.hypot(spot[0] - v.x[i], spot[2] - v.z[i]),
        k = Math.min(1, 0.6 / Math.max(0.6, d)),
        x = v.x[i] + (spot[0] - v.x[i]) * k,
        z = v.z[i] + (spot[2] - v.z[i]) * k;
      return g.world.blocked(x, g.world.groundHeight(x, z, spot[1] + 0.6) + 0.15, z, 0.26, 1.5) && !g.world.blocked(v.x[i], v.y[i] + 0.15, v.z[i], 0.26, 1.5);
    });
    if (shut) {
      wake(g, q);
      bars.splice(n, 1);
      continue;
    }
    men.forEach((i, rank) => {
      if (inHand(g, i) || !along(b.way, Math.max(0, at - rank * 1.25))) return;
      const dx = spot[0] - v.x[i],
        dz = spot[2] - v.z[i],
        d = Math.hypot(dx, dz);
      if (d < 0.02) return;
      const step = Math.min(1, (fit(RUN) / 30 * 1.4) / d);
      v.x[i] += dx * step;
      v.z[i] += dz * step;
      v.y[i] = g.world.groundHeight(v.x[i], v.z[i], spot[1] + 0.6);
      v.yaw[i] = Math.atan2(-dx, -dz);
      v.anim[i] = anim.run;
      v.phase[i] = (v.phase[i] + 0.043) % 1;
    });
  }
}

/** The first time in a mission: a soldier shouts and lifts his arm, and a second later a friend says what it is good for. */
function told(g: Game, id: HabitId, at: Vec3) {
  const m = army(g);
  if (m.said.includes(id)) return;
  const men = m.bearers.filter((b) => b.id === id).flatMap((b) => b.slots.filter((i, k) => g.s.army.view.id[i] === b.ids[k])),
    v = g.s.army.view,
    // Not whoever stands before him with a drawn sword: that one has not long to live.
    clear = (n: number) => men.includes(n) && !(v.flags[n] & 8) && g.s.players.every((p) => flat(p.position, place(g, n)) > 8),
    far = nearest(g, clear, 70),
    i = far < 0 ? nearest(g, (n) => men.includes(n), 70) : far;
  // Everybody is busy or in a rage. In a moment somebody will not be.
  if (i < 0 && g.s.time - (m.tried[id] ??= g.s.time) < 150) return;
  m.said.push(id);
  if (i >= 0) shout(g, i);
  signal(g, id, 'seen', at);
  m.lines.push({ at: g.s.time + 30, line: answer(id).line });
}
const APART = 3;
/** front.ts gives each his place four metres from the next, once they stand before him. This does it on the way there. */
function scatter(g: Game, { slots, ids }: Bearers) {
  const a = g.s.army,
    b = a.view,
    w = g.world,
    free = slots.filter((i, k) => b.id[i] === ids[k] && !a.exiting[i] && a.hp[i] > 0 && !b.pose[i] && !a.wind[i] && !a.stun[i] && !a.climb[i] && !a.rail[i] && !a.deck[i] && !a.panic[i] && !a.narrow[i]);
  for (const i of free) {
    if (g.crowd.distance[i] < 6 || g.crowd.distance[i] > 45) continue;
    let x = 0,
      z = 0;
    for (const j of free) {
      const dx = b.x[i] - b.x[j],
        dz = b.z[i] - b.z[j],
        r = Math.hypot(dx, dz);
      if (r >= APART + 0.6 || r < 0.01) continue;
      x += (dx / r) * (APART + 0.6 - r);
      z += (dz / r) * (APART + 0.6 - r);
    }
    const l = Math.hypot(x, z);
    if (l < 0.15) continue;
    // Never faster than he walks.
    const step = Math.min(0.3, l * 0.5) / l,
      X = b.x[i] + x * step,
      Z = b.z[i] + z * step,
      y = w.groundHeight(X, Z, b.y[i] + 0.41);
    if (Math.abs(y - b.y[i]) > 0.35 || w.blocked(X, y, Z, 0.28, 1.66)) continue;
    [b.x[i], b.y[i], b.z[i]] = [X, y, Z];
  }
}
/** Do two of them, with two metres of nothing between them, stand where he can see it? Then one can talk about it. */
function apart(g: Game) {
  const c = g.crowd,
    a = g.s.army,
    v = a.view,
    seen: number[] = [];
  for (let n = 0; n < c.count && seen.length < 4; n++) {
    const i = c.index[n],
      d = c.distance[i];
    if (d > 40) break;
    if (d < 9 || !a.hp[i] || !a.apart[i] || v.pose[i] || !visible(g, i, 40)) continue;
    if (seen.some((j) => Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < APART)) continue;
    seen.push(i);
  }
  return seen.length > 1 ? seen[0] : -1;
}

/** Up to three of these men throw a pot between themselves and him. The smoke stands half a second later. */
function throwSmoke(g: Game, slots: readonly number[], player: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    p = s.players[g.playerIndex(player)];
  if (!p || p.health <= 0 || s.smoke.length > 25) return false;
  const q = p.position,
    hands = slots
      .filter((i) => {
        const d = Math.hypot(b.x[i] - q[0], b.z[i] - q[2]);
        return a.hp[i] > 0 && !b.engine[i] && b.unit[i] !== U.dog && !(b.flags[i] & 8) && !a.wind[i] && !a.stun[i] && d > 9 && d < 30 && !g.world.covered(b.x[i], b.y[i] + 1.6, b.z[i], q[0], q[1] + 1.4, q[2]);
      })
      .slice(0, 3);
  if (!hands.length) return false;
  const [x, z] = [b.x[hands[0]], b.z[hands[0]]],
    d = Math.hypot(x - q[0], z - q[2]);
  for (const n of [-0.5, 0.5]) {
    const X = q[0] + (x - q[0]) * 0.5 - ((z - q[2]) / d) * n * 4.4,
      Z = q[2] + (z - q[2]) * 0.5 + ((x - q[0]) / d) * n * 4.4;
    army(g).pots.push([s.time + 15, X, g.world.groundHeight(X, Z, q[1] + 1) + 1, Z]);
  }
  for (const i of hands) hold(g, i, HOLD.toss, 16);
  return true;
}

/** They cannot see through it either. They strike where he stood, and nobody strikes at him who has left. */
function storm(g: Game, { slots, ids }: Bearers, [x, z, until]: number[]) {
  const { near } = g.crowd,
    { delay, wind, view: v } = g.s.army;
  if (g.s.time > until) return;
  slots.forEach((i, k) => {
    const p = g.s.players[near[i]];
    if (v.id[i] === ids[k] && !wind[i] && p && Math.hypot(p.position[0] - x, p.position[2] - z) > 4) delay[i] = Math.max(delay[i], 2);
  });
}
const SHOW = 120;
/** Seen before it is felt. For four seconds after they have come into sight they do not strike, unless he ran into them. If
 * they came round the corner to him, that is their affair. */
function show(g: Game, b: Bearers) {
  const s = g.s,
    a = s.army,
    v = a.view;
  b.slots.forEach((i, k) => {
    if (v.id[i] !== b.ids[k] || !(a.hp[i] > 0)) return;
    s.players.forEach((p, n) => {
      const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]),
        { moveX, moveY } = s.kit[n].frame;
      if (b.shown !== undefined || d > 60) return;
      if (!g.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.4, v.z[i])) [b.shown, b.met] = [s.time, d < 12 && Math.hypot(moveX, moveY) > 0.3];
    });
    if (b.shown !== undefined && !b.met) a.delay[i] = Math.max(a.delay[i], 8);
  });
}

/** Ticks from one shout to the next, and between two glances at the real one. */
const CRY = 210,
  GLANCE = 105;
/** The coat shouts, and nobody strikes while he does. Then those beside him look at the one who really decides. */
function pretend(g: Game, m: Army) {
  const s = g.s,
    a = s.army,
    v = a.view;
  for (const mask of m.masks) {
    const { coat, slot } = mask,
      real = v.id[slot] === mask.real && a.hp[slot] > 0;
    if (!real || v.pose[slot]) continue;
    const group = m.bearers.find((b) => b.id === 'officer' && b.slots.includes(slot)),
      men = group?.slots.filter((i, k) => v.id[i] === group.ids[k] && !a.exiting[i] && a.hp[i] > 0 && i !== slot && !a.wind[i] && !a.stun[i] && !a.panic[i]) ?? [];
    if (v.id[coat] === mask.worn && a.hp[coat] > 0 && s.time >= mask.cry && g.crowd.distance[coat] > BREATH && !a.wind[coat] && !a.stun[coat] && !a.panic[coat] && !a.rage[coat]) {
      const seen = visible(g, coat, 45);
      // The first time is for somebody to see.
      if (!seen && !m.said.includes('officer')) continue;
      mask.cry = s.time + CRY;
      hold(g, coat, HOLD.shout, 30);
      if (seen) told(g, 'officer', place(g, slot));
      for (const i of men) a.delay[i] = Math.max(a.delay[i], 30);
    }
    // With the coat gone they look at him all the more often.
    const beat = (s.time - mask.cry + 10 * CRY) % GLANCE;
    if (beat < 30 || beat > 60) continue;
    for (const i of men) if (g.crowd.distance[i] > 6) v.yaw[i] = Math.atan2(v.x[i] - v.x[slot], v.z[i] - v.z[slot]);
  }
}

const OMEN = 0.375;
/**
 * At the beginning of a mission a strong habit from the last one shows as one small sight, without a word. It is made
 * of men who are there anyway, far off and unseen, and of smoke. Nobody is added.
 */
function omen(g: Game, m: Army) {
  const s = g.s,
    a = s.army,
    v = a.view;
  if (m.omen === 'done') return;
  if (m.omen !== 'wanted') {
    const { at } = m.omen;
    // A pot that somebody has knocked over smoulders until one has been there.
    if (s.time > 30 * 150 || s.players.some((p) => flat(p.position, at) < 10)) m.omen = 'done';
    else if (s.time % 90 === 0) s.smoke.push({ soldier: 60000 + (s.serial++ % 5000), position: [at[0], at[1] + 0.5, at[2]], radius: 1.1, ticks: 100 });
    return;
  }
  if (s.time < 30 || s.time % 30) return;
  const { answers = true } = switches(g),
    best = ANSWERS.map(({ id }) => ({ id, ...habitOf(g, id) }))
      .filter((o) => o.share >= OMEN && !!answers && (answers === true || answers.includes(o.id)))
      .sort((p, q) => q.share - p.share)[0];
  // Nothing worth a sight, or everybody has been on his way for a minute.
  if (!best || s.time > 1800) return void (m.omen = 'done');
  const far = (q: Squad) => Math.min(...s.players.map((p) => Math.hypot(p.position[0] - v.x[q.first], p.position[2] - v.z[q.first]))),
    squad = s.acts.squads
      .filter((q) => !q.awake && !q.going && !q.hired && q.count > 2 && far(q) > 25 && far(q) < 110)
      .sort((p, q) => far(p) - far(q))
      .find((q) => Array.from({ length: q.count }, (_, k) => q.first + k).every((i) => hidden(g, v.x[i], v.y[i], v.z[i])));
  if (!squad) return;
  const men = Array.from({ length: squad.count }, (_, k) => squad.first + k).filter((i) => a.hp[i] > 0 && !v.engine[i]),
    at = place(g, men[0]),
    p = s.players.reduce((n, o) => (flat(o.position, at) < flat(n.position, at) ? o : n)),
    toward = Math.atan2(at[0] - p.position[0], at[2] - p.position[2]);
  if (best.id === 'still' || best.id === 'indoors') {
    m.omen = { id: best.id, at };
    return;
  }
  m.omen = 'done';
  men.forEach((i, n) => {
    // Side by side: shoulder to shoulder across the way, or four metres apart. One step after the other, first right, then left.
    const gap = best.id === 'blast' ? 4 : best.id === 'run' || best.id === 'wheels' ? 0.9 : best.id === 'far' ? 0 : -1;
    if (gap >= 0 && n) {
      const side = (n & 1 ? 1 : -1) * ((n + 1) >> 1),
        // Behind each other, as if behind a wall that is not there yet.
        [u, w] = gap ? [side * gap, 0] : [0, n * 1.1],
        x = at[0] + Math.cos(toward) * u + Math.sin(toward) * w,
        z = at[2] - Math.sin(toward) * u + Math.cos(toward) * w,
        k = g.land.near([x, at[1], z], 1);
      if (k >= 0 && !g.world.blocked(x, g.land.y[k], z, 0.3, 1.6)) [v.x[i], v.y[i], v.z[i]] = [x, g.land.y[k], z];
    }
    // They look at the player's side, the plain man in their middle, or up and away.
    v.yaw[i] = best.id === 'officer' && n ? Math.atan2(v.x[i] - at[0], v.z[i] - at[2]) : toward;
    if (best.id === 'roof') a.skyward[i] = 1;
  });
}

/** Its size decides how much it costs him who stands there: 3.6 m for five seconds took 42 % of what he is worth, 2.4 m
 * for three seconds 8 %, and without smoke he does better than before. */
const SMOKE = 110;
/** Once per tick, straight after habitsTick() and before press(). */
export function answersTick(g: Game) {
  if (!g.mission.acts?.[g.s.step]) return;
  const s = g.s,
    a = s.army,
    v = a.view,
    m = army(g);
  omen(g, m);
  review(g);
  if (s.time % 30 === 0) hear(g);
  for (let n = m.lines.length - 1; n >= 0; n--)
    if (s.time >= m.lines[n].at) g.runtime.act({ line: m.lines.splice(n, 1)[0].line, speaker: 'player' });
  for (let n = m.pots.length - 1; n >= 0; n--) {
    if (s.time < m.pots[n][0]) continue;
    const [[, x, y, z]] = m.pots.splice(n, 1);
    s.smoke.push({ soldier: 60000 + (s.serial++ % 5000), position: [x, y, z], radius: 3, ticks: SMOKE });
  }
  if (m.bars.length) lean(g);
  if (m.masks.length) pretend(g, m);
  for (let n = m.bearers.length - 1; n >= 0; n--) {
    const b = m.bearers[n];
    if (b.id === 'blast' && s.time % 3 === 0) scatter(g, b);
    if (b.corner) storm(g, b, b.corner);
    if (s.time % 5 === 0 && (b.shown === undefined || s.time < b.shown + SHOW)) show(g, b);
    if (s.time % 10) continue;
    const left = b.slots.filter((i, k) => v.id[i] === b.ids[k] && !a.exiting[i] && a.hp[i] > 0);
    // A wall of planks that nobody pushes any more says nothing about anybody.
    if (!left.some((i) => !v.engine[i])) {
      m.bearers.splice(n, 1);
      continue;
    }
    // Once smoke of theirs stands within sight of him one can talk about it.
    if (b.own && !m.said.includes(b.id)) {
      const cloud = s.smoke.find((c) => s.players.some((p) => p.health > 0 && flat(c.position, p.position) < 30));
      if (cloud && left.some((i) => s.players.some((p) => flat(place(g, i), p.position) < 40))) told(g, b.id, [...cloud.position]);
      continue;
    }
    if (b.own) continue;
    if (b.id === 'still' && !b.thrown && (b.thrown = throwSmoke(g, left.filter((i) => !v.pose[i]), b.player))) {
      const { position: at } = s.players[g.playerIndex(b.player)];
      b.corner = [at[0], at[2], s.time + SMOKE + 30];
    }
    if (b.id === 'blast') {
      // Nobody can stand shoulder to shoulder and four metres apart.
      for (const p of s.players) guardOf(g, p).wall = Math.max(guardOf(g, p).wall, s.time + 60);
    }
    if (m.said.includes(b.id)) continue;
    if (b.id === 'officer') {
      // The coat has fallen, and they are still there. Most hear of it before, when he shouts.
      const mask = m.masks.find((o) => b.slots.includes(o.slot));
      if (mask && left.includes(mask.slot) && !left.includes(mask.coat)) told(g, 'officer', place(g, mask.slot));
      continue;
    }
    if (b.id === 'still') {
      if (b.corner && !m.pots.length) told(g, 'still', [b.corner[0], 0, b.corner[1]]);
      continue;
    }
    const sign = b.id === 'blast' ? apart(g) : left.find((i) => (b.id === 'far' ? v.engine[i] === 5 : b.id === 'roof' ? !!a.skyward[i] : b.id === 'run' ? v.unit[i] === U.dog : true) && visible(g, i, 60));
    if (sign !== undefined && sign >= 0) told(g, b.id, place(g, sign));
  }
  if (m.arms.length) lift(g, m);
}
