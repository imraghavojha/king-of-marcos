import type { Drop } from './drop.ts';
import { ANIMS, UNITS } from '../shared/constants.ts';
import type {
  InputFrame,
  SimEvent,
  Snapshot,
  SoldierView,
  UnitId,
  Vec3,
  VehicleState,
  WeaponId,
  WeatherId,
} from '../shared/types.ts';
import type { Engine } from './mission.ts';
import { crowdings, nerves, routes, throws } from './fields.ts';
import type { Difficulty, Guard } from './pressure.ts';
import type { Ease } from './ease.ts';
import type { Ways } from './ways.ts';
import type { Wall } from './walls.ts';
import type { Cast } from './front.ts';
import type { Squad as Few } from './squad.ts';
import type { Herd } from './herd.ts';
import type { Control } from './control.ts';
import { crewState } from './crew.ts';
import type { Fed } from './feed.ts';
import type { BandState } from './bands.ts';

export const LIMIT = 3000,
  ACTIVE = 800;
export const engines: Engine[] = ['trebuchet', 'ballista', 'ram', 'siegeTower', 'mantlet'];
export const anim = Object.fromEntries(ANIMS.map((a, i) => [a, i])) as Record<(typeof ANIMS)[number], number>;
export const unit = Object.fromEntries(UNITS.map((u, i) => [u, i])) as Record<UnitId, number>;

export function emptySoldiers(capacity: number) {
  return {
    count: 0,
    id: new Uint16Array(capacity),
    unit: new Uint8Array(capacity),
    anim: new Uint8Array(capacity),
    phase: new Float32Array(capacity),
    x: new Float32Array(capacity),
    y: new Float32Array(capacity),
    z: new Float32Array(capacity),
    yaw: new Float32Array(capacity),
    look: new Uint16Array(capacity),
    flags: new Uint8Array(capacity),
    shield: new Uint8Array(capacity),
    engine: new Uint8Array(capacity),
    pose: new Uint8Array(capacity),
    water: new Uint8Array(capacity),
  } satisfies SoldierView;
}
export function army(capacity: number) {
  const f = () => new Float32Array(capacity),
    u = () => new Uint16Array(capacity);
  return {
    view: emptySoldiers(capacity),
    boss: new Uint8Array(capacity),
    diver: new Uint8Array(capacity),
    air: u(),
    deck: u(),
    /** The piece of the course he stands on, plus one. See heave.ts. */
    aboard: new Uint8Array(capacity),
    hp: f(),
    max: f(),
    vx: f(),
    vz: f(),
    vy: f(),
    /** How fast he goes, since which tick, and for how many ticks without looking up. See legs.ts. */
    goX: f(),
    goZ: f(),
    goAt: new Uint32Array(capacity),
    goFor: new Uint8Array(capacity),
    /** The same for somebody whom a scene or a boss's plan leads. */
    ledV: f(),
    ledAt: new Uint32Array(capacity),
    /** The last step in which the mission walked him, see hand.ts. */
    handAt: new Uint32Array(capacity),
    /** Until then he is not held: the mission had only corrected his place (hand.ts). */
    handFree: new Uint32Array(capacity),
    morale: f(),
    wind: u(),
    delay: u(),
    /** The solo player must see him before an ordinary shot. A called shot has its own warning. */
    aimAfter: new Uint32Array(capacity),
    stun: u(),
    burn: u(),
    group: u(),
    rank: f(),
    passive: u(),
    panic: u(),
    target: new Float64Array(capacity),
    preference: new Uint8Array(capacity),
    orders: u(),
    turnX: f(),
    turnZ: f(),
    aimX: f(),
    aimY: f(),
    aimZ: f(),
    climb: u(),
    jam: u(),
    anchorX: f(),
    anchorY: f(),
    anchorZ: f(),
    wayX: f(),
    wayZ: f(),
    progress: new Uint32Array(capacity),
    attempt: u(),
    detour: u(),
    /** Squares he still walks from centre to centre, and the next one. See recovery.ts. */
    rail: u(),
    railTo: new Int32Array(capacity),
    stalls: u(),
    paths: new Map<number, Float32Array>(),
    sentry: u(),
    rage: u(),
    special: u(),
    ally: new Int16Array(capacity).fill(-1),
    loot: u(),
    disabled: u(),
    lastAction: u(),
    hideX: f(),
    hideZ: f(),
    shelter: new Uint32Array(capacity),
    carUntil: new Uint32Array(capacity),
    coverX: f(),
    coverZ: f(),
    coverUntil: new Uint32Array(capacity),
    drag: u(),
    dragTime: u(),
    dragSide: f(),
    pile: u(),
    /** Already detached from combat, even if still walking through a squad's former positions. */
    exiting: u(),
    away: [] as number[],
    /** Time of actual death, plus one. Zero includes scripted departures. */
    fallen: new Uint32Array(capacity),
    /** The `fallen` of whoever has been searched for rounds. Another man in this slot has another time. */
    searched: new Uint32Array(capacity),
    deployed: new Uint8Array(capacity),
    ...nerves(capacity),
    ...crowdings(capacity),
    ...routes(capacity),
    ...throws(capacity),
    groups: [''],
    /** Slots of fallen men set aside for the group that is being spawned, and the last number given to such a man. */
    run: null as [number, number] | null,
    serial: LIMIT,
  };
}
export type Army = ReturnType<typeof army>;
export type Cause = Extract<SimEvent, { type: 'soldierDeath' }>['cause'];
export type Part = Extract<SimEvent, { type: 'soldierHit' }>['part'];
export type Blast = Extract<SimEvent, { type: 'explosion' }>['kind'];
export type Missile = Extract<SimEvent, { type: 'projectile' }>['kind'];
export interface Projectile {
  owner?: number;
  id?: number;
  kind: Missile;
  blast?: Blast;
  position: Vec3;
  velocity: Vec3;
  gravity: number;
  ticks: number;
  damage: number;
  radius: number;
  enemy: boolean;
  from: Vec3;
  pierced: number;
}
export interface Inventory {
  /** Raw keys for the pack. The rest of the game only gets the controls left over. */
  packKeys?: number;
  stowed?: number;
  packHealth?: number;
  frame: InputFrame;
  /** The steps of this tick, when it is not just the one in `frame`. */
  moves?: InputFrame[];
  /** Until this tick whoever he drags may lag behind. */
  late?: number;
  previous: number;
  slot: number;
  guns: WeaponId[];
  clips: number[];
  spare: number[];
  cooldown: number;
  reload: number;
  stage: number;
  /** Guns left half loaded: 1 the empty magazine is out, 2 the full one is in and not yet chambered. The same rule as `Loader` in src/client/combat/handling.ts. */
  half?: Partial<Record<WeaponId, 1 | 2>>;
  /** He is down or has just got up: the slot he had in his hand as he fell. */
  fell?: number;
  /** From the gun he dropped then to where he fell, right and back in the world: it lies beside him, and his way back to it counts from there. */
  beside?: [number, number];
  /** His line was gone and he has just come back: until this tick nothing takes him below this. */
  safe?: { until: number; health: number };
  /** The pistol among his guns is only the one that comes out when he has none. He did not bring or find it. */
  lent?: true;
  /** The fall he is in (drop.ts). */
  drop?: Drop;
  streak: number;
  since: number;
  bleed: number;
  rescue: number;
  /** What the prompt shows, and what he has had hold of since he pressed the use key. See offers.ts. */
  on?: import('../shared/types.ts').Thing;
  grip?: import('../shared/types.ts').Thing | 'spent';
  /** On his way to it: how near he has come, and for how many ticks he has not come nearer. */
  nears?: [far: number, stuck: number];
  /** One press at something farther off than his arm: the thing, which waits until he has walked up to it, and the same two numbers. */
  goes?: { on: number; /** It is a gun on the ground: which, and where it lay last. Their numbers change whenever one is taken. */ gun?: { reward: string; at: Vec3 }; far: number; stuck: number; /** Ticks he has left for it. */ left?: number; short?: boolean };
  /** Until when a press counts that found nothing: he was half a step too soon. */
  early?: number;
  no?: { why: NonNullable<import('../shared/types.ts').PlayerState['no']>; until: number };
  /** Ticks he has stood still with a friend by the collar, and the tick he lifted somebody. */
  still: number;
  lifted: number;
  /** Nobody can knock him over before this tick. Ticks spent on somebody who passed out. */
  sure: number;
  tend: number;
  /** Ticks for which he has held a brick to somebody's pedal. */
  jam: number;
  self: boolean;
  grenades: number;
  /** He has asked for a throw: the tick he pressed, and how long his arm still goes back. */
  lob?: { at: number; left: number };
  netSafe: number;
  lastFirearm: number;
  /** swapGun() in guns.ts: the slot his own machine still asks for, the one he has instead, and whether his machine knows. */
  swap?: { from: number; to: number; known?: true };
  meleeTick: number;
  fireTick: number;
  hits: [number, number];
}
export interface Car extends VehicleState {
  /** Its driver got off in this tick, having come with so many steps. It still takes them, or it would fall behind the ground it stands on. */
  owes?: number;
  route?: Vec3[];
  waypoint?: number;
  cruise?: number;
  slip?: number;
  tag?: string;
  yaw: number;
  speed: number;
  /** Nobody is in it and it stood when something ran into it: its handbrake is on. */
  parks?: boolean;
}
export function initial(seed: number, capacity: number, hp: Float32Array) {
  return {
    seed,
    time: 0,
    heroSets: {} as import('../shared/city.ts').HeroSets,
    hiddenHp: new Map<number, number>(),
    openingHold: false,
    approach: {
      ladder: false,
      origin: [0, 0, 0] as Vec3,
      pressing: 0,
      marker: null as Vec3 | null,
      until: 0,
      markerState: null as Snapshot['objective'],
    },
    weaponsLowered: false,
    allowRaise: true,
    /** `staged`: brought down by the mission. */
    falls: [] as { at: number; building: number; panels: number[]; seed: number; staged?: boolean }[],
    /** Pieces in the air: when each arrives, and who fell with it. */
    drops: [] as { at: number; building: number; panel: number; men: number[]; players: number[] }[],
    army: army(capacity),
    difficulty: 'regular' as 'easy' | 'regular' | 'hard',
    // By player id.
    guards: {} as Record<number, Guard>,
    /** How each of them is doing. See ease.ts. */
    ease: {} as Record<number, Ease>,
    /** The mission has said that cars do nothing to players on foot. See cars.ts. */
    softCars: false,
    /** [vehicle, share of its speed it owes for somebody on foot], from the last tick. See bump() in cars.ts. */
    bumps: [] as [id: number, share: number][],
    /** Where every car was at the end of the last tick, x and z by its id. */
    carsWere: {} as Record<number, [x: number, z: number]>,
    /** The one man, if any, who has had enough. See mercy.ts. */
    mercy: { next: 1200, slot: -1, id: 0, friend: -1, friendId: 0, kind: '', since: 0, leaves: 0, to: [0, 0, 0] } as import('./mercy.ts').Mercy,
    /** For each player and contingent, by player id times 8 plus contingent. See manner.ts. */
    hosts: {} as Record<number, import('./manner.ts').Host>,
    walls: {} as Record<number, Wall>,
    casts: {} as Record<number, Cast>,
    squads: {} as Record<number, Few>,
    herds: [] as Herd[],
    controls: {} as Record<number, Control>,
    bands: [] as BandState[],
    ways: {} as Record<number, Ways>,
    hp,
    players: [] as Snapshot['players'],
    kit: [] as Inventory[],
    parked: [] as NonNullable<Snapshot['parked']>,
    shoves: new Map<number, Vec3>(),
    vehicles: [] as Car[],
    missiles: [] as Projectile[],
    /** Whoever hangs on a hook, and when the next one may. See hook.ts. */
    hook: null as import('./hook.ts').Hooked | null,
    hookAfter: 0,
    phones: [] as NonNullable<Snapshot['phones']>,
    /** Men on their way to a noise. See lure.ts. */
    lures: [] as import('./lure.ts').Lured[],
    people: [] as NonNullable<Snapshot['people']>,
    climbs: new Map<string, { to: Vec3; ticks: number }>(),
    ladders: [] as number[],
    felled: [] as number[],
    tipped: [] as number[],
    tanks: [] as NonNullable<Snapshot['tanks']>,
    flood: undefined as Snapshot['flood'],
    course: undefined as Snapshot['course'],
    serial: 0,
    duel: null as NonNullable<Snapshot['duel']> | null,
    duelUntil: 0,
    smoke: [] as NonNullable<Snapshot['smoke']>,
    birds: [] as NonNullable<Snapshot['birds']>,
    /** Where a house came down, and since when. Its dust hides whoever stands in it (gust.ts). */
    dust: [] as { at: Vec3; wide: number; since: number }[],
    lightsOut: 0,
    props: [] as NonNullable<Snapshot['props']>,
    used: [] as string[],
    phase: -1,
    blockedAt: -1,
    advancing: false,
    director: {
      enabled: true,
      /** Nobody new comes, those who are here take their turns. Only means something while `enabled` is false. */
      noWaves: false,
      next: 0,
      recent: [] as string[],
      played: [] as string[],
      waves: 0,
      call: false,
      lastContact: -1000,
      reform: 0,
      lastLoss: 0,
      responses: 0,
      recovering: 0,
      nextVolley: 0,
    },
    acts: {
      /** The big moment of the current act. See big.ts. */
      big: null as import('./big.ts').BigState | null,
      /** Acts whose done() has been seen false, so that a change means something. */
      open: [] as boolean[],
      beats: {} as Record<string, boolean>,
      lastBeat: -1e6,
      seen: false,
      squads: [] as import('./population.ts').Squad[],
      /** Groups still without a place. */
      pending: [] as import('./population.ts').Waiting[],
      /** Acts whose empty streets have been filled. */
      filled: [] as boolean[],
      /** What the director is up to, and since when. See director.ts. */
      mood: 'build' as 'build' | 'peak' | 'fade' | 'rest',
      moodAt: 0,
      restUntil: 0,
      nextSpecial: 0,
      /** The last few encounters, newest at the end. See choice.ts. */
      said: [] as import('./choice.ts').Said[],
      /** When men who live here may next be given a plan. */
      nextIdea: 0,
      /** Since when there has been nothing new to send. 0: there is. */
      dry: 0,
      /** Encounters since the last rest. */
      wave: 0,
      /** Nobody goes round to a second side before this tick. See second.ts. */
      flankNext: 0,
      /** Groups that keep a fight going. See feed.ts. */
      fed: { step: -1, sent: 0, row: 0, next: 0, kills: 0, at: -9000, last: 0 } as Fed,
      /** By player: when somebody was last sent for him. */
      turns: {} as Record<number, number>,
      /** What authors have ordered and nobody has sent yet. */
      asked: [] as { band: string; goal?: import('./choice.ts').Goal; from?: Vec3 | string; at: number }[],
      /** One player and four. See crew.ts. */
      crew: crewState(),
      /** Last time a man was near a player, or a player was hurt. */
      contactAt: 0,
      /** Since then nobody has fought anybody. Only kept while no waves come. */
      stillAt: 0,
      /** Where each player stood in the last ten seconds, once a second. See continuity.ts. */
      trail: {} as Record<number, Vec3[]>,
      announced: [] as import('./director.ts').Announced[],
      gifts: [] as Vec3[],
      nextGift: 0,
      anchor: [0, 0, 0] as Vec3,
      anchorAt: 0,
      sends: [] as import('./acts.ts').Send[],
      progressAt: 0,
      closest: Infinity,
      heat: {} as Record<number, number>,
      /** Players who have left all the ground of the mission, and since when. */
      outside: {} as Record<number, number>,
      hunts: 0,
      /** When they were last shown that somebody has seen them leave. */
      warned: -9000,
      /** By player: where the marker was, the least distance to it since, and when he last came closer. */
      nearer: {} as Record<number, { x: number; z: number; best: number; at: number }>,
      nextRefill: 0,
      nextHunt: 0,
      /** By player: the square he was on when the wide field around him was last worked out. */
      wide: [] as number[],
      /** The next one, while it is still being worked out. */
      soon: [] as number[],
      /** After a restart nobody at all is sent before this tick. */
      calmUntil: 0,
      /** The next large group, and how far the goal was when the players began to rest. */
      nextMob: 0,
      restFrom: 0,
      /** By player: since when he is dead. */
      fallen: {} as Record<number, number>,
      lastSave: 0,
      /** Restarts since this act began. */
      retries: 0,
    },
    errands: {} as Record<string, import('./errands.ts').Errand>,
    counters: {} as Record<string, number>,
    abilities: new Uint32Array(UNITS.length),
    fires: [] as NonNullable<Snapshot['fires']>,
    pickups: [] as NonNullable<Snapshot['pickups']>,
    /** By soldier: whose gun a looter has in his sack. Made when the first one takes a player's. */
    looted: undefined as Record<number, number> | undefined,
    weather: undefined as WeatherId | undefined,
    hour: undefined as number | undefined,
    noise: 0,
    kills: 0,
    step: -1,
    since: 0,
    held: 0,
    baseline: 0,
    fired: [] as boolean[],
    objective: null as Snapshot['objective'],
    /** Every signal so far. See told.ts. */
    told: [] as NonNullable<Snapshot['told']>,
    next: '',
    checkpoint: false,
    retry: false,
    /** Ticks in which nobody at all could stand up again. */
    wiped: 0,
    stroll: false,
  };
}
export type State = ReturnType<typeof initial>;
export function dist(a: Vec3, b: Vec3) {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

export function counter(s: State, name: string) {
  s.counters[name] = (s.counters[name] ?? 0) + 1;
}
