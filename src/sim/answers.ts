import type { Game } from './index.ts';
import type { Pressure } from './mission.ts';
import type { UnitId, Vec3 } from '../shared/types.ts';
import { counter, unit as U, type State } from './state.ts';
import { habitOf, type HabitId } from './habits.ts';
import type { Goal, Option, Sentence } from './choice.ts';
import { wits, type Tactic } from './tactics.ts';
import { HOLD, hold } from './nerve.ts';
import { guardOf } from './pressure.ts';

// What the army does about a habit. An answer can be seen before it works, it makes sense for men with
// swords, it costs them something, and it opens another door. No answer takes a weapon away from anybody:
// a grenade still kills whoever stands beside it. They only stop standing beside it.

export interface Answer {
  /** An answer has the name of the habit it is for. */
  id: HabitId;
  /** First day on which the army knows how. */
  day: number;
  /** For designers, hints and the lab: what a player sees, and what it opens. */
  shows: string;
  opens: string;
  /** Said once in a mission by whoever is closest, when he sees it for the first time. */
  line: string;
  /** What a group that carries it wants, and how it comes. Left out: `kill`, in any way. */
  goal?: Goal;
  tactic?: Tactic;
}
export const ANSWERS: readonly Answer[] = [
  {
    id: 'blast', day: 0, tactic: 'press',
    shows: 'They stand four metres apart, wide across the street.',
    opens: 'No shield wall and nobody covers his neighbour. A rifle picks them off one by one, and one can walk between them.',
    line: 'They’re keeping apart now. So pick them off.',
  },
  {
    id: 'far', day: 2, tactic: 'press',
    shows: 'A wall of planks on wheels comes first, the others walk behind it.',
    opens: 'It is slow, looks one way, and puts them all in one spot: go round it, or throw something over it.',
    line: 'They’re all behind that thing. Go around!',
  },
  {
    id: 'still', day: 0, tactic: 'screen',
    shows: 'Arms go up, pots fly, and a grey wall stands between you and them.',
    opens: 'They cannot see you either. Leave, and they storm an empty corner. A blast clears it.',
    line: 'Smoke! They can’t see us either. Move!',
  },
  {
    id: 'officer', day: 1,
    shows: 'Two of them behave like officers: one wears the coat and says nothing, a plain man at the back does the shouting.',
    opens: 'The real one has no mail and no guard. Listen for him, and one shot breaks all of them.',
    line: 'That wasn’t him. The one who’s yelling, that’s him!',
  },
  {
    id: 'roof', day: 0,
    shows: 'Two crossbows in the group look up all the time, and somebody carries a rope.',
    opens: 'Whoever looks up sees badly what is in front of him, and there is a man less for the street: come down on the other side.',
    line: 'They’re watching the roofs. Nobody’s watching the street.',
  },
  {
    id: 'run', day: 0, goal: 'hold',
    shows: 'A post with dogs across the way you are going, barking before you are there.',
    opens: 'They all stand in front of you. The way round and the way back are empty, and dogs die from one hit.',
    line: 'Dogs up ahead. They put them all in front.',
  },
  {
    id: 'wheels', day: 1, goal: 'hold',
    shows: 'A block of spears stands across the road and does not step aside.',
    opens: 'They stand shoulder to shoulder and look down the road. Get out and come from the side.',
    line: 'Spears across the road. Get out, go around the side!',
  },
  {
    id: 'indoors', day: 0, goal: 'door',
    shows: 'They go for the door, not for you, and bar it. Smoke rises in front of the next way out.',
    opens: 'Nobody comes in as long as they lean on that door: shoot through it, kick it open, or take the window behind them.',
    line: 'They’re shutting us in. Hit that door!',
  },
];
export const answer = (id: HabitId) => ANSWERS.find((a) => a.id === id)!;

export interface Active {
  id: HabitId;
  /** Whose habit it is. */
  player: number;
  since: number;
  /** Groups that came with it. After three they have tried it long enough. */
  brought: number;
}
/** A group that carries something. */
interface Bearers {
  id: HabitId;
  slots: number[];
  ids: number[];
  first: number;
  count: number;
  /** Tick at which somebody could see them for the first time. */
  shown?: number;
  /** He came round a corner and stood before them. */
  met?: boolean;
}
interface Mask {
  /** Ids of the man in the coat and of the man who gives the orders. */
  worn: number;
  real: number;
  slot: number;
  cry: number;
}
export interface Army {
  on: Active[];
  /** By answer: not again before this tick. */
  after: Partial<Record<HabitId, number>>;
  said: HabitId[];
  bearers: Bearers[];
  masks: Mask[];
  /** Pots in the air: tick, x, y, z. */
  pots: number[][];
  /** Encounters since one came without an answer. */
  row: number;
  mood: string;
  reviewed: number;
  spoke: number;
}
export function army(g: Game): Army {
  const s = g.s as State & { answers?: Army };
  return (s.answers ??= { on: [], after: {}, said: [], bearers: [], masks: [], pots: [], row: 0, mood: '', reviewed: -9999, spoke: -999 });
}
export const active = (g: Game, id: HabitId) => army(g).on.find((a) => a.id === id);

/** Groups before they give an answer up, and ticks before they come back to it. */
const TRIES = 3,
  LONGEST = 30 * 300,
  AGAIN = 30 * 240,
  REVIEW = 30 * 75;

/** They talk it over while nobody fights: when the director starts again after a rest, or after 75 s without one. */
type Switches = Pressure & { answers?: boolean | HabitId[]; learn?: boolean };
/** What the author of the act wants. Both are true if he says nothing. */
export const pressureOf = (g: Game): Switches => g.mission.acts?.[g.s.step]?.pressure ?? {};
function review(g: Game) {
  const s = g.s,
    m = army(g),
    { notices } = wits(g),
    { answers = true, learn = true } = pressureOf(g),
    mood = s.acts.mood,
    fresh = mood === 'build' && m.mood !== 'build';
  m.mood = mood;
  if (mood !== 'build' || (!fresh && s.time - m.reviewed < REVIEW)) return;
  m.reviewed = s.time;
  for (let n = m.on.length - 1; n >= 0; n--) {
    const a = m.on[n],
      gone = habitOf(g, a.id).share < notices - 0.2;
    if (!gone && a.brought < TRIES && s.time - a.since < LONGEST) continue;
    m.on.splice(n, 1);
    m.after[a.id] = s.time + (gone ? 0 : AGAIN);
    signal(g, a.id, 'over');
  }
  if (!answers || !learn) return;
  const day = g.mission.day ?? 99,
    options = ANSWERS.filter((a) => a.day <= day && (answers === true || answers.includes(a.id)) && s.time >= (m.after[a.id] ?? 0) && !m.on.some((o) => o.id === a.id))
      .map((a) => ({ a, ...habitOf(g, a.id) }))
      .filter((o) => o.share >= notices)
      .sort((p, q) => q.share - p.share);
  // One new thing at a time, so that everybody can see what it is.
  if (options.length && !m.on.length) {
    const { a, player } = options[0];
    m.on.push({ id: a.id, player, since: s.time, brought: 0 });
    signal(g, a.id, 'on');
    counter(s, 'answers');
  }
}
const signal = (g: Game, id: HabitId, what: string, at?: Vec3) => g.events.push({ type: 'mission', id: g.mission.id, phase: `answer/${id}/${what}`, ...(at && { at }) });

/** The answer the next group should carry. */
export function carried(g: Game): Active | undefined {
  const { on, row } = army(g);
  // Never the first group of a mission, and never more than two in a row.
  return g.s.director.waves && row < 2 ? on.find((a) => a.brought < TRIES) : undefined;
}
/**
 * Asks the director for an encounter that can carry the answer, and otherwise for any. `ask` makes a sentence out of
 * these options, see compose(). It takes the place of an ordinary group and never comes on top.
 */
export function lead(g: Game, from: Option[], ask: (from: Option[]) => Sentence | null): Sentence | null {
  const m = army(g),
    on = carried(g),
    { goals } = pressureOf(g);
  if (on) {
    const { goal = 'kill', tactic } = answer(on.id),
      before = g.s.acts.said.slice(-2),
      // Never the same three times running, answer or not, and never the same men.
      own = (goals && !goals.includes(goal)) || (before.length > 1 && before.every((x) => x.goal === goal)) ? [] : from.filter((o) => !o.plan && !before.some((x) => x.band === o.band)).map((o) => ({ ...o, goals: [goal] })),
      x = own.length ? ask(own) : null;
    if (x) {
      m.row++;
      return { ...x, units: dress(g, on.id, x.units), how: { answer: on.id, ...(tactic && wits(g).tactics.includes(tactic) && { tactic }) } };
    }
  }
  m.row = 0;
  return ask(from);
}
/** The list from options(), changed if the next encounter carries an answer, otherwise the same list. */
export function answered(g: Game, from: Option[]): Option[] {
  const on = carried(g),
    { goals } = pressureOf(g);
  if (!on) return from;
  const { goal } = answer(on.id);
  if (goal && goals && !goals.includes(goal)) return from;
  // A group with a plan needs its own men, so it stays as it is.
  return from.map((o) => (o.plan ? o : { ...o, units: dress(g, on.id, [...o.units]), ...(goal && { goals: [goal] }) }));
}
/** Straight after muster() has put this sentence on the ground. Gives the men their orders. Never adds anybody. */
export function placed(g: Game, x: Sentence) {
  const m = army(g),
    on = carried(g),
    q = g.s.acts.squads.at(-1),
    { goal } = on ? answer(on.id) : { goal: undefined };
  if (!on || !q || x.plan || x.band === 'mob' || (goal && goal !== x.goal)) {
    m.row = 0;
    return;
  }
  m.row++;
  enlisted(g, on.id, q.first, q.count);
}
/** Changes who comes. It never adds a man: what they carry or wait for costs them somebody in the fight. */
export function dress(g: Game, id: HabitId, units: UnitId[]): UnitId[] {
  const n = units.length,
    day = g.mission.day ?? 99;
  // Horses and dogs keep no distance, throw nothing, bar no door and follow no officer.
  units = units.map((u) => (u === 'dog' || u === 'cavalry' ? 'levy' : u));
  if (id === 'far') return ['mantlet' as UnitId, ...units.concat('levy', 'levy').slice(0, Math.max(2, n - 1))];
  if (id === 'roof') return (day ? ['crossbowman', 'climber', 'crossbowman', 'levy'] : ['crossbowman', 'levy', 'crossbowman', 'levy']).slice(0, Math.max(3, n - 1)) as UnitId[];
  if (id === 'run') return Array.from({ length: Math.max(3, n) }, (_, i) => (i % 5 < 2 ? 'dog' : i % 2 ? 'levy' : 'spearman'));
  if (id === 'wheels') return Array.from({ length: Math.max(3, n) }, () => 'spearman');
  if (id === 'officer') {
    // The coat, somebody beside him, and the plain man: so that they are together even in the first half of a pincer.
    const [next, ...rest] = units.filter((u) => u !== 'sergeant' && u !== 'bearer').concat('levy', 'levy', 'spearman');
    return ['sergeant', next, 'levy', ...rest.slice(0, Math.max(3, n) - 3)];
  }
  return units;
}
/** The men who came with it, as soon as they are on the ground. */
export function enlisted(g: Game, id: HabitId, first: number, count: number) {
  const m = army(g),
    a = g.s.army,
    v = a.view,
    on = active(g, id),
    slots = Array.from({ length: count }, (_, i) => first + i);
  if (on) on.brought++;
  m.bearers.push({ id, slots, ids: slots.map((i) => v.id[i]), first, count });
  if (m.bearers.length > 6) m.bearers.shift();
  // Orders the soldiers understand by themselves, see front.ts and wits.ts.
  if (id === 'blast') slots.forEach((i, n) => (a.apart[i] = n + 1));
  if (id === 'roof') for (const i of slots) if (v.unit[i] === U.crossbowman) a.skyward[i] = 1;
  if (id !== 'officer' || count < 3) return;
  const worn = slots.find((i) => v.unit[i] === U.sergeant),
    real = slots.findLast((i) => v.unit[i] === U.levy);
  if (worn === undefined || real === undefined) return;
  // An ordinary man in a better coat. He is not made of anything stronger than the others.
  a.hp[worn] = a.max[worn] = a.max[real];
  a.morale[real] = 90;
  m.masks.push({ worn: v.id[worn], real: v.id[real], slot: real, cry: 0 });
  if (m.masks.length > 4) m.masks.shift();
}

/** Is he the one they follow? Asked when he falls. Replaces the question whether he looks like an officer. */
export function leads(g: Game, id: number, unit: UnitId | number) {
  const masks = (g.s as { answers?: Army }).answers?.masks;
  if (masks?.length) for (const m of masks) if (m.worn === id || m.real === id) return m.real === id;
  return unit === 'sergeant' || unit === 'bearer' || unit === U.sergeant || unit === U.bearer;
}

function speak(g: Game, id: HabitId, at: Vec3) {
  const m = army(g);
  if (m.said.includes(id) || g.s.time - m.spoke < 150) return;
  m.said.push(id);
  m.spoke = g.s.time;
  signal(g, id, 'seen', at);
  g.runtime.act({ line: answer(id).line, speaker: 'player' });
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

const APART = 3;
/** front.ts gives each his place four metres from the next, once they stand before him. This does it on the way there. */
function scatter(g: Game, { slots, ids }: Bearers) {
  const a = g.s.army,
    b = a.view,
    w = g.world,
    free = slots.filter((i, k) => b.id[i] === ids[k] && a.hp[i] > 0 && !b.pose[i] && !a.wind[i] && !a.stun[i] && !a.climb[i] && !a.rail[i] && !a.deck[i] && !a.panic[i] && !a.narrow[i]);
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
      y = w.groundHeight(X, Z, b.y[i] + 0.4);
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
export function throwSmoke(g: Game, slots: readonly number[], player: number) {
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
  for (let n = -1; n < 2; n++) {
    const X = q[0] + (x - q[0]) * 0.5 - ((z - q[2]) / d) * n * 3.4,
      Z = q[2] + (z - q[2]) * 0.5 + ((x - q[0]) / d) * n * 3.4;
    army(g).pots.push([s.time + 15, X, g.world.groundHeight(X, Z, q[1] + 1) + 1, Z]);
  }
  for (const i of hands) hold(g, i, HOLD.toss, 16);
  counter(s, 'answers/pots');
  return true;
}

const SHOW = 120;
/** Seen before it is felt. For four seconds after they have come into sight they do not strike, unless he ran into them. */
function show(g: Game, b: Bearers) {
  const s = g.s,
    a = s.army,
    v = a.view;
  b.slots.forEach((i, k) => {
    if (v.id[i] !== b.ids[k] || !(a.hp[i] > 0)) return;
    for (const p of s.players) {
      const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
      if (b.shown !== undefined || d > 60) continue;
      if (!g.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.4, v.z[i])) [b.shown, b.met] = [s.time, d < 12];
    }
    if (b.shown !== undefined && !b.met) a.delay[i] = Math.max(a.delay[i], 8);
  });
}

export function answersTick(g: Game) {
  const s = g.s,
    a = s.army,
    v = a.view,
    m = army(g);
  review(g);
  for (let n = m.pots.length - 1; n >= 0; n--) {
    const [at, x, y, z] = m.pots[n];
    if (s.time < at) continue;
    m.pots.splice(n, 1);
    s.smoke.push({ soldier: 60000 + (s.serial++ % 5000), position: [x, y, z], radius: 3.6, ticks: 240 });
    if (active(g, 'still')) speak(g, 'still', [x, y, z]);
  }
  if (active(g, 'blast')) {
    // Nobody can stand shoulder to shoulder and four metres apart.
    if (s.time % 15 === 0) for (const p of s.players) guardOf(g, p).wall = Math.max(guardOf(g, p).wall, s.time + 60);
    const i = s.time % 10 || m.said.includes('blast') ? -1 : apart(g);
    if (i >= 0) speak(g, 'blast', [v.x[i], v.y[i], v.z[i]]);
  }
  const smoke = active(g, 'still');
  if (smoke && s.time % 30 === 0) {
    // The pots are in their hands already.
    const cast = s.casts[smoke.player],
      few = s.squads[smoke.player];
    if (cast) cast.smoke = Math.min(cast.smoke, s.time + 180);
    if (few) few.smoke = Math.min(few.smoke, s.time + 240);
  }
  for (const mask of m.masks) {
    const i = mask.slot;
    // Once the real one is gone the coat stays a coat.
    if (v.id[i] !== mask.real || a.hp[i] <= 0) continue;
    for (const e of g.events)
      if (e.type === 'soldierDeath' && e.soldier === mask.worn) {
        // Nobody runs. The plain man at the back gives the next order.
        mask.cry = 0;
        signal(g, 'officer', 'fell', [...e.position]);
        m.spoke = -999;
        speak(g, 'officer', [v.x[i], v.y[i], v.z[i]]);
      }
    if (v.pose[i] || s.time < mask.cry || a.panic[i] || a.wind[i] || a.stun[i]) continue;
    mask.cry = s.time + 105;
    hold(g, i, HOLD.shout, 30);
    signal(g, 'officer', 'order', [v.x[i], v.y[i] + 1.6, v.z[i]]);
  }
  if (s.time % 3 === 0) for (const b of m.bearers) if (b.id === 'blast') scatter(g, b);
  if (s.time % 5 === 0) for (const b of m.bearers) if (b.shown === undefined || s.time < b.shown + SHOW) show(g, b);
  if (s.time % 15) return;
  for (let n = m.bearers.length - 1; n >= 0; n--) {
    const b = m.bearers[n],
      left = b.slots.filter((i, k) => v.id[i] === b.ids[k] && a.hp[i] > 0);
    if (!left.length) {
      m.bearers.splice(n, 1);
      continue;
    }
    if (b.id === 'blast' || b.id === 'still' || b.id === 'officer') continue;
    if (m.said.includes(b.id)) continue;
    const sign = left.find((i) => visible(g, i, 60) && (b.id === 'far' ? v.engine[i] === 5 : b.id === 'roof' ? v.unit[i] === U.crossbowman : b.id === 'run' ? v.unit[i] === U.dog : true));
    if (sign !== undefined) speak(g, b.id, [v.x[sign], v.y[sign], v.z[sign]]);
  }
}
