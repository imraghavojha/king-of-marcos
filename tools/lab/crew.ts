// Has each of four friends a part to play? One, two, three or four persons (person.ts) play a mission, and this writes down
// what every one of them does twice a second, what there would have been to do, and what the others did meanwhile.
//
//   node --experimental-strip-types tools/lab/crew.ts 09-top-down --seed 1 --crew 4     One game: a page for each act, and a strip for each player.
//   … --raw game.jsonl            also keeps the whole game as one line, so that nothing has to be played twice
//   … --stay ride:lamp:2          keeps the last two at the area `lamp` during the act `ride`, as people split up and bots do not
//   … --act cloth --minutes 5     begins later, and ends sooner (20 minutes at most otherwise)
//   node … tools/lab/crew.ts sum *.jsonl [--worst 10]       One table for all games: mission, act, the longest time one of four has nothing to do, and how many parts there are.
//   node … tools/lab/crew.ts show game.jsonl                The page of one game again.
//
// Nothing is made easier. Whoever gets no further for two minutes is put at the goal, and a minute later the next act begins, as in
// curve.ts. That time is marked as lost. It says something about the bots and nothing about the mission, and no table counts it.
//
// Read it with care. Bots all walk to the same goal. They don't split up, don't talk and never see that a friend could need them at
// another place. So two things are measured apart: what they DID, and what was THERE to do within 45 m of them. Where nothing was
// there, nobody would have found anything. Where something was there and nobody took it, people might have. None of this says if it is fun.
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ANIMS, CHARACTERS, UNITS } from '../../src/shared/constants.ts';
import { isJunk } from '../../src/shared/toss.ts';
import { Button as B, type PlayerState, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Game } from '../../src/sim/index.ts';
import { acts as actsOf, actOf, bigStep, guideOf, helplessBy, isComplete, isQuiet, isRestore, led, mattersNow, place } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from './level.ts';
import { person } from './person.ts';
import { flat } from './players.ts';
import { contender } from './plays.ts';
import { route } from './route.ts';
import { Audience, missed } from './view.ts';

/** Ticks between two looks at everybody. */
const EVERY = 15, PER = 30 / EVERY;
/** As far as a thing may be away and still be there for them, in metres. */
const REACH = 45;
const DEATH = ANIMS.indexOf('death'), DOG = UNITS.indexOf('dog');
/**
 * One letter for what somebody does. The first eight count: they change something. Three are neither: the game has him in its hands, or he watches, or he creeps.
 * '?' is no waiting either. The last five are nothing to do. Walking in front is one of them too, because it is only walking.
 */
export const DOES = {
  F: 'fights', U: 'uses', P: 'plays his part in the big moment', C: 'carries', D: 'drives', L: 'climbs', T: 'distracts', H: 'helps up',
  N: 'creeps past men who suspect nothing', W: 'watches the big moment', X: 'is held or knocked down', Z: 'lies on the ground',
  '?': 'the bot has lost its way',
  A: 'walks in front', O: 'walks somewhere else', B: 'walks behind', R: 'sits in the car', S: 'stands',
} as const;
type Does = keyof typeof DOES;
const COUNTS = 'FUPCDLTH', IDLE = 'AOBRS', counts = (c: string) => COUNTS.includes(c), idle = (c: string) => IDLE.includes(c);
/** Hands are full or bound: he cannot look after himself as well. */
const BOUND = 'UCH';

export interface Down { player: number; at: number; act: string; place: string; pos: number[]; /** Seconds until he was on his feet again. */ waited: number; how: 'a friend' | 'came back' | 'restart' | 'end'; /** How many stood. */ up: number; /** Metres to the nearest of them. */ near: number | null; /** Seconds the quickest of them needs to get there and lift him, by the way he has to go. Null: nobody can. */ reach: number | null; /** Men on their feet within ten metres of him. */ foes: number; /** The closest a friend came while he lay there. */ closest: number | null }
export interface Sight { act: string; step: string; player: number; share: number; missed: string | null; state: string; far: number }
export interface Played {
  mission: string; crew: number; seed: number; level: string; seconds: number; finished: boolean; stopped: string; wall: number;
  acts: { id: string; goal: string; from: number; quiet: boolean }[];
  /** By player: a letter for each half second. */
  does: string[];
  /** By player: x, y and z in metres, every two seconds. */
  at: number[][];
  /** What was there to do: a thing, and the half seconds from which to which. */
  there: [what: string, from: number, to: number][];
  /** What was done, and by whom. */
  done: [player: number, what: string, from: number, to: number][];
  /** For each half second: '.' or what two were needed for, and as one hexadecimal digit which players those were. */
  two: string; hands: string;
  /** Somebody speaks. */
  talk: [number, number][];
  /** The bots did not know how to go on. */
  lost: [number, number][];
  helped: number[]; restarts: number[]; brought: [player: number, at: number][];
  downs: Down[]; sights: Sight[];
  /** Names of places by act, for the report. */
  places: Record<string, [name: string, x: number, y: number, z: number, radius: number][]>;
}

/** The name of the place somebody is in: the smallest area around him, or the nearest one. */
function placeName(list: Played['places'][string] | undefined, [x, y, z]: ArrayLike<number> & Iterable<number>): string {
  let best = Infinity, name = '';
  for (const [n, X, Y, Z, r] of list ?? []) {
    const d = Math.hypot(x - X, z - Z), score = (d < r ? r / 1000 : 1 + d - r) + (Math.abs(y - Y) > 5 ? 20 : 0);
    if (score < best) { best = score; name = d < r ? n : `${Math.round(d - r)} m from ${n}`; }
  }
  return name;
}
/** Runs of things that come and go, closed when they have been away for two seconds. */
class Runs {
  readonly out: [string, number, number][] = [];
  private open = new Map<string, [number, number]>();
  see(what: string, at: number) { const r = this.open.get(what); if (r && at - r[1] <= 2 * PER) r[1] = at; else { this.shut(what); this.open.set(what, [at, at]); } }
  private shut(what: string) { const r = this.open.get(what); if (r) this.out.push([what, r[0], r[1] + 1]); this.open.delete(what); }
  end() { for (const k of [...this.open.keys()]) this.shut(k); return this.out.sort((a, b) => a[1] - b[1]); }
}

/** Everything within reach of this crew that somebody could turn to now. A word for each kind, and a name behind it. */
function thereIs(g: Game, team: PlayerState[], foes: number, s: Snapshot): string[] {
  const { mission, s: state } = g, out: string[] = [], near = (at: Vec3, r = REACH, up = 7) => team.some((p) => flat(p.position, at) < r && Math.abs(p.position[1] - at[1]) < up);
  if (foes && !state.weaponsLowered) out.push('fight');
  mission.props?.forEach((def, i) => {
    const q = state.props[i];
    if (q?.active && near(q.position)) out.push(`${def.heavy ? 'haul' : def.hold ? 'hold' : def.work ? 'work' : def.via === 'shot' ? 'shoot' : def.via === 'vehicle' ? 'ram' : 'use'} ${def.id}`);
  });
  for (const h of state.people) {
    if (h.hang) { if (near(h.position)) out.push(`lift ${h.id}`); }
    else if (h.kind === 'wounded' && h.health !== 0 && near(h.position)) out.push(`carry ${h.id}`);
    else if (h.kind === 'wounded' && near(h.position)) out.push(`tend ${h.id}`);
  }
  const goal = s.objective?.target;
  if (team.some((p) => p.vehicle !== null) || (goal && Math.min(...team.map((p) => flat(p.position, goal))) > 60 && state.vehicles.some((c) => c.health > 0 && c.kind !== 'horse' && near(c.position, 18)))) out.push('drive');
  const step = mission.acts?.[state.step]?.big?.steps.find((x) => x.id === bigStep(g));
  if (step?.play) out.push(`play ${step.play.kind}`);
  // A bottle, and men who don't look, or who look only where the noise is.
  const v = state.army.view, a = state.army, listens = (i: number) => a.hp[i] > 0 && (v.pose[i] === 3 || v.pose[i] === 8) && near([v.x[i], v.y[i], v.z[i]], 30);
  const armed = team.some((p) => p.holding) || state.pickups.some((q) => isJunk(q.reward) && near(q.position, 15, 3));
  if (armed) { let ears = state.bands.some((b) => b.plan === 'nest' && b.slots.some((i) => a.hp[i] > 0 && near([v.x[i], v.y[i], v.z[i]], 60, 20))); for (let i = 0; i < v.count && !ears; i++) ears = listens(i); if (ears) out.push('distract'); }
  for (let i = 0; i < v.count; i++) if (v.engine[i] === 1 && a.hp[i] > 0 && near([v.x[i], v.y[i], v.z[i]], 25)) { out.push('fire the engine'); break; }
  return out;
}

export async function crewOf(mission: string, { crew = 4, seed = 1, minutes = 20, act: start = '', difficulty = 'regular' as 'easy' | 'regular' | 'hard', enough = 900, stay = '' } = {}): Promise<Played> {
  const who = CHARACTERS.slice(0, crew).map((character, id) => ({ id, character, name: '' })), began = performance.now(), cpu = process.cpuUsage();
  const session = new Session({ mission, seed, players: who, difficulty, ...(start && { act: start }) }, (await levelFor(mission))()), { game } = session, { world } = game;
  const people = who.map((_, i) => person(game, seed + i * 31, i)), wins = who.map((_, i) => contender(game, i));
  const out: Played = { mission, crew, seed, level: difficulty, seconds: 0, finished: false, stopped: '', wall: 0, acts: [], does: who.map(() => ''), at: who.map(() => []), there: [], done: [], two: '', hands: '', talk: [], lost: [], helped: [], restarts: [], brought: [], downs: [], sights: [], places: {} };
  const goals = new Map(actsOf(game.mission).map((a) => [a.id, a.title])), areas = Object.entries(game.mission.areas).map(([name, z]) => [name, ...z.center.map(Math.round), Math.round(z.radius)] as Played['places'][string][number]);
  for (const a of game.mission.acts ?? []) out.places[a.id] = areas.filter(([name]) => a.region.includes(name));
  // Bots all walk to the one marker. People split up: `ride:lamp:2` keeps the last two of them at that area for that act.
  const [stayAct, stayAt, stayN] = stay.split(':'), post = game.mission.areas[stayAt]?.center, stays = (i: number) => !!post && act === stayAct && i >= crew - +stayN;
  const never = () => who.map(() => -9999), fought = never(), hurt = never(), used = never(), lured = never(), climbed = never(), helped = never(), pressed = who.map(() => 0), held: (string | undefined)[] = who.map(() => undefined), health = who.map(() => 100), thing: string[] = who.map(() => ''), lying = new Map<number, Down & { since: number }>(), gone = new Set<number>(), best = who.map(() => Infinity), better = who.map(() => 0);
  const offered = new Runs(), tasks = new Runs();
  const first = game.s;
  let s = { tick: 0, players: first.players, soldiers: first.army.view, vehicles: first.vehicles, objective: first.objective, props: first.props, people: first.people, pickups: first.pickups } as Snapshot, events: SimEvent[] = [];
  let act = '', least = Infinity, nearer = 0, killed = -9999, pushed = false, speaks = 0, was = '', audience = new Audience(world), told = 0;
  const half = () => Math.floor(session.tick / EVERY);
  const sights = () => {
    for (const x of audience.finish().slice(told)) {
      if (x.ticks < 6) continue;
      const i = x.player, state = out.does[i].slice(Math.floor(x.from / EVERY), Math.floor(x.to / EVERY) + 1), most = [...state].reduce((n: Record<string, number>, c) => ((n[c] = (n[c] ?? 0) + 1), n), {});
      out.sights.push({ act, step: x.step, player: i, share: +(x.good / x.ticks).toFixed(2), missed: missed(x), state: DOES[(Object.entries(most).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'S') as Does], far: 0 });
    }
    audience = new Audience(world); told = 0;
  };
  const getUp = (i: number, how: Down['how']) => { const d = lying.get(i); if (!d) return; lying.delete(i); gone.delete(i); const { since, ...rest } = d; out.downs.push({ ...rest, waited: +((session.tick - since) / 30).toFixed(1), how }); };

  while (session.tick < minutes * 1800 && game.s.objective) {
    if (session.tick % 300 === 0) { const c = process.cpuUsage(cpu); if ((c.user + c.system) / 1e6 > enough) { out.stopped = `more than ${enough} s of computing`; break; } }
    const to = led(game, s), frames = people.map((p, i) => { p.gaze = null; const own = stays(i) && to.objective ? { ...to, objective: { ...to.objective, target: post } } : to; return wins[i](p.play(own), (yaw) => { p.gaze = [yaw, 0]; }); });
    const before = game.s.props.map((q) => q.active);
    try { ({ snapshot: s, events } = session.step(frames, ...people.map((p) => p.look))); } catch (error) { out.stopped = String((error as Error)?.message ?? error).slice(0, 200); break; }
    const g = game.s, t = session.tick, a = g.army, v = a.view, team = g.players, up = (p: PlayerState) => p.health > 0 && p.stance !== 'dead';
    const says = (e: SimEvent) => e.type === 'mission' && !/^(director|habits|answer\/.*\/over|encounter|goal\/.*\/gone|restore)/.test(e.phase);

    // ---- What happened in this step ----
    for (const e of events) {
      if (e.type === 'brought') { people[e.player]?.brought(e.yaw); out.brought.push([e.player, half()]); }
      else if (e.type === 'line') { const from = Math.max(speaks, t); speaks = from + 18 + 11 * e.id.split(/\s+/).length; out.talk.push([Math.floor(from / EVERY), Math.ceil(speaks / EVERY)]); }
      else if (e.type === 'shot') fought[e.shooter] = t;
      else if (e.type === 'kick') fought[e.player] = t;
      else if (e.type === 'playerHurt') hurt[e.player] = t;
      else if (e.type === 'pickup' || e.type === 'pocket') { used[e.player] = t; thing[e.player] = `take ${e.type === 'pickup' ? e.weapon : e.what}`; }
      else if (e.type === 'playerRevived' && e.by !== null && !gone.has(e.player)) helped[e.by] = t;
      else if (e.type === 'unhook' && e.by !== undefined) helped[e.by] = t;
      else if (e.type === 'soldierDeath') killed = t;
      if (e.type === 'playerDowned') {
        const p = team.find((q) => q.id === e.player);
        if (!p || lying.has(e.player)) continue;
        const friends = team.filter((q) => q !== p && up(q)), near = friends.length ? Math.min(...friends.map((q) => flat(q.position, p.position))) : null;
        let reach: number | null = null, foes = 0;
        for (const q of friends) {
          const r = route(world, q.position, p.position, 1.6, 25_000);
          if (!r.reached) continue;
          const far = r.points.reduce((n, x, k) => (k ? n + Math.hypot(...x.map((c, j) => c - r.points[k - 1][j])) : 0), 0), needs = far / 5.2 + 1.4;
          reach = Math.min(reach ?? Infinity, +needs.toFixed(1));
        }
        for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.passive[i] && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 10) foes++;
        lying.set(e.player, { since: t, player: e.player, at: half(), act: actOf(s), place: placeName(out.places[actOf(s)], p.position), pos: p.position.map(Math.round), waited: 0, how: 'end', up: friends.length, near: near === null ? null : Math.round(near), reach, foes, closest: near === null ? null : Math.round(near) });
      }
    }
    const back = isRestore(events);
    if (back) { out.restarts.push(half()); for (const i of [...lying.keys()]) getUp(i, 'restart'); }
    for (const [i, d] of lying) {
      const p = team[i], friends = team.filter((q) => q !== p && up(q));
      // The game brings back whoever has died, and tells it as if a friend had done it.
      if (p.stance === 'dead') gone.add(i);
      if (up(p)) getUp(i, gone.has(i) ? 'came back' : 'a friend');
      else if (t % 10 === 0 && friends.length) d.closest = Math.min(d.closest ?? Infinity, Math.round(Math.min(...friends.map((q) => flat(q.position, p.position)))));
    }
    team.forEach((p, i) => {
      if (p.health < health[i] - 0.5) hurt[i] = t;
      health[i] = p.health;
      if (held[i] && !p.holding && !events.some((e) => e.type === 'pocket' && e.player === i)) lured[i] = t;
      held[i] = p.holding;
      if (p.stance === 'mantle' || (p.stunt && !['swept', 'held', 'carried', 'skid'].includes(p.stunt.kind))) climbed[i] = t;
      const use = !!(frames[i].buttons & B.use);
      if (use && up(p)) {
        // What his hand is on. A key that does nothing is not work.
        let hand = -1, far = 3.6;
        game.mission.props?.forEach((_, k) => { const d = Math.hypot(...g.props[k].position.map((c, j) => (c - p.position[j]) * (j === 1 ? 0.6 : 1))); if ((g.props[k].active || before[k]) && d < far) { far = d; hand = k; } });
        const def = game.mission.props?.[hand];
        if (def && ((p.use === 'work' && (def.work || def.hold)) || (before[hand] && !g.props[hand].active) || (!pressed[i] && events.some(says)))) { used[i] = t; thing[i] = `${def.heavy ? 'haul' : def.hold ? 'hold' : def.work ? 'work' : 'use'} ${def.id}`; }
        else if (p.use === 'jam') { used[i] = t; thing[i] = 'jam a pedal'; }
        if (p.use === 'help' || p.use === 'free') helped[i] = t;
      }
      pressed[i] = +use;
    });
    // The big moment, on every screen.
    const matters = mattersNow(game), now = matters.length > 0;
    if (now || was) audience.after(t, s, events, people.map((p) => p.look), matters, guideOf(game));
    if (now) was = bigStep(game) || 'moves'; else if (was) { sights(); was = ''; }

    if (actOf(s) !== act) {
      if (was) sights();
      act = actOf(s); least = Infinity; nearer = t; pushed = false; best.fill(Infinity);
      if (act) out.acts.push({ id: act, goal: goals.get(act) ?? '', from: half(), quiet: isQuiet(game) });
    }
    if (isComplete(events) || !s.objective) { out.finished = true; break; }

    // ---- Do they get on? ----
    const goal = to.objective?.target, stuck = (since: number) => t - nearer > since && (t - killed > 900 || t - nearer > since * 2);
    if (goal) { const d = Math.min(...team.filter(up).map((p) => Math.hypot(...p.position.map((c, j) => c - goal[j])))); if (d < least - 3) { least = d; nearer = t; } }
    if (events.some(says) || g.props.some((q, k) => q.active !== before[k]) || now || back || team.some((p, i) => t - used[i] < 5 && p.use === 'work')) { if (!pushed || t - nearer < 1800) nearer = Math.max(nearer, t - 1); }
    if (!pushed && goal && stuck(3600)) { team.forEach((p, i) => { if (p.vehicle === null) place(game, i, [goal[0] + (i % 2) * 1.2, goal[1], goal[2] + (i >> 1) * 1.2]); }); out.helped.push(half()); out.lost.push([Math.floor((nearer + 600) / EVERY), half() + 1]); pushed = true; }
    if (stuck(5400)) {
      const next = g.step + 1, before = out.lost.at(-1), from = Math.floor((nearer + 600) / EVERY);
      if (before && before[1] >= from) before[1] = half() + 1; else out.lost.push([from, half() + 1]);
      out.helped.push(half());
      if (game.mission.acts?.length) game.s.next = game.mission.acts[next]?.id ?? 'complete'; else if (next < game.mission.objectives.length) game.runtime.begin(next); else break;
      nearer = t;
    }
    if (t % EVERY) continue;

    // ---- Half a second ----
    const at = half() - 1, awake = team.map(() => 0), close = team.map(() => 99), dozing = team.map(() => 99);
    let foes = 0;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || v.anim[i] === DEATH) continue;
      const posed = !!v.pose[i], quiet = v.pose[i] === 3 || v.pose[i] === 8;
      if ((posed && !quiet) || (a.passive[i] && !quiet) || v.pose[i] === 7) continue;
      let any = false;
      team.forEach((p, k) => {
        const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2], (v.y[i] - p.position[1]) * 1.5);
        if (quiet) { if (d < 16 && d < dozing[k] && !world.covered(p.position[0], p.position[1] + 1.5, p.position[2], v.x[i], v.y[i] + 1.4, v.z[i])) dozing[k] = d; return; }
        if (d < close[k] && (v.unit[i] !== DOG || d < 15)) close[k] = d;
        if (d < 40) { awake[k]++; any = true; }
      });
      if (any) foes++;
    }
    const things = thereIs(game, team.filter(up), foes, s), watching = [...audience.watching];
    for (const x of things) offered.see(x, at);
    const speed = (p: PlayerState) => Math.hypot(p.velocity[0], p.velocity[2]), left = team.map((p, i) => (goal && up(p) ? flat(p.position, stays(i) ? post! : goal) : Infinity));
    const letters = team.map((p, i): Does => {
      const nearest = Math.min(...team.filter((q) => q !== p && up(q)).map((q) => flat(q.position, p.position)), Infinity), car = p.vehicle === null ? null : g.vehicles.find((c) => c.id === p.vehicle), step = game.mission.acts?.[g.step]?.big?.steps.find((x) => x.id === bigStep(game));
      if (!up(p)) return 'Z';
      if (t - helped[i] < 45 || (typeof p.dragging === 'number') || p.stunt?.kind === 'grip') return 'H';
      if (helplessBy(game, i) || p.stunt?.kind === 'swept' || p.stunt?.kind === 'carried' || p.stunt?.kind === 'held') return p.play ? 'P' : 'X';
      if (p.carrying || typeof p.dragging === 'string') return 'C';
      if (t - used[i] < 36) return 'U';
      if (t - lured[i] < 60 || p.arming) return 'T';
      if (t - fought[i] < 75 || t - hurt[i] < 60 || (close[i] < 8 && !g.weaponsLowered)) return 'F';
      if (p.play && step?.play && (step.play.kind !== 'burden')) return 'P';
      if (car) { if (car.occupants[0] === p.id) return 'D'; }
      if (t - climbed[i] < 20) return 'L';
      if (now && watching.some((w) => w.player === i && w.to >= t - 2 && w.good > 0 && w.good / w.ticks > 0.5)) return 'W';
      if (car) return 'R';
      // Only where it is quiet. Beside a fight nobody creeps.
      if (dozing[i] < 16 && !foes && !g.weaponsLowered && !fought.some((x) => t - x < 150)) return 'N';
      if (speed(p) < 0.8) return 'S';
      if (nearest > 25 && crew > 1) return 'O';
      return left[i] <= Math.min(...left) + 1 ? 'A' : 'B';
    });
    // Whoever has nothing to do, is far from the goal and has come no nearer for twenty seconds is a bot that cannot find the way. That is no waiting.
    // Nor is somebody lost who rides on something: a cabin over a lake goes where it goes, and the arrow may be for the others.
    const rides = (p: PlayerState) => { const course = world.course, k = course ? course.under(p.position, g.time) : -1; if (!course || k < 0) return false; const a = course.pose(k, g.time).p; return [5, 10, 20].some((back) => { const b = course.pose(k, Math.max(0, g.time - back * 30)).p; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 1; }); };
    letters.forEach((c, i) => {
      if (up(team[i]) && rides(team[i])) { best[i] = left[i]; better[i] = t; }
      if (left[i] < best[i] - 6 || !Number.isFinite(left[i]) || back) { best[i] = left[i]; better[i] = t; }
      if (!'AOBS'.includes(c) || left[i] < 25 || t - better[i] < 600) return;
      const line = out.does[i], from = Math.max(out.acts.at(-1)?.from ?? 0, Math.ceil(better[i] / EVERY) + 2 * PER);
      let k = line.length;
      while (k > from && 'AOBS'.includes(line[k - 1])) k--;
      out.does[i] = line.slice(0, k) + '?'.repeat(line.length - k);
      letters[i] = '?';
    });
    letters.forEach((c, i) => {
      out.does[i] += c;
      if (at % (2 * PER) === 0) out.at[i].push(...team[i].position.map(Math.round));
      const p = team[i], what = c === 'F' ? 'fight' : c === 'U' ? thing[i] : c === 'C' ? `${p.carrying ? 'carry' : 'haul'} ${p.carrying ?? p.dragging}` : c === 'D' ? 'drive' : c === 'H' ? 'help' : c === 'T' ? 'distract' : c === 'P' ? 'play' : c === 'L' ? 'climb' : '';
      if (what) tasks.see(`${i} ${what}`, at);
    });
    // ---- Two at once ----
    let why = '.', mask = 0;
    const same = team.findIndex((_, i) => 'UC'.includes(letters[i]) && team.some((_, k) => k !== i && letters[k] === letters[i] && (letters[i] === 'U' ? thing[k] === thing[i] && /^(work|hold|haul)/.test(thing[i]) : team[k].dragging !== undefined && team[k].dragging === team[i].dragging)));
    const needy = team.findIndex((p, i) => letters[i] === 'Z' || p.hooked !== undefined || !!p.netTicks), busy = team.findIndex((_, i) => BOUND.includes(letters[i]) && (letters[i] !== 'U' || /^(work|hold|haul)/.test(thing[i])));
    const guards = (i: number) => team.flatMap((p, k) => (k !== i && letters[k] === 'F' && flat(p.position, team[i].position) < 30 ? [k] : []));
    if (crew > 1) {
      if (same >= 0) { why = 's'; team.forEach((_, k) => { if (letters[k] === letters[same] && (letters[k] !== 'U' || thing[k] === thing[same])) mask |= 1 << k; }); }
      else if (needy >= 0) { why = 'h'; mask |= 1 << needy; const by = letters.indexOf('H'); if (by >= 0) mask |= 1 << by; }
      else if (busy >= 0 && guards(busy).length) { why = 'c'; mask = (1 << busy) | (1 << guards(busy)[0]); }
      else { const wheel = letters.indexOf('D'), gun = wheel < 0 ? -1 : team.findIndex((p, k) => k !== wheel && p.vehicle === team[wheel].vehicle && letters[k] === 'F'); if (gun >= 0) { why = 'd'; mask = (1 << wheel) | (1 << gun); } }
    }
    out.two += why; out.hands += mask.toString(16);
  }
  if (was) sights();
  for (const i of [...lying.keys()]) getUp(i, 'end');
  out.there = offered.end();
  out.done = tasks.end().map(([k, from, to]) => [+k[0], k.slice(2), from, to]);
  out.seconds = Math.round(session.tick / 30);
  out.wall = Math.round((performance.now() - began) / 1000);
  return out;
}

// ---- What follows from it ----

/** A time in which one player had nothing to do. */
export interface Gap {
  mission: string; act: string; goal: string; crew: number; seed: number; player: number;
  /** Seconds from the beginning of the game and of the act, and how long. */
  from: number; into: number; long: number; place: string; pos: number[];
  /** Share of it that he stood, or sat in a car, instead of walking. */
  still: number;
  /** Share of it in which at least one friend did something that counts, and in which nobody did. */
  others: number;
  /** Share of it in which somebody spoke. */
  talk: number;
  /** What the friends did most, and what was there all the time (half of it at least). */
  friends: string; there: string[]; quiet: boolean;
}
const sec = (h: number) => h / PER, clock = (x: number) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`, part = (n: number, of: number) => (of ? n / of : 0), pc = (x: number) => `${Math.round(100 * x)}%`;
const over = (runs: [number, number][], from: number, to: number) => runs.reduce((n, [a, b]) => n + Math.max(0, Math.min(b, to) - Math.max(a, from)), 0);
const isLost = (g: Played, h: number) => g.lost.some(([a, b]) => h >= a && h < b);
/** Where each act begins and ends, in half seconds. An act that comes twice, after a restart, counts as one. */
function spans(g: Played) { return g.acts.map((a, i) => ({ ...a, to: g.acts[i + 1]?.from ?? g.does[0].length })).filter((a) => a.to > a.from); }

/** Every time of five seconds and more in which somebody had nothing to do. It ends with the act, and where the bots were lost. */
export function gaps(g: Played): Gap[] {
  const out: Gap[] = [];
  for (const a of spans(g)) g.does.forEach((line, player) => {
    for (let h = a.from; h < a.to; h++) {
      if (!idle(line[h]) || isLost(g, h)) continue;
      let end = h;
      while (end < a.to && idle(line[end]) && !isLost(g, end)) end++;
      if (end - h >= 5 * PER) {
        const middle = Math.floor((h + end) / 2 / (2 * PER)) * 3, pos = g.at[player].slice(middle, middle + 3), did: Record<string, number> = {};
        let still = 0, others = 0;
        for (let k = h; k < end; k++) {
          if ('SR'.includes(line[k])) still++;
          const busy = g.does.filter((l, i) => i !== player && counts(l[k])).map((l) => l[k]);
          if (busy.length) others++;
          g.does.forEach((l, i) => { if (i !== player && l[k]) did[l[k]] = (did[l[k]] ?? 0) + 1; });
        }
        const there = [...new Set(g.there.map((x) => x[0]))].filter((w) => over(g.there.filter((x) => x[0] === w).map((x) => [x[1], x[2]]), h, end) >= (end - h) / 2);
        out.push({ mission: g.mission, act: a.id, goal: a.goal, crew: g.crew, seed: g.seed, player, from: sec(h), into: sec(h - a.from), long: sec(end - h), place: placeName(g.places[a.id], pos), pos, still: part(still, end - h), others: part(others, end - h), talk: Math.min(1, part(over(g.talk, h, end), end - h)), friends: Object.entries(did).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([c]) => DOES[c as Does]).join(', '), there, quiet: a.quiet });
      }
      h = end;
    }
  });
  return out.sort((x, y) => y.long - x.long);
}

export interface ActSum {
  mission: string; act: string; goal: string; crew: number; seed: number; quiet: boolean; seconds: number; lost: number;
  /** By player: shares of the time. */
  counts: number[]; behind: number[]; nothing: number[]; does: Record<string, number>[];
  longest: Gap | null;
  /** Things there to do at the same time, in the middle and at most, and all different ones in the act. And how many different ones were being done at the same time. */
  parts: number; most: number; all: string[]; taken: number; takenMost: number;
  /** Share of the time in which there were fewer things than friends and nobody to fight. */
  short: number;
  /** Metres between two of them in the middle, to the farthest, and shares of the time all within 8 m, and somebody further than 40 m from everybody. */
  apart: number; far: number; clump: number; alone: number;
  /** Times two were needed at once, share of the time, and what the third and fourth did then: shares that count, and that are nothing. */
  twice: number; twoShare: number; why: Record<string, number>; restCounts: number; restIdle: number;
}
export function byAct(g: Played): ActSum[] {
  const all = gaps(g), names = [...new Set(g.acts.map((a) => a.id))];
  return names.map((id) => {
    const list = spans(g).filter((a) => a.id === id), hs: number[] = [];
    let lost = 0;
    for (const a of list) for (let h = a.from; h < a.to; h++) if (isLost(g, h)) lost++; else hs.push(h);
    const n = hs.length, share = (f: (c: string) => boolean) => g.does.map((l) => part(hs.filter((h) => f(l[h])).length, n));
    // Lines over time of how many things there were, without going through all runs each time.
    const length = g.does[0].length + 1, there = new Uint8Array(length), fight = new Uint8Array(length), doing: Set<string>[] = [];
    for (const [w, a, b] of g.there) for (let h = a; h < b && h < length; h++) { there[h]++; if (w === 'fight') fight[h] = 1; }
    for (const [, w, a, b] of g.done) if (w !== 'help' && !w.startsWith('take') && w !== 'climb') for (let h = a; h < b; h++) (doing[h] ??= new Set()).add(w);
    const inAct = ([, a, b]: [string, number, number]) => list.some((x) => Math.min(b, x.to) - Math.max(a, x.from) >= 3 * PER);
    let pairs = 0, sum = 0, far = 0, clump = 0, alone = 0, looks = 0;
    for (const h of hs) if (h % (2 * PER) === 0) {
      const k = (h / (2 * PER)) * 3, pos = g.at.flatMap((p, i) => (g.does[i][h] !== 'Z' && p.length > k + 2 ? [[p[k], p[k + 2]]] : []));
      if (pos.length < 2) continue;
      looks++;
      let widest = 0;
      const nearest = pos.map(() => Infinity);
      pos.forEach((p, i) => pos.forEach((q, j) => { if (i === j) return; const d = Math.hypot(p[0] - q[0], p[1] - q[1]); nearest[i] = Math.min(nearest[i], d); if (j > i) { sum += d; pairs++; widest = Math.max(widest, d); } }));
      far = Math.max(far, widest); if (widest < 8) clump++; if (nearest.some((d) => d > 40)) alone++;
    }
    const why: Record<string, number> = {};
    let twice = 0, two = 0, rest = 0, restCounts = 0, restIdle = 0, before = -99;
    for (const h of hs) if (g.two[h] && g.two[h] !== '.') {
      const mask = parseInt(g.hands[h], 16);
      two++; why[g.two[h]] = (why[g.two[h]] ?? 0) + 1;
      if (h - before > 3 * PER) twice++;
      before = h;
      g.does.forEach((l, i) => { if (mask & (1 << i)) return; rest++; if (counts(l[h])) restCounts++; else if (idle(l[h])) restIdle++; });
    }
    const middle = (l: number[]) => l.sort((a, b) => a - b)[l.length >> 1] ?? 0;
    return {
      mission: g.mission, act: id, goal: list[0]?.goal ?? '', crew: g.crew, seed: g.seed, quiet: list.some((a) => a.quiet), seconds: sec(n), lost: sec(lost),
      counts: share(counts), behind: share((c) => c === 'B'), nothing: share(idle), does: g.does.map((l) => { const o: Record<string, number> = {}; for (const h of hs) o[l[h]] = (o[l[h]] ?? 0) + 1; for (const k of Object.keys(o)) o[k] = +(o[k] / n).toFixed(3); return o; }),
      longest: all.find((x) => x.act === id) ?? null,
      parts: middle(hs.map((h) => there[h])), most: Math.max(0, ...hs.map((h) => there[h])), all: [...new Set(g.there.filter(inAct).map((x) => x[0]))], taken: part(hs.reduce((x, h) => x + (doing[h]?.size ?? 0), 0), n), takenMost: Math.max(0, ...hs.map((h) => doing[h]?.size ?? 0)),
      short: part(hs.filter((h) => !fight[h] && there[h] < g.crew).length, n),
      apart: part(sum, pairs), far, clump: part(clump, looks), alone: part(alone, looks),
      twice, twoShare: part(two, n), why, restCounts: part(restCounts, rest), restIdle: part(restIdle, rest),
    };
  }).filter((a) => a.seconds + a.lost > 0);
}
const WHY: Record<string, string> = { s: 'two at the same thing', h: 'a friend needs a hand', c: 'one works and one covers him', d: 'one drives and one shoots' };
const NAMES = ['first', 'second', 'third', 'fourth'], put = (x: unknown, n: number) => String(x).padStart(n), mean = (l: number[]) => part(l.reduce((a, b) => a + b, 0), l.length);
const sentence = (g: Gap) => `${g.long.toFixed(0)} s, ${NAMES[g.player]}, from ${clock(g.from)} (${g.into.toFixed(0)} s into the act) at ${g.place} [${g.pos.join(' ')}], ${pc(g.still)} of it still, a friend has something to do ${pc(g.others)} of it (${g.friends || 'alone'}), there was: ${g.there.join(', ') || 'nothing'}${g.talk > 0.25 ? `, somebody speaks ${pc(g.talk)}` : ''}`;

/** The page of one game. */
export function page(g: Played): string {
  const out = [`${g.mission}, ${g.crew} player${g.crew > 1 ? 's' : ''}, seed ${g.seed}, ${g.level}: ${clock(g.seconds)}${g.finished ? '' : ', not to the end'}${g.stopped ? `, STOPPED: ${g.stopped}` : ''}${g.helped.length ? `, helped on ${g.helped.length} times (${sec(over(g.lost, 0, 1e9)).toFixed(0)} s lost)` : ''}, ${g.restarts.length} restarts, ${g.downs.length} downs`];
  for (const a of byAct(g)) {
    out.push('', `${a.act}${a.goal ? ` "${a.goal}"` : ''}${a.quiet ? ', quiet' : ''}: ${a.seconds.toFixed(0)} s${a.lost ? ` and ${a.lost.toFixed(0)} s lost` : ''}`);
    a.does.forEach((o, i) => out.push(`  ${NAMES[i].padEnd(7)} counts ${put(pc(a.counts[i]), 4)}  behind ${put(pc(a.behind[i]), 4)}  nothing ${put(pc(a.nothing[i]), 4)}   ${Object.entries(o).sort((x, y) => y[1] - x[1]).map(([c, n]) => `${DOES[c as Does]} ${pc(n)}`).slice(0, 6).join(', ')}`));
    out.push(`  there to do at once: ${a.parts} in the middle, ${a.most} at most (${a.all.join(', ') || 'nothing'}); done at once: ${a.taken.toFixed(1)}, ${a.takenMost} at most`);
    if (g.crew > 1) out.push(`  apart: ${a.apart.toFixed(0)} m, ${a.far.toFixed(0)} m at most; all within 8 m ${pc(a.clump)}, somebody alone ${pc(a.alone)}`);
    if (a.twice) out.push(`  two needed at once: ${a.twice} times, ${pc(a.twoShare)} of the time (${Object.entries(a.why).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${WHY[k]} ${sec(n).toFixed(0)} s`).join(', ')})${g.crew > 2 ? `; the others meanwhile: something that counts ${pc(a.restCounts)}, nothing ${pc(a.restIdle)}` : ''}`);
    if (a.longest) out.push(`  longest nothing: ${sentence(a.longest)}`);
    const seen = g.sights.filter((x) => x.act === a.act), steps = [...new Set(seen.map((x) => x.step))];
    for (const step of steps) out.push(`  on the screen, "${step}": ${g.does.map((_, i) => { const l = seen.filter((x) => x.step === step && x.player === i), best = l.sort((x, y) => +!!x.missed - +!!y.missed || y.share - x.share)[0]; return `${NAMES[i]} ${!best ? 'not there' : best.missed ? `MISSES it (${pc(best.share)}, ${best.state})` : pc(best.share)}`; }).join(', ')}`);
    for (const d of g.downs.filter((d) => d.act === a.act)) out.push(`  down: ${NAMES[d.player]} at ${clock(sec(d.at))}, ${d.place}: ${d.waited} s, ${d.how}; ${d.up} stood${d.near === null ? '' : `, the nearest ${d.near} m away, ${d.reach === null ? 'none of them could get there' : `could be there and lift ${d.reach} s later`}, ${d.foes} men around, came as close as ${d.closest} m`}`);
  }
  // One letter for two seconds: what he did most of the time that is worth most.
  const order = 'HZXCPUTDFLWNORBAS?', WIDE = 120;
  out.push('', `The game, a letter for two seconds. ${Object.entries(DOES).map(([k, w]) => `${k} ${w}`).join(', ')}. A dash: all of them were lost, see lost.`);
  for (let from = 0; from < g.does[0].length; from += WIDE * 2 * PER) {
    const marks = Array(WIDE + 24).fill(' ');
    for (const a of spans(g)) { const x = Math.floor((a.from - from) / (2 * PER)); if (x >= 0 && x < WIDE) [...`|${a.id}`].forEach((c, k) => { if (x + k < marks.length) marks[x + k] = c; }); }
    out.push(`${clock(sec(from)).padStart(6)}  ${marks.join('').trimEnd()}`);
    g.does.forEach((l, i) => { let row = ''; for (let x = 0; x < WIDE; x++) { const at = from + x * 2 * PER, cut = l.slice(at, at + 2 * PER); if (!cut) break; row += isLost(g, at) ? '-' : [...cut].sort((p, q) => cut.split(q).length - cut.split(p).length || order.indexOf(p) - order.indexOf(q))[0]; } out.push(`${NAMES[i].padStart(6)}  ${row}`); });
  }
  return out.join('\n');
}

/** One table for all games, and the places in which somebody waits the longest. */
export function table(games: Played[], worst = 10): string {
  const rows = games.flatMap(byAct), out: string[] = [], missions = [...new Set(games.map((g) => g.mission))].sort(), sizes = [...new Set(games.map((g) => g.crew))].sort(), top = Math.max(...sizes);
  const range = (l: number[]) => (l.length ? `${pc(Math.min(...l))}-${pc(Math.max(...l))}` : '-');
  out.push(`${games.length} games. Longest nothing: the longest time one of ${top} had nothing that counts, seconds for each seed. Parts: things there to do at once in the middle / at most / done at once at most.`, '');
  out.push(`| mission | act | seconds | longest nothing | who, where | of it a friend is busy | counts, least and most busy | parts | fewer things than friends, no fight | two at once, others idle |`, `|---|---|---|---|---|---|---|---|---|---|`);
  for (const m of missions) for (const act of [...new Set(rows.filter((r) => r.mission === m).map((r) => r.act))]) {
    const l = rows.filter((r) => r.mission === m && r.act === act && r.crew === top).sort((a, b) => a.seed - b.seed);
    if (!l.length) continue;
    const longest = l.map((r) => r.longest).filter((x): x is Gap => !!x).sort((a, b) => b.long - a.long)[0], some = l.filter((r) => r.seconds > 0);
    out.push(`| ${m.slice(0, 2)} | ${act}${l[0].quiet ? ' (quiet)' : ''} | ${l.map((r) => r.seconds.toFixed(0) + (r.lost ? `+${r.lost.toFixed(0)} lost` : '')).join(', ')} | ${l.map((r) => (r.longest?.long ?? 0).toFixed(0)).join(', ')} | ${longest ? `${NAMES[longest.player]}, ${longest.place}` : '-'} | ${longest ? pc(longest.others) : '-'} | ${range(some.flatMap((r) => r.counts))} | ${mean(l.map((r) => r.parts)).toFixed(0)} / ${Math.max(...l.map((r) => r.most))} / ${Math.max(...l.map((r) => r.takenMost))} | ${pc(mean(l.map((r) => r.short)))} | ${l.reduce((n, r) => n + r.twice, 0)}, ${pc(mean(l.filter((r) => r.twice).map((r) => r.restIdle)))} |`);
  }
  out.push('', 'By size of the crew, all acts, weighed by time:');
  for (const n of sizes) {
    const l = rows.filter((r) => r.crew === n), all = l.reduce((x, r) => x + r.seconds, 0), w = (f: (r: ActSum) => number) => part(l.reduce((x, r) => x + f(r) * r.seconds, 0), all), downs = games.filter((g) => g.crew === n).flatMap((g) => g.downs), games_ = games.filter((g) => g.crew === n);
    const by = Array.from({ length: n }, (_, i) => `${NAMES[i]} counts ${pc(w((r) => r.counts[i]))} behind ${pc(w((r) => r.behind[i]))} nothing ${pc(w((r) => r.nothing[i]))}`);
    out.push(`  ${n}: ${games_.length} games, ${clock(all)} counted, ${clock(l.reduce((x, r) => x + r.lost, 0))} lost. ${by.join('; ')}`);
    if (n > 1) out.push(`     apart ${w((r) => r.apart).toFixed(0)} m, all within 8 m ${pc(w((r) => r.clump))}, somebody alone ${pc(w((r) => r.alone))}. Two needed at once ${l.reduce((x, r) => x + r.twice, 0)} times, ${pc(w((r) => r.twoShare))} of the time${n > 2 ? `, the others then: count ${pc(mean(l.filter((r) => r.twice).map((r) => r.restCounts)))}, nothing ${pc(mean(l.filter((r) => r.twice).map((r) => r.restIdle)))}` : ''}`);
    if (downs.length) { const f = downs.filter((d) => d.up), can = f.filter((d) => d.reach !== null && d.reach < 20); out.push(`     ${downs.length} downs, ${mean(downs.map((d) => d.waited)).toFixed(1)} s on the ground; ${f.length} with a friend standing: ${can.length} could have been reached before the time was up, ${f.filter((d) => d.how === 'a friend').length} were helped up, ${f.filter((d) => d.how === 'came back').length} came back by themselves`); }
    const s = games_.flatMap((g) => { const keys = new Set(g.sights.map((x) => `${x.act}/${x.step}`)); return [...keys].map((k) => g.does.map((_, i) => g.sights.some((x) => `${x.act}/${x.step}` === k && x.player === i && !x.missed))); });
    if (s.length) out.push(`     big moments, ${s.length} parts: everybody sees ${s.filter((x) => x.every(Boolean)).length}, ${Array.from({ length: n }, (_, i) => `${NAMES[i]} misses ${s.filter((x) => !x[i]).length}`).join(', ')}, nobody sees ${s.filter((x) => !x.some(Boolean)).length}`);
  }
  // A place is bad when it is bad in both games. What came only once may have been the bot.
  const key = (g: Gap) => `${g.mission} ${g.act}`, big = games.filter((g) => g.crew === top).flatMap(gaps), seeds = new Set(games.map((g) => g.seed)).size, places = new Map<string, Gap[]>();
  for (const g of big) { const l = places.get(key(g)) ?? []; if (!l.some((x) => x.seed === g.seed)) l.push(g); places.set(key(g), l); }
  const rank = [...places.values()].map((l) => ({ l, score: l.reduce((n, g) => n + g.long, 0) / seeds })).sort((a, b) => b.score - a.score);
  out.push('', `The ${worst} acts in which one of ${top} waits the longest, the mean of the longest time in each seed:`);
  rank.slice(0, worst).forEach(({ l, score }, i) => { out.push(`${put(i + 1, 3)}. ${l[0].mission}, ${l[0].act}${l[0].goal ? ` "${l[0].goal}"` : ''}: ${score.toFixed(0)} s`); for (const g of l) out.push(`       seed ${g.seed}: ${sentence(g)}`); });
  for (const g of games.filter((g) => g.stopped || !g.finished || g.helped.length)) out.push(`NOTE ${g.mission} ${g.crew} players seed ${g.seed}: ${g.stopped ? `stopped, ${g.stopped}; ` : ''}${g.finished ? '' : 'not to the end; '}${g.helped.length ? `helped on ${g.helped.length} times` : ''}`);
  return out.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), option = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; };
  const files = args.slice(1).filter((x, i, l) => !x.startsWith('--') && !l[i - 1]?.startsWith('--')), load = () => files.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Played));
  if (args[0] === 'sum') console.log(table(load(), +option('worst', '10')));
  else if (args[0] === 'show') console.log(load().map(page).join('\n\n'));
  else {
    const g = await crewOf(args[0], { crew: +option('crew', '4'), seed: +option('seed', '1'), minutes: +option('minutes', '20'), act: option('act', ''), difficulty: option('level', 'regular') as 'regular', stay: option('stay', '') });
    if (option('raw', '')) appendFileSync(option('raw', ''), `${JSON.stringify(g)}\n`);
    console.log(page(g));
    console.log(`(${g.wall} s to play)`);
  }
}
