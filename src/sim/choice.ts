import type { Game } from './index.ts';
import type { Contingent, Encounter, Pressure } from './mission.ts';
import type { PlayerState, UnitId, Vec3 } from '../shared/types.ts';
import { combinations, hidden, hunters, limitOf } from './director.ts';
import { along, chance, muster, spot, wake, type Squad } from './population.ts';
import { pose } from './roles.ts';
import { ignite } from './combat.ts';
import { anim, counter, unit as U, type State } from './state.ts';
import { formBand } from './bands.ts';
import { controlOf } from './control.ts';
import { habitOf, habitsTick, taste, tell, type HabitId } from './habits.ts';
import { mind, type TacticId } from './difficulty.ts';
import { active, answer, answersTick, army, carried, dress, enlisted, pressureOf, throwSmoke } from './answers.ts';

// What comes next. The director in director.ts decides when, and how much the players can take. This file
// decides what: who comes, what they want, how they do it, from where, and when to leave the players in peace.
// An encounter is a sentence of four words, and the next one never says the same as the last two. See docs/DIRECTOR.md.

export type Side = 'ahead' | 'left' | 'right' | 'behind';
/** They come for you, stand between you and your friend, burn the truck, carry off a crate, bar the door, free their own man, or are there first and wait. */
export const GOALS = ['kill', 'cut', 'burn', 'steal', 'door', 'free', 'hold'] as const;
export type Goal = (typeof GOALS)[number];
export interface Words {
  /** Who and in what order: one of FORMATIONS, or a plan of bands.ts. */
  band: string;
  /** How. A plan of bands.ts has its own way. */
  tactic: TacticId | 'plan';
  goal: Goal;
  side: Side;
}
interface Formation {
  id: string;
  /** What makes it what it is. One of these must belong to the mission. */
  core: UnitId[];
  fill: UnitId[];
  /** How many of n men are of the core. */
  cores(n: number): number;
  /** Men more or less than usual. */
  more?: number;
  /** Not under a roof. */
  sky?: true;
  /** Takes away control for a moment. Never two of them at once, and never while control.ts forbids it. */
  takes?: true;
}
export const FORMATIONS: readonly Formation[] = [
  { id: 'wall', core: ['manAtArms', 'knight'], fill: ['spearman', 'levy'], cores: (n) => Math.ceil(n * 0.6) },
  { id: 'spears', core: ['spearman'], fill: ['levy'], cores: (n) => Math.ceil(n * 0.6) },
  { id: 'rabble', core: ['levy'], fill: ['levy'], cores: (n) => n, more: 1 },
  { id: 'zeal', core: ['penitent'], fill: ['levy'], cores: (n) => Math.ceil(n * 0.6) },
  { id: 'bolts', core: ['crossbowman', 'longbowman', 'firePot'], fill: ['pavise', 'levy'], cores: (n) => Math.min(2, Math.ceil(n / 3)) },
  { id: 'riders', core: ['cavalry'], fill: ['levy'], cores: (n) => Math.min(3, n), more: -1, sky: true },
  { id: 'hounds', core: ['dog'], fill: ['spearman', 'levy'], cores: (n) => Math.min(3, Math.ceil(n / 2)) },
  { id: 'catchers', core: ['hookman', 'netter'], fill: ['levy'], cores: () => 1, takes: true },
  { id: 'lamps', core: ['lantern'], fill: ['levy', 'penitent'], cores: () => 1, takes: true },
  { id: 'works', core: ['climber', 'engineer', 'sapper', 'siphoneer'], fill: ['manAtArms', 'levy'], cores: (n) => Math.ceil(n / 2) },
  { id: 'takers', core: ['looter', 'porter'], fill: ['levy', 'crossbowman'], cores: (n) => Math.ceil(n / 2) },
  { id: 'staff', core: ['sergeant', 'bearer', 'duelist'], fill: ['spearman', 'manAtArms', 'levy'], cores: () => 1 },
];
/** Men of whom one is enough, or two. */
const FEW: Partial<Record<UnitId, number>> = {
  sapper: 1, firePot: 1, lantern: 1, hookman: 1, netter: 1, duelist: 1, sergeant: 1, bearer: 1, drummer: 1, priest: 1, falconer: 1, censer: 1, surgeon: 1, engineer: 2, crossbowman: 2, longbowman: 2, pavise: 1, siphoneer: 1,
};
const CATCH = new Set<UnitId>(['hookman', 'netter', 'lantern']);
const CATCHERS = new Set<number>([U.hookman, U.netter, U.lantern]);

/** What an author can say in Pressure. Everything works without it. */
export interface Orders {
  /** Only these. */
  goals?: Goal[];
  bands?: string[];
  /** What a goal is about: the tag of a car, an area, a person of the story, or a place. */
  things?: Partial<Record<Goal, string | Vec3>>;
}
/** The part of groups/index.ts that is used here, once it is there. */
export interface Bands {
  list: readonly { id: string; units(players: number, difficulty: 'easy' | 'regular' | 'hard'): UnitId[]; of: Contingent[]; danger: number; again: number; sound: string; warning: number; takes?: string }[];
  fits(g: Game, id: never, at: number, player: number): number;
  running(g: Game): readonly { kind: string; state: string }[];
}
let bands: Bands | undefined;
/** Once, when the module is loaded. */
export function useBands(b: Bands | undefined) {
  bands = b;
}

/** Men who are still to be put on the ground. */
interface Part {
  at: number;
  units: UnitId[];
  square: number;
  contingent: Contingent;
  words: Words;
  /** Player they mean. */
  player: number;
  post?: boolean;
  smoke?: boolean;
  answer?: HabitId;
  /** The halves of a pincer carry the same number. */
  pair?: number;
  job?: Omit<Job, 'first' | 'ids' | 'way' | 'done' | 'stage' | 'until'>;
  until: number;
}
/** Men who want something else than the players. They look at nobody unless somebody hurts them. */
interface Job {
  goal: Goal;
  first: number;
  ids: number[];
  way: number[];
  done: number;
  stage: 'go' | 'work' | 'away';
  until: number;
  to: Vec3;
  ticks: number;
  /** Vehicle id. */
  car?: number;
  /** Another way out, for those who bar this one. */
  other?: Vec3;
  /** What they carry away. */
  loot?: State['pickups'][number];
}
export interface Choice {
  /** The last encounters, newest last. */
  past: Words[];
  /** How worn each formation, tactic and goal is: one for every time it was used, and a fifth less with every encounter since. */
  worn: Record<string, number>;
  due: Part[];
  jobs: Job[];
  /** Men who lie in wait: their first slot, its id, and until when. */
  posts: [first: number, id: number, until: number][];
  /** Halves that wait for each other just out of reach: their number, until when, for whom, and who is on the ground. */
  pairs: { pair: number; until: number; player: number; halves: [first: number, id: number][] }[];
  /** Men who throw smoke before they come. */
  smokers: [first: number, count: number, id: number, player: number][];
  /** By plan: when it was last here. */
  bands: Record<string, number>;
  /** How many there have been. Also whose turn it is. */
  n: number;
  /** What an author has ordered by hand. */
  order?: { band?: string; goal?: Goal; from?: Side };
  /** Encounters since the last pause. */
  row: number;
  peace: number;
}
export function choice(g: Game): Choice {
  const s = g.s as State & { choice?: Choice };
  return (s.choice ??= { past: [], worn: {}, due: [], jobs: [], posts: [], pairs: [], smokers: [], bands: {}, n: 0, row: 0, peace: 0 });
}

// ---- the players' side of it

/** Is anybody alive who could catch a player? Two of them at once are one too many. */
function catching(g: Game) {
  const a = g.s.army;
  for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && CATCHERS.has(a.view.unit[i]) && !a.passive[i] && !a.view.pose[i]) return true;
  return choice(g).due.some((p) => p.units.some((u) => CATCH.has(u)));
}

/** How long to leave them alone, in ticks, or 0. Peace is a choice like any other. */
function peace(g: Game, idle: boolean) {
  const s = g.s,
    c = choice(g);
  if (s.time < c.peace) return c.peace - s.time;
  let ticks = 0;
  // Somebody bends over a friend. They have a moment, not for ever.
  if (s.players.some((p, k) => s.kit[k].rescue > 0 || s.kit[k].tend > 0)) ticks = 150;
  // A single player at the end of his strength finds one corner to breathe in, except on hard.
  else if (s.difficulty !== 'hard' && s.players.length === 1 && s.players[0].health < 28 && c.row > 1) ticks = 300;
  // After every fourth group somebody has to send for more.
  else if (c.row >= 4 && !idle) ticks = 360;
  if (!ticks) return 0;
  c.row = 0;
  c.peace = s.time + ticks;
  g.events.push({ type: 'mission', id: g.mission.id, phase: 'encounter/leave' });
  return ticks;
}

// ---- where from

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const TURN: Record<Side, number> = { ahead: 0, left: Math.PI / 2, behind: Math.PI, right: -Math.PI / 2 };
/** Which side of the way he is going is this? */
const sideOf = (turn: number): Side => (Math.abs(turn) < Math.PI / 4 ? 'ahead' : Math.abs(turn) > (3 * Math.PI) / 4 ? 'behind' : turn > 0 ? 'left' : 'right');
function heading(g: Game, p: PlayerState) {
  const t = g.s.objective?.target;
  // Without a place to go, forward is where he looks.
  if (!t || Math.hypot(t[0] - p.position[0], t[2] - p.position[2]) < 8) return Math.atan2(-Math.sin(p.yaw), -Math.cos(p.yaw));
  return Math.atan2(t[0] - p.position[0], t[2] - p.position[2]);
}
interface Entry {
  square: number;
  side: Side;
  /** Metres to walk. */
  cost: number;
}
/** A square nobody can see on that side of him, with a real way to him. */
function wayIn(g: Game, p: PlayerState, side: Side, near: number, far: number): Entry | undefined {
  const s = g.s,
    { land } = g,
    k = s.players.indexOf(p),
    { seen, cost, count } = g.crowd.far(land, k, s.acts.wide[k] ?? -1);
  if (!count) return;
  let n = count;
  while (n > 1 && cost[seen[n - 1]] > far) n -= Math.max(1, (n / 50) | 0);
  near = Math.min(near, cost[seen[n - 1]] * 0.6);
  const to = heading(g, p) + TURN[side],
    tries: [score: number, square: number][] = [];
  for (let t = 0; t < 40; t++) {
    const i = seen[Math.floor(chance(g) * n)];
    if (cost[i] < near) continue;
    const turn = wrap(Math.atan2(land.x[i] - p.position[0], land.z[i] - p.position[2]) - to);
    tries.push([Math.cos(turn) * 1.5 + chance(g) * 0.5 - cost[i] / 160, i]);
  }
  tries.sort((a, b) => b[0] - a[0]);
  for (const [, i] of tries.slice(0, 9)) {
    if (!hidden(g, land.x[i], land.y[i], land.z[i])) continue;
    // The truth, not the wish: in a narrow place they come from where they can.
    const real = sideOf(wrap(Math.atan2(land.x[i] - p.position[0], land.z[i] - p.position[2]) - heading(g, p)));
    s.acts.sides.push(Math.round((Math.atan2(land.x[i] - p.position[0], land.z[i] - p.position[2]) * 4) / Math.PI) & 7);
    if (s.acts.sides.length > 3) s.acts.sides.shift();
    return { square: i, side: real, cost: cost[i] };
  }
}

// ---- what for

interface Target {
  goal: Goal;
  player: PlayerState;
  at?: Vec3;
  car?: number;
  other?: Vec3;
  ticks?: number;
}
/** Everything here that somebody could want. `kill` is always there. */
function targets(g: Game, p: PlayerState): Target[] {
  const s = g.s,
    { land } = g,
    { goals, things = {} } = pressureOf(g) as Orders,
    out: Target[] = [{ goal: 'kill', player: p }],
    d = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]),
    alive = s.players.filter((q) => q.health > 0);
  if (alive.length > 1) {
    let lone: PlayerState | undefined,
      far = 15;
    for (const q of alive) {
      const r = Math.min(...alive.filter((o) => o !== q).map((o) => d(o.position, q.position)));
      if (r > far && r < 90) {
        far = r;
        lone = q;
      }
    }
    if (lone) out.push({ goal: 'cut', player: lone });
  }
  // They are there first, on the way he has to go.
  if (s.objective?.target) out.push({ goal: 'hold', player: p, ...(things.hold && { at: place(g, things.hold) }) });
  const clear = (at: Vec3) => Math.min(...alive.map((q) => d(q.position, at)));
  // Twice is a lesson, a third time a chore.
  for (const car of (s.counters['goal/burn/done'] ?? 0) < 2 ? s.vehicles : []) {
    const r = clear(car.position);
    if (typeof things.burn === 'string' && car.tag !== things.burn) continue;
    if (car.health > 0 && !car.occupants.length && r > 7 && r < 55 && land.near(car.position, 5) >= 0 && Math.abs(car.speed) < 0.5) {
      out.push({ goal: 'burn', player: p, at: [...car.position], car: car.id, ticks: 150 });
      break;
    }
  }
  for (const pick of s.pickups) {
    const r = clear(pick.position);
    if (r < 7 || r > 45 || land.near(pick.position, 2) < 0) continue;
    if (things.steal ? d(place(g, things.steal) ?? pick.position, pick.position) > 4 : pick.reward !== 'ammo' && pick.reward !== 'heal') continue;
    out.push({ goal: 'steal', player: p, at: [...pick.position], ticks: 45 });
    break;
  }
  const here = land.near(p.position, 2);
  if (here >= 0 && land.kind(here) === 'room') {
    // The last square under the open sky on the way in to him, and the same at another side of the house.
    const k = s.players.indexOf(p),
      field = g.crowd.far(land, k, s.acts.wide[k] ?? -1);
    let door: Target | undefined;
    for (let n = 0; n < Math.min(field.count, 1800); n += 3) {
      const i = field.seen[n];
      if (field.cost[i] < 5 || land.kind(i) === 'room') continue;
      if (field.cost[i] > 32) break;
      const at = land.point(i);
      if (!door) out.push((door = { goal: 'door', player: p, at, ticks: mind(g).patience * 30 }));
      else if (d(at, door.at!) > 9) {
        door.other = at;
        break;
      }
    }
  }
  for (const goal of ['free', 'door'] as const) {
    const at = things[goal] && place(g, things[goal]);
    if (at && !s.counters[`goal/${goal}/done`] && clear(at) > 6 && clear(at) < 90) out.push({ goal, player: p, at: [...at], ticks: 180 });
  }
  return goals ? out.filter((o) => goals.includes(o.goal)) : out;
}
/** Where that is now. Nothing if it is no longer there. */
function place(g: Game, what: string | Vec3): Vec3 | undefined {
  if (typeof what !== 'string') return what;
  return g.s.vehicles.find((v) => v.tag === what)?.position ?? g.runtime.person(what)?.position ?? g.mission.areas[what]?.center;
}

// ---- which

/** What answers which habit best. The enemy sees as much of this as his judgement allows. */
const TASTE: Partial<Record<HabitId, Partial<Record<string, number>>>> = {
  still: { pincer: 1, screen: 1, behind: 0.7, bolts: 0.4, press: -0.6 },
  blast: { waves: 0.9, pincer: 0.7, rabble: -0.8, wall: -0.6, riders: 0.4 },
  far: { riders: 0.8, hounds: 0.7, screen: 0.7, behind: 0.5, press: -0.5 },
  roof: { door: 1, bolts: 0.8, works: 0.7, behind: 0.3 },
  run: { wait: 1, ahead: 0.7, hounds: 0.6, spears: 0.3, behind: -0.6 },
  officer: { staff: -0.8, zeal: 0.5 },
  wheels: { burn: 1.2, spears: 0.6, wait: 0.5, ahead: 0.3 },
  indoors: { door: 1.2, screen: 0.6, works: 0.4 },
};
/** Do these two feel like the same encounter? Another crowd doing another thing is new. The same men again are not. */
export const alike = (a: Words, b: Words) => a.band === b.band || (a.tactic === b.tactic && a.goal === b.goal && a.side === b.side);
const PAST = 2;

interface Pool {
  units: Set<UnitId>;
  mix: Encounter[];
}
/** The army of this mission. Levies and spears are everywhere. */
function pool(g: Game, mix?: Encounter[]): Pool {
  const own = combinations.filter((c) => !g.mission.contingent || c.contingent === g.mission.contingent),
    from = mix?.length ? mix : own.length ? own : combinations;
  return { mix: from, units: new Set<UnitId>([...from.flatMap((c) => c.units), 'levy', 'spearman']) };
}
/** Whose men they are: the entry of the mission's mix that is closest to them. */
function flavour(f: Formation, { mix, units }: Pool, pick: number) {
  const core = f.core.filter((u) => units.has(u)),
    with_ = mix.filter((c) => c.units.some((u) => core.includes(u)));
  return { core, entry: (with_.length ? with_ : mix)[Math.floor(pick * (with_.length || mix.length))] };
}
function crewOf(g: Game, f: Formation, from: Pool, n: number): { units: UnitId[]; entry: Encounter } {
  const { core, entry } = flavour(f, from, chance(g)),
    own = entry.units.filter((u) => core.includes(u)),
    first = own.length ? own : core,
    // The mission's own mixture fills the ranks, without a second kind of catcher.
    rest = entry.units.filter((u) => !f.core.includes(u) && !CATCH.has(u) && u !== 'cavalry' && u !== 'sapper'),
    fill = rest.length ? rest : f.fill.filter((u) => from.units.has(u)),
    out: UnitId[] = [],
    room = (u: UnitId) => out.filter((o) => o === u).length < (FEW[u] ?? 99) + (g.s.players.length > 2 && (FEW[u] ?? 0) > 1 ? 1 : 0),
    cores = Math.max(1, Math.min(n, f.cores(n)));
  for (let i = 0; out.length < n; i++) {
    const list = out.length < cores && i < cores * 3 ? first : fill.length ? fill : (['levy'] as UnitId[]),
      u = list[i % list.length];
    out.push(room(u) ? u : 'levy');
  }
  return { units: out, entry };
}
/** A crowd in the colours of one entry of the mix. Its specialists stay few, the rest are ordinary men. */
export function crowdOf(combo: Encounter, n: number): UnitId[] {
  const out: UnitId[] = [];
  for (let i = 0; i < n; i++) {
    const u = combo.units[i % combo.units.length];
    out.push(CATCH.has(u) && out.some((o) => CATCH.has(o)) ? 'levy' : out.filter((o) => o === u).length < (FEW[u] ?? 99) ? u : 'levy');
  }
  return out;
}
interface Idea {
  words: Words;
  target: Target;
  score: number;
  band?: Bands['list'][number];
}
/** Everything that could happen here and now, best first. Nothing in it resembles the last two encounters. */
function ideas(g: Game, from: Pool, p: PlayerState): Idea[] {
  const s = g.s,
    c = choice(g),
    m = mind(g),
    all: Idea[] = [],
    habit = (Object.keys(TASTE) as HabitId[]).map((id) => ({ id, share: habitOf(g, id).share })).filter((h) => h.share > 0.2),
    // A slip of the officer's judgement: he orders the first thing that comes to his mind.
    slip = chance(g) < m.clumsy,
    merit = slip ? 0 : m.judgement,
    held = catching(g) || s.players.some((q) => controlOf(g, q).next > s.time),
    here = g.land.near(p.position, 2),
    roofed = here >= 0 && g.land.kind(here) === 'room',
    goals = targets(g, p),
    switches = pressureOf(g) as Orders,
    only = c.order,
    allowed = (want: string | undefined, is: string) => !want || want === is,
    // Not a habit, only what anybody can see from over there: does he stand? 0 to 1 after fifteen seconds.
    stands = Math.min(1, (s.time - taste(g, p.id).since) / 450),
    weigh = (w: Words) => {
      // Measured with choice-bot.ts: smoke and all at once are what whoever stands still cannot deal with. To lie in
      // wait for somebody who does not come is a waste of men, and for somebody on his way it is the best there is.
      let v = w.tactic === 'wait' ? 0.6 - 2.4 * stands : w.tactic === 'screen' ? stands : w.tactic === 'press' ? 0.4 * stands : 0;
      for (const h of habit) {
        const t = TASTE[h.id]!;
        v += h.share * ((t[w.band] ?? 0) + (t[w.tactic] ?? 0) + (t[w.goal] ?? 0) + (t[w.side] ?? 0));
      }
      // Whoever knows the ground does not come up the middle of the street.
      if (w.tactic === 'wait') v += m.ground * 0.35;
      else if (w.side !== 'ahead') v += m.ground * (w.side === 'behind' ? 0.35 : 0.3);
      if (w.goal !== 'kill' && w.goal !== 'hold') v += 0.7;
      if (w.tactic === 'pincer') v += 0.25;
      return v;
    };
  if (slip) counter(s, 'choice/slip');
  // A whim for each word, not for each sentence. Otherwise whatever can be done in many ways would always win.
  const whims: Record<string, number> = {},
    whim = (word: string, size: number) => (whims[word] ??= chance(g) * size);
  const push = (words: Words, target: Target, extra: number, band?: Idea['band']) => {
    if (only && (!allowed(only.band, words.band) || !allowed(only.goal, words.goal) || !allowed(only.from, words.side))) return;
    if (switches.bands && !switches.bands.includes(words.band)) return;
    if (m.ground < 0.1 && words.side === 'behind' && !only) return;
    // Neither who, nor what for, nor from where. If a place has too little for that, the direction gives way last.
    let again = 0;
    for (const old of c.past) {
      if (only) break;
      if (alike(words, old) || (words.goal !== 'kill' && words.goal === old.goal)) return;
      again += (words.goal === old.goal ? 0.9 : 0) + (words.side === old.side ? 1.5 : 0);
    }
    // Three times the same idea with other men is still the same idea.
    if (!only && m.tactics.length > 1 && words.tactic !== 'plan' && c.past.length === PAST && c.past.every((o) => o.tactic === words.tactic)) return;
    all.push({ words, target, band, score: weigh(words) * merit - again + extra + whim(words.band, 1.2) + whim(words.tactic, 1) + whim(words.goal, 0.4) + whim(words.side, 0.6) - (c.worn[words.band] ?? 0) * 0.5 - (c.worn[words.tactic] ?? 0) * 0.4 - (c.worn[words.goal] ?? 0) * 1.1 });
  };
  for (const f of FORMATIONS) {
    if (!f.core.some((u) => from.units.has(u)) || (f.sky && roofed) || (f.takes && held)) continue;
    // What the mission itself is made of comes more often than what is there in every army.
    const usual = from.mix.some((e) => f.core.includes(e.units[0])) ? 0.35 : from.mix.some((e) => e.units.some((u) => f.core.includes(u))) ? 0.15 : 0;
    for (const target of goals)
      for (const tactic of target.goal === 'kill' ? m.tactics.filter((o) => o !== 'wait') : target.goal === 'hold' ? m.tactics.filter((o) => o === 'wait') : (['press'] as TacticId[]))
        for (const side of Object.keys(TURN) as Side[]) {
          if (tactic === 'wait' && (side !== 'ahead' || f.id === 'riders')) continue;
          if (target.goal === 'door' && (f.id === 'riders' || f.id === 'hounds')) continue;
          push({ band: f.id, tactic, goal: target.goal, side }, target, usual);
        }
  }
  if (bands && here >= 0) {
    const heat = Math.max(0, ...Object.values(s.acts.heat)),
      busy = bands.running(g).filter((b) => b.state !== 'broken').length;
    if (busy < m.bands + (s.players.length > 2 ? 1 : 0))
      for (const card of bands.list) {
        if (s.time - (c.bands[card.id] ?? -1e9) < card.again * 30 || (card.takes && held)) continue;
        if (!card.of.some((o) => from.mix.some((e) => e.contingent === o)) || card.danger > 2 + 3 * (1 - heat)) continue;
        const fit = bands.fits(g, card.id as never, here, s.players.indexOf(p));
        if (fit <= 0.4) continue;
        for (const target of goals)
          if (target.goal === 'kill' || target.goal === 'cut') for (const side of Object.keys(TURN) as Side[]) push({ band: card.id, tactic: 'plan', goal: target.goal, side }, target, 0.4 + fit * 0.6, card);
      }
  }
  return all.sort((a, b) => b.score - a.score);
}

/**
 * The director wants somebody to come. Returns false if nobody can come unseen just now. It asks again in half
 * a second. True: an encounter is on its way, or the players are left in peace.
 */
export function compose(g: Game): boolean {
  const s = g.s,
    d = s.director,
    m = s.acts,
    c = choice(g),
    { mix, every = [15, 25] } = g.mission.acts![s.step].pressure ?? {},
    idle = s.time - m.anchorAt > 900,
    bored = m.mood === 'build' && s.time - m.moodAt > 750 && g.runtime.intensity < 0.3,
    crew = s.players.length,
    alive = s.players.filter((p) => p.health > 0),
    room = limitOf(g) - hunters(g) - waiting(g);
  if (!alive.length || room < 3) return false;
  const calm = d.call ? 0 : peace(g, idle);
  if (calm) {
    d.next = Math.max(d.next, s.time + calm);
    return true;
  }
  // Everybody has his turn. Whoever is far from the others is not always the one.
  const p = alive[c.n % alive.length],
    from = pool(g, mix),
    list = ideas(g, from, p),
    found = new Map<string, Entry | undefined>(),
    far = mind(g).tactics.length > 2 ? 72 : 60,
    entry = (q: PlayerState, side: Side) => {
      const key = q.id + side;
      if (!found.has(key) && found.size < 4) found.set(key, wayIn(g, q, side, 26, far));
      return found.get(key);
    };
  const on = carried(g),
    way = on && answer(on.id);
  // First what can carry the answer, from a new side, then from where it can. Then the same without the answer.
  const turns = [true, false].flatMap((bears) => (bears && !way ? [] : [true, false].flatMap((fresh) => list.map((o) => ({ ...o, bears, fresh })))));
  for (const { words, target, band, bears, fresh } of turns) {
    let { side } = words;
    const { tactic } = words,
      fights = target.goal === 'kill' || target.goal === 'hold';
    if (bears && (band || (way!.goal ? target.goal !== way!.goal : !fights) || (way!.side && way!.side !== side))) continue;
    // Horses and dogs keep no distance, throw nothing and follow no officer.
    if (bears && !way!.side && !way!.goal && (words.band === 'riders' || words.band === 'hounds')) continue;
    if (bears && way!.tactic && way!.tactic !== tactic && mind(g).tactics.includes(way!.tactic)) continue;
    const door = target.goal === 'cut' ? between(g, target.player) : entry(target.player, side);
    if (!door) continue;
    side = door.side;
    // The author has said which place they hold. They stand there, if nobody is looking at it.
    if (target.goal === 'hold' && target.at) {
      const i = g.land.near(target.at, 5);
      if (i < 0 || !hidden(g, g.land.x[i], g.land.y[i], g.land.z[i])) continue;
      door.square = i;
    }
    if (fresh && c.past.some((o) => o.side === side)) continue;
    const f = FORMATIONS.find((o) => o.id === words.band),
      n = Math.min(Math.floor(room), Math.max(3, Math.round((3 + chance(g) * crew + (idle ? 2 : 0)) * mind(g).mass) + (f?.more ?? 0) + (tactic === 'pincer' || tactic === 'waves' ? 1 : 0)));
    let units: UnitId[],
      contingent: Contingent,
      id: string;
    if (band) {
      units = band.units(crew, s.difficulty);
      if (units.length > room + 2) continue;
      contingent = band.of.find((o) => from.mix.some((e) => e.contingent === o)) ?? band.of[0];
      id = band.id;
    } else {
      const team = crewOf(g, f!, from, n);
      units = team.units;
      contingent = team.entry.contingent;
      id = team.entry.id;
    }
    let now: Words = { ...words, side };
    if (!c.order && c.past.some((o) => alike(now, o))) continue;
    // The answer to a habit comes with a group that would have come anyway.
    const wears = bears && on ? on.id : undefined;
    if (wears) units = dress(g, wears, units);
    const part = (more: Partial<Part>): Part => ({ at: s.time, units, square: door.square, contingent, words: now, player: target.player.id, until: s.time + 240, ...(wears && { answer: wears }), ...more });
    const parts: Part[] = [];
    if (band) {
      g.events.push({ type: 'mission', id: g.mission.id, phase: 'special/' + band.sound, at: g.land.point(door.square) });
      c.bands[band.id] = s.time;
      parts.push(part({ at: s.time + Math.max(band.warning, mind(g).call), until: s.time + band.warning + 480 }));
    } else if (!fights && target.goal !== 'cut') {
      // Two do the work, or all of them at a door. The others come for the players meanwhile.
      const hands = target.goal === 'door' ? units.length : 2,
        job = { goal: target.goal, to: target.at!, ticks: target.ticks!, car: target.car, other: target.other };
      if (!route(g, g.land.point(door.square), target.at!)) continue;
      parts.push(part({ units: target.goal === 'door' ? units : ['levy', 'levy'], job }));
      if (hands < units.length) parts.push(part({ units: units.slice(0, Math.max(2, units.length - 1)), at: s.time + 45 }));
    } else if (tactic === 'pincer') {
      const other: Side = side === 'ahead' ? 'behind' : side === 'behind' ? 'ahead' : side === 'left' ? 'right' : 'left',
        second = wayIn(g, target.player, other, 26, far),
        half = Math.ceil(units.length / 2) + (wears === 'officer' ? 1 : 0);
      if (second && second.side !== side && units.length > 3) {
        // Both halves arrive together: whoever has the shorter way waits.
        const late = Math.max(-240, Math.min(240, Math.round(((door.cost - second.cost) / 3.3) * 30)));
        parts.push(part({ units: units.slice(0, half), at: s.time + Math.max(0, -late), pair: s.time }));
        parts.push(part({ units: units.slice(half), at: s.time + Math.max(0, late), square: second.square, answer: undefined, pair: s.time }));
        c.pairs.push({ pair: s.time, until: s.time + 240 + Math.abs(late) + mind(g).patience * 15, player: target.player.id, halves: [] });
        if (c.pairs.length > 4) c.pairs.shift();
      } else {
        now = { ...now, tactic: 'press' };
        if (!c.order && c.past.some((o) => alike(now, o))) continue;
        parts.push(part({ words: now }));
      }
    } else if (tactic === 'waves') {
      const half = Math.max(wears === 'officer' ? 3 : 2, Math.ceil(units.length / 2));
      parts.push(part({ units: units.slice(0, half) }));
      if (units.length > half) parts.push(part({ units: units.slice(half), at: s.time + 210, until: s.time + 450, answer: undefined }));
    } else parts.push(part({ post: tactic === 'wait', smoke: tactic === 'screen' }));
    const first = parts.filter((q) => q.at <= s.time);
    if (first.length && !first.filter((q) => put(g, q)).length) continue;
    c.due.push(...parts.filter((q) => !first.includes(q)));
    c.past.push(now);
    for (const k in c.worn) if ((c.worn[k] *= 0.8) < 0.1) delete c.worn[k];
    for (const k of [now.band, now.tactic, ...(now.goal === 'kill' ? [] : [now.goal])]) c.worn[k] = Math.round(((c.worn[k] ?? 0) + 1) * 100) / 100;
    if (c.past.length > PAST) c.past.shift();
    c.row++;
    c.n++;
    army(g).row = wears ? army(g).row + 1 : 0;
    delete c.order;
    if (d.call) counter(s, 'reinforcements');
    d.call = false;
    d.waves++;
    d.next = s.time + Math.round(30 * (every[0] + (every[1] - every[0]) * chance(g)) * mind(g).mass * (idle ? 0.45 : bored ? 0.7 : 1));
    // Three or four of them can be asked two questions at once: the next one comes at once, for somebody else and from another side.
    if (crew > 2 && c.n % 2) d.next = Math.min(d.next, s.time + 60);
    counter(s, 'mix/' + id);
    // Few names, always the same: every signal of a mission stays in the snapshot, see told.ts.
    g.events.push({ type: 'mission', id: g.mission.id, phase: `encounter/${now.band}/${now.goal}`, at: g.land.point(door.square) });
    return true;
  }
  return false;
}
/** This one, now, by hand. Half a second later, unless every way in is being watched. */
export function order(g: Game, what: NonNullable<Choice['order']>) {
  choice(g).order = { ...what };
  g.s.director.call = true;
}
/** Between somebody who is on his own and his friends, out of everybody's sight. */
function between(g: Game, p: PlayerState): Entry | undefined {
  const friends = g.s.players.filter((q) => q !== p && q.health > 0),
    q = friends.reduce((a, b) => (gap(a, p) < gap(b, p) ? a : b)),
    turn = wrap(Math.atan2(q.position[0] - p.position[0], q.position[2] - p.position[2]) - heading(g, p));
  return wayIn(g, p, sideOf(turn), Math.min(18, gap(p, q) * 0.5), gap(p, q) + 12);
}
const gap = (a: PlayerState, b: PlayerState) => Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]);

// ---- on the ground

const mine = (g: Game, first: number, id: number) => g.s.army.view.id[first] === id;
/** Men who are here but hunt nobody yet. They take room all the same. */
function waiting(g: Game) {
  const { posts, jobs, due } = choice(g);
  let n = 0;
  for (const p of due) n += p.units.length;
  for (const j of jobs) n += j.ids.length;
  for (const q of g.s.acts.squads) if (!q.awake && q.going !== 'march' && posts.some(([first, id]) => q.first === first && mine(g, first, id))) n += q.count;
  return n;
}
/** Puts them on the ground. False if somebody looks there now. */
function put(g: Game, part: Part) {
  const s = g.s,
    c = choice(g),
    v = s.army.view,
    before = s.acts.squads.length;
  if (!muster(g, part.units, part.square, 'director', part.contingent)) return false;
  if (s.acts.squads.length === before) return true;
  const q = s.acts.squads[s.acts.squads.length - 1];
  if (part.answer) enlisted(g, part.answer, q.first, q.count);
  if (part.words.tactic === 'plan')
    formBand(g, part.words.band, Array.from({ length: q.count }, (_, i) => q.first + i), { goal: part.words.goal, about: { player: part.player }, clumsy: mind(g).clumsy });
  c.pairs.find((o) => o.pair === part.pair)?.halves.push([q.first, v.id[q.first]]);
  if (part.job) begin(g, q, part.job);
  else if (part.post) {
    // On his way, not on his heels: they stand there until he comes, or until they have had enough.
    q.going = undefined;
    const p = s.players[g.playerIndex(part.player)];
    for (let i = q.first; i < q.first + q.count; i++) {
      pose(g, i, 'guard');
      if (p) v.yaw[i] = Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]);
    }
    c.posts.push([q.first, v.id[q.first], s.time + mind(g).patience * 30]);
  }
  if (part.smoke || part.answer === 'still') c.smokers.push([q.first, q.count, v.id[q.first], part.player]);
  return true;
}
/** The second half of a pincer, the second wave, and whoever was announced. */
function arrive(g: Game) {
  const s = g.s,
    c = choice(g);
  for (let n = 0; n < c.due.length; n++) {
    const part = c.due[n];
    if (s.time < part.at || (part.at !== s.time && s.time % 6)) continue;
    if (!put(g, part) && s.time < part.until) {
      // Somebody looks there now. Another way in on the same side.
      const p = s.players[g.playerIndex(part.player)],
        other = p && p.health > 0 && s.time % 30 === 0 ? wayIn(g, p, part.words.side, 26, 72) : undefined;
      if (other) part.square = other.square;
      continue;
    }
    c.due.splice(n--, 1);
  }
}
const RUN = 3.6 / 30;
function route(g: Game, from: Vec3, to: Vec3) {
  const start = g.land.near(from, 3),
    goal = g.land.near(to, 5);
  if (start < 0 || goal < 0) return;
  g.land.spread(start, 420, goal);
  const way = g.land.route(goal);
  return way && way.length >= 6 ? way : undefined;
}
function begin(g: Game, q: Squad, job: NonNullable<Part['job']>) {
  const v = g.s.army.view,
    way = route(g, [v.x[q.first], v.y[q.first], v.z[q.first]], job.to);
  // The floor has gone meanwhile. Then they are soldiers like the others.
  if (!way) return;
  q.going = undefined;
  q.calm = true;
  g.s.army.calm.fill(1, q.first, q.first + q.count);
  choice(g).jobs.push({ ...job, first: q.first, ids: Array.from(v.id.subarray(q.first, q.first + q.count)), way, done: 0, stage: 'go', until: g.s.time + 1500 });
}
/** goal/<goal>/work, done, stopped or gone. Missions can also ask ctx.counters for them. */
function say(g: Game, job: Job, what: string) {
  counter(g.s, `goal/${job.goal}/${what}`);
  g.events.push({ type: 'mission', id: g.mission.id, phase: `goal/${job.goal}/${what}`, at: [...job.to] });
}
/** They run to what they want, do it in plain sight, and go. Any wound ends it: then all of them turn round. */
function work(g: Game) {
  const s = g.s,
    c = choice(g),
    a = s.army,
    v = a.view;
  for (let n = c.jobs.length - 1; n >= 0; n--) {
    const job = c.jobs[n],
      q = s.acts.squads.find((o) => o.first === job.first && mine(g, o.first, job.ids[0])),
      men = job.ids.map((_, k) => job.first + k).filter((i, k) => mine(g, i, job.ids[k]) && a.hp[i] > 0);
    if (!q || q.awake || !men.length || men.some((i) => !v.pose[i])) {
      // What he had under his arm lies where he fell.
      if (job.loot) {
        const i = men[0] ?? job.first;
        s.pickups.push({ ...job.loot, position: [v.x[i], v.y[i], v.z[i]] });
      }
      if (q && !q.awake && men.length) wake(g, q);
      say(g, job, 'stopped');
      c.jobs.splice(n, 1);
      continue;
    }
    q.pause = s.time + 30;
    if (job.stage === 'work') {
      for (const i of men) {
        v.anim[i] = job.goal === 'door' ? anim.brace : anim.operate;
        v.phase[i] = (v.phase[i] + 0.03) % 1;
        v.yaw[i] = Math.atan2(v.x[i] - job.to[0], v.z[i] - job.to[2]) + (job.goal === 'door' ? Math.PI * 0.5 * (i & 1 ? 1 : -1) : 0);
      }
      const close = s.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - job.to[0], p.position[2] - job.to[2]) < 3);
      if (job.goal === 'door' ? !close && s.time < job.until : s.time < job.until) continue;
      say(g, job, 'done');
      const car = s.vehicles.find((o) => o.id === job.car);
      if (job.goal === 'burn' && car) {
        // It burns where they put the torch. It still drives, and it is not worth staying in.
        ignite(g, [v.x[men[0]], v.y[men[0]], v.z[men[0]]], 1.7);
        car.health = Math.max(1, car.health * 0.6);
      }
      if (job.goal === 'steal') {
        const at = s.pickups.findIndex((o) => Math.hypot(o.position[0] - job.to[0], o.position[2] - job.to[2]) < 1.5);
        if (at >= 0) {
          [job.loot] = s.pickups.splice(at, 1);
          const back: number[] = [];
          for (let k = job.way.length - 3; k >= 0; k -= 3) back.push(job.way[k], job.way[k + 1], job.way[k + 2]);
          Object.assign(job, { way: back, done: 0, stage: 'away', until: s.time + 1500 });
          continue;
        }
      }
      wake(g, q);
      c.jobs.splice(n, 1);
      continue;
    }
    job.done += RUN;
    const there = !along(job.way, job.done) || s.time > job.until;
    men.forEach((i, rank) => {
      if (!along(job.way, Math.max(0, job.done - rank * 1.25))) return;
      const dx = spot[0] - v.x[i],
        dz = spot[2] - v.z[i],
        d = Math.hypot(dx, dz);
      if (d < 0.02) return;
      const step = Math.min(1, (RUN * 1.4) / d);
      v.x[i] += dx * step;
      v.z[i] += dz * step;
      v.y[i] = g.world.groundHeight(v.x[i], v.z[i], spot[1] + 0.6);
      v.yaw[i] = Math.atan2(-dx, -dz);
      v.anim[i] = job.stage === 'away' ? anim.carry : anim.run;
      v.phase[i] = (v.phase[i] + 0.043) % 1;
    });
    if (job.stage === 'away') {
      // Out of sight they are gone, and so is what they took.
      if ((there || s.time % 15 === 0) && men.every((i) => hidden(g, v.x[i], v.y[i], v.z[i]) && (there || s.players.every((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) > 22)))) {
        for (const i of men) g.runtime.retire(v.id[i]);
        say(g, job, 'gone');
        c.jobs.splice(n, 1);
      } else if (there) {
        s.pickups.push({ ...job.loot!, position: [v.x[men[0]], v.y[men[0]], v.z[men[0]]] });
        delete job.loot;
        // Still in sight at the end of their way: they put it down and fight.
        say(g, job, 'stopped');
        wake(g, q);
        c.jobs.splice(n, 1);
      }
      continue;
    }
    if (!there) continue;
    job.stage = 'work';
    job.until = s.time + job.ticks;
    say(g, job, 'work');
    // The other way out disappears behind smoke. One can still go through it.
    if (job.goal === 'door' && job.other && active(g, 'indoors')) for (const x of [-1.6, 1.6]) army(g).pots.push([s.time + 15, job.other[0] + x, job.other[1] + 1, job.other[2]]);
    // Everybody hears a torch being lit, or somebody pulling at a lock.
    if (job.goal === 'burn') g.events.push({ type: 'mission', id: g.mission.id, phase: 'special/fuse', at: [...job.to] });
  }
}
/** Two halves that attack one after the other are two small groups. Whoever is there first stands and waits, where he can be seen. */
function together(g: Game) {
  const s = g.s,
    c = choice(g),
    v = s.army.view;
  for (let n = c.pairs.length - 1; n >= 0; n--) {
    const { pair, until, player, halves } = c.pairs[n],
      p = s.players[g.playerIndex(player)],
      squads = halves.map(([first, id]) => s.acts.squads.find((q) => q.first === first && mine(g, first, id))),
      far = squads.map((q) => (q && p ? Math.hypot(v.x[q.first] - p.position[0], v.z[q.first] - p.position[2]) : 0)),
      coming = c.due.some((o) => o.pair === pair) || far.some((d) => d > 41);
    // Shots, or a player who walks up to them, and the plan is off.
    if (!p || p.health <= 0 || s.time > until || squads.some((q) => !q || q.awake) || !coming) c.pairs.splice(n, 1);
    else squads.forEach((q, k) => far[k] < 36 && (q!.pause = Math.max(q!.pause, s.time + 6)));
  }
}
function patience(g: Game) {
  const s = g.s,
    c = choice(g),
    v = s.army.view;
  for (let n = c.posts.length - 1; n >= 0; n--) {
    const [first, id, until] = c.posts[n],
      q = s.acts.squads.find((o) => o.first === first && mine(g, first, id));
    if (q && !q.awake && s.time < until) {
      q.pause = s.time + 30;
      continue;
    }
    // While the players rest, those who wait go on waiting.
    if (q && !q.awake && s.acts.mood === 'rest') continue;
    if (q && !q.awake) Object.assign(q, { going: 'march', way: [], pause: 0, stop: 0 });
    c.posts.splice(n, 1);
  }
  for (let n = c.smokers.length - 1; n >= 0; n--) {
    const [first, count, id, player] = c.smokers[n],
      q = s.acts.squads.find((o) => o.first === first && mine(g, first, id));
    if (!q) c.smokers.splice(n, 1);
    else if (s.time % 10 === 0) {
      const slots = Array.from({ length: count }, (_, i) => first + i).filter((i) => !v.pose[i]);
      if (slots.length && throwSmoke(g, slots, player)) c.smokers.splice(n, 1);
    }
  }
}

/** Once per tick after the army has moved and before the director. The only call the game has to make. */
export function mindTick(g: Game) {
  habitsTick(g);
  tell(g);
  if (!g.mission.acts?.[g.s.step]) return;
  answersTick(g);
  const c = choice(g);
  // While they breathe nobody new appears, not even the second half of the last group.
  if (g.s.acts.mood !== 'build' && c.due.length) c.due = c.due.filter((p) => p.words.tactic === 'plan' && g.s.acts.mood === 'peak');
  if (g.s.time >= g.s.acts.calmUntil && c.due.length) arrive(g);
  if (c.jobs.length) work(g);
  if (c.posts.length || c.smokers.length) patience(g);
  if (c.pairs.length && g.s.time % 4 === 0) together(g);
}
