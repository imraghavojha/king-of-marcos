import { Contact, Tracer, handed } from './contact.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { scenes } from './blocked.ts';
// The curve of a mission: danger, noise, travel, talk and the big moment, minute by minute.
//
//   npm run lab -- curve 01            One mission, two games alone. Its picture and its two worst stretches.
//   npm run lab -- curve all           All sixteen under each other on one sheet.
//   npm run lab -- curve all --crews 1,2,4      The same games also with two and four players, and a table: downs, time, idle players.
//   --seeds 2   --minutes 20 (at most)   --out folder
//
// People from person.ts play, with nothing made easier. Whoever gets no further for two minutes is put at the goal, and if that does
// not help the next act begins: a curve needs an end. The picture shows where (a small triangle).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { UNITS, CHARACTERS } from '../../src/shared/constants.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import { actOf, isComplete, isRestore, led, place } from '../../src/lab/adapter.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import { levelFor, simBuild } from './level.ts';
import { person, type Skill } from './person.ts';
import { pool, worker } from './pool.ts';

export interface Turn { mission: string; seed: number; crew: number; minutes: number; /** How good they are. Nothing: the good shot (person.ts). */ who?: Skill }
/** One number for each second of the game, seen from the first player unless it says otherwise. */
export interface Curve extends Turn {
  seconds: number;
  finished: boolean;
  /** 0 to 1: men awake within 40 m (14 is full) and health lost in the last ten seconds (60 is full), half each. */
  danger: number[];
  hurt: number[];
  noise: number[];
  /** Metres per second. */
  speed: number[];
  /** Somebody speaks. */
  talk: number[];
  /** The big moment runs. */
  big: number[];
  /** Nothing at all happens to him in this second. */
  empty: number[];
  /** What kind of fight it is, or ''. */
  kind: string[];
  acts: [second: number, id: string][];
  /** Put at the goal, or the next act begun for them. */
  helped: number[];
  downs: number[];
  restarts: number[];
  /** By player: seconds without anything to do while a friend is in a fight, seconds further than 40 m from everybody, downs. */
  idle: number[];
  alone: number[];
  fell: number[];
}
export interface Stretch { what: 'nothing happens' | 'the same fight'; from: number; to: number; act: string; kind: string; /** In how many of the games of this mission, in the same act. */ games?: number }

const RANGED = new Set(['crossbowman', 'longbowman', 'firePot', 'siphoneer', 'netter', 'pavise']), SHIELDS = new Set(['manAtArms', 'knight']);
const wordsOf = (line: string) => line.split(/\s+/).length, flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Signals of the engine that nobody notices as an event. */
const SILENT = /^(director|habits|answer\/.*\/over|encounter|goal\/.*\/gone|restore)/;

export async function play(turn: Turn, level: () => SimOptions & { mission: Mission }, enough = 420, /** Sees every step, for somebody who counts something else in the same game. */ each?: (game: Session['game'], events: readonly SimEvent[]) => void){
  const who = CHARACTERS.slice(0, turn.crew).map((character, id) => ({ id, character, name: '' }));
  const session = new Session({ mission: turn.mission, seed: turn.seed, players: who } as Recipe, level()), { game } = session, people = who.map((_, i) => person(game, turn.seed + i * 31, i, turn.who)), cpu = process.cpuUsage();
  const c: Curve = { ...turn, seconds: 0, finished: false, danger: [], hurt: [], noise: [], speed: [], talk: [], big: [], empty: [], kind: [], acts: [], helped: [], downs: [], restarts: [], idle: who.map(() => 0), alone: who.map(() => 0), fell: who.map(() => 0) };
  const look = new Contact(game,await loadScore(turn.mission),await scenes(),new Tracer(game));
  let us=0, put=0;
  const first = game.s, busy = who.map(() => -999), fired = who.map(() => -999);
  let s = { tick: 0, players: first.players, soldiers: first.army.view, vehicles: first.vehicles, objective: first.objective, props: first.props, people: first.people, pickups: first.pickups } as Snapshot, events: SimEvent[] = [];
  let act = '', speaks = 0, happens = -99, wound = 0, least = Infinity, nearer = 0, before: Vec3 = [...first.players[0].position], was: Vec3 | null = null;
  const goals = new Set<string>();
  const health = who.map(() => 100);
  while (session.tick < turn.minutes * 1800) {
    if (session.tick % 300 === 0) { const used = process.cpuUsage(cpu); if ((used.user + used.system) / 1e6 > enough) break; }
    const to = led(game, s), frames = people.map((p) => p.play(to));
    const eyes=people.map(p=>[...p.look] as [number,number]);
    const start=process.cpuUsage();
    ({ snapshot: s, events } = session.step(frames, ...eyes));
    const took=process.cpuUsage(start);us+=took.system+took.user;
    look.after(session.tick,s,events,eyes);
    const t = session.tick, second = Math.floor(t / 30), g = game.s;
    each?.(game, events);
    for (const e of events) {
      if (e.type === 'brought') people[s.players.findIndex((p) => p.id === e.player)]?.brought(e.yaw);
      if (e.type === 'line') { speaks = Math.max(speaks, t) + 18 + 11 * wordsOf(e.id); happens = t; }
      if (e.type === 'mission' && !SILENT.test(e.phase)) happens = t;
      if (e.type === 'shot') busy[e.shooter] = fired[e.shooter] = t;
      if (e.type === 'pickup' || e.type === 'supply' || e.type === 'stunt' || e.type === 'pocket') { busy[e.player] = t; if (e.player === 0) happens = t; }
      if (e.type === 'explosion' && flat(e.position, s.players[0].position) < 60) happens = t;
      if (e.type === 'playerDowned') { c.fell[e.player]++; if (e.player === 0 || turn.crew > 1) c.downs.push(second); }
    }
    if (isRestore(events)) c.restarts.push(second);
    s.players.forEach((p, i) => { if (p.health < health[i]) { if (!i) wound += health[i] - p.health; busy[i] = t; } health[i] = p.health; });
    if (actOf(s) !== act) { act = actOf(s); if (act) c.acts.push([second, act]); least = Infinity; nearer = t; happens = t; goals.clear(); }
    if (isComplete(events) || !s.objective) { c.finished = true; break; }

    // ---- Do they get on? ----
    const goal = to.objective?.target, me = s.players[0];
    // Whoever has stood at one goal cannot come nearer than that to the next. One that jumps back to where it was in this act is no next one, and one that walks is the same.
    if (goal && !(was && flat(goal, was) < 3)) { const key = goal.map((v) => Math.round(v / 3)).join(); if (!goals.has(key)) { goals.add(key); least = Infinity; nearer = t; } }
    was = goal ? [...goal] : null;
    if (goal) { const d = Math.min(...s.players.map((p) => flat(p.position, goal))); if (d < least - 3) { least = d; nearer = t; } }
    if (t - nearer === 3600 && goal) { put++; s.players.forEach((_, i) => place(game, i, [goal[0] + (i % 2) * 1.2, goal[1], goal[2] + (i >> 1) * 1.2])); c.helped.push(second); }
    if (t - nearer > 5400) {
      const next = g.step + 1;
      if (game.mission.acts?.length) g.next = game.mission.acts[next]?.id ?? 'complete';
      else if (next < game.mission.objectives.length) game.runtime.begin(next); else break;
      c.helped.push(second); nearer = t;
    }
    if (t % 30) continue;

    // ---- One second ----
    const a = g.army, v = a.view, around: number[] = s.players.map(() => 0), kinds: Record<string, number> = {};
    let awake = 0, waiting = 0;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0)) continue;
      const posed = !!v.pose[i] || !!a.passive[i];
      s.players.forEach((p, k) => {
        const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) + Math.abs(v.y[i] - p.position[1]) * 0.7;
        if (posed) { if (!k && d < 32) waiting++; return; }
        if (d < 25) around[k]++;
        if (k || d > 40) return;
        awake++;
        const unit = UNITS[v.unit[i]], name = v.engine[i] ? 'engine' : a.boss[i] ? 'boss' : v.flags[i] & 8 || unit === 'cavalry' ? 'riders' : unit === 'dog' ? 'dogs' : RANGED.has(unit) ? 'archers' : SHIELDS.has(unit) ? 'shields' : 'foot';
        kinds[name] = (kinds[name] ?? 0) + (name === 'boss' || name === 'engine' ? 6 : name === 'riders' ? 2 : 1);
      });
    }
    // A group that follows a plan is that fight, whoever else is there.
    const band = g.bands?.find((b) => b.formed && b.slots.some((i) => a.hp[i] > 0 && Math.hypot(v.x[i] - me.position[0], v.z[i] - me.position[2]) < 40));
    c.hurt.push(Math.min(100, wound));
    const recent = c.hurt.slice(-10).reduce((n, x) => n + x, 0), room = game.land && game.land.near(me.position, 2) >= 0 ? game.land.kind(game.land.near(me.position, 2)) : 'street';
    c.danger.push(+(0.5 * Math.min(1, awake / 14) + 0.5 * Math.min(1, recent / 60)).toFixed(3));
    c.noise.push(Math.round(Math.min(150, g.noise)));
    // Somebody put elsewhere has not run there.
    const metres = flat(me.position, before); c.speed.push(+(metres > 45 ? 0 : metres).toFixed(1)); before = [...me.position];
    c.talk.push(speaks > t ? 1 : 0);
    const moment = !!g.acts?.big && g.acts.big.step >= 0 && !g.acts.big.over;
    c.big.push(moment ? 1 : 0);
    const fight = awake > 1 || recent > 0;
    c.kind.push(!fight ? '' : `${me.vehicle !== null ? 'driving' : room === 'room' ? 'indoors' : room === 'roof' ? 'on a roof' : 'in the open'}, ${band ? `the ${band.plan}` : Object.entries(kinds).sort((x, y) => y[1] - x[1])[0]?.[0] ?? 'foot'}`);
    c.empty.push(!awake && !recent && !waiting && speaks <= t && !moment && me.vehicle === null && t - happens > 90 && t - busy[0] > 90 && g.noise < 25 ? 1 : 0);
    s.players.forEach((p, i) => {
      const friends = s.players.filter((q) => q !== p), works = p.carrying || p.dragging !== undefined || p.vehicle !== null || g.kit[i].rescue > 0 || g.kit[i].tend > 0 || p.stunt;
      if (friends.length && Math.min(...friends.map((q) => flat(q.position, p.position))) > 40) c.alone[i]++;
      if (p.health > 0 && !works && !around[i] && t - busy[i] > 240 && Math.hypot(p.velocity[0], p.velocity[2]) < 1.5 && s.players.some((_, k) => k !== i && around[k] > 1)) c.idle[i]++;
    });
    wound = 0;
  }
  c.seconds = Math.round(session.tick / 30);
  look.end(session.tick);
  const cases=handed(look.cases).filter(q=>!q.scene&&q.severe&&q.seen);
  const walls=cases.filter(q=>q.kind==='wall');
  return {tick:session.tick,put,help:c.helped.length,downs:c.downs.length,ms:+(us/session.tick/1000).toFixed(4),done:c.finished,severe:cases.length,wall:walls.length,by:walls.filter(q=>q.what.includes("199990")).map(q=>[q.who,q.what,q.at]).slice(0,8)};
}

