import type { Boss, Contingent } from '../shared/look.ts';
import type { Vec3, UnitId, VehicleId, WeatherId, WeaponId, PlayerState } from '../shared/types.ts';

export type Engine = 'trebuchet' | 'ballista' | 'ram' | 'siegeTower' | 'mantlet';
export interface Area {
  center: Vec3;
  radius: number;
  height?: number;
}
export type { Contingent } from '../shared/look.ts';
export interface Encounter {
  id: string;
  contingent: Contingent;
  units: UnitId[];
}
export interface Director {
  entries: (Vec3 | string)[];
  combinations?: Encounter[];
  quiet?: [number, number];
  limit?: number;
  waves?: number;
  initialDelay?: number;
}
export interface Prop {
  id: string;
  at: Vec3 | string;
  via: 'use' | 'shot' | 'vehicle';
  radius?: number;
  phase?: string;
  bossIn?: string;
  repeat?: boolean;
  actions: Action[];
}
export interface BossPhase {
  id: string;
  enter?: Action[];
  blocked?: Action[];
  finish?: Action[];
}
export type TrucePose = 'sit' | 'eat' | 'guard' | 'work' | 'talk' | 'spectate' | 'flee';
export type Posture = 'lowered' | 'aim' | 'fire' | 'melee' | 'reload';
export type BossRole = 'mounted' | 'foot';
export type PersonKind = 'neighbour' | 'prisoner' | 'student' | 'wounded';
export interface Spawn {
  pose?: TrucePose;
  role?: BossRole;
  deck?: string;
  diver?: boolean;
  submerged?: boolean;
  boss?: Boss;
  contingent?: Contingent;
  unit: UnitId | Engine;
  at: Vec3 | string;
  count?: number;
  yaw?: number;
  fixed?: boolean;
  passive?: boolean;
  group?: string;
}
export type Action =
  | { heroSets: import('../shared/city.ts').HeroSets }
  | { weaponsLowered: boolean; allowRaise?: boolean }
  | { throttle: string; enabled: boolean }
  | { patrol: string; route: (Vec3 | string)[]; speed?: number }
  | { turnBoss: Boss; toward: Vec3 | string; charge?: boolean }
  | { moveProp: string; at: Vec3 | string }
  | { target: Vec3 | string | null }
  | { retire: number }
  | { group: string; pose: TrucePose | 'join' }
  | { boss: Boss; role: BossRole; at?: Vec3 | string }
  | { ladder: string | number; state: 'disable' | 'topple' | 'enable' }
  | { person: string; kind: PersonKind; at: Vec3 | string; hideAt?: Vec3 | string }
  | { person: string; mode: 'follow' | 'hide' | 'wait' | 'carry' | 'drop'; player?: number }
  | { divers: string; submerged: boolean }
  | { flood: Partial<import('../shared/height.ts').Flood> }
  | { advanceBoss: true }
  | { setProp: string; active: boolean }
  | { director: boolean }
  | { spawn: Spawn }
  | { vehicle: VehicleId; at: Vec3 | string; yaw?: number; tag?: string }
  | { weather: WeatherId; hour?: number }
  | { line: string; speaker: string }
  | { collapse: number; panels?: number[] }
  | { blast: Vec3 | string; radius: number; kind?: import('./state.ts').Blast; damage?: number }
  | { reward: WeaponId | 'heal' | 'repair' | 'ammo'; at: Vec3 | string }
  | { alert: boolean }
  | { signal: string }
  | { checkpoint: true }
  | { goto: string };
export interface Trigger {
  posture?: Posture;
  melee?: boolean;
  after?: number;
  enter?: string;
  noise?: number;
  kills?: number;
  bossBelow?: number;
  phase?: string;
  used?: string;
  cleared?: string;
  actions: Action[];
}
export interface MissionContext {
  readonly counters: Record<string, number>;
  readonly projectiles: readonly import('./state.ts').Projectile[];
  vehicle(tag: string): import('./state.ts').Car | undefined;
  prop(id: string): NonNullable<import('../shared/types.ts').Snapshot['props']>[number] | undefined;
  retire(soldier: number): boolean;
  posture(player: number): Posture;
  melee(player?: number): boolean;
  nearest(at: string | Vec3): PlayerState | undefined;
  boss(id: Boss): { id: number; health: number; role: BossRole } | undefined;
  person(id: string): NonNullable<import('../shared/types.ts').Snapshot['people']>[number] | undefined;
  tick: number;
  elapsed: number;
  id: string;
  players: readonly PlayerState[];
  kills: number;
  noise: number;
  bossHealth: number;
  phase: string;
  used(id: string): boolean;
  inside(area: string): boolean;
  remaining(group?: string): number;
  act(action: Action): void;
}
export interface ReadyEarly {
  /** Override the objective area, and optionally wait for jobs or a hook. */
  area?: string;
  after?: number;
  used?: string[];
  when?: (ctx: MissionContext) => boolean;
}
export interface Objective {
  /** On the opening objective only, allow looking around before engagement. */
  holdForInput?: boolean;
  readyEarly?: true | ReadyEarly;
  id: string;
  kind: 'reach' | 'clear' | 'defend' | 'escort' | 'stealth' | 'chase' | 'boss' | 'interact' | 'survive' | 'script';
  area?: string;
  group?: string;
  seconds?: number;
  vehicle?: string;
  noiseLimit?: number;
  timeout?: number;
  failTo?: string;
  next?: string;
  checkpoint?: boolean;
  start?: Action[];
  triggers?: Trigger[];
  finish?: Action[];
  phases?: BossPhase[];
  update?(ctx: MissionContext): void;
}
export interface Mission {
  heroSets?: import('../shared/city.ts').HeroSets;
  structures?: readonly import('../shared/city.ts').CompiledBuilding[];
  id: string;
  start: Vec3;
  yaw?: number;
  areas: Record<string, Area>;
  setup?: Action[];
  objectives: Objective[];
  weapons?: WeaponId[];
  props?: Prop[];
  director?: Director;
  contingent?: Contingent;
  day?: number;
  armedLooters?: boolean;
  ladders?: { id?: string; foot: Vec3; height: number }[];
}
