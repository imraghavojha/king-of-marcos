import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { unit as U, type State } from './state.ts';

// What each player does again and again: section 2 of docs/DIRECTOR.md. Counted in fights. A fight shows a habit or it
// does not, each that does is worth a quarter, and two in a row that do not halve it. And it has to be told: evidence
// counts only if somebody who was there is still alive ten seconds later. No witness, no lesson.

export const HABITS = ['roof', 'blast', 'far', 'still', 'run', 'officer', 'wheels', 'indoors'] as const;
export type HabitId = (typeof HABITS)[number];
const [ROOF, BLAST, FAR, STILL, RUN, OFFICER, WHEELS, INDOORS] = HABITS.map((_, k) => k);
/** One fight with evidence. Four of them are a whole habit. */
export const LESSON = 0.25;

type Eye = [slot: number, id: number];
/** One fight of one player, while it lasts. */
interface Fight {
  from: number;
  /** Tick at which somebody was near for the last time, and who. */
  last: number;
  eyes: Eye[];
  /** He has shot, killed or been hit. Whoever only watches shows nothing, and forgets nothing either. */
  real: boolean;
  /** Looks, twice a second: all, from above, under a roof. */
  looks: number;
  high: number;
  inside: number;
  /** Metres of his kills with a gun, at most the last 24. */
  shots: number[];
  blasts: number;
  /** Men the last explosion took, and when it was. */
  boom: [count: number, tick: number];
  over: number;
  fallen: number;
  /** What this fight has shown already. */
  shown: number[];
}
/** Plain data in g.s, by player id. It is saved and restored with everything else and never sent to a client. */
export interface Taste {
  /** What the army knows, 0 to 1, in the order of HABITS. */
  share: number[];
  /** Fights in a row without a sign of it. */
  idle: number[];
  fight: Fight | null;
  /** Where he has been standing, and since when. */
  spot: [number, number];
  since: number;
  fired: number;
  /** He runs past them now, since then. Groups he has left behind like that. */
  passing: number;
  passed: number;
}
export interface Memory {
  tastes: Record<number, Taste>;
  /** Tick of the last explosion that was not the army's own, and where. */
  boom: number;
  boomAt: Vec3;
  told: boolean;
  /** Seen, but not yet told to the others. */
  rumours: { player: number; habit: number; at: number; eyes: Eye[] }[];
}
/** Made the first time somebody asks, so state.ts need not know about it. */
export function memory(g: Game): Memory {
  const s = g.s as State & { habits?: Memory };
  return (s.habits ??= { tastes: {}, boom: -99, boomAt: [0, 0, 0], told: false, rumours: [] });
}
export function taste(g: Game, id: number): Taste {
  return (memory(g).tastes[id] ??= { share: HABITS.map(() => 0), idle: HABITS.map(() => 0), fight: null, spot: [Infinity, Infinity], since: 0, fired: -999, passing: 0, passed: 0 });
}

const EVERY = 15,
  /** Ticks without anybody near end a fight. A longer one counts as the next: they never stop coming. */
  QUIET = 150,
  LONGEST = 1800,
  /** Ticks somebody has to live to tell of it. */
  TELL = 300,
  NEAR = 45;
/** Metres from which a shot counts as one from far away, and above the fight as on a roof. */
export const LONG = 35,
  HIGH = 2.5;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const leads = (u: string) => u === 'sergeant' || u === 'bearer' || u === 'drummer' || u === 'hornblower';

/** Whose work was this? Nobody writes it down, so whoever had his gun on that man, or was closest. */
function author(g: Game, at: Vec3, cause: string): PlayerState | undefined {
  const s = g.s;
  let best: PlayerState | undefined,
    score = Infinity;
  for (let k = 0; k < s.players.length; k++) {
    const p = s.players[k];
    if (p.health <= 0) continue;
    const dx = at[0] - p.position[0],
      dz = at[2] - p.position[2],
      d = Math.hypot(dx, dz);
    if (d > 160) continue;
    let v = d / 160;
    if (cause === 'bullet') v = (s.time - s.kit[k].fireTick < 3 ? 0 : 3) + Math.abs(wrap(Math.atan2(-dx, -dz) - p.yaw));
    else if (cause === 'blast' || cause === 'fire') v = Math.abs(wrap(Math.atan2(-dx, -dz) - p.yaw)) + d / 80;
    else if (cause === 'vehicle') v += p.vehicle === null ? 3 : 0;
    if (v < score) {
      score = v;
      best = p;
    }
  }
  return best;
}

/** This fight has shown a habit. Whoever is there now may tell of it. */
function show(g: Game, p: PlayerState, f: Fight, habit: number, eyes: Eye[]) {
  if (f.shown.includes(habit)) return;
  f.shown.push(habit);
  if (eyes.length) memory(g).rumours.push({ player: p.id, habit, at: g.s.time, eyes });
}
/** Up to six who are awake and close enough to see or hear it. */
function around(g: Game, p: PlayerState, reach: number): Eye[] {
  const a = g.s.army,
    v = a.view,
    out: Eye[] = [];
  for (let i = 0; i < v.count && out.length < 6; i++)
    if (a.hp[i] > 0 && !v.pose[i] && !a.passive[i] && !v.engine[i] && (v.x[i] - p.position[0]) ** 2 + (v.z[i] - p.position[2]) ** 2 < reach * reach) out.push([i, v.id[i]]);
  return out;
}
/** The one he is in, or a new one: when somebody comes near, or with the first man he kills from afar. */
const begin = (g: Game, p: PlayerState): Fight => (taste(g, p.id).fight ??= { from: g.s.time, last: g.s.time, eyes: [], real: false, looks: 0, high: 0, inside: 0, shots: [], blasts: 0, boom: [0, -1], over: 0, fallen: 0, shown: [] });
function over(g: Game, p: PlayerState, t: Taste) {
  const f = t.fight!;
  t.fight = null;
  // Those who were there at the end. If he left nobody, nobody can say how he did it.
  const eyes = f.eyes.filter(([i, id]) => g.s.army.view.id[i] === id && g.s.army.hp[i] > 0),
    shots = [...f.shots].sort((a, b) => a - b);
  if (f.looks >= 16 && f.high > f.looks * 0.4) show(g, p, f, ROOF, eyes);
  if (f.looks >= 16 && f.inside > f.looks * 0.5) show(g, p, f, INDOORS, eyes);
  if (shots.length > 2 && shots[shots.length >> 1] > LONG) show(g, p, f, FAR, eyes);
  if (!f.real) return;
  for (let k = 0; k < HABITS.length; k++) {
    if (f.shown.includes(k)) t.idle[k] = 0;
    else if (++t.idle[k] > 1) {
      t.idle[k] = 0;
      t.share[k] = t.share[k] < 0.1 ? 0 : t.share[k] / 2;
    }
  }
}
/** Was he among the first three of his group to fall, while others still stood? */
function early(g: Game, slot: number, f: Fight) {
  const { hp, view: v } = g.s.army,
    q = g.s.acts.squads.find((o) => slot >= o.first && slot < o.first + o.count);
  let dead = 0,
    alive = 0;
  if (q) for (let i = q.first; i < q.first + q.count; i++) hp[i] > 0 ? alive++ : dead++;
  else {
    dead = f.fallen;
    for (let i = 0; i < v.count && alive < 2; i++) if (hp[i] > 0 && !v.pose[i] && Math.hypot(v.x[i] - v.x[slot], v.z[i] - v.z[slot]) < 25) alive++;
  }
  return dead <= 3 && alive > 1;
}

/** Once per tick, after the army has moved and while g.events still holds this tick. A loop over the men twice a second. */
export function habitsTick(g: Game) {
  const s = g.s,
    m = memory(g),
    v = s.army.view,
    hp = s.army.hp;
  // Ten seconds later: has anybody lived to tell?
  while (m.rumours.length && s.time >= m.rumours[0].at + TELL) {
    const { player, habit, eyes } = m.rumours.shift()!;
    if (!eyes.some(([i, id]) => v.id[i] === id && hp[i] > 0)) continue;
    const t = taste(g, player);
    t.share[habit] = Math.min(1, t.share[habit] + LESSON);
  }
  // A tutorial, or an act that asks for one way of playing. Nothing is noted there.
  if ((g.mission.acts?.[s.step]?.pressure as { learn?: boolean } | undefined)?.learn === false) return;
  for (const e of g.events) {
    if (e.type === 'explosion' && e.kind !== 'firePot' && e.kind !== 'boulder') {
      m.boom = s.time;
      m.boomAt = [...e.position];
      const p = author(g, e.position, 'blast'),
        f = p && begin(g, p);
      if (f && ++f.blasts > 2) show(g, p, f, BLAST, around(g, p, 70));
    }
    if (e.type === 'playerHurt') {
      const f = m.tastes[e.player]?.fight;
      if (f) f.real = true;
    }
    if (e.type !== 'soldierDeath' || e.cause === 'crush' || e.cause === 'fall') continue;
    // One of their own pots, or a house that came down.
    if (e.cause === 'blast' && (s.time - m.boom > 2 || Math.hypot(e.position[0] - m.boomAt[0], e.position[2] - m.boomAt[2]) > 14)) continue;
    const p = author(g, e.position, e.cause),
      f = p && begin(g, p);
    if (!f) continue;
    f.real = true;
    f.fallen++;
    if (e.cause === 'blast') {
      f.boom = [f.boom[1] === m.boom ? f.boom[0] + 1 : 1, m.boom];
      if (f.boom[0] > 2) show(g, p, f, BLAST, around(g, p, 70));
    }
    if (e.cause === 'bullet') {
      f.shots.push(Math.round(Math.hypot(e.position[0] - p.position[0], e.position[2] - p.position[2])));
      if (f.shots.length > 24) f.shots.shift();
    }
    if (e.cause === 'vehicle' && ++f.over > 4) show(g, p, f, WHEELS, around(g, p, 70));
    if (leads(e.unit)) {
      let slot = 0;
      while (slot < v.count && v.id[slot] !== e.soldier) slot++;
      if (slot < v.count && early(g, slot, f)) show(g, p, f, OFFICER, around(g, p, 70));
    }
  }
  if (s.time % EVERY) return;
  for (let k = 0; k < s.players.length; k++) {
    const p = s.players[k],
      t = taste(g, p.id),
      q = p.position,
      kit = s.kit[k];
    if (kit.fireTick >= 0 && s.time - kit.fireTick <= EVERY) t.fired = s.time;
    if ((q[0] - t.spot[0]) ** 2 + (q[2] - t.spot[1]) ** 2 > 16) {
      t.spot = [q[0], q[2]];
      t.since = s.time;
    }
    let near = 0,
      close = 0,
      ground = 0;
    if (p.health > 0)
      for (let i = 0; i < v.count; i++) {
        if (hp[i] <= 0 || v.pose[i] || s.army.passive[i] || v.engine[i]) continue;
        const d = (v.x[i] - q[0]) ** 2 + (v.z[i] - q[2]) ** 2;
        // Whoever is shot at from afar is in a fight as well.
        if (d > (s.time - t.fired < 240 ? 6400 : NEAR * NEAR)) continue;
        near++;
        ground += v.y[i];
        if (d < 625) close++;
      }
    let f = t.fight;
    if (f && (s.time - f.last > QUIET || s.time - f.from >= LONGEST || p.health <= 0)) {
      over(g, p, t);
      f = null;
    }
    // Past three or more who are awake, at a run, without a shot. It counts once they are behind him.
    const runs = p.vehicle === null && Math.hypot(p.velocity[0], p.velocity[2]) > 4.4;
    if (t.passing && (t.fired >= t.passing || p.health <= 0 || p.vehicle !== null)) t.passing = 0;
    else if (t.passing && !close) {
      t.passing = 0;
      if (++t.passed > 1 && f) {
        t.passed = 0;
        f.real = true;
        show(g, p, f, RUN, around(g, p, 90));
      }
    } else if (!t.passing && close > 2 && runs && s.time - t.fired > 90) t.passing = s.time;
    if (!near) continue;
    f = begin(g, p);
    f.last = s.time;
    f.eyes = around(g, p, 80);
    if (s.time - t.fired >= 240 || p.vehicle !== null) continue;
    f.real = true;
    f.looks++;
    if (q[1] - ground / near > HIGH) f.high++;
    const here = g.land?.near(q, 2) ?? -1;
    if (here >= 0 && g.land.kind(here) === 'room') f.inside++;
    if (s.time - Math.max(t.since, f.from) >= 360) show(g, p, f, STILL, f.eyes);
  }
}

/** The strongest habit of its kind among those who are still in the game, and whose it is. */
export function habitOf(g: Game, id: HabitId): { share: number; player: number } {
  const k = HABITS.indexOf(id),
    m = memory(g);
  let share = 0,
    player = -1;
  for (const p of g.s.players) {
    const v = m.tastes[p.id]?.share[k] ?? 0;
    if (v > share) {
      share = v;
      player = p.id;
    }
  }
  return { share, player };
}

/** What a person takes home from a mission: eight whole numbers from 0 to 100, his two strongest habits at half strength. */
export const KEPT = 0.5;
export function keep(g: Game, id: number): number[] {
  const { share } = taste(g, id),
    best = [...share.keys()].sort((a, b) => share[b] - share[a] || a - b).slice(0, 2);
  return share.map((v, k) => (best.includes(k) ? Math.round(v * 100 * KEPT) : 0));
}
/** And brings to the next one. Anything else than eight numbers is no memory at all. */
export function recall(g: Game, id: number, kept: readonly number[] | undefined) {
  if (!Array.isArray(kept) || kept.length !== HABITS.length || memory(g).tastes[id]) return;
  const t = taste(g, id);
  t.share = kept.map((v) => (Number.isFinite(v) ? Math.max(0, Math.min(100, v)) / 100 : 0));
}
/** Once, when the mission is over: habits/<player id>/12.0.40.0.0.0.0.0. Each client keeps its own. */
export function tell(g: Game) {
  const s = g.s,
    m = memory(g),
    steps = g.mission.acts?.length ?? g.mission.objectives.length;
  if (m.told || !steps || s.step < steps) return;
  m.told = true;
  for (const p of s.players) g.events.push({ type: 'mission', id: g.mission.id, phase: `habits/${p.id}/${keep(g, p.id).join('.')}` });
}
