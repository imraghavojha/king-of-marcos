// npm run lab -- numbers 01         What there is to do and to fear, in numbers, for docs/GAMEPLAY.md. No picture and no GPU: runs on any machine.
//   --seeds 3 (games alone)   --crews 2,2,4 (games together, by size, 0 for none)   --minutes 12 (longest game)   --act truck   --out numbers.json
// Somebody who plays like a person plays each game with real wounds and real ammunition. See person.ts.
// These numbers say what happens and how often. Whether it is fun they cannot say.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { ANIMS, UNITS, CHARACTERS } from '../../src/shared/constants.ts';
import { Button as B, type InputFrame, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import { actOf, helplessBy, isComplete, isRestore, led, raising } from '../../src/lab/adapter.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import type { Score } from '../../src/client/stage/score.ts';
import { lines, scenes, Watch as View, type Found } from './blocked.ts';
import { levelFor, simBuild } from './level.ts';
import { person } from './person.ts';
import { flat } from './players.ts';
import { pool, worker } from './pool.ts';

const DEATH = ANIMS.indexOf('death'), FLEE = ANIMS.indexOf('flee');
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** What somebody does. One word for each second. */
export type Doing = 'shooting' | 'striking' | 'hiding' | 'moving' | 'waiting' | 'driving' | 'carrying' | 'working' | 'climbing' | 'helpless' | 'down';
export interface Loss { at: number; player: number; what: string; act: string; /** Seconds since the last time ended, for the same player. */ gap: number | null; /** Somebody else hurt him while it lasted. */ struck: boolean; seconds: number }
export interface Blow { at: number; player: number; act: string; by: string; told: 'told' | 'untold' | 'unclear'; behind: boolean; amount: number }
export interface Game {
  crew: number; seed: number; seconds: number; finished: boolean; act: string; retries: number; downs: number;
  acts: { id: string; seconds: number }[];
  /** Named groups and what they did: "special/drum", "encounter/hunt", "band/wall/volley". */
  groups: Record<string, number>;
  /** The names in the order they came, for repeats. */
  order: string[];
  doing: Partial<Record<Doing, number>>; longest: { what: Doing; at: number; seconds: number; act: string };
  /** How often the enemy made somebody leave his place or take another weapon, by what did it. */
  places: Record<string, number>; weapons: Record<string, number>;
  losses: Loss[]; blows: Blow[];
  /** Seconds with an enemy within 40 m, the mean number of them there, and from how many eighths of the horizon they came at once. */
  fight: number; near: number; sides: number; most: number;
  /** Mean metres between a player and the next one. */
  apart: number;
  /** x and z twice a second, by act. */
  track: { act: string; way: [number, number][] }[];
  /** Who stood in his picture, and where he stood about. Of the first player. See blocked.ts. */
  view?: Found;
}

/** Watches one game. Reads snapshots, events, and what the adapter knows about blows and lost control. */
export class Watch {
  readonly out: Game;
  private readonly s: Session;
  private now: { what: Doing; from: number; last: number }[] = [];
  private votes: Map<Doing, number>[] = [];
  private busy: { shot: number; blow: number }[] = [];
  /** Where somebody has settled, and since when. */
  private post: { at: Vec3; since: number }[] = [];
  private cause: { what: string; at: number }[] = [];
  private slot: { weapon: string; ammo: number }[] = [];
  private held: ({ what: string; from: number; loss: Loss } | null)[] = [];
  private freed: number[] = [];
  /** By soldier: when he began to draw back his arm, and when he last did. */
  private arms = new Map<number, { from: number; last: number }>();
  private warned: { from: Vec3; unit: string; player: number; at: number }[] = [];
  private walls: { from: Vec3; at: number }[] = [];
  private act = { id: '', from: 0 };
  private counts = { near: 0, sides: 0, fight: 0, apart: 0, apartN: 0 };
  constructor(s: Session, seed: number) {
    this.s = s;
    this.out = { crew: s.game.s.players.length, seed, seconds: 0, finished: false, act: '', retries: 0, downs: 0, acts: [], groups: {}, order: [], doing: {}, longest: { what: 'waiting', at: 0, seconds: 0, act: '' }, places: {}, weapons: {}, losses: [], blows: [], fight: 0, near: 0, sides: 0, most: 0, apart: 0, track: [] };
  }

  after(s: Snapshot, events: readonly SimEvent[], frames: readonly InputFrame[]) {
    // At the very end no act runs any more. What happens then belongs to the last one.
    const t = this.s.tick, { out } = this, act = actOf(s) || this.act.id, v = s.soldiers;
    if (act !== this.act.id) { this.leave(t); this.act = { id: act, from: t }; out.track.push({ act, way: [] }); }
    if (isRestore(events)) { out.retries++; this.post = []; this.cause = []; this.held = []; this.slot = []; }

    // ---- Who is drawing back his arm ----
    for (const id of raising(this.s.game)) { const a = this.arms.get(id); if (a && t - a.last <= 1) a.last = t; else this.arms.set(id, { from: t, last: t }); }
    if (t % 300 === 0) { for (const [id, a] of this.arms) if (t - a.last > 300) this.arms.delete(id); this.warned = this.warned.filter((w) => t - w.at < 300); }

    for (const e of events) {
      if (e.type === 'mission') this.group(e.phase);
      else if (e.type === 'playerDowned') out.downs++;
      else if (e.type === 'collapseWarning') this.walls.push({ from: [...e.position], at: t });
      else if (e.type === 'rangedWarning') { this.warned.push({ from: [...e.position], unit: e.unit, player: e.player, at: t }); this.because(s, e.player, 'a warning', t); }
      else if (e.type === 'playerHurt') { this.blow(s, e, events, t, act); this.because(s, e.player, 'a wound', t); }
      else if (e.type === 'explosion') s.players.forEach((p) => { if (flat(p.position, e.position) < e.radius + 6) this.because(s, p.id, 'a blast', t); });
      else if (e.type === 'shot') { const i = s.players.findIndex((p) => p.id === e.shooter); if (i >= 0) (this.busy[i] ??= { shot: -99, blow: -99 }).shot = t; }
      else if (e.type === 'kick') { const i = s.players.findIndex((p) => p.id === e.player); if (i >= 0) (this.busy[i] ??= { shot: -99, blow: -99 }).blow = t; }
    }

    s.players.forEach((p, i) => {
      // ---- What takes control away ----
      const by = p.health > 0 ? helplessBy(this.s.game, i) : null, held = this.held[i];
      if (by && !held) {
        const loss: Loss = { at: t / 30, player: i, what: by, act, gap: this.freed[i] === undefined ? null : (t - this.freed[i]) / 30, struck: false, seconds: 0 };
        out.losses.push(loss); this.held[i] = { what: by, from: t, loss };
      } else if (!by && held) { held.loss.seconds = (t - held.from) / 30; this.freed[i] = t; this.held[i] = null; }

      // ---- What he does ----
      const f = frames[i], busy = (this.busy[i] ??= { shot: -99, blow: -99 }), pace = Math.hypot(p.velocity[0], p.velocity[2]);
      if (f && f.buttons & B.melee) busy.blow = t;
      let close = false;
      if (t % 5 === 0) for (let j = 0; j < v.count && !close; j++) close = v.anim[j] !== DEATH && !v.pose?.[j] && v.anim[j] !== FLEE && (v.x[j] - p.position[0]) ** 2 + (v.z[j] - p.position[2]) ** 2 < 1600;
      const what: Doing = p.health <= 0 ? 'down' : by ? 'helpless' : p.stunt && p.stunt.kind !== 'skid' ? 'climbing' : t - busy.shot < 60 ? 'shooting' : t - busy.blow < 45 ? 'striking' : p.vehicle !== null ? 'driving'
        : p.carrying || p.dragging !== undefined ? 'carrying' : p.use === 'work' && f && f.buttons & B.use ? 'working' : pace > 0.8 ? 'moving' : close || p.stance === 'crouch' ? 'hiding' : 'waiting';
      const votes = (this.votes[i] ??= new Map());
      votes.set(what, (votes.get(what) ?? 0) + 1);
      if (t % 30 === 0) { const [most] = [...votes].sort((a, b) => b[1] - a[1])[0]; votes.clear(); this.second(i, most, t, act); }

      // ---- What the enemy made him do ----
      const cause = this.cause[i], fresh = cause && t - cause.at < 120 ? cause : null, was = this.slot[i];
      if (was && was.weapon !== p.weapon && !p.unarmed && p.health > 0) { const why = was.ammo === 0 ? 'an empty magazine' : fresh?.what; if (why) out.weapons[why] = (out.weapons[why] ?? 0) + 1; }
      this.slot[i] = { weapon: p.weapon, ammo: p.ammo };
      const post = this.post[i];
      if (!post || p.vehicle !== null || p.health <= 0) this.post[i] = { at: [...p.position], since: t };
      else if (flat(post.at, p.position) > 5) {
        // Four seconds in one place make it a place. Whoever only walks past has not left anything.
        const stayed = cause ? cause.at - post.since : 0;
        if (fresh && stayed > 120) { out.places[fresh.what] = (out.places[fresh.what] ?? 0) + 1; delete this.cause[i]; }
        this.post[i] = { at: [...p.position], since: t };
      } else if (flat(post.at, p.position) > 3 && !fresh) this.post[i] = { at: [...p.position], since: t };
    });

    // ---- The picture as a whole ----
    if (t % 30 === 0) {
      const { counts } = this;
      let met = false;
      for (const p of s.players) {
        if (p.health <= 0) continue;
        const sides = new Map<number, number>();
        let near = 0;
        for (let j = 0; j < v.count; j++) {
          if (v.anim[j] === DEATH || v.pose?.[j] || v.anim[j] === FLEE || v.engine?.[j]) continue;
          const x = v.x[j] - p.position[0], z = v.z[j] - p.position[2], d = Math.hypot(x, z);
          if (d < 4) this.because(s, p.id, 'men at arm\'s length', t);
          if (d > 40) continue;
          near++;
          const side = Math.round((Math.atan2(x, z) * 4) / Math.PI) & 7;
          sides.set(side, (sides.get(side) ?? 0) + 1);
        }
        if (near) { met = true; counts.fight++; counts.near += near; counts.sides += [...sides.values()].filter((n) => n >= 2 || near < 4).length; }
        this.out.most = Math.max(this.out.most, near);
        const others = s.players.filter((q) => q !== p && q.health > 0);
        if (others.length) { counts.apart += Math.min(...others.map((q) => flat(q.position, p.position))); counts.apartN++; }
      }
      if (met) out.fight++;
    }
    if (t % 15 === 0) out.track.at(-1)!.way.push([+s.players[0].position[0].toFixed(1), +s.players[0].position[2].toFixed(1)]);
    if (isComplete(events)) out.finished = true;
  }
  end(): Game {
    const t = this.s.tick, { out, counts } = this;
    this.leave(t);
    this.now.forEach((n, i) => this.stretch(i, t));
    for (const h of this.held) if (h) h.loss.seconds = (t - h.from) / 30;
    out.seconds = t / 30; out.act = this.act.id;
    out.near = counts.near / Math.max(1, counts.fight); out.sides = counts.sides / Math.max(1, counts.fight); out.apart = counts.apart / Math.max(1, counts.apartN);
    return out;
  }

  private leave(t: number) { if (this.act.id && t > this.act.from) this.out.acts.push({ id: this.act.id, seconds: (t - this.act.from) / 30 }); }
  private group(phase: string) {
    if (!/^(special|encounter|band)\//.test(phase)) return;
    this.out.groups[phase] = (this.out.groups[phase] ?? 0) + 1;
    const name = phase.split('/').slice(0, 2).join('/');
    // A group that goes through its plan is one group.
    if (!phase.startsWith('band/') || phase.endsWith('/form')) this.out.order.push(name);
  }
  private because(s: Snapshot, player: number, what: string, t: number) { const i = s.players.findIndex((p) => p.id === player); if (i >= 0 && !(this.cause[i] && t - this.cause[i].at < 30 && what === 'men at arm\'s length')) this.cause[i] = { what, at: t }; }

  /** Three seconds of something else do not end a stretch. */
  private second(i: number, what: Doing, t: number, act: string) {
    this.out.doing[what] = (this.out.doing[what] ?? 0) + 1;
    const n = this.now[i];
    if (!n) this.now[i] = { what, from: t - 30, last: t };
    else if (n.what === what) n.last = t;
    else if (t - n.last > 90) { this.stretch(i, n.last, act); this.now[i] = { what, from: n.last, last: t }; }
  }
  private stretch(i: number, to: number, act = this.act.id) { const n = this.now[i], seconds = (to - n.from) / 30; if (seconds > this.out.longest.seconds) this.out.longest = { what: n.what, at: n.from / 30, seconds, act }; }

  /** Did he have a chance to know? A raised arm for a third of a second, or a warning that names him. */
  private blow(s: Snapshot, e: Extract<SimEvent, { type: 'playerHurt' }>, events: readonly SimEvent[], t: number, act: string) {
    const i = s.players.findIndex((p) => p.id === e.player), p = s.players[i], v = s.soldiers;
    if (!p) return;
    const held = this.held[i];
    const x = e.from[0] - p.position[0], z = e.from[2] - p.position[2], d = Math.hypot(x, z);
    let j = -1, best = 2.5;
    // A blow starts at the striker's shoulder. What comes from above or below him is not his.
    for (let k = 0; k < v.count; k++) if (Math.abs(v.y[k] + 1.42 - e.from[1]) < 0.6) { const far = Math.hypot(v.x[k] - e.from[0], v.z[k] - e.from[2]); if (far < best) { best = far; j = k; } }
    // An arrow comes from where it was shot, and who shot it may have gone on. A fire comes from the fire.
    const shot = this.warned.filter((w) => t - w.at < 200 && t - w.at >= 10 && flat(w.from, e.from) < 2.5), mine = shot.find((w) => w.player === p.id), fire = s.fires?.some((o) => flat(o.position, e.from) < 0.5);
    const id = j < 0 ? -1 : v.id[j], arm = this.arms.get(id), blast = events.some((o) => o.type === 'explosion' && flat(o.position, p.position) < o.radius + 3);
    const raised = !!arm && t - arm.last <= 3 && arm.last - arm.from + 1 >= 10;
    // Without a man at the place it came from it was a fall, a fire, a stone. Those have no arm to raise.
    // A wall that comes down has its own warning: it creaks.
    const wall = !mine && !raised && (j < 0 || e.amount >= 60) ? this.walls.find((w) => t - w.at < 400 && flat(w.from, e.from) < 12) : undefined;
    if (wall) { this.out.blows.push({ at: t / 30, player: i, act, by: 'a falling wall', told: t - wall.at >= 10 ? 'told' : 'untold', behind: false, amount: e.amount }); return; }
    const told = fire ? 'unclear' : mine || raised || (held && held.what.endsWith(`#${id}`)) ? 'told' : j < 0 || blast || shot.length ? 'unclear' : 'untold';
    const by = fire ? 'a fire' : blast ? 'a blast' : mine ? mine.unit : shot.length ? `${shot[0].unit}, meant for a friend` : j < 0 ? (d < 1 ? 'a fall or fire' : 'something thrown') : UNITS[v.unit[j]];
    this.out.blows.push({ at: t / 30, player: i, act, by, told, behind: d > 0.5 && Math.abs(wrap(Math.atan2(-x, -z) - p.yaw)) > 1.75, amount: e.amount });
    // The man who holds him may hurt him. Anybody else may not.
    if (held && t > held.from && j >= 0 && !held.what.endsWith(`#${id}`)) held.loss.struck = true;
  }
}

/** Ways through one act that are really different: less than half of the ground in common. */
export function routes(ways: [number, number][][]): number {
  const cells = ways.filter((w) => w.length > 8).map((w) => new Set(w.map(([x, z]) => `${Math.floor(x / 10)},${Math.floor(z / 10)}`))), kinds: Set<string>[] = [];
  const beside = (c: string, set: Set<string>) => { const [x, z] = c.split(',').map(Number); for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (set.has(`${x + i},${z + k}`)) return true; return false; };
  // Most of the shorter one within a few metres of the other: the same way.
  for (const a of cells) if (!kinds.some((b) => { const [small, large] = a.size < b.size ? [a, b] : [b, a]; return [...small].filter((c) => beside(c, large)).length / small.size > 0.5; })) kinds.push(a);
  return kinds.length;
}

export interface Turn { mission: string; seed: number; crew: number; minutes: number; act?: string; }
/** One game by people, with nothing made easier. With `stage` the picture is watched as well: that costs time. */
export function play(turn: Turn, level: () => SimOptions & { mission: Mission }, enough = 240, stage?: { score: Score | null; scenes: Record<string, number> }): Game {
  const who = CHARACTERS.slice(0, turn.crew).map((character, id) => ({ id, character, name: '' })), recipe: Recipe = { mission: turn.mission, seed: turn.seed, players: who, ...(turn.act && { act: turn.act }) };
  const session = new Session(recipe, level()), g = session.game.s, people = who.map((_, i) => person(session.game, turn.seed + i * 31, i)), watch = new Watch(session, turn.seed), view = stage && new View(session.game, turn.seed, stage.score, stage.scenes), cpu = process.cpuUsage();
  let s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [];
  while (session.tick < turn.minutes * 1800 && !watch.out.finished) {
    if (session.tick % 300 === 0) { const c = process.cpuUsage(cpu); if ((c.user + c.system) / 1e6 > enough) break; }
    const to = led(session.game, s), frames = people.map((p) => p.play(to));
    ({ snapshot: s, events } = session.step(frames, ...people.map((p) => p.look)));
    for (const e of events) if (e.type === 'brought') people[s.players.findIndex((p) => p.id === e.player)]?.brought(e.yaw);
    watch.after(s, events, frames);
    view?.after(session.tick, s, events, frames[0], people[0].look);
  }
  return { ...watch.end(), ...(view && { view: view.end() }) };
}

export interface Fact { what: string; alone: string; together: string; /** What GAMEPLAY.md asks for, where it names a number. */ wanted: string; good: boolean | null }
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const total = (list: Game[], f: (g: Game) => number) => list.reduce((n, g) => n + f(g), 0), add = (list: Record<string, number>[]) => { const all: Record<string, number> = {}; for (const o of list) for (const [k, n] of Object.entries(o)) all[k] = (all[k] ?? 0) + n; return all; };
const top = (o: Record<string, number>, n = 6) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v}`).join(', ') || 'none';
/** The table for a critic: alone next to together. */
export function facts(games: Game[]): Fact[] {
  const solo = games.filter((g) => g.crew === 1), crews = games.filter((g) => g.crew > 1), rows: Fact[] = [];
  const row = (what: string, f: (list: Game[]) => string, wanted = '', good: boolean | null = null) => rows.push({ what, alone: solo.length ? f(solo) : 'not played', together: crews.length ? f(crews) : 'not played', wanted, good });
  const minutes = (list: Game[]) => total(list, (g) => g.seconds) / 60, people = (list: Game[]) => total(list, (g) => (g.seconds / 60) * g.crew), per = (n: number, m: number) => (m ? ((n / m) * 10).toFixed(1) : '0');
  const losses = games.flatMap((g) => g.losses), blows = games.flatMap((g) => g.blows), untold = blows.filter((b) => b.told === 'untold');
  row('Games', (l) => `${l.length}, ${minutes(l).toFixed(0)} min, ${l.filter((g) => g.finished).length} to the end${l.some((g) => g.crew > 1) ? ` (${l.map((g) => g.crew).join(', ')} players)` : ''}`);
  row('Named groups in 10 min', (l) => `${per(total(l, (g) => g.order.length), minutes(l))}: ${top(add(l.map((g) => { const o: Record<string, number> = {}; for (const n of g.order) o[n] = (o[n] ?? 0) + 1; return o; })))}`);
  row('Different groups in one game', (l) => (total(l, (g) => new Set(g.order).size) / l.length).toFixed(1));
  const twice = (l: Game[]) => total(l, (g) => g.order.filter((n, i) => g.order.slice(Math.max(0, i - 2), i).includes(n)).length);
  row('The same group again within two', (l) => String(twice(l)), '0', games.some((g) => g.order.length > 2) ? twice(games) === 0 : null);
  row('Steps of their plans', (l) => top(Object.fromEntries(Object.entries(add(l.map((g) => g.groups))).filter(([k]) => k.startsWith('band/')).map(([k, n]) => [k.slice(5), n])), 10));
  row('Time spent', (l) => { const all = add(l.map((g) => g.doing as Record<string, number>)), sum = Object.values(all).reduce((a, b) => a + b, 0); return Object.entries(all).sort((a, b) => b[1] - a[1]).filter(([, n]) => n / sum >= 0.02).map(([k, n]) => `${k} ${Math.round((n / sum) * 100)}%`).join(', '); });
  row('Longest at one thing', (l) => { const g = l.reduce((a, b) => (b.longest.seconds > a.longest.seconds ? b : a)), x = g.longest; return `${x.what} for ${x.seconds.toFixed(0)} s, in "${x.act}" from ${clock(x.at)} (seed ${g.seed})`; });
  row('Driven from a place in 10 min', (l) => `${per(total(l, (g) => Object.values(g.places).reduce((a, b) => a + b, 0)), people(l))}: ${top(add(l.map((g) => g.places)))}`);
  row('Took another weapon in 10 min', (l) => `${per(total(l, (g) => Object.values(g.weapons).reduce((a, b) => a + b, 0)), people(l))}: ${top(add(l.map((g) => g.weapons)))}`);
  row('Control taken', (l) => top(add(l.flatMap((g) => g.losses).map((x) => ({ [x.what.split('#')[0]]: 1 })))));
  const gaps = (l: Game[]) => l.flatMap((g) => g.losses).flatMap((x) => (x.gap === null ? [] : [x.gap]));
  row('Shortest time between two losses', (l) => { const g = gaps(l); return g.length ? `${Math.min(...g).toFixed(1)} s, ${g.filter((x) => x < 20).length} of ${g.length} under 20 s` : 'never twice'; }, '20 s', losses.length ? gaps(games).every((x) => x >= 20) : null);
  row('Struck by others while helpless', (l) => `${l.flatMap((g) => g.losses).filter((x) => x.struck).length} of ${l.flatMap((g) => g.losses).length}`, '0', losses.length ? !losses.some((x) => x.struck) : null);
  row('Wounds without a tell', (l) => { const b = l.flatMap((g) => g.blows), u = b.filter((x) => x.told === 'untold'); return `${u.length} of ${b.length}${u.length ? `: ${top(add(u.map((x) => ({ [x.by]: 1 }))), 4)}` : ''}${b.some((x) => x.told === 'unclear') ? `, ${b.filter((x) => x.told === 'unclear').length} not known` : ''}`; }, '0', blows.length ? !untold.length : null);
  row('Wounds from behind', (l) => { const b = l.flatMap((g) => g.blows); return b.length ? `${Math.round((b.filter((x) => x.behind).length / b.length) * 100)}%` : 'no wounds'; });
  row('Enemies within 40 m, in a fight', (l) => `${(total(l, (g) => g.near * g.fight) / Math.max(1, total(l, (g) => g.fight))).toFixed(1)} on average, ${Math.max(...l.map((g) => g.most))} at most`);
  row('From how many sides at once', (l) => (total(l, (g) => g.sides * g.fight) / Math.max(1, total(l, (g) => g.fight))).toFixed(1));
  row('Knocked out, for each player in 10 min', (l) => per(total(l, (g) => g.downs), people(l)));
  row('Back to a checkpoint', (l) => String(total(l, (g) => g.retries)));
  const seen = (l: Game[]) => l.flatMap((g) => (g.view ? [{ ...g.view, mission: '', lost: null }] : []));
  if (seen(games).length) for (const [what, key] of [['Somebody fills the picture', 'close'], ['Somebody hides the player', 'between'], ['Standing about, over 12 s', 'about']] as const) {
    const sum = (l: Game[]) => lines(seen(l)).reduce((n, x) => n + x[key], 0);
    row(what, (l) => { const s = sum(l), all = lines(seen(l)).filter((x) => x[key] >= 0.05).sort((a, b) => b[key] - a[key]); return s < 0.05 ? 'never' : `${s.toFixed(key === 'about' ? 0 : 1)} s in ${minutes(l).toFixed(0)} min: ${all.slice(0, 3).map((x) => `${x.act} ${x[key].toFixed(key === 'about' ? 0 : 1)}`).join(', ')}`; }, 'never', sum(games) < 0.05);
  }
  if (crews.length) row('Metres to the next friend', (l) => (l[0].crew > 1 ? (total(l, (g) => g.apart) / l.length).toFixed(0) : '-'));
  return rows;
}
/** How many really different ways the players took, act by act. `more`: tracks of the disobedient players of the lab. */
export function ways(games: Game[], more: { act: string; way: [number, number][] }[] = []): { act: string; players: number; routes: number }[] {
  const all = new Map<string, [number, number][][]>();
  for (const { act, way } of [...games.flatMap((g) => g.track), ...more]) if (act && way.length > 8) { const list = all.get(act); if (list) list.push(way); else all.set(act, [way]); }
  return [...all].map(([act, list]) => ({ act, players: list.length, routes: routes(list) }));
}
/** What a critic can look up: where control was lost, and the wounds nobody announced. */
export function places(games: Game[]): string[] {
  const name = (g: Game) => `${g.crew === 1 ? 'alone' : `${g.crew} players`}, seed ${g.seed}`;
  return [
    // The picture first: it is seen by everybody, a blow only by whoever counts.
    ...lines(games.flatMap((g) => (g.view ? [{ ...g.view, mission: '', lost: null }] : []))).flatMap((l) => Object.entries(l.worst).filter(([, v]) => v).map(([k, v]) => `"${l.act}", ${k === 'close' ? 'fills the picture' : k === 'between' ? 'hides the player' : 'standing about'}: ${v}`)).slice(0, 12),
    ...games.flatMap((g) => g.losses.filter((x) => (x.gap ?? 99) < 20 || x.struck).map((x) => `${name(g)}, ${clock(x.at)} in "${x.act}": ${x.what.split('#')[0]} for ${x.seconds.toFixed(1)} s${x.gap !== null && x.gap < 20 ? `, only ${x.gap.toFixed(1)} s after the last` : ''}${x.struck ? ', struck by somebody else meanwhile' : ''}`)),
    ...games.flatMap((g) => g.blows.filter((b) => b.told === 'untold').slice(0, 4).map((b) => `${name(g)}, ${clock(b.at)} in "${b.act}": ${b.by} took ${b.amount} without a tell${b.behind ? ', from behind' : ''}`)),
  ].slice(0, 24);
}
export const HONEST = 'Machines played these games. The numbers show what happens, how varied it is and whether it is fair. They cannot show that it is fun.';

/** All games of a mission, three at a time. */
export async function measure(mission: string, { seeds = 3, crews = [2, 2, 4], minutes = 12, act = '' } = {}): Promise<Game[]> {
  const turns: Turn[] = [...Array.from({ length: seeds }, (_, i) => ({ mission, seed: i + 1, crew: 1, minutes })), ...crews.filter((n) => n > 1).map((crew, i) => ({ mission, seed: i + 1, crew, minutes }))].map((t) => ({ ...t, ...(act && { act }) })), games: Game[] = [];
  await pool<Turn, Game>(fileURLToPath(import.meta.url), turns, simBuild(), (_, g) => games.push(g), true);
  return games;
}
export async function numbers(args: string[]): Promise<number> {
  const option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, name = args[0] ?? '', mission = CAMPAIGN.find((id) => id === name || id.startsWith(`${name.padStart(2, '0')}-`));
  if (!mission) { console.error(`Which mission? npm run lab -- numbers 01\n${CAMPAIGN.join('\n')}`); return 2; }
  const games = await measure(mission, { seeds: Number(option('seeds', '3')), crews: option('crews', '2,2,4').split(',').map(Number), minutes: Number(option('minutes', '12')), act: option('act') }), rows = facts(games), wide = Math.max(...rows.map((r) => r.what.length)) + 2;
  console.log(`\n${mission}\n\n${rows.map((r) => `${r.good === null ? '     ' : r.good ? ' good' : ' BAD '}  ${r.what.padEnd(wide)}${r.alone}${r.together !== 'not played' ? `\n${' '.repeat(7)}${'  together'.padEnd(wide)}${r.together}` : ''}`).join('\n')}`);
  console.log(`\nDifferent ways through each act: ${ways(games).map((w) => `${w.act} ${w.routes} of ${w.players}`).join(', ')}`);
  const list = places(games);
  if (list.length) console.log(`\nLook at:\n${list.map((l) => `  ${l}`).join('\n')}`);
  console.log(`\n${HONEST}`);
  if (option('out')) writeFileSync(option('out'), JSON.stringify(games));
  return rows.some((r) => r.good === false) ? 1 : 0;
}

let level: ReturnType<typeof levelFor> | undefined;
worker<Turn, Game>(import.meta.url, async (t) => play(t, await (level ??= levelFor(t.mission)), 240, { score: await loadScore(t.mission), scenes: await scenes() }));
