import { writeFileSync } from 'node:fs';
import type { InputFrame, SimEvent, Snapshot, Vec3, WeaponId } from '../../src/shared/types.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import type { World } from '../../src/sim/world.ts';
import { actOf, hasActs, isComplete, isQuiet } from '../../src/lab/adapter.ts';
import { Player, Session, type Recipe, type Recording } from '../../src/lab/session.ts';
import { AMBITIOUS, disobey, seeker, type Name } from './players.ts';
import { Rules, type Failure } from './rules.ts';

export type Who = Name | 'control';
export interface Job { mission: string; who: Who; seed: number; minutes: number; finish: number }
export interface Result {
  job: Job;
  /** `own`: the failure belongs to the second recording. */
  failures: (Failure & { own?: boolean })[];
  /** Files with the whole game, and with what the scripted player did when it was asked. */
  recording: string; second?: string;
  finished: 'self' | 'seeker' | 'pilot' | 'accident' | null; left: string; reached: string; seconds: number; wall: number;
  /** How long each act took that ended. */
  acts: { id: string; ticks: number; end: number; quiet: boolean }[];
  track: [number, number][]; tick: { middle: number; p99: number }; kbps: number; quiet: number;
}
type Level = () => SimOptions & { mission: Mission };
type Drive = (s: Snapshot) => InputFrame;

/** The old missions have players that know their script. They leave with the missions. */
async function scripted(mission: Mission, seed: number, world: World): Promise<Drive | null> {
  const n = Number(mission.id.slice(0, 2)), folder = '../../tests/missions/';
  try {
    if (n <= 5) { const drive = (await import(`${folder}opening-pilot.ts`)).pilot(mission, 2, seed, world); return (s) => drive(s, 0); }
    if (n <= 10) { const drive = (await import(`${folder}b-pilot.ts`)).pilot(mission, (await import(`${folder}b-plans.ts`)).plans[n] ?? {}, 2, seed, world); return (s) => drive(s, 0); }
    const drive = (await import(`${folder}c-pilot.ts`)).pilot(mission, 2, seed, true, world, (await import(`${folder}c-path.ts`)).navigator(world));
    return (s) => drive(s, 0);
  } catch (error) { console.error(`No scripted player for ${mission.id}: ${message(error)}`); return null; }
}

/** One disobedient player, and then someone who wants to finish from exactly there. */
export async function run(job: Job, level: Level, build: string, file: string): Promise<Result> {
  const began = performance.now(), { who, seed } = job;
  // Half of the vandals carry what later missions hand out.
  const heavy: WeaponId[] = ['grenadeLauncher', 'dynamite', 'battleRifle', 'knife'];
  const recipe: Recipe = {
    mission: job.mission, seed, ...(who === 'vandal' && seed % 2 === 0 && { weapons: heavy }),
    players: [{ id: 0, character: 'raghav', name: '' }, ...(who === 'pair' ? [{ id: 1, character: 'aadin' as const, name: '' }] : [])],
  };
  const session = new Session(recipe, level()), rules = new Rules(session), modern = hasActs(session.mission), track: Result['track'] = [], acts: Result['acts'] = [];
  let snapshot = first(session), events: SimEvent[] = [], done = false, act = { id: actOf(snapshot), from: 0, quiet: isQuiet(session.game) };
  const step = (s: Session, frames: InputFrame[]) => {
    const t = performance.now();
    ({ snapshot, events } = s.step(frames));
    if (isComplete(events)) done = true;
    if (s !== session) return;
    rules.after(snapshot, events, frames, performance.now() - t);
    if (s.tick % 15 === 0) track.push([+snapshot.players[0].position[0].toFixed(1), +snapshot.players[0].position[2].toFixed(1)]);
    if (actOf(snapshot) !== act.id || done) {
      acts.push({ id: act.id, ticks: s.tick - act.from, end: s.tick, quiet: act.quiet });
      act = { id: actOf(snapshot), from: s.tick, quiet: isQuiet(s.game) };
    }
  };
  const steps = who === 'control' ? 0 : Math.round(job.minutes * 1800);
  let crashed = false;
  const guard = (play: () => void) => { try { play(); } catch (error) { crashed = true; rules.note('crash', message(error), snapshot); } };
  guard(() => {
    if (who === 'control' && modern) rules.sides();
    if (!steps) return;
    const bot = disobey(who as Name, session.game, seed);
    if (who === 'vandal') session.do({ do: 'ammo', on: true });
    while (session.tick < steps && !done) { step(session, recipe.players.map((_, i) => bot.play(snapshot, i))); if (session.tick % 900 === 0) rules.reach(snapshot); }
  });
  const mine = who !== 'control' && AMBITIOUS.includes(who);
  if (done && !mine) rules.note('won by accident', `the mission was over after ${Math.round(session.tick / 30)} s of ${who === 'sitter' ? 'sitting about' : 'misbehaving'}`, snapshot);
  const left = actOf(snapshot);
  let finished: Result['finished'] = done ? (mine ? 'self' : 'accident') : null, reached = left, second: string | undefined;
  const extra: Result['failures'] = [];
  if (!done && !crashed) {
    // Finishing is about whether it can be done, not about aim. The finishers are invincible, so nothing is saved by dying either.
    const here = session.recording(build);
    let last = { s: session, act: left, at: [...snapshot.players[0].position] as Vec3 };
    const attempt = (name: 'seeker' | 'pilot', s: Session, play: (now: Snapshot) => InputFrame[], idle?: () => boolean) => {
      const limit = s.tick + job.finish * 1800;
      s.do({ do: 'god', on: true }); s.do({ do: 'ammo', on: true });
      let now = actOf(snapshot), since = s.tick;
      guard(() => {
        while (s.tick < limit && !done) {
          step(s, play(snapshot));
          if (actOf(snapshot) !== now) { now = actOf(snapshot); since = s.tick; }
          if (idle?.() && !isQuiet(s.game)) rules.note('waiting', '30 s at the goal, everything tried, nothing to do', snapshot);
          // A long act is fine while the mission moves. Four minutes without any news from it are not. Reinforcements are no news.
          if (events.some((e) => (e.type === 'mission' && !e.phase.startsWith('encounter/')) || e.type === 'line')) since = s.tick;
          if (s.tick - since > 7200) break;
        }
      });
      if (done) finished = name;
      last = { s, act: actOf(snapshot), at: [...snapshot.players[0].position] };
    };
    if (modern) {
      const seek = seeker(session.game, seed);
      attempt('seeker', session, (now) => now.players.map((_, i) => seek.play(now, i)), () => { if (seek.idle !== 900) return false; seek.rest(); return true; });
    } else {
      const again = new Player(here, level());
      while (!again.done) ({ snapshot } = again.next());
      const drive = await scripted(session.mission, seed, again.session.game.world);
      if (drive) {
        attempt('pilot', again.session, (now) => now.players.map((_, i) => (i ? { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 } : drive(now))));
        if (!done) writeFileSync((second = `${file}.2.json`), JSON.stringify(last.s.recording(build)));
      }
    }
    reached = last.act;
    if (!done && !crashed) extra.push({ rule: 'cannot finish', what: `left at "${left}", nobody got past "${last.act}"`, at: last.at, tick: last.s.tick, act: last.act, own: !!second });
  }
  writeFileSync(`${file}.json`, JSON.stringify(session.recording(build)));
  const times = rules.ticks.sort((a, b) => a - b);
  return { job, failures: [...rules.found, ...extra], recording: `${file}.json`, second, finished, left, reached: done ? 'complete' : reached, seconds: session.tick / 30, wall: performance.now() - began, acts, track, tick: { middle: times[times.length >> 1] ?? 0, p99: times[Math.floor(times.length * 0.99)] ?? 0 }, kbps: rules.bytes / 1000, quiet: rules.longestQuiet / 30 };
}

const message = (error: unknown) => (error instanceof Error ? `${error.message} ${error.stack?.split('\n')[1]?.trim().replace(/\(?file:\/\/.*\/(src|content|tools|tests)\//, '($1/') ?? ''}` : String(error));
function first(s: Session): Snapshot { const g = s.game.s; return { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }; }

/** The same recording, ending at the moment that matters. */
export function cut(rec: Recording, ticks: number): Recording {
  const row = 27 * rec.recipe.players.length, bytes = Buffer.from(rec.inputs, 'base64').subarray(0, ticks * row);
  return { ...rec, ticks: Math.min(ticks, rec.ticks), inputs: bytes.toString('base64'), commands: rec.commands.filter(([t]) => t < ticks), marks: rec.marks.filter(([t]) => t <= ticks) };
}
