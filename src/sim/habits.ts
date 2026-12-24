import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { unit as U, type State } from './state.ts';

// What each player does again and again. A habit is a share, not a count: of his kills, how many with
// explosives; of his time in a fight, how much of it on a roof. So it fades by itself as soon as he does
// something else, and one lucky grenade is not a habit. Between fights it fades too, only slowly.
// And it has to be told: what nobody survived to tell, the army does not know. See witness().

export const HABITS = ['roof', 'blast', 'far', 'still', 'run', 'officer', 'wheels', 'indoors'] as const;
export type HabitId = (typeof HABITS)[number];
const [ROOF, BLAST, FAR, STILL, RUN, OFFICER, WHEELS, INDOORS] = HABITS.map((_, k) => k);

/** Plain data in g.s, by player id. It is saved and restored with everything else and never sent to a client. */
export interface Taste {
  /** What the army knows, 0 to 1, in the order of HABITS. */
  share: number[];
  /** The same with what has happened since a witness last got away. */
  seen: number[];
  /** Where he has been standing, and since when. */
  spot: [number, number];
  since: number;
  /** Shots of his last eight seconds that something came of. */
  fired: number;
}
export interface Memory {
  tastes: Record<number, Taste>;
  /** Tick of the last explosion that was not the army's own, and where. */
  boom: number;
  boomAt: Vec3;
  told: boolean;
  /** Men who were there ten seconds ago: slot, id. */
  eyes: [number, number][];
}
/** Made the first time somebody asks, so state.ts need not know about it. */
export function memory(g: Game): Memory {
  const s = g.s as State & { habits?: Memory };
  return (s.habits ??= { tastes: {}, boom: -99, boomAt: [0, 0, 0], told: false, eyes: [] });
}
export function taste(g: Game, id: number): Taste {
  return (memory(g).tastes[id] ??= { share: HABITS.map(() => 0), seen: HABITS.map(() => 0), spot: [Infinity, Infinity], since: 0, fired: -999 });
}

const EVERY = 15,
  /** How far one sign moves a share: about so many of a kind make a habit. */
  KILL = 1 / 11,
  LEADER = 1 / 3.2,
  /** The same for a look, twice a second. A minute of fighting is 120 looks. */
  LOOK = 1 / 75,
  PASS = 1 / 18,
  /** Ticks after which half of it is gone when nothing happens. */
  HALF = 30 * 420;
const FADE = 0.5 ** (EVERY / HALF);
/** Metres from which a shot counts as one from far away, and above the fight as on a roof. */
export const LONG = 36,
  HIGH = 2.6;
const learn = (t: Taste, k: number, yes: boolean, rate: number) => {
  t.seen[k] += ((yes ? 1 : 0) - t.seen[k]) * rate;
};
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

/** After the army has moved, before the events of this tick are gone. Cheap: a loop over the men only twice a second. */
export function habitsTick(g: Game) {
  const s = g.s,
    m = memory(g),
    v = s.army.view,
    hp = s.army.hp;
  // A tutorial, or an act that asks for one way of playing. Nothing is noted there.
  if ((g.mission.acts?.[s.step]?.pressure as { learn?: boolean } | undefined)?.learn === false) return;
  for (const e of g.events) {
    if (e.type === 'explosion' && e.kind !== 'firePot' && e.kind !== 'boulder') {
      m.boom = s.time;
      m.boomAt = [...e.position];
    }
    if (e.type !== 'soldierDeath' || e.cause === 'crush' || e.cause === 'fall') continue;
    const own = e.cause === 'blast' && s.time - m.boom < 3 && Math.hypot(e.position[0] - m.boomAt[0], e.position[2] - m.boomAt[2]) < 14;
    // One of their own pots, or a house that came down.
    if (e.cause === 'blast' && !own) continue;
    const p = author(g, e.position, e.cause);
    if (!p) continue;
    const t = taste(g, p.id),
      d = Math.hypot(e.position[0] - p.position[0], e.position[2] - p.position[2]);
    learn(t, BLAST, e.cause === 'blast' || e.cause === 'fire', KILL);
    learn(t, WHEELS, e.cause === 'vehicle' || p.vehicle !== null, KILL / 2);
    if (e.cause === 'bullet') learn(t, FAR, d > LONG, KILL);
    // An officer who falls while his men still stand was looked for. A man who falls beside a living officer was not.
    let men = 0,
      officer = false;
    for (let i = 0; i < v.count && (men < 3 || !officer); i++)
      if (hp[i] > 0 && !s.army.passive[i] && (v.x[i] - e.position[0]) ** 2 + (v.z[i] - e.position[2]) ** 2 < 500) {
        men++;
        if (v.unit[i] === U.sergeant || v.unit[i] === U.bearer || v.unit[i] === U.drummer) officer = true;
      }
    if (leads(e.unit)) {
      if (men >= 3) learn(t, OFFICER, true, LEADER);
    } else if (officer) learn(t, OFFICER, false, 1 / 14);
  }
  if (s.time % EVERY) return;
  for (let k = 0; k < s.players.length; k++) {
    const p = s.players[k],
      t = taste(g, p.id),
      q = p.position,
      kit = s.kit[k];
    for (let h = 0; h < t.share.length; h++) {
      t.share[h] *= FADE;
      t.seen[h] *= FADE;
    }
    if (kit.fireTick >= 0 && s.time - kit.fireTick < EVERY) t.fired = s.time;
    if ((q[0] - t.spot[0]) ** 2 + (q[2] - t.spot[1]) ** 2 > 30) {
      t.spot = [q[0], q[2]];
      t.since = s.time;
    }
    if (p.health <= 0) continue;
    let near = 0,
      close = 0,
      ground = 0;
    for (let i = 0; i < v.count; i++) {
      if (hp[i] <= 0 || v.pose[i] || s.army.passive[i]) continue;
      const d = (v.x[i] - q[0]) ** 2 + (v.z[i] - q[2]) ** 2;
      if (d > 6400) continue;
      near++;
      ground += v.y[i];
      if (d < 900) close++;
    }
    // Only a fight says anything about how somebody fights.
    if (near < 2) continue;
    const fights = s.time - t.fired < 240,
      speed = Math.hypot(p.velocity[0], p.velocity[2]);
    learn(t, WHEELS, p.vehicle !== null, LOOK);
    if (fights && p.vehicle === null) {
      learn(t, ROOF, q[1] - ground / near > HIGH, LOOK);
      learn(t, STILL, s.time - t.since > 300, LOOK);
      const here = g.land?.near(q, 2) ?? -1;
      learn(t, INDOORS, here >= 0 && g.land.kind(here) === 'room', LOOK);
    }
    if (close >= 3 || (t.seen[RUN] && fights)) learn(t, RUN, p.vehicle === null && speed > 4.4 && s.time - t.fired > 100, close >= 3 && speed > 4.4 ? PASS : LOOK);
  }
  if (s.time % 300 === 0) witness(g);
}
/**
 * Every ten seconds somebody who was there and is still alive tells the others. When all of them are dead, what
 * happened in between is lost: to finish a group quickly is the answer to every answer.
 */
function witness(g: Game) {
  const s = g.s,
    m = memory(g),
    a = s.army,
    v = a.view,
    before = m.eyes;
  m.eyes = [];
  for (let i = 0; i < v.count && m.eyes.length < 6; i++)
    if (a.hp[i] > 0 && !v.pose[i] && !a.passive[i] && s.players.some((p) => (v.x[i] - p.position[0]) ** 2 + (v.z[i] - p.position[2]) ** 2 < 4900)) m.eyes.push([i, v.id[i]]);
  // Whoever has come in between can tell of it too.
  const lived = before.length ? before.some(([i, id]) => v.id[i] === id && a.hp[i] > 0) : m.eyes.length > 0;
  for (const p of s.players) {
    const t = taste(g, p.id);
    if (lived) t.share = t.seen.map((x) => Math.round(x * 1000) / 1000);
    else t.seen = [...t.share];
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
    second = [...share].sort((a, b) => b - a)[1];
  let left = 2;
  return share.map((v) => (v > 0 && v >= second && left-- > 0 ? Math.round(v * 100 * KEPT) : 0));
}
/** And brings to the next one. Anything else than eight numbers is no memory at all. */
export function recall(g: Game, id: number, kept: readonly number[] | undefined) {
  if (!Array.isArray(kept) || kept.length !== HABITS.length || memory(g).tastes[id]) return;
  const t = taste(g, id);
  t.share = kept.map((v) => (Number.isFinite(v) ? Math.max(0, Math.min(100, v)) / 100 : 0));
  t.seen = [...t.share];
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
