import type { Game } from './index.ts';
import type { PlayerState, UnitId, Vec3 } from '../shared/types.ts';
import { approach, type Goal, type Sentence } from './choice.ts';
import { LEVELS, levelOf } from './difficulty.ts';
import { hidden } from './director.ts';
import { along, chance, spot, wake, type Squad } from './population.ts';
import { ignite } from './combat.ts';
import { anim, counter, unit as U, type State } from './state.ts';
import { habitOf, habitsTick, taste, tell, type HabitId } from './habits.ts';
import { active, answersTick, army, enlisted, throwSmoke } from './answers.ts';

// choice.ts says who comes, what for and from where. This file says how, and lets ordinary men do what they were sent
// for: set fire to the truck, carry off a crate, bar a door, free their own man. Whatever they do can be seen from
// across the street, takes them some seconds, and one shot ends it.

export const TACTICS = ['press', 'waves', 'pincer', 'screen'] as const;
/** All at once, in two halves one after the other, from two sides at the same moment, or behind smoke. */
export type Tactic = (typeof TACTICS)[number];
/** What a sentence carries besides who, what for and from where. */
export interface How {
  tactic?: Tactic;
  /** The habit this group is the answer to. */
  answer?: HabitId;
  /** The halves of a pincer have the same number. */
  pair?: number;
  /** The second half of something that has been announced already. */
  follows?: boolean;
}

declare module './choice.ts' {
  interface Sentence {
    how?: How;
  }
}

/** How well their officers think, on top of difficulty.ts. */
interface Wits {
  tactics: readonly Tactic[];
  /** 0 to 1: how much of what is good about an idea they see. The rest is chance. */
  judgement: number;
  /** A habit is answered from here on, 0 to 1. */
  notices: number;
  /** Seconds one half of a pincer waits for the other, and men lean on a door. */
  patience: number;
}
export const WITS = {
  easy: { tactics: ['press', 'waves'], judgement: 0.15, notices: 0.68, patience: 12 },
  regular: { tactics: TACTICS, judgement: 0.6, notices: 0.55, patience: 22 },
  hard: { tactics: TACTICS, judgement: 1, notices: 0.42, patience: 40 },
} as const satisfies Record<string, Wits>;
/** After a restart the officer is one level worse, as in levelOf(). */
export function wits(g: Game): Wits {
  const level = levelOf(g);
  return level === LEVELS.hard ? WITS.hard : level === LEVELS.regular ? WITS.regular : WITS.easy;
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
export interface Doings {
  jobs: Job[];
  /** Halves that wait for each other just out of reach: their number, until when, for whom, and who is on the ground. */
  pairs: { pair: number; until: number; player: number; halves: [first: number, id: number][] }[];
  /** Men who throw smoke before they come. */
  smokers: [first: number, count: number, id: number, player: number][];
  /** How they came the last two times. */
  past: Tactic[];
}
/** Made the first time somebody asks. Plain data in g.s, so it is saved and restored with everything else. */
export function doings(g: Game): Doings {
  const s = g.s as State & { doings?: Doings };
  return (s.doings ??= { jobs: [], pairs: [], smokers: [], past: [] });
}

// ---- which

/** What works against which habit, by tactic, goal and plan. The enemy sees as much of this as his judgement allows. */
const TASTE: Record<HabitId, Partial<Record<string, number>>> = {
  still: { pincer: 1, screen: 1, smoke: 1, press: -0.6 },
  blast: { waves: 0.9, pincer: 0.7, shields: -0.6 },
  far: { screen: 0.7, riders: 0.8, falcon: 0.7, smoke: 0.7, press: -0.5 },
  roof: { door: 1, archers: 0.8, engineers: 0.7 },
  run: { hold: 1, falcon: 0.6 },
  officer: { drum: -0.8 },
  wheels: { burn: 1.2, hold: 0.5, engineers: 0.6 },
  indoors: { door: 1.2, smoke: 0.6 },
};
/** The plans in groups/ and what BANDS in choice.ts calls them. */
const NAMES: Partial<Record<string, string>> = { shieldWall: 'shields', drumOfficer: 'drum', ridersFoot: 'riders', hookmen: 'hooks', archersFoot: 'archers', falconDogs: 'falcon', smokeRush: 'smoke' };
/** Fifteen seconds on the same few metres, 0 to 1. Not a habit, only what anybody can see from over there. */
const stands = (g: Game, p: PlayerState) => Math.min(1, (g.s.time - taste(g, p.id).since) / 450);
/** How good an idea this is, against these people, as far as he sees it. For compose(), where less than nothing is a cost. */
export function merit(g: Game, p: PlayerState, words: readonly string[]) {
  let v = 0;
  words = words.map((w) => NAMES[w] ?? w);
  for (const [id, by] of Object.entries(TASTE) as [HabitId, Partial<Record<string, number>>][]) {
    let t = 0;
    for (const w of words) t += by[w] ?? 0;
    const { share } = t ? habitOf(g, id) : { share: 0 };
    if (share > 0.2) v += share * t;
  }
  // Measured with choice-bot.ts: smoke and all at once are what whoever stands still cannot deal with. To lie in wait
  // for somebody who does not come is a waste of men.
  const still = stands(g, p);
  for (const w of words) v += w === 'hold' ? 0.4 - 1.2 * still : w === 'screen' ? still : w === 'press' ? 0.4 * still : 0;
  return v * wits(g).judgement;
}
function choose(g: Game, x: Sentence, p: PlayerState): Tactic {
  const d = doings(g),
    { tactics } = wits(g),
    // The first thing that comes to his mind.
    slip = chance(g) < levelOf(g).clumsy;
  let best: Tactic = 'press',
    score = -Infinity;
  for (const t of tactics) {
    // Never twice running, if he knows more than two.
    if (tactics.length > 2 && d.past.at(-1) === t) continue;
    const v = chance(g) + (slip ? 0 : merit(g, p, [t])) - (d.past.includes(t) ? 0.7 : 0) - ((t === 'waves' || t === 'pincer') && x.units.length < 4 ? 9 : 0);
    if (v > score) [best, score] = [t, v];
  }
  return best;
}
function used(g: Game, t: Tactic) {
  const d = doings(g);
  d.past = [...d.past.slice(-1), t];
  counter(g.s, 'tactic/' + t);
}
/** One sentence as the groups that are really sent: the first now, others with the tick at which they come. */
export function split(g: Game, x: Sentence): [Sentence, ...(Sentence & { at: number })[]] {
  const d = doings(g),
    p = g.s.players.find((q) => q.id === x.target);
  if (x.plan || x.goal !== 'kill' || x.how?.follows || !p) return [x];
  const { units } = x,
    officer = x.how?.answer === 'officer';
  let tactic = x.how?.tactic ?? choose(g, x, p),
    half = Math.max(officer ? 3 : 1, Math.ceil(units.length / 2));
  const { time } = g.s;
  if (tactic === 'pincer') {
    const other = units.length > half ? approach(g, p, { other: x.side }) : null,
      turned = other ? Math.min((other.side - x.side) & 7, (x.side - other.side) & 7) : 0;
    if (other && turned >= 2) {
      used(g, 'pincer');
      d.pairs.push({ pair: time, until: time + 240 + wits(g).patience * 15, player: p.id, halves: [] });
      if (d.pairs.length > 4) d.pairs.shift();
      return [
        { ...x, units: units.slice(0, half), how: { ...x.how, tactic, pair: time } },
        { ...x, ...other, units: units.slice(half), how: { tactic, pair: time, follows: true }, at: time + 1 },
      ];
    }
    tactic = d.past.at(-1) === 'press' ? 'waves' : 'press';
  }
  used(g, tactic);
  half = Math.max(half, 2);
  if (tactic === 'waves' && units.length > half) return [{ ...x, units: units.slice(0, half), how: { ...x.how, tactic } }, { ...x, units: units.slice(half), how: { tactic, follows: true }, at: time + 210 }];
  return [{ ...x, how: { ...x.how, tactic } }];
}
/** They are on the ground. What they carry, whom they wait for, what they were sent to do. */
export function landed(g: Game, x: Sentence) {
  const s = g.s,
    v = s.army.view,
    q = s.acts.squads[s.acts.squads.length - 1],
    { how } = x;
  if (!q) return;
  if (how?.answer) enlisted(g, how.answer, q.first, q.count);
  if (how?.pair) doings(g).pairs.find((o) => o.pair === how.pair)?.halves.push([q.first, v.id[q.first]]);
  if (how?.tactic === 'screen' || how?.answer === 'still') doings(g).smokers.push([q.first, q.count, v.id[q.first], x.target]);
  if (!x.plan) begin(g, q, x);
}

// ---- what they were sent for

/** The last square under the open sky on the way in to him, and the same at another side of the house. */
function doors(g: Game, p: PlayerState): Vec3[] {
  const { land, s } = g,
    k = s.players.indexOf(p),
    field = g.crowd.far(land, k, s.acts.wide[k] ?? -1),
    out: Vec3[] = [];
  for (let n = 0; n < Math.min(field.count, 1800); n += 3) {
    const i = field.seen[n];
    if (field.cost[i] < 5 || land.kind(i) === 'room') continue;
    if (field.cost[i] > 32) break;
    const at = land.point(i);
    if (out.length && flat(at, out[0]) < 9) continue;
    out.push(at);
    if (out.length > 1) break;
  }
  return out;
}
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** A crate that somebody could carry off, neither at his feet nor out of sight. */
export function crate(g: Game, p: PlayerState): Vec3 | undefined {
  return g.s.pickups.find((o) => {
    const d = Math.min(...g.s.players.map((q) => (q.health > 0 ? flat(o.position, q.position) : Infinity)));
    return (o.reward === 'ammo' || o.reward === 'heal') && d > 7 && flat(o.position, p.position) < 45 && g.land.near(o.position, 2) >= 0;
  })?.position;
}
/** What is being done, or need not be done again: a truck that burnt twice, a man who is free. */
export const enough = (g: Game, goal: Goal) => doings(g).jobs.some((j) => j.goal === goal) || (g.s.counters[`goal/${goal}/done`] ?? 0) >= (goal === 'free' ? 1 : goal === 'burn' ? 2 : Infinity);
function begin(g: Game, q: Squad, { goal, about, target }: Sentence) {
  const s = g.s,
    v = s.army.view,
    p = s.players.find((o) => o.id === target);
  let to: Vec3 | undefined,
    job: Partial<Job> = {};
  if (goal === 'burn' && about && 'car' in about) {
    const car = s.vehicles.find((o) => o.tag === about.car);
    if (car && !car.occupants.length) [to, job] = [car.position, { car: car.id, ticks: 150 }];
  } else if (goal === 'steal' && about && 'at' in about) [to, job] = [about.at, { ticks: 45 }];
  else if (goal === 'free' && about) [to, job] = ['at' in about ? about.at : 'person' in about ? s.people.find((h) => h.id === about.person)?.position : undefined, { ticks: 180 }];
  else if (goal === 'door' && p) {
    const [door, other] = about && 'at' in about ? [about.at] : doors(g, p);
    [to, job] = [door, { other, ticks: wits(g).patience * 30 }];
  }
  if (!to) return;
  const way = route(g, [v.x[q.first], v.y[q.first], v.z[q.first]], to);
  // The floor has gone meanwhile. Then they are soldiers like the others.
  if (!way) return;
  q.going = undefined;
  q.calm = true;
  s.army.calm.fill(1, q.first, q.first + q.count);
  doings(g).jobs.push({ ticks: 60, ...job, goal, to: [...to], first: q.first, ids: Array.from(v.id.subarray(q.first, q.first + q.count)), way, done: 0, stage: 'go', until: s.time + 1500 });
}
const mine = (g: Game, first: number, id: number) => g.s.army.view.id[first] === id;
const RUN = 3.6 / 30;
function route(g: Game, from: Vec3, to: Vec3) {
  const start = g.land.near(from, 3),
    goal = g.land.near(to, 5);
  if (start < 0 || goal < 0) return;
  g.land.spread(start, 420, goal);
  const way = g.land.route(goal);
  return way && way.length >= 6 ? way : undefined;
}
/** goal/<goal>/work, done, stopped or gone. Missions can also ask ctx.counters for them. */
function say(g: Game, job: Job, what: string) {
  counter(g.s, `goal/${job.goal}/${what}`);
  g.events.push({ type: 'mission', id: g.mission.id, phase: `goal/${job.goal}/${what}`, at: [...job.to] });
}
/** They run to what they want, do it in plain sight, and go. Any wound ends it: then all of them turn round. */
function work(g: Game) {
  const s = g.s,
    c = doings(g),
    a = s.army,
    v = a.view;
  for (let n = c.jobs.length - 1; n >= 0; n--) {
    const job = c.jobs[n],
      q = s.acts.squads.find((o) => o.first === job.first && mine(g, o.first, job.ids[0])),
      men = job.ids.map((_, k) => job.first + k).filter((i, k) => mine(g, i, job.ids[k]) && a.hp[i] > 0);
    // Somebody drove it away under their hands, or was quicker.
    const car = s.vehicles.find((o) => o.id === job.car),
      crates = () => s.pickups.findIndex((o) => Math.hypot(o.position[0] - job.to[0], o.position[2] - job.to[2]) < 1.5),
      lost = job.goal === 'burn' ? !car || Math.hypot(car.position[0] - job.to[0], car.position[2] - job.to[2]) > 4 : job.goal === 'steal' && job.stage !== 'away' && crates() < 0;
    if (!q || q.awake || lost || !men.length || men.some((i) => !v.pose[i])) {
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
      if (job.goal === 'burn' && car) {
        // It burns where they put the torch. It still drives, and it is not worth staying in.
        ignite(g, [v.x[men[0]], v.y[men[0]], v.z[men[0]]], 1.7);
        car.health = Math.max(1, car.health * 0.6);
      }
      if (job.goal === 'steal') {
        [job.loot] = s.pickups.splice(crates(), 1);
        const back: number[] = [];
        for (let k = job.way.length - 3; k >= 0; k -= 3) back.push(job.way[k], job.way[k + 1], job.way[k + 2]);
        Object.assign(job, { way: back, done: 0, stage: 'away', until: s.time + 1500 });
        continue;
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
    c = doings(g),
    v = s.army.view;
  for (let n = c.pairs.length - 1; n >= 0; n--) {
    const { pair, until, player, halves } = c.pairs[n],
      p = s.players[g.playerIndex(player)],
      squads = halves.map(([first, id]) => s.acts.squads.find((q) => q.first === first && mine(g, first, id))),
      far = squads.map((q) => (q && p ? Math.hypot(v.x[q.first] - p.position[0], v.z[q.first] - p.position[2]) : 0)),
      coming = s.acts.announced.some((o) => o.how?.pair === pair) || far.some((d) => d > 41);
    // Shots, or a player who walks up to them, and the plan is off.
    if (!p || p.health <= 0 || s.time > until || squads.some((q) => !q || q.awake) || !coming) c.pairs.splice(n, 1);
    else squads.forEach((q, k) => far[k] < 36 && (q!.pause = Math.max(q!.pause, s.time + 6)));
  }
}
function smoke(g: Game) {
  const s = g.s,
    { smokers } = doings(g),
    v = s.army.view;
  for (let n = smokers.length - 1; n >= 0; n--) {
    const [first, count, id, player] = smokers[n];
    if (!s.acts.squads.some((o) => o.first === first && mine(g, first, id))) smokers.splice(n, 1);
    else {
      const slots = Array.from({ length: count }, (_, i) => first + i).filter((i) => !v.pose[i]);
      if (slots.length && throwSmoke(g, slots, player)) smokers.splice(n, 1);
    }
  }
}

/** Once per tick, after the army has moved and before the director. The only call the game has to make. */
export function mindTick(g: Game) {
  habitsTick(g);
  tell(g);
  if (!g.mission.acts?.[g.s.step]) return;
  answersTick(g);
  const d = doings(g);
  if (d.jobs.length) work(g);
  if (d.smokers.length && g.s.time % 10 === 0) smoke(g);
  if (d.pairs.length && g.s.time % 4 === 0) together(g);
}
