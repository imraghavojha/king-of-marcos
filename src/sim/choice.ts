import type { Game } from './index.ts';
import type { PlayerState, UnitId, Vec3 } from '../shared/types.ts';
import type { Contingent, Encounter } from './mission.ts';
import { planNames, type About } from './bands.ts';
import { forgotten, isAlone } from './crew.ts';
import { levelOf } from './difficulty.ts';
import { hidden } from './director.ts';
import { crate, enough, torchable } from './jobs.ts';
import { along, chance, spot } from './population.ts';

// An encounter is a sentence: who wants what, from where, with how many. See docs/DIRECTOR.md. This file makes the
// sentences and remembers them, so that neither the group nor its goal nor its direction comes twice in three.

export const GOALS = ['kill', 'door', 'burn', 'free', 'cut', 'steal', 'hold', 'leave'] as const;
export type Goal = (typeof GOALS)[number];
/** What an ordinary group can do without a plan. How they burn, steal, bar and free: jobs.ts. */
const PLAIN: readonly Goal[] = ['kill', 'hold', 'cut', 'burn', 'steal', 'door', 'free'];

interface Kind {
  goals: readonly Goal[];
  of: readonly Contingent[];
  units: readonly UnitId[];
  /** Added for each further player. */
  more: readonly UnitId[];
  /** Under a roof they are of no use. */
  open?: true;
}
/** The groups with an idea. Each is chosen as soon as a plan of the same name is registered in groups/. */
export const BANDS: Record<string, Kind> = {
  shields: { goals: ['hold', 'kill', 'door'], of: ['pilgrims', 'household', 'redBoar'], units: ['manAtArms', 'manAtArms', 'spearman', 'manAtArms', 'crossbowman', 'crossbowman'], more: ['manAtArms'] },
  riders: { goals: ['kill', 'cut'], of: ['orsola', 'household'], units: ['cavalry', 'cavalry', 'spearman', 'spearman', 'levy'], more: ['cavalry'], open: true },
  drum: { goals: ['kill', 'hold', 'free'], of: ['pilgrims', 'household'], units: ['drummer', 'sergeant', 'levy', 'spearman', 'levy', 'manAtArms'], more: ['levy'] },
  engineers: { goals: ['hold', 'burn', 'door'], of: ['guild', 'redBoar'], units: ['engineer', 'engineer', 'manAtArms', 'crossbowman'], more: ['levy'] },
  falcon: { goals: ['cut', 'kill'], of: ['orsola'], units: ['falconer', 'dog', 'dog', 'longbowman'], more: ['dog'], open: true },
  hooks: { goals: ['steal', 'cut'], of: ['redBoar', 'guild'], units: ['hookman', 'pavise', 'manAtArms', 'levy'], more: ['levy'] },
  archers: { goals: ['hold', 'kill'], of: ['redBoar', 'pilgrims', 'household'], units: ['longbowman', 'longbowman', 'manAtArms', 'spearman', 'levy'], more: ['manAtArms'], open: true },
  smoke: { goals: ['kill', 'burn', 'door'], of: ['pilgrims', 'lantern', 'guild'], units: ['censer', 'manAtArms', 'manAtArms', 'levy', 'levy'], more: ['levy'] },
};
/** A group the director could send now. */
export interface Option {
  band: string;
  units: readonly UnitId[];
  contingent: Contingent;
  goals: readonly Goal[];
  plan?: string;
}
/** One encounter, ready to be sent. */
export interface Sentence {
  band: string;
  goal: Goal;
  /** Eighths of a turn round the player, the first towards +z. */
  side: number;
  units: UnitId[];
  contingent: Contingent;
  square: number;
  /** Far away in open country, where nobody can hide. */
  open?: true;
  plan?: string;
  about?: About;
  /** Player id. */
  target: number;
}
/** What is remembered of an encounter. */
export interface Said {
  band: string;
  goal: Goal;
  side: number;
}
const LOOK_BACK = 2;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const last = (g: Game) => g.s.acts.said.slice(-LOOK_BACK);
const turned = (a: number, b: number) => Math.min((a - b) & 7, (b - a) & 7);
const roofed = (g: Game, p: PlayerState) => g.world.covered(p.position[0], p.position[1] + 1.9, p.position[2], p.position[0], p.position[1] + 9, p.position[2]);

export function note(g: Game, { band, goal, side }: Said) {
  g.s.acts.said.push({ band, goal, side });
  if (g.s.acts.said.length > 6) g.s.acts.said.shift();
}
/** Every group this act allows: the ordinary ones of its mix, and those with an idea. */
export function options(g: Game, mix: readonly Encounter[]): Option[] {
  const { goals, bands } = g.mission.acts![g.s.step].pressure ?? {},
    team = g.mission.contingent,
    crew = g.s.players.length,
    known = planNames(),
    wanted = (own: readonly Goal[]) => (goals ? own.filter((x) => goals.includes(x)) : own),
    out: Option[] = [];
  for (const c of mix) {
    if (bands && !bands.includes(c.id)) continue;
    const plan = c.plan && known.includes(c.plan) ? c.plan : undefined,
      can = wanted(c.goals ?? (plan ? BANDS[plan]?.goals : undefined) ?? PLAIN);
    if (can.length) out.push({ band: c.id, units: c.units, contingent: c.contingent, goals: can, plan });
  }
  for (const [band, kind] of Object.entries(BANDS)) {
    if (!known.includes(band) || out.some((o) => o.band === band)) continue;
    // Alone one idea at a time.
    if (isAlone(g) && g.s.bands.length) continue;
    // The author's list decides. Without one, whoever belongs to the army of this mission.
    if (bands ? !bands.includes(band) : team && !kind.of.includes(team)) continue;
    if (kind.open && g.s.players.every((p) => p.health <= 0 || roofed(g, p))) continue;
    const can = wanted(kind.goals);
    if (can.length) out.push({ band, plan: band, goals: can, units: [...kind.units, ...Array.from({ length: crew - 1 }, (_, i) => kind.more[i % kind.more.length])], contingent: team && kind.of.includes(team) ? team : kind.of[0] });
  }
  return out;
}

/** Whose turn it is. Somebody who is alone is found sooner, but never twice running. */
export function whose(g: Game): PlayerState | undefined {
  const s = g.s,
    alive = s.players.filter((p) => p.health > 0),
    { turns } = s.acts,
    before = Math.max(-1, ...alive.map((p) => turns[p.id] ?? -1));
  let best: PlayerState | undefined,
    score = -Infinity;
  for (const p of alive) {
    const lonely = alive.length > 2 && alive.every((o) => o === p || flat(o.position, p.position) > 18),
      waited = (s.time - (turns[p.id] ?? -900)) / 30,
      mark = alive.length > 1 && turns[p.id] === before && before >= 0 ? -1e6 : waited + (lonely ? 60 : 0) + (forgotten(g, p) ? 45 : 0) + chance(g);
    if (mark > score) [score, best] = [mark, p];
  }
  return best;
}
interface Aim {
  about?: About;
  /** Come in close to this point. */
  close?: Vec3;
  /** They are there already, on this square. */
  square?: number;
}
/** The thing an author names for a goal: an area, a car by its tag, a person. */
function named(g: Game, goal: Goal): Aim | undefined {
  const thing = g.mission.acts![g.s.step].pressure?.things?.[goal];
  if (!thing) return;
  const car = g.s.vehicles.find((c) => c.tag === thing),
    who = g.s.people.find((h) => h.id === thing);
  if (car) return car.health > 0 ? { about: { car: thing }, close: car.position } : undefined;
  if (who) return { about: { person: thing }, close: who.position };
  return g.mission.areas[thing] ? { about: { at: g.point(thing) }, close: g.point(thing) } : undefined;
}
/** Can this be wanted now, and what is it about? */
function aim(g: Game, goal: Goal, p: PlayerState, planned: boolean): Aim | null {
  const s = g.s;
  if (goal === 'kill') return { about: { player: p.id } };
  if (!planned && enough(g, goal)) return null;
  const own = named(g, goal);
  if (own && goal !== 'hold') return own;
  if (goal === 'door') return roofed(g, p) ? { about: { player: p.id } } : null;
  if (goal === 'burn') {
    // Best the one they came in. Not one with somebody in it: that one drives away.
    const car = torchable(g, p, true) ?? (planned ? undefined : torchable(g, p, false));
    return car ? { about: car.tag ? { car: car.tag } : { at: [...car.position] }, close: car.position } : null;
  }
  if (goal === 'steal') {
    if (!planned) {
      const at = crate(g, p);
      return at ? { about: { at: [...at] }, close: at } : null;
    }
    const who = s.people.find((h) => h.mode === 'follow' && flat(h.position, p.position) < 30);
    return who ? { about: { person: who.id }, close: who.position } : null;
  }
  if (goal === 'cut') {
    const friend = s.players.filter((o) => o !== p && o.health > 0).sort((a, b) => flat(a.position, p.position) - flat(b.position, p.position))[0];
    if (!friend || flat(friend.position, p.position) < 12) return null;
    return { about: { player: p.id }, close: [(p.position[0] + friend.position[0]) / 2, p.position[1], (p.position[2] + friend.position[2]) / 2] };
  }
  if (goal === 'hold') {
    // Two posts at a time.
    if (s.acts.squads.filter((q) => q.hired && !q.awake && !q.going && q.act === s.step).length + s.acts.announced.filter((x) => x.goal === 'hold').length > 1) return null;
    const at = post(g, p, own?.close);
    return at < 0 ? null : { about: { at: g.land.point(at) }, square: at };
  }
  // Only an author knows who is worth freeing. Leaving is not a group.
  return null;
}
/** The narrowest place on the way to where they are going, or close beside it, out of sight, 30 to 80 m ahead. */
function post(g: Game, p: PlayerState, wanted?: Vec3) {
  const { land } = g,
    to = wanted ?? g.s.objective?.target,
    from = land.near(p.position, 4),
    goal = to ? land.near(to, 8) : -1;
  if (from < 0 || goal < 0) return -1;
  if (wanted) return flat(wanted, p.position) > 24 && hidden(g, ...land.point(goal)) ? goal : -1;
  land.spread(from, 400, goal);
  const way = land.route(goal);
  if (!way) return -1;
  const spots: number[] = [];
  for (let m = 30; m <= 80 && along(way, m); m += 10) {
    const i = land.near(spot, 2);
    if (i >= 0) spots.push(i);
  }
  const free = (i: number) => g.s.players.every((q) => q.health <= 0 || Math.hypot(q.position[0] - land.x[i], q.position[2] - land.z[i]) > 24) && hidden(g, ...land.point(i));
  let best = -1,
    least = Infinity;
  for (const i of spots) {
    const wide = land.spread(i, 6) + chance(g) * 12;
    if (wide >= least) continue;
    // In a straight street they stand round the next corner.
    let at = free(i) ? i : -1;
    const n = at < 0 ? land.spread(i, 13) : 0;
    for (let t = 0; t < 5 && at < 0 && n; t++) {
      const j = land.reached[Math.floor(chance(g) * n)];
      if (free(j)) at = j;
    }
    if (at >= 0) [least, best] = [wide, at];
  }
  return best;
}
const sideOf = (p: Vec3, x: number, z: number) => Math.round((Math.atan2(x - p[0], z - p[2]) * 4) / Math.PI) & 7;
/** Over 90 m away, and not in the middle of what he looks at. */
export function distant(p: PlayerState, x: number, z: number) {
  const dx = x - p.position[0],
    dz = z - p.position[2],
    d = Math.hypot(dx, dz);
  return d > 90 && -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) < 0.9 * d;
}
export interface Way {
  near?: number;
  far?: number;
  /** 1 from where they are going, -1 from behind. */
  ahead?: number;
  close?: Vec3;
  /** Nobody hears them come. Default true. */
  quiet?: boolean;
  /** At least a quarter turn away from this side. */
  other?: number;
}
/** A square nobody can see, with a real way to this player, and not from where the last two came. */
export function approach(g: Game, p: PlayerState, { near = 26, far = 72, ahead = 0.45, close, other, quiet = true }: Way = {}): { square: number; side: number; open?: true } | null {
  const s = g.s,
    { land } = g,
    k = s.players.indexOf(p),
    { seen, cost, count } = g.crowd.far(land, k, s.acts.wide[k] ?? -1),
    was = last(g).map((x) => x.side),
    { behind } = levelOf(g),
    busy = (s.acts.heat[p.id] ?? 0) > 0.35;
  if (!count) return null;
  // Nearest first, so everything within reach is at the front.
  let n = count;
  while (n > 1 && cost[seen[n - 1]] > far) n -= Math.max(1, (n / 50) | 0);
  const target = s.objective?.target,
    tries: [score: number, square: number, side: number][] = [];
  // In a small place they come from as far away as it allows.
  near = Math.min(near, cost[seen[n - 1]] * 0.6);
  for (let t = 0; t < 64; t++) {
    const i = seen[Math.floor(chance(g) * n)];
    if (cost[i] < near) continue;
    const dx = land.x[i] - p.position[0],
      dz = land.z[i] - p.position[2],
      d = Math.max(1, Math.hypot(dx, dz)),
      side = sideOf(p.position, land.x[i], land.z[i]);
    let score = chance(g) - cost[i] / 160;
    if (close) score -= Math.hypot(land.x[i] - close[0], land.z[i] - close[2]) / 25;
    else if (target) {
      const t = Math.max(1, Math.hypot(target[0] - p.position[0], target[2] - p.position[2]));
      score += (ahead * (dx * (target[0] - p.position[0]) + dz * (target[2] - p.position[2]))) / (d * t);
    }
    // Not from behind somebody who is busy, unless one has heard them coming.
    if ((!behind || (quiet && busy)) && -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) < (busy ? 0.17 : -0.5) * d) score -= 4;
    if (other !== undefined && turned(side, other) < 2) score -= 5;
    // Gives way last of all, when there is nothing else.
    if (was.includes(side)) score -= 8;
    tries.push([score, i, side]);
  }
  tries.sort((a, b) => b[0] - a[0]);
  // On an open road most of what is ahead lies in full view, and that is seen at the first glance.
  for (const [, square, side] of tries) if (hidden(g, land.x[square], land.y[square], land.z[square])) return { square, side };
  // Open country and nowhere to hide. Then they come from so far down the road that they are only dots, and never where somebody is looking.
  let m = count;
  while (m > n && cost[seen[m - 1]] > 118) m -= Math.max(1, (m / 50) | 0);
  for (let t = 0; t < 40 && m > n; t++) {
    const i = seen[n + Math.floor(chance(g) * (m - n))],
      side = sideOf(p.position, land.x[i], land.z[i]);
    if (was.includes(side) || (other !== undefined && turned(side, other) < 2)) continue;
    if (s.players.every((q) => q.health <= 0 || distant(q, land.x[i], land.z[i]))) return { square: i, side, open: true };
  }
  return null;
}
/**
 * The next sentence, or null if there is none just now. `fresh`: rather none than one that repeats something.
 * `room`: the most men it may have. `besides`: what is on its way already, for a second front. Without `loose` no goal
 * comes back that was there in the last two.
 */
export function compose(g: Game, from: readonly Option[], { room, fresh = false, loose = false, besides, way = {}, size, target }: { room: number; fresh?: boolean; loose?: boolean; besides?: Sentence; way?: Way; size?: (o: Option) => UnitId[]; target?: PlayerState }): Sentence | null {
  const p = target ?? whose(g);
  if (!p) return null;
  const was = last(g),
    crew = g.s.players.length,
    places = new Map<string, { square: number; side: number; open?: true; about?: About } | null>(),
    // Where they would come from depends on the goal and not on who comes, and looking is dear.
    place = (goal: Goal, planned: boolean) => {
      const want = aim(g, goal, p, planned);
      if (!want) return null;
      const { about, square = -1 } = want;
      if (square >= 0) {
        // A post that lies where the last ones came from is no surprise.
        const side = sideOf(p.position, g.land.x[square], g.land.z[square]);
        return was.some((w) => w.side === side) || (besides && turned(side, besides.side) < 2) ? null : { square, side, about };
      }
      const found = approach(g, p, { ...way, close: want.close ?? way.close, other: besides?.side });
      return !found || (besides && turned(found.side, besides.side) < 2) ? null : { ...found, about };
    },
    // Least first: a repeated goal weighs more than a repeated group, and going straight for them twice in three is the worst.
    list: [cost: number, option: Option, goal: Goal][] = [];
  for (const o of from) {
    if (o.plan && !size && o.units.length > room) continue;
    if (besides?.band === o.band) continue;
    for (const goal of o.goals) {
      if (besides?.goal === goal || (!loose && was.some((w) => w.goal === goal))) continue;
      const cost = (was.some((w) => w.band === o.band) ? 4 : 0) + (was.some((w) => w.goal === goal) ? (goal === 'kill' ? 7 : 6) : 0);
      if (fresh && cost) continue;
      // From three players on the second group wants something at another place, so that they have to share out.
      const elsewhere = besides && crew > 2 && goal !== 'kill' && goal !== 'cut' ? 3 : 0;
      list.push([cost + chance(g) - (o.plan ? 0.5 : 0) - elsewhere, o, goal]);
    }
  }
  list.sort((a, b) => a[0] - b[0]);
  for (const [, o, goal] of list) {
    const key = goal + (o.plan ? '+' : '');
    if (!places.has(key)) places.set(key, place(goal, !!o.plan));
    const at = places.get(key);
    if (!at) continue;
    const units = size ? size(o) : o.plan ? [...o.units] : ranks(g, o, room);
    // Two in one tick are still one after the other.
    g.s.acts.turns[p.id] = Math.max(g.s.time, ...Object.values(g.s.acts.turns).map((t) => t + 1));
    return { band: o.band, goal, units, contingent: o.contingent, plan: o.plan, target: p.id, ...at };
  }
  return null;
}
/** An idea for men who stand at this place already. Nothing that was there in the last two encounters. */
export function suggest(g: Game, from: readonly Option[], x: number, z: number) {
  const p = whose(g),
    was = last(g);
  if (!p) return null;
  const side = sideOf(p.position, x, z),
    list = from.flatMap((o) => o.goals.map((goal) => ({ band: o.band, plan: o.plan, goal, side, luck: chance(g) })));
  for (const s of list.sort((a, b) => a.luck - b.luck)) {
    if (was.some((w) => w.band === s.band || w.goal === s.goal)) continue;
    const about = aim(g, s.goal, p, true)?.about;
    if (about) return { ...s, about };
  }
  return null;
}
function ranks(g: Game, o: Option, room: number) {
  const n = Math.max(1, Math.min(room, 3 + Math.round(chance(g) * g.s.players.length)));
  return Array.from({ length: n }, (_, i) => o.units[i % o.units.length]);
}
