import { writeFileSync } from 'node:fs';
import type { InputFrame, SimEvent, Snapshot, Vec3, WeaponId } from '../../src/shared/types.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import type { World } from '../../src/sim/world.ts';
import { actOf, hasActs, hasAlarm, isComplete, isQuiet, led, mattersNow } from '../../src/lab/adapter.ts';
import { Player, Session, type Recipe, type Recording } from '../../src/lab/session.ts';
import { AMBITIOUS, disobey, seeker, type Name } from './players.ts';
import { counted, watch, type Habit } from './moments.ts';
import { Ears, quiet, type Hush } from './quiet.ts';
import { Rules, type Failure } from './rules.ts';
import { stray, type Stray } from './stranger.ts';
import { Witness, type Seen } from './witness.ts';
import { loadScore } from '../../src/client/stage/missions.ts';

export type Who = Name | 'control' | 'quiet' | 'stranger' | `moment, ${Habit}`;
class TooLong extends Error {}
export interface Job { mission: string; who: Who; /** The act of the big moment to watch, if the mission names its own. */ act?: string; seed: number; minutes: number; finish: number;
  /** Enough when the finisher gets two acts further. The control plays the rest of the mission anyway. */
  brief?: boolean;
  /** Seconds of computing it may take, where nobody else needs the machine. */
  enough?: number }
export interface Result {
  job: Job;
  /** `own`: the failure belongs to the second recording. */
  failures: (Failure & { own?: boolean; /** What that player saw, drawn. */ picture?: string; /** Which player. */ as?: number; /** Which part of a big moment. */ part?: string })[];
  /** Of the quiet player. */
  hush?: Hush;
  /** Of the stranger. */
  stray?: Stray;
  /** Who stood near an explosion or a killing, and what they did. */
  seen?: Seen;
  /** Files with the whole game, and with what the scripted player did when it was asked. */
  recording: string; second?: string;
  /** Seconds of computing. */
  cost: number;
  finished: 'self' | 'seeker' | 'pilot' | 'accident' | 'onward' | 'late' | null; left: string; reached: string; seconds: number; wall: number;
  /** How long each act took that ended. */
  acts: { id: string; ticks: number; end: number; quiet: boolean; /** Something big happened in it. There the clock may lead. */ big?: boolean }[];
  track: [number, number][]; tick: { middle: number; p99: number }; kbps: number; quiet: number;
}
type Level = () => SimOptions & { mission: Mission };
type Drive = (s: Snapshot, heard: SimEvent[]) => InputFrame;
/** Seconds of computing after which a game is given up. Not minutes on the clock, because other work may slow this down. */
const ENOUGH = 60, /** When a mission is played to its end, and not only two acts further. */ WHOLE = 180;

/** The old missions have players that know their script. They leave with the missions. */
async function scripted(mission: Mission, seed: number, world: World): Promise<Drive | null> {
  const n = Number(mission.id.slice(0, 2)), folder = '../../tests/missions/';
  try {
    if (n <= 5) { const drive = (await import(`${folder}opening-pilot.ts`)).pilot(mission, 2, seed, world); return (s) => drive(s, 0); }
    if (n <= 10) { const drive = (await import(`${folder}b-pilot.ts`)).pilot(mission, (await import(`${folder}b-plans.ts`)).plans[n] ?? {}, 2, seed, world); return (s) => drive(s, 0); }
    const drive = (await import(`${folder}c-pilot.ts`)).pilot(mission, 2, seed, true, world, (await import(`${folder}c-path.ts`)).navigator(world));
    return (s, heard) => { for (const e of heard) if (e.type === 'mission') drive.signal(e.phase); return drive.input(s, 0); };
  } catch (error) { console.error(`No scripted player for ${mission.id}: ${message(error)}`); return null; }
}

/** One disobedient player, and then someone who wants to finish from exactly there. */
export async function run(job: Job, level: Level, build: string, file: string): Promise<Result> {
  const began = performance.now(), cpu = process.cpuUsage(), { who, seed } = job;
  if (who.startsWith('moment, ')) {
    const seen = watch(job.mission, level, build, who.slice(8) as Habit, seed, job.act), { recording, acts } = seen, misses = counted(seen);
    writeFileSync(`${file}.json`, JSON.stringify(recording));
    const { user, system } = process.cpuUsage(cpu), seconds = recording.ticks / 30;
    return { job, failures: misses.map((m) => ({ rule: m.rule, what: m.what, at: m.at, tick: m.tick, act: m.act, picture: m.picture, as: m.player, part: m.rule === 'moment missed' ? `${m.step}${m.player ? ', second player' : ''}` : '' })), recording: `${file}.json`, cost: (user + system) / 1e6, finished: misses.length ? null : 'onward', left: acts[0], reached: acts.at(-1) ?? '', seconds, wall: performance.now() - began, acts: [], track: [], tick: { middle: 0, p99: 0 }, kbps: 0, quiet: 0 };
  }
  if (who === 'stranger') {
    const used = () => { const { user, system } = process.cpuUsage(cpu); return (user + system) / 1e6; }, most = job.enough ?? (job.brief ? ENOUGH : WHOLE);
    const { session, failures, stray: way, track, finished, reached, broken } = await stray({ mission: job.mission, seed, players: [{ id: 0, character: 'raghav', name: '' }] }, level(), seed, job.finish * 1800, () => used() > most);
    if (broken) console.error(`${job.mission}: the lamps and people of the stage fail for the stranger: ${broken}`);
    writeFileSync(`${file}.json`, JSON.stringify(session.recording(build)));
    // Helped on its way, so a finished game says that it can be done, and one that ran out of time says nothing.
    return { job, failures, stray: way, recording: `${file}.json`, cost: used(), finished: finished ? 'seeker' : 'late', left: reached, reached, seconds: session.tick / 30, wall: performance.now() - began, acts: [], track, tick: { middle: 0, p99: 0 }, kbps: 0, quiet: 0 };
  }
  // Half of the vandals carry what later missions hand out.
  const heavy: WeaponId[] = ['grenadeLauncher', 'dynamite', 'battleRifle', 'knife'];
  const recipe: Recipe = {
    mission: job.mission, seed, ...(who === 'vandal' && seed % 2 === 0 && { weapons: heavy }),
    players: [{ id: 0, character: 'raghav', name: '' }, ...(who === 'pair' ? [{ id: 1, character: 'aadin' as const, name: '' }] : [])],
  };
  const enough = job.enough ?? (job.brief ? ENOUGH : WHOLE);
  const session = new Session(recipe, level()), rules = new Rules(session), witness = new Witness(session.game, await loadScore(job.mission)), modern = hasActs(session.mission), track: Result['track'] = [], acts: Result['acts'] = [];
  session.every = 150;
  let snapshot = first(session), events: SimEvent[] = [], done = false, act = { id: actOf(snapshot), from: 0, quiet: isQuiet(session.game), big: false };
  const used = () => { const { user, system } = process.cpuUsage(cpu); return (user + system) / 1e6; };
  /** Milliseconds a step really took. Another program on the same core makes the clock run on, but not our own computing. */
  const timed = <T>(work: () => T): [T, number] => { const c = process.cpuUsage(), t = performance.now(), out = work(), wall = performance.now() - t, { user, system } = process.cpuUsage(c); return [out, Math.min(wall, (user + system) / 1000)]; };
  const step = (s: Session, frames: InputFrame[]) => {
    if (s.tick % 300 === 0 && used() > enough) throw new TooLong(`more than ${enough} s of computing, stopped at ${Math.round(s.tick / 30)} s of play in "${actOf(snapshot)}"`);
    const [now, ms] = timed(() => s.step(frames));
    ({ snapshot, events } = now);
    if (isComplete(events)) done = true;
    if (s !== session) return;
    rules.after(snapshot, events, frames, ms);
    witness.after(s.tick, snapshot, events);
    if (s.tick % 15 === 0) track.push([+snapshot.players[0].position[0].toFixed(1), +snapshot.players[0].position[2].toFixed(1)]);
    if (!act.big && mattersNow(s.game).length) act.big = true;
    if (actOf(snapshot) !== act.id || done) {
      acts.push({ id: act.id, ticks: s.tick - act.from, end: s.tick, quiet: act.quiet, big: act.big });
      act = { id: actOf(snapshot), from: s.tick, quiet: isQuiet(s.game), big: false };
    }
  };
  const sneaks = who === 'quiet', steps = who === 'control' ? 0 : Math.round((sneaks ? job.finish : job.minutes) * 1800), ears = new Ears();
  const sly: { player?: ReturnType<typeof quiet> } = {};
  let crashed = false;
  const guard = (play: () => void) => { try { play(); } catch (error) { if (error instanceof TooLong) throw error; crashed = true; rules.note('crash', message(error), snapshot); } };
  guard(() => {
    if (who === 'control' && modern) rules.sides();
    if (!steps) return;
    const bot = sneaks ? (sly.player = quiet(session.game, seed)) : disobey(who as Name, session.game, seed);
    if (who === 'vandal') session.do({ do: 'ammo', on: true });
    while (session.tick < steps && !done) { step(session, recipe.players.map((_, i) => bot.play(snapshot, i))); if (sly.player) { sly.player.hear(events); ears.after(snapshot, events, actOf(snapshot), hasAlarm(session.mission)); } if (session.tick % 900 === 0) rules.reach(snapshot); }
  });
  const mine = sneaks || (who !== 'control' && AMBITIOUS.includes(who as Name));
  if (done && !mine) rules.note('won by accident', `the mission was over after ${Math.round(session.tick / 30)} s of ${who === 'sitter' ? 'sitting about' : 'misbehaving'}`, snapshot);
  const left = actOf(snapshot);
  let finished: Result['finished'] = done ? (mine ? 'self' : 'accident') : null, reached = left, second: string | undefined;
  const extra: Result['failures'] = [];
  // Whether it can be done quietly only the quiet one can show. Nobody finishes it for him.
  if (sneaks && !done && !crashed) finished = 'late';
  else if (!done && !crashed) {
    // Finishing is about whether it can be done, not about aim. The finishers are invincible, so nothing is saved by dying either.
    const here = session.recording(build);
    let stuck = false;
    let last = { s: session, act: left, at: [...snapshot.players[0].position] as Vec3 };
    const attempt = (name: 'seeker' | 'pilot', s: Session, play: (now: Snapshot) => InputFrame[], idle?: () => boolean) => {
      const limit = s.tick + job.finish * 1800;
      s.do({ do: 'god', on: true }); s.do({ do: 'ammo', on: true });
      let now = actOf(snapshot), since = s.tick, further = 0;
      const heard = new Set<string>();
      guard(() => {
        while (s.tick < limit && !done) {
          step(s, play(snapshot));
          if (actOf(snapshot) !== now) { now = actOf(snapshot); since = s.tick; if (job.brief && modern && who !== 'control' && ++further === 2) { finished = 'onward'; break; } }
          if (idle?.() && !isQuiet(s.game)) rules.note('waiting', '30 s at the goal, everything tried, nothing to do', snapshot);
          // A long act is fine while the mission moves. Four minutes without anything new are not. Reinforcements and reminders are not new.
          for (const e of events) { const news = e.type === 'line' ? e.id : e.type === 'mission' && !e.phase.startsWith('encounter/') ? e.phase : ''; if (news && !heard.has(news)) { heard.add(news); since = s.tick; } }
          if (s.tick - since > 7200) { stuck = true; break; }
        }
      });
      if (done) finished = name;
      last = { s, act: actOf(snapshot), at: [...snapshot.players[0].position] };
    };
    if (modern) {
      const seek = seeker(session.game, seed);
      attempt('seeker', session, (now) => { const to = led(session.game, now); return now.players.map((_, i) => seek.play(to, i)); }, () => { if (seek.idle !== 900) return false; seek.rest(); return true; });
    } else {
      // Without misbehaviour there is nothing to rewind, and the rules can watch.
      const again = steps ? new Player(here, level()) : { session, done: true, next: () => ({ snapshot }) };
      while (!again.done) ({ snapshot } = again.next());
      const drive = await scripted(session.mission, seed, again.session.game.world);
      if (drive) {
        attempt('pilot', again.session, (now) => now.players.map((_, i) => (i ? { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 } : drive(now, events))));
        if (!done && steps) writeFileSync((second = `${file}.2.json`), JSON.stringify(last.s.recording(build)));
      }
    }
    reached = last.act;
    // Still getting somewhere when the time was up: that proves nothing in either direction.
    if (!finished && !crashed && !stuck) finished = 'late';
    if (!finished && !crashed) extra.push({ rule: 'cannot finish', what: `left at "${left}", nothing new for 4 minutes in "${last.act}"${modern ? '' : '. Only the player with the old script tried'}`, at: last.at, tick: last.s.tick, act: last.act, own: !!second });
  }
  writeFileSync(`${file}.json`, JSON.stringify(session.recording(build)));
  // A step can be slow because of what else this machine is doing. Only what is slow again the second time is the game's own fault.
  const slow = rules.found.findIndex((f) => f.rule === 'slow');
  if (slow >= 0) {
    const again = new Player(cut(session.recording(build), rules.found[slow].tick), level());
    let count = 0, most = 0;
    while (!again.done) { const [, ms] = timed(() => again.next()); if (ms > 33) count++; most = Math.max(most, ms); }
    if (count < 30) rules.found.splice(slow, 1); else rules.found[slow].what = `${count} steps take longer than the 33 ms they may take, twice in a row, the longest ${most.toFixed(0)} ms`;
  }
  const times = rules.ticks.sort((a, b) => a - b);
  return { job, failures: [...rules.found, ...extra], recording: `${file}.json`, second, cost: used(), finished, left, reached: done ? 'complete' : reached, seconds: session.tick / 30, wall: performance.now() - began, acts, track, tick: { middle: times[times.length >> 1] ?? 0, p99: times[Math.floor(times.length * 0.99)] ?? 0 }, kbps: rules.bytes / 1000, quiet: rules.longestQuiet / 30, seen: witness.end(), ...(sly.player && { hush: { loud: ears.out, seconds: session.tick / 30, finished: done, did: sly.player.did } }) };
}

const message = (error: unknown) => (error instanceof Error ? `${error.message} ${error.stack?.split('\n')[1]?.trim().replace(/\(?file:\/\/.*\/(src|content|tools|tests)\//, '($1/') ?? ''}` : String(error));
function first(s: Session): Snapshot { const g = s.game.s; return { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }; }

/** The same recording, ending at the moment that matters. */
export function cut(rec: Recording, ticks: number): Recording {
  const row = 27 * rec.recipe.players.length, bytes = Buffer.from(rec.inputs, 'base64').subarray(0, ticks * row);
  return { ...rec, ticks: Math.min(ticks, rec.ticks), inputs: bytes.toString('base64'), commands: rec.commands.filter(([t]) => t < ticks), marks: rec.marks.filter(([t]) => t <= ticks) };
}
