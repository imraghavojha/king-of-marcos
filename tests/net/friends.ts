// Friends who play together from home. The room, the packets, the transport, the prediction and the corrections are the real ones.
// Only the clock and the line between them are made here. The line behaves as TCP does: a lost packet holds up all that follow.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { hosted, listMissions, loadGame } from '../../server/host-sim.ts';
import { eventWorth } from '../../server/interest.ts';
import { Room } from '../../server/room.ts';
import type { AssetStore, ClientContext } from '../../src/client/core/context.ts';
import { loadLevel, type Level } from '../../src/client/core/level.ts';
import { Mirror } from '../../src/client/core/mirror.ts';
import { CLOSE_REFUSED, type Hello } from '../../src/client/core/net-protocol.ts';
import { Stepper } from '../../src/client/core/predict.ts';
import { connect, type NetTransport } from '../../src/client/core/transport.ts';
import { inOtherHands, stepMovement } from '../../src/shared/movement.ts';
import { withinVehicle } from '../../src/shared/vehicle.ts';
import { led, startAt } from '../../src/lab/adapter.ts';
import { quantizeInput } from '../../src/shared/codec.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { GROUND_PATH } from '../../src/shared/height.ts';
import type { InputFrame, PlayerState, SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { filterLocalEchoes, predictLocalShot } from '../../src/client/combat/prediction.ts';
import { Course } from '../../src/shared/course.ts';
import type { CompiledBuilding } from '../../src/shared/city.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import { appendStructures } from '../../src/sim/structures.ts';
import { World } from '../../src/sim/world.ts';
import { person } from '../../tools/lab/person.ts';
import { contender } from '../../tools/lab/plays.ts';
import { spread } from '../../content/missions/07-high-water/basin.ts';
import { Time } from './time.ts';

export interface Line { /** There and back, in ms. */ ping: number; jitter: number; loss: number }
/** The three lines of the matrix: the same town, across the country, and a poor connection. */
export const LINES: Record<number, Line> = { 20: { ping: 20, jitter: 5, loss: 0.02 }, 80: { ping: 80, jitter: 15, loss: 0.02 }, 150: { ping: 150, jitter: 30, loss: 0.02 } };
const TICK = 1000 / 30, FRAME = 1000 / 60;

const files = new Map<string, Promise<ArrayBuffer>>();
const file = (path: string) => {
  let f = files.get(path);
  if (!f) files.set(path, (f = readFile(fileURLToPath(new URL('../../assets/built/' + path, import.meta.url))).then((d) => d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer)));
  return f;
};
export const assets = {
  ensure: async () => {},
  // The height field is cut and flooded in place.
  buffer: async (path: string) => (path === GROUND_PATH ? (await file(path)).slice(0) : file(path)),
  json: async (path: string) => JSON.parse(new TextDecoder().decode(await file(path))),
} as AssetStore;

/** A small place made for one question, instead of a mission from the disk. */
export interface Stage { mission: Mission; buildings?: CompiledBuilding[] }

/** What the room looked like after a tick. */
export interface Truth { tick: number; players: PlayerState[]; vehicles: Snapshot['vehicles']; soldiers: Map<number, Vec3>; world: Partial<Snapshot>; events: SimEvent[] }
export interface Pull { t: number; who: number; metres: number; why: string; at: Vec3; /** What was different when the same input had been played here and there. */ first?: string }

export class Evening {
  readonly time = new Time();
  readonly line: Line;
  room!: Room;
  game!: Game;
  readonly truths = new Map<number, Truth>();
  readonly friends: Friend[] = [];
  readonly random: () => number;
  /** Everything everybody must hear, by the tick it happened. */
  readonly said: { tick: number; key: string }[] = [];
  /** The act in which every new game begins, as in the lab: before its first tick. */
  act = '';
  /** Simulations built so far. */
  games = 0;
  /** Real ms that each step of the room took. */
  readonly took: number[] = [];
  private wires = new Map<number, Wire>();
  private count = 0;
  private stepping = true;

  readonly stage?: Stage;
  constructor(line: Line, seed = 1, stage?: Stage) {
    this.line = line; this.stage = stage;
    let state = seed * 7919 + 13;
    this.random = () => (state = (state * 16807) % 2147483647) / 2147483647;
    const evening = this;
    this.time.install(class extends Wire { constructor() { super(evening, ++evening.count); evening.wires.set(evening.count, this); } });
    // As in server/room-worker.ts.
    const loop = () => {
      const { now } = this.time;
      if (this.frozen > now) this.time.at(this.frozen, loop);
      else this.time.at(this.stepping && this.room ? this.room.run() : now + TICK, loop);
    };
    loop();
  }
  /** Opens the room the way server/main.ts does. */
  private open(mission: string, campaign: Hello['campaign']) {
    let seed = Math.floor(this.random() * 1e6);
    this.room = new Room({
      code: 'ABCDE', mission, campaign, missions: listMissions(), now: () => this.time.now, seed: () => ++seed,
      createSim: async (config) => { this.game = this.stage ? new Game(config, this.stage) : await loadGame(config); this.games++; if (this.act) startAt(this.game, this.act); const sim = hosted(this.game); if (process.env.OLD_AWAY) { delete sim.away; delete sim.comeBack; } return { ...sim, get viewDistance() { return sim.viewDistance; }, set lag(source: typeof sim.lag) { sim.lag = source; }, input: (id: number, frame: InputFrame, moves?: readonly InputFrame[]) => { this.moves.set(id, moves ?? [frame]); sim.input(id, frame, moves); } }; },
      out: { send: (id, data) => this.wires.get(id)?.down(data), close: (id, code, reason) => { const w = this.wires.get(id); this.wires.delete(id); w?.shut(code, reason); } },
    });
    const { room } = this, step = room.step.bind(room);
    room.step = () => { const before = room['tick'], from = this.time['real'].now.call(performance); step(); if (room['tick'] !== before) { this.took.push(this.time['real'].now.call(performance) - from); this.note(); } };
  }
  receive(id: number, data: string | Uint8Array) {
    const wire = this.wires.get(id);
    if (!wire) return;
    if (wire.known) { this.room.message(id, data); return; }
    const hello = JSON.parse(data as string) as Hello;
    wire.known = true;
    if (hello.action === 'create') this.open(hello.mission!, hello.campaign);
    void this.room.join(id, hello);
  }
  gone(id: number) { if (this.wires.delete(id)) this.room.drop(id); }

  /** Whoever measures hears of every tick of the room, see lines.ts. */
  after: ((truth: Truth, events: readonly SimEvent[]) => void) | null = null;
  /** Pictures come unevenly, and while a machine works on one it hears nothing, as in a real browser. How long until the next picture, and how much of that it is busy. Null: sixty a second, and never busy. */
  pace: ((n: number) => { next: number; busy: number }) | null = null;
  /** After every tick of the room: writes down what was true. */
  private note() {
    const { room } = this, s = room['latest'];
    if (!s) return;
    const { vehicles, soldiers: v, tick, ...world } = s, soldiers = new Map<number, Vec3>();
    for (let i = 0; i < v.count; i++) soldiers.set(v.id[i], [v.x[i], v.y[i], v.z[i]]);
    delete (world as Partial<Snapshot>).players;
    const events = structuredClone(this.game.events);
    this.truths.set(tick, { tick, players: structuredClone(s.players).map(on), vehicles: structuredClone(vehicles).map(on), soldiers, world: tick % 15 ? {} : structuredClone(world), events });
    this.truths.delete(tick - 150);
    this.after?.(this.truths.get(tick)!, events);
    if (this.watchSteps) this.steps();
    for (const e of events) if (MUST.has(e.type)) this.said.push({ tick, key: nameOf(e) });
  }
  /** Plays each step of the server again in a client's world, from the server's own numbers. Whatever comes out different no line can be blamed for. */
  watchSteps = false;
  readonly unlike = new Map<string, { n: number; worst: number; example: string }>();
  stepped = 0;
  private before = new Map<number, PlayerState>();
  private men?: Snapshot['soldiers'];
  private folk?: Snapshot['people'];
  private moves = new Map<number, readonly InputFrame[]>();
  private steps() {
    const { game } = this;
    for (const [i, p] of game.s.players.entries()) {
      const was = this.before.get(p.id), f = this.friends.find((x) => x.net?.playerId === p.id && !x.busy);
      this.before.set(p.id, structuredClone(p));
      if (!was || !f?.mirror || Math.abs(this.time.now - f.brought) < 1500 || was.vehicle !== null || p.vehicle !== null || was.stance === 'dead' || inOtherHands(was) || inOtherHands(p) || this.truths.get(this.room['tick'])!.events.some((e) => ((e.type === 'brought' || e.type === 'moved') && e.player === p.id) || (e.type === 'mission' && e.phase === 'restore'))) continue;
      const { world } = f.level, state = world.course?.state;
      if (world.course && game.world.course) world.course.state = game.world.course.state;
      this.stepped++;
      // The others where the server has them, so that only the rules are compared.
      const crew = world.crew;
      world.crew = game.s.players.map((q) => (q.id < p.id ? q : { ...q, position: [0, -1e4, 0] as Vec3 }));
      // So are the men beside him: this asks for the rules, not for what a line does to what he knows.
      const men = world.soldiers, folk = world.people;
      if (this.men && !process.env.OLD_MEN) { world.soldiers = this.men; world.people = this.folk; }
      const moves = this.moves.get(p.id) ?? [];
      let mine = was;
      moves.forEach((move, n) => { mine = stepMovement(world.course ? { ...mine, clock: game.s.time - moves.length + n } : mine, move, world); });
      const metres = Math.hypot(...mine.position.map((v, n) => v - p.position[n]));
      if (world.course) world.course.state = state!;
      world.crew = crew;
      world.soldiers = men; world.people = folk;
      const speed = Math.hypot(...mine.velocity.map((v, n) => v - p.velocity[n]));
      if (metres < 0.004 && speed < 0.15) continue;
      const r = (v: unknown) => JSON.stringify(v, (_, x) => (typeof x === 'number' ? Math.round(x * 1000) / 1000 : x)), keys = [metres >= 0.004 ? 'position' : 'velocity', ...(['stance', 'motion', 'stunt', 'crush', 'swept', 'floored', 'swimming', 'deck', 'stroll', 'netTicks'] as const).filter((k) => r(mine[k]) !== r(p[k]))];
      const in_ = (w: Level['world'], [x, y, z]: Vec3) => [w.lot?.overlap(x, y, z, 0.31, 1.75) ? 'parked' : '', (w.course?.overlap(x, y, z, 0.31, 1.75) ?? 0) > 0.03 ? 'piece' : '', w.boats?.some((v) => withinVehicle(v, x, z, 0.31)) ? 'vehicle' : '', w.blocked(x, y, z, 0.31, 1.75, true) ? 'wall' : '', w.waterHeight(x, z).toFixed(2), w.groundHeight(x, z, y + 0.39).toFixed(2)].join(' ');
      keys.push(`| here ${in_(world, p.position)} | there ${in_(game.world, p.position)}`.replace(/-?\d+\.\d+/g, '#'));
      const key = keys.join(' '), old = this.unlike.get(key) ?? { n: 0, worst: 0, example: '' };
      old.n++;
      if (Math.max(metres, speed / 30) > old.worst) { old.worst = Math.max(metres, speed / 30); old.example = `player ${p.id} act ${game.s.objective?.id} at ${r(was.position)} from speed ${r(was.velocity)} ${was.stance} input ${r(game.s.kit[i].frame)} speeds ${r(mine.velocity)} ${r(p.velocity)}, others ${r(game.s.players.filter((q) => q !== p).map((q) => q.position))}: here ${r(mine.position)}, server ${r(p.position)}; ground ${in_(world, p.position)} | ${in_(game.world, p.position)}`; }
      this.unlike.set(key, old);
    }
    // They move after the players: in the next tick these are the ones he meets.
    this.men = structuredClone(game.s.army.view); this.folk = structuredClone(game.s.people);
  }
  async run(seconds: number, until: () => boolean = () => false) {
    const end = this.time.now + seconds * 1000;
    while (this.time.now < end && !until()) {
      this.time.to(Math.min(end, this.time.now + 100));
      // A new mission is read from the disk. The clock waits for it.
      if (this.room?.['starting']) await this.time.wait(() => !this.room['starting']);
      for (const f of this.friends) if (f.busy) await this.time.wait(() => !f.busy);
      await Promise.resolve();
    }
  }
  /** The whole room begins again in that act, with everybody who is here. */
  async restart(act: string) {
    this.act = act;
    const { games } = this;
    void this.room['restart']();
    await this.time.wait(() => this.games > games && !this.room['starting']);
    for (const f of this.friends) f.brought = this.time.now + 500;
  }
  private frozen = 0;
  /** Real machines hitch. Every few seconds one of them, or the server, stands still for a tenth of a second or three. */
  hitches() { this.time.every(700, () => { const who = Math.floor(this.random() * 9), ms = 80 + this.random() * 240; if (who < this.friends.length) this.friends[who].frozen = this.time.now + ms; else if (who === 8) this.frozen = this.time.now + ms; }); }
  /** Nothing gets through for so many ms, and then everything at once. */
  stall(f: Friend, ms: number) { (f.net as unknown as { socket: Wire }).socket.stalled = this.time.now + ms; }
  /** One more friend sits down. Without a mission they join the room that is there. */
  async arrive(mission?: string, loading = 0) {
    const friend = new Friend(this, this.friends.length);
    friend.loading = loading;
    this.friends.push(friend);
    await friend.sit(mission);
    return friend;
  }
  /** Lets the clock run until something is there. */
  async until<T>(promise: Promise<T>): Promise<T> {
    let done = false;
    const end = this.time.now + 120_000;
    void promise.then(() => { done = true; }, () => { done = true; });
    while (!done && this.time.now < end) { this.time.to(this.time.now + 20); if (this.room?.['starting']) await this.time.wait(() => !this.room['starting']); await this.time.wait(tickOver()); }
    return promise;
  }
  end() { this.stepping = false; for (const f of this.friends) f.leave(); this.time.to(this.time.now + 2000); this.time.restore(); }
}
/** Somebody whose line is stuck is shown further on. */
const on = <T extends { position: Vec3; velocity: Vec3; behind?: number }>(b: T): T => (b.behind ? { ...b, position: b.position.map((x, i) => (i === 1 ? x : x + (b.velocity[i] * b.behind!) / 30)) as Vec3 } : b);
const tickOver = () => { let n = 0; return () => n++ > 0; };
/** What makes two events the same one. Places are rounded on the wire. */
const nameOf = (e: SimEvent) => { const x = e as Record<string, unknown>; return [x.type, x.id, x.phase, x.building, x.panel, x.panels, x.player, x.speaker, x.piece, x.what, x.weapon, x.kind, x.how].filter((v) => v !== undefined).join(' '); };
const MUST = new Set(['mission', 'line', 'panelBreak', 'collapse', 'collapseWarning', 'brought', 'moved', 'heave', 'pickup', 'playerDowned', 'playerRevived', 'hook', 'unhook', 'projectile']);

/** One connection. The client sees a WebSocket, the server a number. */
class Wire {
  static readonly OPEN = 1;
  readyState = 0;
  bufferedAmount = 0;
  binaryType = '';
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string | ArrayBuffer }) => void) | null = null;
  onclose: ((e: { code: number; reason: string }) => void) | null = null;
  known = false;
  /** The machine at this end works on a picture until then. What comes meanwhile waits. */
  busy = 0;
  private waiting: (() => void)[] = [];
  /** Bytes that went up, with 44 for the wrapping of each packet. */
  up = 0;
  /** Set while the line is dead: nothing arrives before then. */
  stalled = 0;
  private evening: Evening;
  private id: number;
  private free = [0, 0];
  constructor(evening: Evening, id: number) {
    this.evening = evening; this.id = id;
    this.carry(0, () => this.carry(1, () => { if (this.readyState === 0) { this.readyState = 1; this.onopen?.(); } }));
  }
  /** One way, in order. */
  private carry(way: 0 | 1, then: () => void) {
    const { time, line, random } = this.evening, now = time.now;
    let at = now + line.ping / 2 + random() * line.jitter;
    // Three packets behind it have to arrive before the sender knows, and then the lost one goes out again.
    while (random() < line.loss) at += line.ping + 100;
    this.free[way] = Math.max(this.free[way], at, this.stalled);
    time.at(this.free[way], then);
  }
  send(data: string | Uint8Array) { const copy = typeof data === 'string' ? data : data.slice(); this.up += data.length + 44; this.carry(0, () => this.evening.receive(this.id, copy)); }
  down(data: string | Uint8Array) {
    const copy = typeof data === 'string' ? data : (data.slice().buffer as ArrayBuffer);
    this.carry(1, () => {
      const hear = () => { if (this.readyState === 1) this.onmessage?.({ data: copy }); };
      if (this.busy <= this.evening.time.now && !this.waiting.length) { hear(); return; }
      if (this.waiting.push(hear) > 1) return;
      const later = () => { if (this.busy > this.evening.time.now) this.evening.time.at(this.busy, later); else for (const one of this.waiting.splice(0)) one(); };
      this.evening.time.at(this.busy, later);
    });
  }
  shut(code: number, reason: string) { this.carry(1, () => { if (this.readyState < 3) { this.readyState = 3; this.onclose?.({ code, reason }); } }); }
  close() { if (this.readyState >= 2) return; this.readyState = 3; this.carry(0, () => this.evening.gone(this.id)); this.evening.time.at(this.evening.time.now, () => this.onclose?.({ code: 1000, reason: '' })); }
}

/** One player at home: what core/game.ts does, without the pictures. */
export class Friend {
  net!: NetTransport;
  level!: Level;
  mirror!: Mirror;
  snapshot: Snapshot | null = null;
  previous: Snapshot | null = null;
  /** Seconds this machine needs until the game is there. */
  loading = 0;
  /** The picture stands still until then. */
  frozen = 0;
  /** Reading the next mission from the disk. */
  busy = false;
  /** Nobody is at the keys: the picture goes on, but no input. */
  idle = false;
  private away = false;
  get hidden() { return this.away; }
  /** The tab is in the background: no frames, and the browser lets its timers run once a second. */
  set hidden(on: boolean) {
    this.away = on;
    const net = this.net as unknown as { timer: unknown; pump(): void };
    clearInterval(net.timer as number);
    net.timer = setInterval(() => net.pump(), on ? 1000 : 4);
  }
  readonly n: number;
  readonly pulls: Pull[] = [];
  readonly statuses: string[] = [];
  /** First tick this player was there for. */
  from = 0;
  readonly heard = new Map<string, number[]>();
  readonly acts: { act: string; t: number }[] = [];
  /** Bytes in each second, with 44 for the wrapping of every packet. */
  readonly bytes: number[] = [];
  readonly wrong = new Map<string, number>();
  answers = 0;
  /** What this machine expected after each input. */
  private expected = new Map<number, PlayerState>();
  completed = 0;
  missions: string[] = [];
  private evening: Evening;
  private stepper = new Stepper();
  private seq = 0;
  private last = 0;
  /** For whoever measures: every event as it is shown, every shot as this machine expects it, and every picture. */
  heardAll: ((events: readonly SimEvent[]) => void) | null = null;
  fired: ((seq: number, shot: Extract<SimEvent, { type: 'shot' }>) => void) | null = null;
  drawn: ((at: Readonly<Vec3>, blend: number, alpha: number) => void) | null = null;
  /** Plays the big moments that have to be won, as in the lab. */
  wins = false;
  private win: ReturnType<typeof contender> | null = null;
  /** Fixed hands instead of somebody who thinks. They are asked once for every step, counted from `from`. */
  hand: ((step: number) => Partial<InputFrame>) | null = null;
  steps = 0;
  /** Shots of his own that he saw and heard: at once, or when the server told him of one his own machine had not expected. */
  readonly shots: { weapon: string; early: boolean }[] = [];
  private ctx!: ClientContext;
  private brain: ReturnType<typeof person> | null = null;
  /** Loaded, and from here on he hears and sees. */
  private listening = false;
  private brainOf: Game | null = null;
  private place = -1;
  private counted = { bytes: 0, packets: 0 };
  /** When he was last put somewhere. */
  brought = -1e9;
  private timer = 0;

  constructor(evening: Evening, n: number) {
    this.evening = evening; this.n = n;
    // Screens don't start at the same moment.
    const picture = () => {
      if (this.gone) return;
      const { next, busy } = evening.pace!(n), wire = (this.net as unknown as { socket: Wire | null } | undefined)?.socket;
      if (wire) wire.busy = evening.time.now + busy;
      this.frame();
      evening.time.at(evening.time.now + next, picture);
    };
    evening.time.at(evening.time.now + n * 4.1, () => { if (evening.pace) picture(); else this.timer = evening.time.every(FRAME, () => this.frame()); });
    evening.time.every(1000, () => this.count());
  }
  get me() { return this.mirror?.predictor.current ?? null; }

  /** Opens the page: with a mission for a new room, with a token to come back. */
  async sit(mission?: string, token?: string, campaign?: Hello['campaign']) {
    const { evening } = this;
    this.net = await evening.until(connect({ url: 'ws://here/ws', mission: token || !mission ? undefined : mission, campaign, code: mission && !token ? undefined : 'ABCDE', token, name: `Friend ${this.n + 1}`, character: CHARACTERS[this.n % 4] }));
    await this.load();
    if (this.loading) await evening.run(this.loading);
    this.listening = true;
    this.net.onStatus((s, reason) => { this.statuses.push(reason ? `${s}:${reason}` : s); });
    if (!process.env.OLD_RIDERS) this.net.carries = this.mirror.carries;
    if (!process.env.OLD_FALL) this.net.floor = this.mirror.floor;
    this.net.onSnapshot((s) => { if (!process.env.OLD_RIDERS) this.mirror.aboard(s, this.net.playerId, this.snapshot); this.show(s); });
    this.net.onEvents((events) => {
      this.heardAll?.(events);
      this.mirror.hear(events);
      for (const e of filterLocalEchoes(this.ctx, structuredClone(events))) if (e.type === 'shot' && e.shooter === this.net.playerId) this.shots.push({ weapon: e.weapon, early: false });
      for (const e of events) {
        if ((e.type === 'brought' || e.type === 'moved') && e.player === this.net.playerId) this.brought = evening.time.now;
        if (e.type === 'mission' && e.phase === 'complete') this.completed = evening.time.now;
        if (MUST.has(e.type)) { const key = nameOf(e), list = this.heard.get(key); if (list) list.push(this.snapshot?.tick ?? 0); else this.heard.set(key, [this.snapshot?.tick ?? 0]); }
      }
    });
    this.net.onStart((s) => {
      if (s.mission === this.level.mission.id) { this.mirror.reset(s.broken); this.brought = evening.time.now; return; }
      // The page loads again. It comes back as the same player.
      const { token } = this.net as unknown as { token: string };
      (this.net as unknown as { end(): void }).end();
      this.busy = true;
      this.snapshot = this.previous = null;
      void this.sit(s.mission, token).then(() => { this.busy = false; });
    });
  }
  private async load() {
    const { stage } = this.evening;
    if (stage) {
      const { mission, buildings = [] } = stage, world = new World(appendStructures([...buildings], mission), undefined, mission.ladders);
      if (mission.course || mission.acts?.some((a) => a.big)) world.install(new Course(mission.course ?? {}));
      this.level = { mission, cityIndex: null, ground: null, tiles: [], parked: null, trunks: null, props: null, cuts: [], world };
    } else this.level = await loadLevel(this.net.mission, assets, this.net.campaign);
    // What the page of this mission does while it loads, in stage/film/scenes/high-water.ts.
    if (this.net.mission === '07-high-water' && this.level.world.ground) spread(this.level.world.ground);
    this.ctx = { level: this.level, transport: this.net } as unknown as ClientContext;
    this.mirror = new Mirror(this.level);
    this.missions.push(this.net.mission);
    this.brain = null;
  }
  private gone = false;
  leave() {
    this.gone = true; this.net?.close(); this.evening.time.at(0, () => {}); clearInterval(this.timer);
    // His copy of the town, or a long evening with many who come and go does not fit into the memory.
    this.level = this.mirror = this.ctx = undefined!; this.brain = this.brainOf = this.win = null; this.snapshot = this.previous = null; this.heard.clear();
  }

  private show(s: Snapshot) {
    this.previous = this.snapshot ?? s;
    this.snapshot = s;
    this.from ||= s.tick;
    const act = s.objective?.id ?? 'over';
    if (this.acts.at(-1)?.act !== act) this.acts.push({ act, t: this.evening.time.now });
    if (s.tick % 15 === 0) this.compare(s);
  }
  private frame() {
    const { evening, net, mirror } = this, { now } = evening.time, passed = (now - this.last) / 1000, dt = Math.min(passed, 0.1);
    if (!mirror || this.busy || this.hidden || !this.listening || now < this.frozen) return;
    this.last = now;
    net.pump(now);
    const was = mirror.predictor.current, wheel = mirror.drive['current']?.velocity ?? [0, 0, 0];
    if (mirror.answer(net)) { this.answers++; if (was) this.judge(was); if (mirror.drive.lastError > 0.02 && mirror.predictor.current?.vehicle !== null && net.vehicle?.occupants[0] === net.playerId) this.pulls.push({ t: now, who: this.n, metres: mirror.drive.lastError, why: 'at the wheel', at: net.vehicle.position.map((v) => Math.round(v * 10) / 10) as Vec3, first: `${net.vehicle.kind} ${Math.hypot(...net.vehicle.velocity).toFixed(1)} m/s, expected ${Math.hypot(...wheel).toFixed(1)}` }); }
    if (net.status !== 'connected') this.stepper.advance(passed); else this.stepper.catchUp(passed, 0, () => this.step());
    const blend = net.blend(now);
    const at = mirror.show(dt, this.stepper.alpha, net, this.previous, this.snapshot, blend);
    this.watch(at, blend);
    this.drawn?.(at, blend, this.stepper.alpha);
  }
  private step() {
    const { evening: { game }, snapshot, mirror: { predictor } } = this, id = this.net.playerId;
    let frame: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: predictor.current?.yaw ?? 0, pitch: 0, buttons: 0, weaponSlot: 0 };
    if (this.hand && predictor.current) frame = { ...frame, ...this.hand(this.steps++) };
    else if (snapshot && predictor.current && game && !this.idle && !this.evening.stage) {
      const i = game.playerIndex(id);
      // Somebody left, and everybody behind him moves up.
      if (this.brainOf !== game || this.place !== i) { this.brainOf = game; this.place = i; this.brain = this.win = null; }
      // They think with the game's own map, but see what their screen shows.
      if (i >= 0 && snapshot.players[i]?.id === id && snapshot.objective) {
        this.brain ??= person(game, 1 + id * 31, i);
        const players = snapshot.players.slice();
        players[i] = predictor.current;
        frame = this.brain.play(led(game, { ...snapshot, players }));
        if (this.wins) { const { brain } = this; brain.gaze = null; frame = (this.win ??= contender(game, i))(frame, (yaw) => { brain.gaze = [yaw, 0]; }); }
      }
    }
    frame = quantizeInput({ ...frame, seq: ++this.seq });
    this.mirror.step(frame);
    // As in core/game.ts: before it goes out, from what he last saw of himself.
    if (predictor.current) { Object.assign(this.ctx, { snapshot, local: { state: predictor.current } }); predictLocalShot(this.ctx, frame, (e) => { this.shots.push({ weapon: e.weapon, early: true }); this.fired?.(frame.seq, e); }); }
    if (predictor.current) { this.expected.set(this.seq, structuredClone(predictor.current)); this.expected.delete(this.seq - 90); }
    this.net.send(frame);
  }

  private trail: Vec3[] = [];
  readonly worst: { t: number; jerk: number; what: string }[] = [];
  /** Frames in which the picture jerks: his own speed changes by more than 9 m/s from one to the next, which nothing in the game does to him. And the worst, in metres. */
  readonly jerks = { frames: 0, riding: 0, on: 0, foot: 0, worst: 0, seat: 0 };
  /** What the eye would notice. */
  private watch(at: Readonly<Vec3>, blend: number) {
    const me = this.mirror.predictor.current;
    if (!me || !this.snapshot) return;
    this.trail.push([...at]);
    if (this.trail.length > 3) this.trail.shift();
    const [a, b, c] = this.trail, { jerks } = this;
    jerks.frames++;
    if (me.vehicle !== null) jerks.riding++;
    const car = me.vehicle !== null && this.snapshot.vehicles.find((v) => v.id === me.vehicle), was = car && this.previous?.vehicles.find((v) => v.id === car.id);
    if (car && was) {
      const seat = Math.hypot(...car.position.map((v, i) => was.position[i] + (v - was.position[i]) * blend - at[i]));
      if (seat > 3.5) this.miss('sits more than 3.5 m from the middle of his car');
    }
    if (!c || this.evening.time.now - this.brought < 1500) return;
    const jerk = Math.hypot(...c.map((v, i) => v - 2 * b[i] + a[i]));
    if (jerk < 0.15) return;
    if (me.vehicle !== null) jerks.on++; else jerks.foot++;
    if (this.worst.push({ t: this.evening.time.now, jerk, what: me.vehicle !== null ? (this.net.vehicle?.occupants[0] === this.net.playerId ? 'driving' : 'riding along') : me.stunt?.kind ?? me.stance }) > 400) this.worst.shift();
    if (jerk > jerks.worst && jerk < 20) jerks.worst = jerk;
  }

  /** How far the server's answer pulls this player, and what he was doing. */
  private judge(was: PlayerState) {
    const { predictor } = this.mirror, now = predictor.current!, metres = predictor.lastError;
    // Shown like a friend, not guessed. What the eye sees of it is in `jerks`.
    if (metres < 0.02 || inOtherHands(now) || inOtherHands(was)) return;
    const t = this.evening.time.now;
    let why = 'on foot';
    // Who rides along is drawn where the car is, see Mirror.show.
    if (now.vehicle !== null && now.vehicle === was.vehicle) return;
    if (t - this.brought < 1500 || this.brings()) why = 'put somewhere';
    else if (now.vehicle !== was.vehicle) why = 'getting in or out';
    else if (now.vehicle !== null) return;
    // The use key started a different walk on one side, or one of them stopped early.
    else if (!now.boards !== !was.boards) why = 'setting out for a door';
    else if (now.stance === 'dead' || was.stance === 'dead') why = 'dead';
    else if (now.stunt || was.stunt) why = `stunt ${(now.stunt ?? was.stunt)!.kind}`;
    else if (now.hooked !== undefined || was.hooked !== undefined) why = 'on the hook';
    else if (now.draggedBy !== undefined || was.draggedBy !== undefined) why = 'dragged';
    else if (now.dragging !== undefined || was.dragging !== undefined) why = 'dragging';
    else if (now.swept || was.swept) why = 'carried by a crowd';
    else if (now.floored || was.floored) why = 'knocked over';
    else if (now.netTicks || was.netTicks) why = 'in a net';
    else if (now.crush || was.crush) why = 'in a crowd';
    else if (now.stance === 'downed') why = 'downed';
    else if (now.deck !== undefined || was.deck !== undefined) why = 'on a vehicle';
    else if (this.level.world.course && this.level.world.course.under(now.position, this.level.world.course.now) >= 0) why = 'on a moving piece';
    else if (now.swimming || was.swimming) why = 'swimming';
    else if (now.motion?.action === 'ladder' || was.motion?.action === 'ladder') why = 'on a ladder';
    else if (now.parked?.length) why = 'beside a vehicle';
    this.pulls.push({ t, who: this.n, metres, why, at: now.position.map((v) => Math.round(v * 10) / 10) as Vec3, first: this.differs() });
  }
  private differs() {
    const { self } = this.net, mine = self && this.expected.get(self.ackSeq);
    if (!self || !mine) return 'inputs were lost or folded';
    const out: string[] = [], r = (v: unknown) => JSON.stringify(v, (_, x) => (typeof x === 'number' ? Math.round(x * 100) / 100 : x));
    for (const key of ['position', 'velocity', 'motion', 'stance', 'health', 'stroll', 'crush', 'swept', 'floored', 'swimming', 'deck', 'stunt', 'use', 'vehicle', 'dragging', 'netTicks', 'clock'] as const) if (!alike(mine[key], self[key])) out.push(`${key} ${r(mine[key])} -> ${r(self[key])}`);
    return out.join('; ') || 'the same';
  }
  /** The event can arrive after the state. */
  private brings() { for (const t of this.evening.truths.values()) if (t.events.some((e) => (e.type === 'brought' || e.type === 'moved') && e.player === this.net.playerId) && this.evening.room['tick'] - t.tick < 45) return true; return false; }

  private count() {
    if (!this.net) return;
    const s = this.net.stats, total = s.bytesDown + s.packets * 44, was = this.counted.bytes + this.counted.packets * 44;
    this.bytes.push(Math.max(0, total - was));
    this.counted = { bytes: s.bytesDown, packets: s.packets };
  }
  private miss(what: string) { this.wrong.set(what, (this.wrong.get(what) ?? 0) + 1); }
  /** Whether the picture is the one the server had at that tick. */
  private compare(s: Snapshot) {
    const truth = this.evening.truths.get(s.tick);
    if (!truth) return;
    const me = truth.players.find((p) => p.id === this.net.playerId);
    if (!me) return;
    this.miss('looked');
    const far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    for (const p of truth.players) {
      if (p.id === me.id) continue;
      const q = s.players.find((x) => x.id === p.id);
      if (!q) this.miss('a friend is missing'); else if (far(q.position, p.position) > 0.5) this.miss('a friend is more than 0.5 m away from his place');
      if (q && q.stance !== p.stance && (q.stance === 'downed' || p.stance === 'downed')) this.miss('a friend is down, or not');
    }
    for (const c of truth.vehicles) {
      const q = s.vehicles.find((x) => x.id === c.id);
      // The one he sits in is shown as new as it can be.
      if (!q) this.miss('a vehicle is missing'); else if (c.id !== me.vehicle && far(q.position, c.position) > 1) this.miss('a vehicle is more than 1 m away from its place');
    }
    const v = s.soldiers, seen = new Set<number>();
    for (let i = 0; i < v.count; i++) {
      seen.add(v.id[i]);
      const at = truth.soldiers.get(v.id[i]);
      if (!at) { this.miss('a soldier who is not there'); continue; }
      const d = far(at, me.position);
      if (d < 60 && far([v.x[i], v.y[i], v.z[i]], at) > 0.6 + d * 0.01) this.miss('a soldier near by is in the wrong place');
    }
    for (const [id, at] of truth.soldiers) if (!seen.has(id) && far(at, me.position) < 60) this.miss('a soldier near by is missing');
    const w = truth.world;
    if (w.objective !== undefined && w.objective?.id !== s.objective?.id) this.miss('another act');
    for (const key of ['told', 'props', 'course', 'heroSets', 'ladders', 'weather', 'weaponsLowered', 'bossPhase'] as const)
      if (!alike(w[key], s[key])) this.miss(`${key} differ`);
    // The walls he walks against. A wall falls when its event is shown, and that is up to a second later on a bad line.
    if (s.tick % 150 === 0) this.walls();
  }
  private walls() {
    const mine = this.level.world, its = this.evening.game.world;
    if (mine.hp.length !== its.hp.length) { this.miss('another town'); return; }
    let extra = 0;
    for (let i = 0; i < its.hp.length; i++) if ((mine['standing'] as (i: number) => boolean).call(mine, i) !== (its['standing'] as (i: number) => boolean).call(its, i)) extra++;
    if (extra) this.miss('walls that stand here and not there, or the other way round');
    this.wallsApart = Math.max(this.wallsApart, extra);
  }
  wallsApart = 0;
}
/** Equal within the exactness of the wire. */
function alike(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= Math.max(0.07, Math.abs(a) * 0.003);
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return (a ?? null) === (b ?? null);
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) if (!alike((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])) return false;
  return true;
}
