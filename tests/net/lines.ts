// What four friends at home see of a mission, act by act, over a line that is not perfect, and what it costs whoever hosts.
//
//   node --experimental-strip-types --no-warnings tests/net/lines.ts 09-top-down --line home --seed 1
//   ... --acts a,b   only these   --only big   only the acts with a big moment   --seconds 45   in each act   --lanes 4   acts at once   --out name: adds to $OUT_DIR/name.jsonl   --say 0.3: every correction beyond that   --even: sixty even pictures a second
//   ... sum <files.jsonl> [--acts]: the table, by mission or by act
// The room, the packets, the transport, the prediction and the playout are the game's own (friends.ts). The players are the lab's.
import { execFile } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { eventWorth } from '../../server/interest.ts';
import { acts, bigStep, place, waitsFor } from '../../src/lab/adapter.ts';
import { boarded, clings, drawnAt, drives } from '../../src/client/characters/players/aboard.ts';
import type { LocalPlayer } from '../../src/client/core/context.ts';
import { toLocal, toWorld, type Course } from '../../src/shared/course.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import type { PlayerState, SimEvent, SoldierView, Vec3 } from '../../src/shared/types.ts';
import { WEAPON_STATS } from '../../src/shared/weapons.ts';
import { sawAt } from '../../src/sim/combat.ts';
import type { World } from '../../src/sim/world.ts';
import { Evening, type Friend, type Truth } from './friends.ts';

/** `ping`: both ways without the jitter. `stops`: seconds after which the line of one after the other is dead for three. */
export const WIRES: Record<string, { ping: number; jitter: number; loss: number; stops?: number }> = {
  near: { ping: 30, jitter: 0, loss: 0 }, home: { ping: 80, jitter: 15, loss: 0.005 }, bad: { ping: 150, jitter: 40, loss: 0.02 }, stop: { ping: 80, jitter: 15, loss: 0.005, stops: 25 },
};
/** As core/game.ts draws. OLD_CLOCK=1: as it did before 26 December, with the snapshots' share of a step for his own. */
const ownPhase = !process.env.OLD_CLOCK;
const DEATH = ANIMS.indexOf('death'), DOG = UNITS.indexOf('dog'), LATE = 300;
/** Corrections that belong to being fetched, seated or raised. */
const SCRIPT = new Set(['put somewhere', 'getting in or out', 'dead']);
const COUNTED = new Set<SimEvent['type']>(['mission', 'playerHurt', 'soldierDeath', 'soldierHit', 'explosion', 'projectile', 'panelBreak', 'collapse', 'walls', 'heave', 'line', 'brought', 'moved', 'playerDowned', 'playerRevived', 'stunt', 'hook', 'unhook', 'pickup', 'crash', 'kick', 'felled']);
const keyOf = (e: SimEvent) => { const x = e as Record<string, unknown>; return [x.type, x.id, x.phase, x.building, x.panel, (x.panels as number[] | undefined)?.length, x.player, x.speaker, x.piece, x.what, x.kind, x.how, x.soldier, x.vehicle].filter((v) => v !== undefined).join(' '); };

/** How pictures come on four different machines: the best shows sixty, the last about thirty, and all of them trip now and then. */
export function uneven(seed: number) {
  let state = seed * 6007 + 5;
  const rnd = () => (state = (state * 16807) % 2147483647) / 2147483647, base = [16.67, 16.67, 22, 33.3];
  return (n: number) => { const r = rnd(), next = r < 0.002 ? 150 + rnd() * 150 : r < 0.015 ? 45 + rnd() * 60 : base[n % 4] * (r < 0.12 ? 2 : 1) + (rnd() - 0.5) * 5; return { next, busy: next * (0.5 + rnd() * 0.35) }; };
}

/** What a bullet along this line would strike first, by the rule of src/sim/combat.ts. -1: nobody. `at(i)` says where soldier i is for the one who asks. */
function strikes(world: World, v: SoldierView, o: Vec3, d: Vec3, range: number, at: (i: number) => ArrayLike<number> | null, lives = (i: number) => v.anim[i] !== DEATH): number {
  const earth = world.terrainRay(o, d, range), piece = world.course ? world.course.ray(...o, ...d, Math.min(earth, range)) : -1, ground = piece < 0 ? earth : world.course!.distance;
  world.ray(o[0], o[1], o[2], ...d, range, -1);
  let near = Math.min(ground, world.distance, range), who = -1;
  const flat = Math.max(0.001, d[0] ** 2 + d[2] ** 2);
  for (let i = 0; i < v.count; i++) {
    if (!lives(i) || v.engine?.[i]) continue;
    const p = at(i);
    if (!p) continue;
    const x = p[0] - o[0], z = p[2] - o[2], t = (x * d[0] + z * d[2]) / flat, r = Math.abs(x * d[2] - z * d[0]) / Math.sqrt(flat), h = o[1] + t * d[1] - p[1];
    if (t < 0 || t >= near || r > 0.41 || h < 0 || h > (v.unit[i] === DOG ? 0.83 : 1.88) || (v.unit[i] !== DOG && (h > 1.52 ? r > 0.19 : h < 0.78 && r > 0.26))) continue;
    near = t; who = v.id[i];
  }
  return who;
}

export interface Row {
  act: string; big: boolean; player: number; minutes: number;
  /** Separate corrections of his own body: how far each went, what he was doing, and whether the game itself had put him there. */
  own: { t: number; m: number; why: string; first?: string; /** The game itself had put him there in one step, as it does with somebody who plays alone: a hold, a rope. */ set?: true }[];
  scripted: number;
  /** A friend who moved further in a tenth of a second than his speed allows. */
  jumps: { t: number; m: number; who: number; fetched: boolean; doing: string; /** What the room had done: put him there in one step, or made n of his steps at once. */ cause: string }[];
  /** Pictures with a friend on a moving piece, how many of them are more than 10 cm or 30 cm off his place on it, the worst, and how many shake. */
  rides: { seen: number; off: number; far: number; worst: number; shake: number; piece: string };
  men: { seen: number; off: number; far: number; worst: number; piece: string };
  /** Pictures in which something moves, and in how many its clock goes back or leaps by more than the time that has passed. */
  clock: { moving: number; back: number; worst: number };
  lost: Record<string, number>; twice: Record<string, number>; late: Record<string, number>; heard: number; delays: number[];
  shots: number; hits: number; missed: number; /** He was dead already, by somebody else's round that this picture did not know of yet. */ dead: number; gained: number; unfired: number;
  down: number; up: number; topDown: number;
}

const newRow = (act: string, big: boolean, player: number): Row => ({
  act, big, player, minutes: 0, own: [], scripted: 0, jumps: [], rides: { seen: 0, off: 0, far: 0, worst: 0, shake: 0, piece: '' }, men: { seen: 0, off: 0, far: 0, worst: 0, piece: '' }, clock: { moving: 0, back: 0, worst: 0 },
  lost: {}, twice: {}, late: {}, heard: 0, delays: [], shots: 0, hits: 0, missed: 0, dead: 0, gained: 0, unfired: 0, down: 0, up: 0, topDown: 0,
});
type Spot = { piece: number; l: Vec3 };
const add = (o: Record<string, number>, k: string, n = 1) => { o[k] = (o[k] ?? 0) + n; };

/** Watches one evening from the outside. */
export class Watch {
  readonly rows: Row[] = [];
  readonly notes: string[] = [];
  private act = '';
  private big = false;
  private now: Row[] = [];
  private readonly e: Evening;
  /** When each tick of the room was, and where on a moving piece everybody stood in it. */
  private readonly at = new Map<number, number>();
  private readonly spots = new Map<number, { players: Map<number, Spot>; men: Map<number, Spot> }>();
  /** By friend and key: what happened and has not been heard. */
  private readonly due = new Map<number, Map<string, { tick: number; row: Row }[]>>();
  private readonly wants = new Map<number, { seq: number; o: Vec3; d: Vec3; range: number; mine: number; row: Row }[]>();
  private readonly out = new Float32Array(4);
  /** Steps of the room in which somebody went further than on his own feet. */
  private readonly leaps: { who: number; t: number; m: number }[] = [];
  /** Steps of the room that made several of somebody's own at once, because his line had been stuck, and how many it waited before. */
  private readonly bursts: { who: number; t: number; n: number }[] = [];
  private was = new Map<number, Vec3>();
  constructor(e: Evening) {
    this.e = e;
    e.after = (truth, events) => this.tick(truth, events);
  }
  /** From here on everything belongs to this act. */
  begin(act: string, big: boolean) {
    this.act = act; this.big = big;
    this.now = this.e.friends.map((_, n) => { const r = newRow(act, big, n); this.rows.push(r); return r; });
    for (const f of this.e.friends) { f.pulls.length = 0; this.bytes(f, null); }
  }
  end(seconds: number) {
    for (const f of this.e.friends) {
      const row = this.now[f.n];
      row.minutes = seconds / 60;
      this.bytes(f, row, seconds);
      let last = -1e9, one: Row['own'][number] | null = null;
      for (const p of f.pulls) {
        if (SCRIPT.has(p.why)) { if (p.metres > 0.3) row.scripted++; continue; }
        if (p.metres < 0.1) continue;
        const set = this.leaps.reduce((n, x) => n + (x.who === f.net.playerId && x.t <= p.t && p.t - x.t < 700 ? x.m : 0), 0) > p.metres * 0.5;
        // Answers come thirty times a second, and one cause can last over several of them.
        if (p.t - last < 400 && one) { if (p.metres > one.m) Object.assign(one, { m: p.metres, why: p.why, first: p.first, set: set || undefined }); } else row.own.push((one = { t: Math.round(p.t), m: p.metres, why: p.why, first: p.first, ...(set && { set: true as const }) }));
        last = p.t;
      }
      for (const o of row.own) { o.m = Math.round(o.m * 100) / 100; if (o.m < 0.3) delete o.first; else o.first = o.first?.slice(0, 260); }
      row.delays = [0.5, 0.99, 1].map((q) => { const d = row.delays.sort((a, b) => a - b); return Math.round(d[Math.min(d.length - 1, Math.floor(d.length * q))] ?? 0); });
    }
  }
  private readonly counted = new Map<number, { down: number; up: number; seconds: number }>();
  private bytes(f: Friend, row: Row | null, seconds = 1) {
    const wire = (f.net as unknown as { socket: { up: number } | null }).socket, s = f.net.stats, now = { down: s.bytesDown + s.packets * 44, up: wire?.up ?? 0, seconds: f.bytes.length }, was = this.counted.get(f.n);
    if (row && was) {
      row.down = Math.round((now.down - was.down) / seconds); row.up = Math.round(Math.max(0, now.up - was.up) / seconds);
      for (let i = was.seconds; i + 5 <= f.bytes.length; i++) row.topDown = Math.max(row.topDown, Math.round(f.bytes.slice(i, i + 5).reduce((a, b) => a + b, 0) / 5));
    }
    this.counted.set(f.n, now);
  }

  attach(f: Friend) {
    f.heardAll = (events) => this.hear(f, events);
    f.drawn = (at, blend, alpha) => this.picture(f, at, blend, alpha);
    f.fired = (seq, shot) => this.shot(f, seq, shot);
    f.wins = true;
    this.due.set(f.n, new Map()); this.wants.set(f.n, []);
  }

  // ---- The room ----
  private tick(truth: Truth, events: readonly SimEvent[]) {
    const { e } = this, { game } = e, { course } = game.world, t = truth.tick;
    this.at.set(t, e.time.now); this.at.delete(t - 600);
    const players = new Map<number, Spot>(), men = new Map<number, Spot>();
    if (course?.def.pieces?.length) {
      const moving: { i: number; b: [number, number, number, number] }[] = [];
      for (let i = 0; i < course.def.pieces.length; i++) if (!course.state.gone.includes(i) && course.moving(i, game.s.time)) moving.push({ i, b: course.bounds(i, game.s.time) });
      const over = (x: number, z: number) => moving.some(({ b }) => x > b[0] && z > b[1] && x < b[2] && z < b[3]);
      if (moving.length) {
        for (const p of game.s.players) if (p.vehicle === null && over(p.position[0], p.position[2])) { const at = p.clock ?? game.s.time, k = course.under(p.position, at); if (k >= 0 && course.moving(k, at)) players.set(p.id, { piece: k, l: toLocal(course.pose(k, at), p.position) }); }
        const v = game.s.army.view;
        for (let i = 0; i < v.count; i++) if (v.anim[i] !== DEATH && over(v.x[i], v.z[i])) { const p: Vec3 = [v.x[i], v.y[i], v.z[i]], k = course.under(p, game.s.time); if (k >= 0 && course.moving(k, game.s.time)) men.set(v.id[i], { piece: k, l: toLocal(course.pose(k, game.s.time), p) }); }
      }
    }
    this.spots.set(t, { players, men }); this.spots.delete(t - 150);
    for (const p of game.s.players) {
      const was = this.was.get(p.id), on = players.get(p.id), own = Math.hypot(...p.velocity) / 30 * Math.max(1, e['moves'].get(p.id)?.length ?? 1);
      if (was) { const m = Math.hypot(...p.position.map((v, i) => v - was[i])) - own - (on ? this.carried(course!, on.piece, p.clock ?? game.s.time, 34, p.position) : 0); if (m > 0.05) this.leaps.push({ who: p.id, t: e.time.now, m }); }
      this.was.set(p.id, [...p.position]);
      const n = e['moves'].get(p.id)?.length ?? 1; if (n > 1) this.bursts.push({ who: p.id, t: e.time.now, n });
    }
    for (const f of e.friends) {
      const me = truth.players.find((p) => p.id === f.net?.playerId);
      if (!me || !f.heardAll || !this.now[f.n] || f.busy) continue;
      const due = this.due.get(f.n)!;
      for (const x of events) if (COUNTED.has(x.type) && eventWorth(x, me.position) === 2) { const key = keyOf(x), list = due.get(key); if (list) list.push({ tick: t, row: this.now[f.n] }); else due.set(key, [{ tick: t, row: this.now[f.n] }]); }
      this.answer(f, me);
      if (t % 30 === 0) for (const [key, list] of due) { for (let i = list.length - 1; i >= 0; i--) if (t - list[i].tick > 150) { add(list[i].row.lost, key); list.splice(i, 1); } if (!list.length) due.delete(key); }
    }
    this.dead.clear();
    const { view, hp } = game.s.army;
    for (let i = 0; i < view.count; i++) if (!(hp[i] > 0)) this.dead.add(view.id[i]);
  }
  /** A checkpoint or a new line: what was on its way belongs to a time that never was. */
  forget(f: Friend) { this.due.get(f.n)?.clear(); this.wants.get(f.n)!.length = 0; this.tracks.delete(f.n); }

  // ---- What he hears ----
  private hear(f: Friend, events: readonly SimEvent[]) {
    const { now } = this.e.time, due = this.due.get(f.n)!, half = this.e.line.ping / 2;
    for (const x of events) {
      if (x.type === 'brought' && x.player === f.net.playerId) (f as unknown as { brain: { brought(yaw: number): void } | null }).brain?.brought(x.yaw);
      if (!COUNTED.has(x.type)) continue;
      const row = this.now[f.n];
      if (!row) continue;
      const key = keyOf(x), list = due.get(key);
      if (!list?.length) { const worth = f.me && eventWorth(x, f.me.position); if (worth === 2 && this.e.time.now - f.brought > 1500) add(row.twice, x.type); continue; }
      const one = list.shift()!, ms = now - (this.at.get(one.tick) ?? now) - half;
      one.row.heard++; one.row.delays.push(ms);
      if (ms > LATE) add(one.row.late, x.type);
    }
  }

  // ---- What he hits ----
  private shot(f: Friend, seq: number, shot: Extract<SimEvent, { type: 'shot' }>) {
    const row = this.now[f.n], { previous: a, snapshot: b } = f, w = WEAPON_STATS[shot.weapon];
    if (!row || !a || !b || !w?.pellets || w.pellets > 1 || !w.reload.length) return;
    const t = f.net.blend(), v = b.soldiers, old = new Map<number, number>(), p: Vec3 = [0, 0, 0];
    for (let i = 0; i < a.soldiers.count; i++) old.set(a.soldiers.id[i], i);
    const o = [...shot.origin] as Vec3, d = [...shot.direction] as Vec3, mine = strikes(f.level.world as World, v, o, d, w.range, (i) => { const j = old.get(v.id[i]), q = a.soldiers; if (j === undefined) return null; p[0] = q.x[j] + (v.x[i] - q.x[j]) * t; p[1] = q.y[j] + (v.y[i] - q.y[j]) * t; p[2] = q.z[j] + (v.z[i] - q.z[j]) * t; return p; });
    if (mine >= 0) { const i = [...v.id.subarray(0, v.count)].indexOf(mine), j = old.get(mine)!, q = a.soldiers; this.saw.set(mine, [q.x[j] + (v.x[i] - q.x[j]) * t, q.y[j] + (v.y[i] - q.y[j]) * t, q.z[j] + (v.z[i] - q.z[j]) * t]); }
    this.wants.get(f.n)!.push({ seq, o, d, range: w.range, mine, row });
  }
  /** Who was dead before this step of the room. */
  private readonly dead = new Set<number>();
  private readonly saw = new Map<number, number[]>();
  /** The room has come to the step in which he fired: the same line from where it has him, against where it believes he saw them. */
  private answer(f: Friend, me: PlayerState) {
    const wants = this.wants.get(f.n)!, { game, room } = this.e, lag = room['lag'], v = game.s.army.view, { out } = this;
    while (wants.length && wants[0].seq <= me.ackSeq) {
      const { o, d, range, mine, row } = wants.shift()!, p = game.s.players.find((q) => q.id === me.id)!;
      // Both stand where they stood when the round left, only each on his own machine.
      const from: Vec3 = [p.position[0], o[1] + (p.position[1] - (f['expected'].get(me.ackSeq)?.position[1] ?? p.position[1])), p.position[2]];
      const theirs = strikes(game.world, v, from, d, range, (i) => { if (sawAt(game, me.id, i, game.s.time)) return game.past; out[0] = v.x[i]; out[1] = v.y[i]; out[2] = v.z[i]; return out; }, (i) => !this.dead.has(v.id[i]));
      if (process.env.SHOTS && mine >= 0 && theirs !== mine && !this.dead.has(mine)) { const k = [...v.id.subarray(0, v.count)].indexOf(mine), was = lag.rewind(me.id, mine, out); console.error(`shot seq ${me.ackSeq} at ${mine} -> ${theirs}; dead before ${this.dead.has(mine)} rewound ${was} depth ${lag.depth(me.id).toFixed(1)}; he ${[...out].map((x) => x.toFixed(2))}, now ${[v.x[k], v.y[k], v.z[k]].map((x) => x?.toFixed(2))}; seen at ${this.saw.get(mine)?.map((x) => x.toFixed(2))}; from ${from.map((x) => x.toFixed(2))} / ${o.map((x) => x.toFixed(2))} dir ${d.map((x) => x.toFixed(3))}`); }
      row.shots++;
      if (mine >= 0) row.hits++;
      if (mine >= 0 && theirs !== mine) { if (this.dead.has(mine)) row.dead++; else if (theirs < 0) row.missed++; } else if (mine < 0 && theirs >= 0) row.gained++;
    }
  }

  // ---- What he sees ----
  private readonly tracks = new Map<number, { trail: Map<number, { t: number; at: Vec3; v: number }[]>; told: Map<number, number>; off: Map<number, Vec3>; clock: number; t: number }>();
  private picture(f: Friend, _own: Readonly<Vec3>, blend: number, phase: number) {
    const row = this.now[f.n], { previous: a, snapshot: b, me } = f, { now } = this.e.time;
    if (!row || !a || !b || !me) return;
    let track = this.tracks.get(f.n);
    if (!track) this.tracks.set(f.n, (track = { trail: new Map(), told: new Map(), off: new Map(), clock: -1, t: now }));
    const course = f.level.world.course, clock = course ? drawnAt({ local: { state: me, ...(ownPhase && { phase }) } as LocalPlayer, alpha: blend, snapshot: b }, course) : 0, quiet = now - f.brought < 1500;
    // A piece is drawn at this clock. It has to run as the time does.
    if (course?.def.pieces?.length && course.def.pieces.some((_, i) => !course.state.gone.includes(i) && course.moving(i, Math.floor(clock)))) {
      row.clock.moving++;
      const wrong = clock - track.clock - (now - track.t) * 0.03;
      if (track.clock >= 0 && !quiet && now - track.t < 200) { if (Math.abs(wrong) > 0.5) { row.clock.back++; if (process.env.CLOCK) console.error(`clock of ${f.n} ${wrong.toFixed(2)} at ${now.toFixed(0)}: ${me.clock} phase ${phase.toFixed(2)} tick ${b.tick} ${me.stance} ${me.stunt?.kind ?? ''} vehicle ${me.vehicle} floored ${me.floored ?? 0} hooked ${me.hooked ?? '-'} hands ${me.hands ?? '-'}`); } row.clock.worst = Math.max(row.clock.worst, Math.min(99, Math.abs(wrong))); }
      track.clock = clock;
    } else track.clock = -1;
    track.t = now;
    const early = this.spots.get(a.tick), late = this.spots.get(b.tick);
    for (const p of b.players) {
      if (p.id === f.net.playerId) continue;
      const q = a.players.find((x) => x.id === p.id);
      if (!q || p.vehicle !== null || q.vehicle !== null) { track.trail.delete(p.id); continue; }
      let at = p.position.map((v, i) => q.position[i] + (v - q.position[i]) * blend) as Vec3;
      // As Body.boards() puts him: on a piece that drives he is drawn with it.
      const under = (v: Vec3, when: number) => (course!.top(v[0], v[2], v[1] + 0.4, when) > v[1] - 0.4 ? course!.found : -1);
      // He is drawn where the piece is now, so it is under him at the clock it is drawn at. Floored and thrown up a little he still goes with it.
      let bed = course ? course.under(p.position, p.clock ?? course.now) : -1;
      if (course && bed < 0) bed = under(at, clock);
      const held = course ? clings(course, p) : -1, on = held >= 0 ? held : bed < 0 || !boarded(course!, p) ? -1 : drives(course!, bed);
      if (on >= 0) { const x = toLocal(course!.poseAt(on, q.clock ?? course!.now), q.position), y = toLocal(course!.poseAt(on, p.clock ?? course!.now), p.position); at = toWorld(course!.poseAt(on, clock), x.map((v, i) => v + (y[i] - v) * blend) as Vec3); }
      const said = this.e.truths.get(b.tick)?.events.some((x) => ((x.type === 'brought' || x.type === 'moved') && x.player === p.id)) || p.stance === 'dead' || q.stance === 'dead';
      if (said) track.told.set(p.id, now);
      const trail = track.trail.get(p.id) ?? [];
      track.trail.set(p.id, trail);
      trail.push({ t: now, at, v: Math.max(Math.hypot(...p.velocity), Math.hypot(...q.velocity)) });
      while (trail.length > 2 && now - trail[1].t > 100) trail.shift();
      const first = trail[0], ms = now - first.t, far = Math.hypot(...at.map((v, i) => v - first.at[i])), may = (Math.max(3, ...trail.map((x) => x.v)) * ms) / 1000 * 1.15 + (on >= 0 || bed >= 0 ? this.carried(course!, on >= 0 ? on : bed, clock, ms, at) : 0);
      if (far - may > 0.5 && ms < 400 && !quiet) {
        const last = row.jumps.at(-1);
        if (!last || last.who !== p.id || now - last.t > 400) row.jumps.push({ t: Math.round(now), m: Math.round((far - may) * 100) / 100, who: p.id, fetched: now - (track.told.get(p.id) ?? -1e9) < 1000, doing: p.hooked !== undefined ? 'hook' : p.stunt?.kind ?? (p.floored ? 'floored' : p.swept ? 'swept' : p.behind || q.behind ? 'stuck line' : p.stance), cause: this.cause(p.id, now, far - may) });
        else last.m = Math.max(last.m, Math.round((far - may) * 100) / 100);
      }
      // His place on the piece, here and there.
      const x = early?.players.get(p.id), y = late?.players.get(p.id);
      if (!course || !x || !y || x.piece !== y.piece || quiet) { track.off.delete(p.id); continue; }
      const here = toLocal(course.poseAt(x.piece, clock), at), off = here.map((v, i) => v - (x.l[i] + (y.l[i] - x.l[i]) * blend)) as Vec3, m = Math.hypot(...off), was = track.off.get(p.id), r = row.rides;
      track.off.set(p.id, off);
      r.seen++;
      if (m > 0.1) r.off++;
      if (m > 0.3) r.far++;
      if (was && Math.hypot(...off.map((v, i) => v - was[i])) > 0.04) r.shake++;
      if (process.env.MEN && m > 0.2) console.error(`friend ${p.id} seen by ${f.n} tick ${b.tick} off ${off.map((v) => v.toFixed(2))} lead ${(f.mirror['lead'] as number).toFixed(2)} real ${(clock - (b.tick - 1 + blend)).toFixed(2)} start ${course.state.starts[x.piece]} behind ${p.behind ?? 0} ${q.behind ?? 0}`);
      if (m > r.worst) { r.worst = Math.round(m * 100) / 100; r.piece = course.def.pieces![x.piece].id; }
    }
    // Soldiers on it, in every third picture.
    if (course && early?.men.size && late && !quiet && Math.floor(now / 50) % 2 === 0) {
      const v = b.soldiers, w = a.soldiers, old = new Map<number, number>();
      for (let i = 0; i < w.count; i++) old.set(w.id[i], i);
      for (let i = 0; i < v.count; i++) {
        const x = early.men.get(v.id[i]), y = late.men.get(v.id[i]), j = old.get(v.id[i]);
        if (!x || !y || j === undefined || x.piece !== y.piece || Math.hypot(v.x[i] - me.position[0], v.z[i] - me.position[2]) > 60) continue;
        const here = toLocal(course.poseAt(x.piece, clock), [w.x[j] + (v.x[i] - w.x[j]) * blend, w.y[j] + (v.y[i] - w.y[j]) * blend, w.z[j] + (v.z[i] - w.z[j]) * blend]), m = Math.hypot(...here.map((q, k) => q - (x.l[k] + (y.l[k] - x.l[k]) * blend)));
        if (process.env.MEN && m > 0.3) { const l = here.map((q, k) => (q - (x.l[k] + (y.l[k] - x.l[k]) * blend)).toFixed(2)); console.error(`man ${v.id[i]} tick ${b.tick} piece ${x.piece} off ${l} lead ${((f.mirror['lead'] as number) ?? 0).toFixed(2)} real ${(clock - (b.tick - 1 + blend)).toFixed(2)} anim ${ANIMS[v.anim[i]]} start ${course.state.starts[x.piece]} then ${course.state.thens[x.piece]} clock ${clock.toFixed(1)} truth here ${course.under([v.x[i], v.y[i], v.z[i]], Math.round(clock))}`); }
        row.men.seen++;
        if (m > 0.1) row.men.off++;
        if (m > 0.3) row.men.far++;
        if (m > row.men.worst) { row.men.worst = Math.round(m * 100) / 100; row.men.piece = course.def.pieces![x.piece].id; }
      }
    }
  }
  private cause(who: number, now: number, m: number) {
    const near = <T extends { who: number; t: number }>(x: T) => x.who === who && now - x.t < 700 && x.t <= now, leap = this.leaps.filter(near).reduce((a, x) => a + x.m, 0), n = this.bursts.filter(near).reduce((a, x) => Math.max(a, x.n), 0);
    return leap > m * 0.5 ? `set ${leap.toFixed(2)}` : n ? `${n} steps at once` : '';
  }
  /** Metres the piece itself has gone in so many ms. */
  private carried(course: Course, i: number, clock: number, ms: number, at: Vec3) { const was = toWorld(course.poseAt(i, clock - ms * 0.03), toLocal(course.poseAt(i, clock), at)); return Math.hypot(...was.map((v, k) => v - at[k])) * 1.3; }
}

export interface Result { mission: string; line: string; seed: number; rows: Row[]; /** Ms of every step of the room. */ took: number[]; statuses: string[]; big: Record<string, string>; picture: Record<string, number>; restores: number; wall: number; stopped: string }

/** One act, from its beginning, in a room of its own. */
export async function play(mission: string, act: string, { line = 'home', seed = 1, seconds = 45, even = false, crew = 4 } = {}): Promise<Result> {
  const from = Date.now(), wire = WIRES[line], e = new Evening(wire, seed), bigs: Record<string, string> = {};
  if (!even) e.pace = uneven(seed);
  let stopped = '', restores = 0;
  await e.arrive(mission);
  for (let n = 1; n < crew; n++) await e.arrive();
  await e.restart(act);
  e.took.length = 0;
  const watch = new Watch(e), { room } = e, hear = e.after!;
  for (const f of e.friends) watch.attach(f);
  let epoch = room['epoch'];
  e.after = (truth, events) => { if (room['epoch'] !== epoch) { epoch = room['epoch']; restores++; for (const f of e.friends) watch.forget(f); } hear(truth, events); };
  try {
    const big = e.game.mission.acts?.find((a) => a.id === act)?.big, here = () => e.game.s.objective?.id === act, start = e.time.now;
    watch.begin(act, !!big);
    let next = start + (wire.stops ?? 1e9) * 1000, who = 0;
    const turn = async (s: number, until: () => boolean) => { const end = e.time.now + s * 1000; while (e.time.now < end && !until()) { if (e.time.now >= next) { e.stall(e.friends[who++ % crew], 3000); next += 15_000; } await e.run(0.5); } };
    if (!big) await turn(seconds, () => !here());
    else {
      const over = () => !here() || bigStep(e.game) === 'over';
      await turn(seconds / 2, () => over() || !!bigStep(e.game));
      // Nobody found the way. As in the lab they are led there.
      for (let n = 0; n < 5 && !over(); n++) {
        const wait = waitsFor(e.game);
        if (wait && !wait.begun && !e.game.s.players.some((p) => wait.inside(p.position))) { e.game.s.players.forEach((p, k) => { if (p.vehicle === null) place(e.game, k, [wait.at[0] + (k % 2) * 1.2, wait.at[1], wait.at[2] + (k >> 1) * 1.2]); }); for (const f of e.friends) f.brought = e.time.now + 500; }
        await turn(30, over);
      }
      await turn(4, () => !here());
      bigs[act] = here() ? bigStep(e.game) || 'never began' : 'over';
    }
    watch.end((e.time.now - start) / 1000);
  } catch (error) { stopped = `${act}: ${(error as Error).stack!.split('\n').slice(0, 4).join(' ')}`; }
  e.time.restore();
  const picture: Record<string, number> = {}, s = [...e.took].sort((a, b) => a - b);
  for (const f of e.friends) for (const [k, n] of f.wrong) add(picture, k, n);
  return { mission, line, seed, rows: watch.rows, took: s.map((x) => Math.round(x * 100) / 100), statuses: e.friends.flatMap((f) => f.statuses), big: bigs, picture, restores, wall: Math.round((Date.now() - from) / 1000), stopped };
}
/** All acts of a mission, several at once, each in a process of its own. */
export async function whole(mission: string, list: string[], lanes: number, more: string[]): Promise<Result[]> {
  const out: Result[] = [], left = [...list], one = () => new Promise<void>((done) => {
    const act = left.shift();
    if (act === undefined) { done(); return; }
    execFile(process.execPath, ['--experimental-strip-types', '--no-warnings', fileURLToPath(import.meta.url), mission, '--act', act, '--json', ...more], { maxBuffer: 1 << 28 }, (error, stdout, stderr) => {
      const text = stdout.split('\n').find((l) => l.startsWith('{"mission"'));
      out.push(text ? JSON.parse(text) as Result : { mission, line: '', seed: 0, rows: [], took: [], statuses: [], big: {}, picture: {}, restores: 0, wall: 0, stopped: `${act}: ended by ${error?.signal ?? `code ${error?.code}`}, ${stderr.trim().split('\n').slice(-6).join(' ').slice(-400) || 'no word'}` });
      void one().then(done);
    });
  });
  await Promise.all(Array.from({ length: lanes }, one));
  return out;
}
/** One mission out of its acts. */
export function join(list: Result[]): Result[] {
  const by = new Map<string, Result>();
  for (const g of list) {
    const key = `${g.mission} ${g.line} ${g.seed}`, was = by.get(key);
    if (!was) { by.set(key, structuredClone(g)); continue; }
    was.rows.push(...g.rows); was.took = [...was.took, ...g.took]; was.statuses.push(...g.statuses); Object.assign(was.big, g.big); was.restores += g.restores; was.wall = Math.max(was.wall, g.wall); was.stopped = [was.stopped, g.stopped].filter(Boolean).join(' ');
    for (const [k, n] of Object.entries(g.picture)) add(was.picture, k, n);
  }
  return [...by.values()];
}
const quantile = (list: number[], q: number) => { const s = [...list].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0; };

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0), most = (list: number[]) => Math.max(0, ...list);
const total = (rows: Row[], key: 'lost' | 'twice' | 'late') => { const out: Record<string, number> = {}; for (const r of rows) for (const [k, n] of Object.entries(r[key])) add(out, k.split(' ')[0], n); return out; };
/** One line for each mission, and one for each player. */
export function table(results: Result[]): string {
  const out = ['mission line player min | own >10cm >30cm >1m, in ten minutes, worst (over 30 cm by a blow or a hold) | friend jumps >0.5m (put there by the game) worst | on pieces %>10cm %>30cm shake worst | men % % worst | clock leaps % | lost twice late | shots hit-here not-there dead-already | kB/s down top up'];
  const line = (name: string, rows: Row[]) => {
    const min = sum(rows.map((r) => r.minutes)), own = rows.flatMap((r) => r.own.filter((o) => !o.set && o.why !== 'knocked over').map((o) => o.m)), put = rows.flatMap((r) => r.own.filter((o) => (o.set || o.why === 'knocked over') && o.m > 0.3)).length, per = (x: number) => (own.filter((m) => m > x).length / min * 10).toFixed(1), j = rows.flatMap((r) => r.jumps), free = j.filter((x) => !x.fetched && !x.cause.startsWith('set')), pc = (a: number, b: number) => (b ? (a / b * 100).toFixed(1) : '-'), S = (get: (r: Row) => number) => sum(rows.map(get));
    return `${name.padEnd(30)} ${min.toFixed(1).padStart(6)} | ${per(0.1)} ${per(0.3)} ${per(1)}  ${most(own).toFixed(2)} (${put}) | ${free.length} (${j.length - free.length}) ${most(free.map((x) => x.m)).toFixed(2)} | ${pc(S((r) => r.rides.off), S((r) => r.rides.seen))} ${pc(S((r) => r.rides.far), S((r) => r.rides.seen))} ${pc(S((r) => r.rides.shake), S((r) => r.rides.seen))} ${most(rows.map((r) => r.rides.worst))} | ${pc(S((r) => r.men.off), S((r) => r.men.seen))} ${pc(S((r) => r.men.far), S((r) => r.men.seen))} ${most(rows.map((r) => r.men.worst))} | ${pc(S((r) => r.clock.back), S((r) => r.clock.moving))} | ${sum(Object.values(total(rows, 'lost')))} ${sum(Object.values(total(rows, 'twice')))} ${sum(Object.values(total(rows, 'late')))} of ${S((r) => r.heard)} | ${S((r) => r.hits)} ${S((r) => r.missed)} ${S((r) => r.dead)} | ${(S((r) => r.down * r.minutes) / min / 1000).toFixed(1)} ${(most(rows.map((r) => r.topDown)) / 1000).toFixed(1)} ${(S((r) => r.up * r.minutes) / min / 1000).toFixed(1)}`;
  };
  for (const g of results.sort((a, b) => a.line.localeCompare(b.line) || a.mission.localeCompare(b.mission))) {
    out.push(line(`${g.mission} ${g.line} s${g.seed}`, g.rows));
    for (let n = 0; n < 4; n++) out.push(line(`   player ${n + 1}`, g.rows.filter((r) => r.player === n)));
    const say = (o: Record<string, number>) => Object.entries(o).map(([k, n]) => `${k} ${n}`).join(', ');
    out.push(`   step ${(sum(g.took) / Math.max(1, g.took.length)).toFixed(1)} ms, p99 ${quantile(g.took, 0.99)}, worst ${quantile(g.took, 1)}; restarts ${g.restores}; big ${Object.entries(g.big).map(([a, s]) => `${a}: ${s}`).join(', ') || '-'}; lost ${say(total(g.rows, 'lost'))}; twice ${say(total(g.rows, 'twice'))}; late ${say(total(g.rows, 'late'))}${g.statuses.length ? `; ${g.statuses.join(' ')}` : ''}; ${g.wall} s${g.stopped ? `; STOPPED ${g.stopped}` : ''}`);
  }
  return out.join('\n');
}

if (import.meta.url === new URL(process.argv[1], 'file://').href) {
  const args = process.argv.slice(2), option = (name: string, or = '') => { const i = args.indexOf('--' + name); return i < 0 ? or : args[i + 1]; };
  const read = (p: string) => readFileSync(p, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Result);
  if (args[0] === 'sum') { const list = args.slice(1).filter((a) => a.endsWith('.jsonl')).flatMap(read); console.log(table(args.includes('--acts') ? list : join(list))); say(list); process.exit(0); }
  const settings = { line: option('line', 'home'), seed: +option('seed', '1'), seconds: +option('seconds', '45'), even: args.includes('--even') };
  // Out only when all of it is written: a pipe takes 64 kB at a time, and the end of a long answer was lost.
  if (args.includes('--json')) { const text = JSON.stringify(await play(args[0], option('act'), settings)) + '\n'; await new Promise<void>((done) => { process.stdout.write(text, () => done()); }); process.exit(0); }
  const wanted = option('acts').split(',').filter(Boolean), file = process.env.OUT_DIR && `${process.env.OUT_DIR}/${option('out', 'lines')}.jsonl`, all: Result[] = [];
  if (file) mkdirSync(process.env.OUT_DIR!, { recursive: true });
  for (const mission of args[0].split(',')) {
    const { missionFor } = await import('../../content/missions/campaign.ts'), def = await missionFor(mission), list = acts(def).filter((a) => (!wanted.length || wanted.includes(a.id)) && (option('only') !== 'big' || def.acts?.find((x) => x.id === a.id)?.big)).map((a) => a.id);
    const got = await whole(mission, list, +option('lanes', '4'), ['--line', settings.line, '--seed', String(settings.seed), '--seconds', String(settings.seconds), ...(settings.even ? ['--even'] : [])]);
    all.push(...got);
    if (file) appendFileSync(file, got.map((g) => JSON.stringify(g) + '\n').join(''));
    console.log(table(join(got)));
  }
  say(all);
  process.exit(all.some((g) => g.stopped) ? 1 : 0);
  /** Every single thing that was worse than `--say` metres, or lost. */
  function say(list: Result[]) {
    const over = +option('say', '0');
    if (over) for (const g of list) for (const r of g.rows) {
      const where = `${g.mission.slice(0, 2)} ${r.act} player ${r.player + 1}`;
      for (const o of r.own) if (o.m >= over) console.log(`  OWN ${where} ${(o.t / 1000).toFixed(1)}s ${o.m} m ${o.set ? 'SET ' : ''}${o.why} | ${o.first ?? ''}`);
      for (const j of r.jumps) if (!j.fetched) console.log(`  JUMP ${where} sees ${j.who + 1} ${(j.t / 1000).toFixed(1)}s ${j.m} m ${j.doing} ${j.cause}`);
      if (Object.keys(r.lost).length) console.log(`  LOST ${where}: ${Object.entries(r.lost).slice(0, 12).map(([k, n]) => `${k} x${n}`).join(', ')}`);
    }
  }
}
