import { packTick, tuck } from './pack.ts';
import { salvage } from './salvage.ts';
import { easeTick } from './ease.ts';
import { remember } from './told.ts';
import { holdTick } from './blocks.ts';
import { crewTick } from './crew.ts';
import { voicesTick } from './voices.ts';
import { jobTick } from './jobs.ts';
import { leaveTick } from './entrance.ts';
import { answersTick } from './answers.ts';
import { habitsTick, recall, tell } from './habits.ts';
import { initialSets, applyHeroSets } from './hero-sets.ts';
import { approach } from './approach.ts';
import { parkingTick } from './parked-combat.ts';
import { treesTick } from './trees.ts';
import { ghostsOf } from './ghost-trunks.ts';
import type { InputFrame, PlayerId, SessionConfig, SimEvent, Snapshot, Vec3, VehicleState } from '../shared/types.ts';
import { MAX_PLAYERS } from '../shared/constants.ts';
import { authority, forgetEngine } from './authority.ts';
import { onGrid, newMotion } from '../shared/movement.ts';
import { WEAPON_STATS } from '../shared/weapons.ts';
import { comesWith } from '../shared/supplies.ts';
import { loadCityTile } from '../shared/city-load.ts';
import { loadHeight, type HeightField } from '../shared/height.ts';
import type { CompiledBuilding, Panel } from '../shared/city.ts';
import { appendStructures, settle } from './structures.ts';
import { beginSet, setTick } from './stage-set.ts';
export { appendStructures, missionStructures } from './structures.ts';
import { waterTick } from './water.ts';
import { installUnder } from '../shared/under.ts';
import { sought, torches } from './lost.ts';
import { breath, underTick, unseen } from './under.ts';
import { peopleTick, setDown, withdrawReserves } from './roles.ts';
import { reserves } from './reserves.ts';
import { trailTick } from './continuity.ts';
import { direct, hunt, press } from './director.ts';
import { comeBack, goAway, keepSafe, type Away } from './away.ts';
import { standingRoom } from './standing-room.ts';
import { disown, giveBack, risen } from './guns.ts';
import { actTick, mapTick, remap, retryAct, sound, startActs } from './acts.ts';
import type { Land } from './land.ts';
import { errandTick } from './errands.ts';
import { gestures } from './gesture.ts';
import { pastimes } from './pastime.ts';
import { specialistTick } from './specialists.ts';
import { armyTick } from './army.ts';
import { stable } from './horse.ts';
import { leaveLanes, takeLanes } from './lanes.ts';
import { leaveRanks, takeRanks } from './ranks.ts';
import { leaveGlances, takeGlances } from './glance.ts';
import { leaveShock, takeShock } from './shock.ts';
import { brushed, maimedList, tellBodies } from './body.ts';
import { meetCars, meetFolk, meetMen } from './cars.ts';
import { jostleTick, stoodAt } from './jostle.ts';
import { hoofTick } from './hoof.ts';
import './groups/index.ts';
import { finite, places } from './finite.ts';
import { Faults } from './fault.ts';
import { dustTick, houseDust } from './gust.ts';
import { dreadTick } from './dread.ts';
import { heedTick } from './heed.ts';
import { beginPieces, heaveTick, stayAboard } from './heave.ts';
import { restTick } from './rest.ts';
import { laden } from './truck.ts';
import { Course } from '../shared/course.ts';
import { foresee } from '../shared/blow.ts';
import { hazards, hurt, wound } from './combat.ts';
import type { Mission } from './mission.ts';
import { Crowd } from './navigation.ts';
import { inventory, playerTick } from './players.ts';
import { tellOffer } from './offers.ts';
import { tellWay } from './way.ts';
import { Runtime } from './runtime.ts';
import { initial, LIMIT, type State } from './state.ts';
import { letGo } from './drag.ts';
import { enter, drive, exit, parkedFootprints } from './vehicles.ts';
import { World } from './world.ts';
import { Walls } from './panels.ts';
export { emptySoldiers } from './state.ts';
export type {
  Mission,
  Action,
  MissionContext,
  Spawn,
  Objective,
  ReadyEarly,
  Contingent,
  Director,
  Encounter,
  Prop,
  BossPhase,
  TrucePose,
  BossRole,
  PersonKind,
  Posture,
  Act,
  Beat,
  Group,
  Pressure,
  Area,
} from './mission.ts';

type Member = SessionConfig['players'][number];
export interface SimOptions {
  cityIndex?: import('../shared/city.ts').CityIndex;
  parked?: import('../shared/parked.ts').ParkedFile;
  /** vegetation/trunks.bin and city/ground/props.bin */
  trunks?: ArrayBufferLike;
  props?: ArrayBufferLike;
  mission?: Mission;
  buildings?: readonly CompiledBuilding[];
  tiles?: readonly ArrayBufferLike[];
  ground?: HeightField | ArrayBufferLike;
  capacity?: number;
}
export interface Checkpoint {
  /** A room can give an empty slot to another player, even with the same character. */
  departures?: Record<number, number>;
  mission: string;
  state: State;
}
export interface Sim {
  input(player: PlayerId, frame: InputFrame, moves?: readonly InputFrame[]): void;
  /** Borrowed until next tick. Copy before storing or queueing asynchronously. */
  tick(): { snapshot: Snapshot; events: SimEvent[] };
  join(member: Member): boolean;
  leave(id: PlayerId): void;
  save(): Checkpoint;
  restore(checkpoint?: Checkpoint): void;
}
const missions = new Map<string, Mission>();
export function registerMission(mission: Mission) {
  missions.set(mission.id, mission);
}

/** Ticks from the first crack until it lets go. Falling takes it another half a second for each storey: time to run out from under it. */
const CREAKS = 45;
/** What a mission brings down has been told by the mission, and everybody in the scene moves by it: as long as ever, and it strikes when it lets go. */
const STAGED = 30;
/** What a falling piece takes at most, and ticks until the next one can strike the same person. */
const STRIKES = 50, AGAIN = 90;
const clean = (f: InputFrame) => ({
  moveX: Math.min(1, Math.max(-1, f.moveX || 0)),
  moveY: Math.min(1, Math.max(-1, f.moveY || 0)),
  pitch: Math.max(-1.56, Math.min(1.56, f.pitch || 0)),
  yaw: Number.isFinite(f.yaw) ? f.yaw : 0,
});
export class Game implements Sim {
  lag: { rewind(player: number, id: number, out: Float32Array): boolean; /** Ticks by which it goes back for him. */ depth?(player: number): number; /** The vehicle he saw round him. */ ride?(player: number, vehicle: number): Pick<VehicleState, 'position' | 'rotation'> | null } | null = null;
  past = new Float32Array(4);
  get viewDistance() {
    return this.s.weather === 'fog' ? 95 : this.s.weather === 'mist' ? 180 : 500;
  }
  addPlayer(member: Member) {
    this.join(member);
  }
  removePlayer(id: number) {
    this.leave(id);
  }
  s: State;
  mission: Mission;
  cityIndex?: import('../shared/city.ts').CityIndex;
  world: World;
  crowd = new Crowd();
  autoDrive: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 };
  steering = { x: 0, z: 0, pace: 0 };
  runtime: Runtime;
  /** Where men can walk. Only for missions made of acts. */
  land!: Land;
  events: SimEvent[] = [];
  private checkpoint?: Checkpoint;
  /** Borrowed by the host for serialization only. Its identity changes at each safe point. */
  savedCheckpoint() { return this.checkpoint; }
  private walls: Walls;
  private restored = false;
  /** True only on the tick that restarts a failed checkpoint. A save load
   * also emits restore, but must preserve the saved party and vehicles. */
  retrying = false;
  /** It has made its first step. */
  ran = false;
  private output: { snapshot: Snapshot; events: SimEvent[] };
  private departures: Record<number, number> = {};
  private roster = new Map<number, Member>();
  constructor(config: SessionConfig, opts: SimOptions = {}) {
    this.mission = opts.mission ??
      missions.get(config.mission) ?? {
        id: config.mission,
        start: [0, 0, 0],
        areas: {},
        objectives: [],
      };
    const buildings = [...(opts.buildings ?? [])];
    if (opts.tiles) for (const tile of opts.tiles) buildings.push(...loadCityTile(tile).buildings);
    this.world = new World(
      appendStructures(buildings, this.mission),
      opts.ground && 'byteLength' in opts.ground ? loadHeight(opts.ground) : opts.ground,
      this.mission.ladders,
    );
    this.walls = new Walls(this.world, opts.cityIndex);
    if (opts.parked || this.mission.cars) this.world.installParked(opts.parked ?? null, this.mission);
    if (opts.trunks) this.world.installTrees(opts.trunks, opts.props, ghostsOf(this.mission.id), this.mission.felled);
    installUnder(this.world, this.mission);
    this.s = initial(config.seed, Math.max(0, Math.min(opts.capacity ?? LIMIT, LIMIT)), this.world.hp);
    this.world.syncTrees(this.s.felled);
    this.s.difficulty = config.difficulty ?? 'regular';
    this.world.hiddenHp = this.s.hiddenHp;
    if (this.mission.course || this.mission.acts?.some((a) => a.big)) {
      const course = new Course(this.mission.course ?? {});
      foresee(course);
      this.world.install(course);
      this.s.course = course.state;
    }
    for (const { building, panels, health } of this.mission.stout ?? []) {
      const base = this.world.panelBase(building);
      // Isolated tests may leave the town out.
      if (base !== undefined) for (const p of panels) this.world.hp[base + p] = health;
    }
    this.cityIndex = opts.cityIndex;
    if (opts.cityIndex)
      applyHeroSets(this.world, opts.cityIndex, this.s.heroSets, initialSets(opts.cityIndex, this.mission.id));
    if (this.mission.heroSets) applyHeroSets(this.world, opts.cityIndex, this.s.heroSets, this.mission.heroSets);
    const opening = this.mission.objectives[0];
    this.s.openingHold = !!opening?.holdForInput;
    this.world.ladderState = this.s.ladders = new Array(this.mission.ladders?.length ?? 0).fill(0);
    this.world.boats = this.s.vehicles;
    this.s.flood = this.world.ground?.flood;
    for (const member of config.players) this.join(member);
    this.runtime = new Runtime(this);
    this.runtime.breath = (id) => breath(this, id);
    this.s.director.next = Math.round((this.mission.director?.initialDelay ?? 6) * 30);
    for (const prop of this.mission.props ?? [])
      this.s.props.push({ id: prop.id, position: this.point(prop.at), active: !prop.phase });
    beginSet(this.world, this.mission);
    this.runtime.run(this.mission.setup);
    if (this.mission.acts) startActs(this);
    else if (this.mission.objectives.length) this.runtime.begin(0);
    // Charge the expensive first column rasterization to level loading.
    if (this.world.columns && this.world.boxes.length > 500) {
      for (let i = 0; i < this.s.players.length; i++) {
        const field = this.crowd.flows[i];
        field.update(this.world, ...this.s.players[i].position);
        field.layers?.expand();
      }
    }
    this.s.checkpoint = false;
    if (this.mission.acts || this.mission.objectives.length) this.checkpoint = this.save();
    this.output = {
      snapshot: {
        tick: 0,
        players: this.s.players,
        vehicles: this.s.vehicles,
        soldiers: this.s.army.view,
        objective: this.s.objective,
      },
      events: this.events,
    };
  }
  point(at: string | Vec3) {
    return typeof at === 'string' ? this.mission.areas[at].center : at;
  }
  random() {
    let x = this.s.seed | 0;
    x = Math.imul(x, 1664525) + 1013904223;
    return (this.s.seed = x >>> 0);
  }
  /** Players without a line, and what they had, see away.ts. Not part of a save: a checkpoint does not bring a line back. */
  readonly gone = new Map<number, Away>();
  /** Who has come back since the last tick. */
  readonly back: { id: number; yaw: number }[] = [];
  away(id: number) { goAway(this, id, () => this.removeBody(id, true)); }
  /** False: there is no place for him yet. */
  comeBack(id: number) { return comeBack(this, id); }
  playerIndex(id: number) {
    const ps = this.s.players;
    for (let i = 0; i < ps.length; i++) if (ps[i].id === id) return i;
    return -1;
  }
  /** A different guest can take the same slot between two simulation ticks. */
  slotVersion(id: number) {
    return this.departures[id] ?? 0;
  }
  join(member: Member) {
    const s = this.s,
      i = s.players.length;
    if (i >= MAX_PLAYERS || this.playerIndex(member.id) >= 0) return false;
    this.roster.set(member.id, member);
    // Whoever comes later comes to a friend who is on his feet, or into the car if they are driving. On the road he would only see them leave.
    const friend = s.time ? (s.players.find((q) => q.health > 0 && q.vehicle !== null) ?? s.players.find((q) => q.health > 0) ?? s.players[0]) : undefined;
    // A seated friend's position can be underneath a solid table. A late guest
    // enters at the scene's own free place, and walks to the bench as usual.
    const scene = friend?.stunt?.kind === 'squeeze' && !s.acts.big?.over ? this.mission.acts?.[s.step]?.big : undefined;
    const late = (scene?.steps[s.acts.big?.step ?? -1]?.late ?? scene?.late)?.[i];
    const own = !s.time ? this.mission.starts?.[i] : Array.isArray(late) ? late : undefined;
    const [x, y, z] = own ?? friend?.position ?? this.mission.start;
    const yaw = this.mission.yaw ?? 0,
      side = i % 2 ? 1 : -1;
    let X = own ? x : x + side * Math.ceil(i / 2) * 1.22;
    if (this.world.blocked(X, y, z, 0.31, 1.75)) X = x;
    // On a moving floor an unobstructed offset can be in mid-air. Look
    // for space on the same piece, at its height now, including its tilt.
    const deck = this.world.course;
    const on = deck && friend && friend.vehicle === null && !own ? deck.under(friend.position, s.time) : -1;
    const aboard = on >= 0 && friend ? standingRoom(this, friend.position, s.players.map(p => p.position), 3, on) ?? [...friend.position] as Vec3 : undefined;
    const bare = this.mission.acts && this.mission.weapons?.length === 0;
    const guns = bare
      ? []
      : this.mission.weapons?.length
        ? [...this.mission.weapons]
        : (['pistol', 'pumpShotgun', 'huntingRifle', 'knife'] as const);
    const weapon = guns[0] ?? 'knife',
      ammo = bare ? 0 : WEAPON_STATS[weapon].magazine;
    s.players.push({
      id: member.id,
      character: member.character,
      position: aboard ?? [X, Math.max(y, this.world.groundHeight(X, z, y + 0.41)), z],
      ...(aboard && { clock: s.time }),
      velocity: [0, 0, 0],
      yaw,
      pitch: 0,
      stance: 'stand',
      health: 100,
      use: null,
      weapon,
      ammo,
      reserve: bare ? 0 : comesWith(weapon, this.mission.supplies),
      ...(bare && { unarmed: true }),
      reloading: false,
      aiming: false,
      vehicle: null,
      ackSeq: 0,
      motion: newMotion(),
    });
    s.kit.push(inventory([...guns], yaw, this.mission.supplies));
    recall(this, member.id, member.habits ?? this.mission.habits);
    if (friend && friend.vehicle !== null) enter(this, s.players[i]);
    return true;
  }
  leave(id: number) {
    this.gone.delete(id);
    if (this.roster.delete(id)) this.departures[id] = (this.departures[id] ?? 0) + 1;
    this.removeBody(id);
  }
  private removeBody(id: number, returns = false) {
    const i = this.playerIndex(id);
    // Whoever is only away keeps what is his. When he does not come back it goes, though his body went long ago.
    if (!returns) {
      delete this.s.ease[id];
      disown(this.s, id);
    }
    if (i < 0) return;
    exit(this, this.s.players[i]);
    letGo(this, this.s.players[i]);
    const borne = this.s.players[i].carrying && this.runtime.person(this.s.players[i].carrying!);
    if (borne && borne.mode === 'carry') setDown(this, borne, this.s.players[i].position);
    if (this.s.hook?.player === id) this.s.hook = null;
    const holder = this.s.players.find((q) => q.dragging === id);
    if (holder) letGo(this, holder);
    this.s.players.splice(i, 1);
    this.s.kit.splice(i, 1);
    this.mission.departed?.(this.runtime, id);
  }
  /** `moves`: the steps he takes in this tick, if it is not just this one. A friend's line can be stuck, and then come free. */
  input(id: number, frame: InputFrame, moves?: readonly InputFrame[]) {
    const i = this.playerIndex(id);
    if (i < 0) return;
    if (moves && !(moves.length === 1 && moves[0].seq === frame.seq)) this.s.kit[i].moves = moves.map((m) => ({ ...m, ...clean(m) }));
    else delete this.s.kit[i].moves;
    const f = this.s.kit[i].frame;
    f.seq = frame.seq;
    f.buttons = frame.buttons | 0;
    f.weaponSlot = frame.weaponSlot | 0;
    Object.assign(f, clean(frame));
  }
  /** The game's own checkpoint: whoever goes on and whoever loads it later go on from the very same place, the engine included. */
  save() {
    forgetEngine(this);
    return this.copy();
  }
  /** For whoever only writes it down. The game does not notice: a save from outside made the engine begin anew in the browser, and a recording of that game went another way in the lab. */
  copy() {
    return { mission: this.mission.id, state: structuredClone(this.s), departures: { ...this.departures } };
  }
  /** A saved campaign starts a fresh game. A later wipe must retry this checkpoint too. */
  resumeFrom(checkpoint: Checkpoint) {
    this.restore(checkpoint);
    this.checkpoint = this.save();
  }
  restore(checkpoint = this.checkpoint) {
    if (!checkpoint) return;
    if (checkpoint.mission !== this.mission.id || checkpoint.state.hp.length !== this.world.hp.length)
      throw new Error('Checkpoint level mismatch');
    // A fresh host loading a saved game starts with the departures known at the save.
    if (!this.ran && checkpoint.departures && !Object.keys(this.departures).length) this.departures = { ...checkpoint.departures };
    this.s = structuredClone(checkpoint.state);
    this.world.hp = this.s.hp;
    this.world.hiddenHp = this.s.hiddenHp;
    this.s.drops ??= [];
    this.s.ease ??= {};
    this.world.restoreFalls(this.s.falls);
    this.walls.restore();
    this.world.lot?.sync(this.s.parked, true);
    this.world.syncTrees((this.s.felled ??= []));
    this.world.boats = this.s.vehicles;
    this.world.ladderState = this.s.ladders;
    if (this.world.course && this.s.course) {
      this.world.course.state = this.s.course;
      // Whether a wall has left with its piece is a question about a tick. Asked for the one before the restart, the map would remember a wrong answer.
      this.world.course.now = this.s.time;
    }
    if (this.world.ground && this.s.flood) this.s.flood = Object.assign(this.world.ground.flood, this.s.flood);
    this.world.revision++;
    forgetEngine(this);
    // The ways it has worked out belong to what is being forgotten. Kept, the same checkpoint would go on differently each time.
    this.crowd = new Crowd();
    remap(this);
    for (const k of this.s.kit) delete k.moves;
    for (const p of [...this.s.players]) {
      const member = this.roster.get(p.id);
      if (!member || member.character !== p.character || checkpoint.departures?.[p.id] !== this.departures[p.id]) this.removeBody(p.id);
    }
    for (const id of this.gone.keys()) this.removeBody(id, true);
    for (const member of this.roster.values()) if (this.playerIndex(member.id) < 0 && !this.gone.has(member.id)) this.join(member);
    this.events.length = 0;
    this.restored = true;
  }
  /**
   * Thirty places in the missions put somebody somewhere, and each would have to say so, or online his own machine shows him the jump.
   * So whoever is further away than any step or fall could take him is told here.
   */
  private unsaid(before: { id: number; seat: number | null; at: Vec3 }[]) {
    for (const { id, seat, at } of before) {
      const i = this.playerIndex(id), p = this.s.players[i];
      if (!p || p.vehicle !== seat) continue;
      const steps = Math.max(1, this.s.kit[i].moves?.length ?? 1);
      // In a car he may change seats. What counts is where the car is.
      const [x, y, z] = ((seat === null ? null : this.s.vehicles[seat]) ?? p).position;
      if (Math.hypot(x - at[0], y - at[1], z - at[2]) < 1.3 + 1.2 * steps) continue;
      // He stands there now, on what is there now, and not where it was a few ticks ago.
      if (this.world.course) p.clock = this.s.time;
      if (!this.events.some((e) => e.type === 'brought' && e.player === id)) this.events.push({ type: 'moved', player: id });
    }
  }
  warnFall(building: number, panels: number[], position: Vec3, seed: number, staged = false) {
    const ticks = staged ? STAGED : CREAKS;
    this.s.falls.push({ at: this.s.time + ticks, building, panels, seed, ...(staged && { staged }) });
    this.s.falls.sort((a, b) => a.at - b.at);
    this.events.push({ type: 'collapseWarning', building, panels, position, seed, ticks });
    const base = this.world.panelBase(building);
    if (base !== undefined) {
      const panel = this.world.boxes[base + panels[0]].panel;
      this.events.push({
        type: 'impact',
        position: [position[0], position[1] - panel.half[1], position[2]],
        normal: [0, -1, 0],
        surface: panel.surface,
        energy: 60,
        seed,
      });
    }
  }
  /** A piece has let go. It strikes whoever is under it when it arrives, not when it starts. */
  crush(p: Panel, building?: number, panel?: number) {
    const [x, y, z] = p.center, air = y - p.half[1] - (this.world.groundHeight(x, z, y - 0.3) + 1.7), ticks = air > 0 ? Math.min(45, Math.round(30 * Math.sqrt((2 * air) / 9.8))) : 0;
    if (!ticks || building === undefined || panel === undefined) return this.lands(p);
    // Whoever stands on it, or beside it on the same floor, falls with it. When it arrives he is lower than it was, but it never came down on him.
    const { army: { view: v, hp }, players } = this.s, reach = Math.hypot(p.half[0], p.half[2]) + 2,
      above = (u: number, h: number, w: number) => h >= y && h < y + 4 && Math.hypot(u - x, w - z) < reach, men: number[] = [];
    for (let i = 0; i < v.count; i++) if (hp[i] > 0 && above(v.x[i], v.y[i], v.z[i])) men.push(v.id[i]);
    this.s.drops.push({ at: this.s.time + ticks, building, panel, men, players: players.filter((q) => above(...q.position)).map((q) => q.id) });
  }
  private lands(p: Panel, came?: { men: number[]; players: number[] }) {
    const s = this.s,
      a = s.army,
      b = a.view;
    const [x, y, z] = p.center,
      c = Math.cos(p.yaw),
      sin = Math.sin(p.yaw);
    // Where those are now who came down with it.
    const fell: (readonly [number, number])[] = [];
    for (const q of s.players) if (came?.players.includes(q.id)) fell.push([q.position[0], q.position[2]]);
    for (let i = 0; i < b.count; i++) if (came?.men.includes(b.id[i])) fell.push([b.x[i], b.z[i]]);
    const under = (u: number, h: number, v: number) =>
      h < y && !fell.some((q) => q[0] === u && q[1] === v) &&
      y - h < 12 &&
      Math.abs((u - x) * c - (v - z) * sin) < p.half[0] + 0.36 &&
      Math.abs((v - z) * c + (u - x) * sin) < p.half[2] + 0.36 &&
      !this.world.sheltered(u, h, v, y);
    // Who sat on it has come down with it, and lies on it and not under it..
    const rode = (i: number) => a.thrown[i] > 0 && a.thrownTop[i] > y;
    for (let i = 0; i < b.count; i++)
      if (a.hp[i] > 0 && under(b.x[i], b.y[i], b.z[i]) && !rode(i)) wound(this, i, Math.max(115, p.mass), [0, -9, 0], 'crush');
    for (const player of s.players) {
      if (!under(...player.position)) continue;
      // Of thirty pieces that come down together one strikes him.
      const key = 'crushed/' + player.id, last = s.counters[key];
      if (last !== undefined && s.time >= last && s.time - last < AGAIN) continue;
      s.counters[key] = s.time;
      hurt(this, player, Math.min(STRIKES, p.mass), p.center);
    }
  }
  /** Where people play, see fault.ts. */
  forgiving = false;
  private faults = new Faults();
  /** One part of the tick. `name` begins with "act " if nobody can go on in the mission without it. */
  safe(name: string, run: (g: Game) => void) {
    if (!this.forgiving) return run(this);
    try { run(this); } catch (error) { this.faults.note(name, error); }
  }
  // These phases read the moving floors and doors many times but never move them.
  // Sample each phase separately. The mission can move pieces between them.
  private onCourse(run: (g: Game) => void) {
    const course = this.world.course;
    if (course?.def.pieces?.length) course.sampleTops(() => run(this));
    else run(this);
  }
  tick() {
    this.ran = true;
    remember(this);
    if (this.output.snapshot.tick !== 0) this.events.length = 0;
    this.retrying = this.s.retry;
    if (this.retrying) {
      const retries = this.s.director.recovering + 1,
        again = this.s.acts.retries + 1,
        { said } = this.s.acts,
        { ease } = this.s,
        lost = this.s;
      this.safe('restore', () => this.restore());
      this.s.retry = false;
      // The players remember what came before they fell. So nothing of that comes first now.
      this.s.acts.said = said;
      // And how it went for them.
      this.s.ease = ease;
      this.s.director.recovering = retries;
      withdrawReserves(this);
      giveBack(this, lost);
      if (this.mission.acts) retryAct(this, again);
      // A save can contain an arrow in flight or a half-finished attack.
      // Give a solo player time to leave the checkpoint under their own power.
      if (retries >= 2 && this.s.players.length === 1) {
        const a = this.s.army;
        const player = this.s.players[0];
        if (player.health > 0) player.health = 100;
        this.s.director.nextVolley = this.s.time + 180;
        this.s.missiles = this.s.missiles.filter((m) => !m.enemy);
        for (let i = 0; i < a.view.count; i++) {
          if (!a.hp[i] || a.view.pose[i] || a.boss[i] || a.view.engine[i]) continue;
          a.wind[i] = a.special[i] = 0;
          a.delay[i] = Math.max(a.delay[i], 75 + (a.view.look[i] % 75));
        }
      }
    }
    if (this.restored) {
      this.restored = false;
      this.events.push({ type: 'mission', id: this.mission.id, phase: 'restore' });
    }
    const s = this.s;
    if (s.step !== 0) s.openingHold = false;
    if (s.openingHold) {
      // Let the party take in the opening before an authored ambush starts.
      // Looking around alone never counts as accepting the fight.
      for (const kit of s.kit) {
        const f = kit.frame;
        if (Math.abs(f.moveX) + Math.abs(f.moveY) > 0.15 || f.buttons) {
          s.openingHold = false;
          break;
        }
      }
    }
    for (const { id, yaw } of this.back.splice(0)) this.events.push({ type: 'brought', player: id, yaw });
    s.time++;
    s.noise = 0;
    const before = s.players.map((p) => ({ id: p.id, seat: p.vehicle, at: [...((p.vehicle === null ? null : s.vehicles[p.vehicle]) ?? p).position] as Vec3 }));
    const kept = places(this);
    this.safe('pieces', beginPieces);
    this.safe('stoodAt', stoodAt);
    for (let i = 0; i < s.players.length; i++) this.safe('pack', (g) => packTick(g, i));
    for (let i = 0; i < s.players.length; i++) this.safe('player', (g) => playerTick(g, i));
    if (this.world.under) this.safe('underTick', underTick);
    this.safe('heaveTick', heaveTick);
    this.safe('heedTick', heedTick);
    this.safe('restTick', restTick);
    while (s.falls.length && s.falls[0].at <= s.time) {
      const fall = s.falls.shift()!;
      this.safe('fall', (g) => {
        g.world.settle(g, fall.building, fall.panels, fall.seed, fall.staged);
        houseDust(g, fall.building, fall.panels);
      });
    }
    if (s.dust.length) this.safe('dustTick', dustTick);
    if (s.drops.length) {
      const down = s.drops.filter((d) => d.at <= s.time);
      if (down.length) s.drops = s.drops.filter((d) => d.at > s.time);
      for (const d of down) {
        const base = this.world.panelBase(d.building);
        if (base !== undefined) this.safe('piece', () => this.lands(this.world.boxes[base + d.panel].panel, d));
      }
    }
    this.safe('drive', drive);
    // Before anybody aims at them, and again before anybody is told.
    finite(this, kept);
    if (this.world.lot) this.safe('parkingTick', parkingTick);
    if (this.world.trees) this.safe('treesTick', treesTick);
    this.safe('peopleTick', peopleTick);
    this.safe('errandTick', errandTick);
    if (s.props.length)
      for (const car of s.vehicles) if (Math.abs(car.speed) > 3) this.safe('car touches', (g) => g.runtime.interact(car.position, 'vehicle'));
    this.safe('laden', laden);
    this.safe('hazards', (g) => unseen(g, 1, hazards));
    this.safe('mapTick', mapTick);
    if (!s.openingHold) {
      this.safe('army', (own) => sought(own, (g) => {
        g.safe('specialists', specialistTick);
        g.safe('soldiers', (game) => game.onCourse(armyTick));
      }));
      this.safe('stayAboard', stayAboard);
    }
    this.safe('leaveGlances', leaveGlances);
    this.safe('leaveShock', leaveShock);
    this.safe('leaveRanks', leaveRanks);
    this.safe('leaveLanes', leaveLanes);
    this.safe('waterTick', waterTick);
    if (!s.openingHold) {
      this.safe('habitsTick', habitsTick);
      this.safe('answersTick', answersTick);
      this.safe('jobTick', jobTick);
      this.safe('leaveTick', leaveTick);
      if (this.mission.acts) {
        this.safe('crewTick', crewTick);
        this.safe('holdTick', holdTick);
      }
      if (this.mission.acts) {
        this.safe('trailTick', trailTick);
        this.safe('press', press);
        this.safe('hunt', hunt);
      }
      else {
        this.safe('direct', direct);
        this.safe('reserves', reserves);
      }
    }
    if (this.mission.acts) this.safe('actTick', actTick);
    else if (s.objective && !s.openingHold) this.safe('objective', (g) => g.runtime.advance());
    else if (s.openingHold) s.since = s.time;
    this.safe('dreadTick', dreadTick);
    this.safe('salvage', salvage);
    this.safe('easeTick', easeTick);
    this.safe('takeLanes', takeLanes);
    this.safe('takeRanks', takeRanks);
    this.safe('takeShock', takeShock);
    this.safe('stable', stable);
    if (this.mission.acts) this.safe('pastimes', pastimes);
    // Whoever has knelt gets up again, also where the mission forgets to ask. A second call in the same tick costs nothing.
    if ((s as { gestures?: unknown }).gestures) this.safe('gestures', gestures);
    this.safe('takeGlances', takeGlances);
    this.safe('hoofTick', hoofTick);
    this.safe('jostleTick', jostleTick);
    if (s.vehicles.length) {
      this.safe('meetCars', meetCars);
      this.safe('meetMen', meetMen);
      this.safe('meetFolk', meetFolk);
      this.safe('brushed', brushed);
    }
    this.safe('keepSafe', keepSafe);
    this.safe('authority', (game) => game.onCourse(authority));
    this.safe('tellBodies', tellBodies);
    this.safe('tell', tell);
    // Mission hooks can govern the motor after the physics step.
    finite(this, kept);
    for (const v of s.vehicles) v.driveSpeed = v.speed;
    this.safe('parkedFootprints', parkedFootprints);
    this.safe('risen', risen);
    for (let i = 0; i < s.players.length; i++) this.safe('tuck', (g) => tuck(g, i));
    // Everybody is where he will be, and everything has been said that the stage goes by. Before the save, so that it is in it.
    remember(this);
    this.safe('setTick', setTick);
    // The same walls as the client has: one that forgot to ask held who had lifted the bar of 6 already.
    this.safe('settle', (g) => settle(g.world, g.mission.structures, g.s.props));
    if (this.checkpoint && s.players.length) {
      let dead = true;
      for (let i = 0; i < s.players.length; i++)
        if (s.players[i].stance !== 'dead') {
          dead = false;
          break;
        }
      // Friends on the ground cannot help each other.
      const helpless = s.players.length > 1 && s.players.every((p) => p.health <= 0);
      s.wiped = helpless ? s.wiped + 1 : 0;
      // Behind the last picture nobody goes back to a checkpoint any more.
      const over = s.step > 0 && s.step >= (this.mission.acts ?? this.mission.objectives).length;
      if ((dead || s.wiped >= 60) && !over) s.retry = true;
    }
    if (s.checkpoint && (!this.mission.acts || sound(this) || s.acts.big?.save)) {
      s.checkpoint = false;
      s.acts.lastSave = s.time;
      if (s.acts.big) s.acts.big.save = false;
      // One retry affects a single checkpoint. Multiple wipes keep the
      // remaining solo mission on a slower volley cadence.
      if (s.director.recovering < 2) s.director.recovering = 0;
      for (const k of s.kit) k.self = true;
      this.safe('save', () => { this.checkpoint = this.save(); });
    }
    this.safe('unsaid', () => this.unsaid(before));
    this.safe('voicesTick', voicesTick);
    // Others have moved them since their step.
    for (const p of s.players) onGrid(p);
    this.safe('walls', () => this.walls.check(this.events, s.heroSets));
    for (let i = 0; i < s.players.length; i++) this.safe('hands', (g) => tellOffer(g, i));
    this.safe('way', (game) => game.onCourse(tellWay));
    const snap = this.output.snapshot;
    snap.weaponsLowered = s.weaponsLowered;
    if (this.cityIndex) snap.heroSets = s.heroSets;
    snap.tick = s.time;
    snap.players = s.players;
    snap.soldiers = s.army.view;
    snap.vehicles = s.vehicles;
    if (this.world.lot) snap.parked = s.parked;
    if (s.felled.length) snap.felled = s.felled;
    else delete snap.felled;
    if (s.tipped?.length) snap.tipped = s.tipped;
    else delete snap.tipped;
    this.safe('approach', (g) => { snap.objective = approach(g); });
    if (snap.objective) snap.objective.startTick = s.since;
    snap.pickups = s.pickups;
    snap.fires = s.fires;
    snap.weather = s.weather;
    snap.hour = s.hour;
    snap.people = s.people;
    snap.tanks = s.tanks;
    snap.maimed = maimedList(this);
    snap.phones = s.phones;
    snap.ladders = s.ladders;
    snap.flood = s.flood;
    if (s.course) snap.course = s.course;
    snap.duel = s.duel;
    snap.props = s.props;
    snap.bossPhase = this.runtime.phase;
    snap.smoke = s.smoke;
    snap.birds = s.birds;
    snap.lightsOut = s.lightsOut;
    remember(this);
    snap.told = s.told;
    if (this.world.under) this.safe('torches', (g) => torches(g, snap));
    if (this.forgiving) this.faults.settle(this);
    return this.output;
  }
}
export async function createSim(config: SessionConfig, options?: SimOptions): Promise<Game> {
  return new Game(config, options);
}
