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
import { crowdings, nerves, routes } from './fields.ts';
import type { Difficulty, Guard } from './pressure.ts';
import type { Ways } from './ways.ts';
import type { Wall } from './walls.ts';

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
    hp: f(),
    max: f(),
    vx: f(),
    vz: f(),
    vy: f(),
    morale: f(),
    wind: u(),
    delay: u(),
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
    deployed: new Uint8Array(capacity),
    ...nerves(capacity),
    ...crowdings(capacity),
    ...routes(capacity),
    groups: [''],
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
  frame: InputFrame;
  previous: number;
  slot: number;
  guns: WeaponId[];
  clips: number[];
  spare: number[];
  cooldown: number;
  reload: number;
  stage: number;
  streak: number;
  since: number;
  bleed: number;
  rescue: number;
  self: boolean;
  grenades: number;
  netSafe: number;
  lastFirearm: number;
  meleeTick: number;
  fireTick: number;
  hits: [number, number];
}
export interface Car extends VehicleState {
  route?: Vec3[];
  waypoint?: number;
  cruise?: number;
  slip?: number;
  tag?: string;
  yaw: number;
  speed: number;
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
    falls: [] as { at: number; building: number; panels: number[]; seed: number }[],
    army: army(capacity),
    difficulty: 'regular' as Difficulty,
    // By player id.
    guards: {} as Record<number, Guard>,
    walls: {} as Record<number, Wall>,
    ways: {} as Record<number, Ways>,
    hp,
    players: [] as Snapshot['players'],
    kit: [] as Inventory[],
    parked: [] as NonNullable<Snapshot['parked']>,
    shoves: new Map<number, Vec3>(),
    vehicles: [] as Car[],
    missiles: [] as Projectile[],
    people: [] as NonNullable<Snapshot['people']>,
    climbs: new Map<string, { to: Vec3; ticks: number }>(),
    ladders: [] as number[],
    tanks: [] as NonNullable<Snapshot['tanks']>,
    flood: undefined as Snapshot['flood'],
    serial: 0,
    duel: null as NonNullable<Snapshot['duel']> | null,
    duelUntil: 0,
    smoke: [] as NonNullable<Snapshot['smoke']>,
    birds: [] as NonNullable<Snapshot['birds']>,
    lightsOut: 0,
    props: [] as NonNullable<Snapshot['props']>,
    used: [] as string[],
    phase: -1,
    blockedAt: -1,
    advancing: false,
    director: {
      enabled: true,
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
      /** Directions the last groups came from, in eighths of a turn. */
      sides: [] as number[],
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
      nextHunt: 0,
      /** After a restart nobody at all is sent before this tick. */
      calmUntil: 0,
      /** Restarts since this act began. */
      retries: 0,
    },
    counters: {} as Record<string, number>,
    abilities: new Uint32Array(UNITS.length),
    fires: [] as NonNullable<Snapshot['fires']>,
    pickups: [] as NonNullable<Snapshot['pickups']>,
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
    next: '',
    checkpoint: false,
    retry: false,
  };
}
export type State = ReturnType<typeof initial>;
export function dist(a: Vec3, b: Vec3) {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

export function counter(s: State, name: string) {
  s.counters[name] = (s.counters[name] ?? 0) + 1;
}
