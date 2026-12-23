import type { ANIMS, CHARACTERS, SURFACES, TIERS, UNITS, VEHICLES, WEAPONS, WEATHERS } from './constants.ts';

export type Vec3 = [x: number, y: number, z: number];
export type Quat = [x: number, y: number, z: number, w: number];

export type CharacterId = (typeof CHARACTERS)[number];
export type TierName = (typeof TIERS)[number];
export type UnitId = (typeof UNITS)[number];
export type AnimId = (typeof ANIMS)[number];
export type WeaponId = (typeof WEAPONS)[number];
export type VehicleId = (typeof VEHICLES)[number];
export type SurfaceId = (typeof SURFACES)[number];
export type WeatherId = (typeof WEATHERS)[number];

export type PlayerId = number;
export type EntityId = number;

/** Bits for InputFrame.buttons. */
export const Button = {
  fire: 1 << 0, aim: 1 << 1, jump: 1 << 2, sprint: 1 << 3, crouch: 1 << 4, reload: 1 << 5,
  melee: 1 << 6, use: 1 << 7, throwItem: 1 << 8, swapShoulder: 1 << 9, dive: 1 << 10,
} as const;

export interface InputFrame {
  seq: number;
  /** Camera-relative movement, each -1..1. */
  moveX: number;
  moveY: number;
  yaw: number;
  pitch: number;
  buttons: number;
  weaponSlot: number;
}

export type UseAction = 'take' | 'help' | 'carry' | 'drive' | 'work';
export interface PlayerState {
  /** Current action on the use key, null when there is none. */
  use?: UseAction | null;
  /** Local parked obstacles for replay when only player inputs are predicted. */
  parked?: Pick<VehicleState,'kind'|'position'|'rotation'>[];
  swimming?: boolean;
  deck?: number;
  carrying?: string;
  netTicks?: number;
  blindTicks?: number;
  markedTicks?: number;
  motion?: import('./movement.ts').Motion;
  id: PlayerId;
  character: CharacterId;
  position: Vec3;
  velocity: Vec3;
  yaw: number;
  pitch: number;
  stance: 'stand' | 'crouch' | 'slide' | 'air' | 'mantle' | 'dive' | 'downed' | 'driving' | 'dead';
  health: number;
  weapon: WeaponId;
  /** Empty hands. `weapon` means nothing while this is set. */
  unarmed?: boolean;
  ammo: number;
  reserve: number;
  reloading: boolean;
  aiming: boolean;
  vehicle: EntityId | null;
  /** Last input the sim has applied, for client prediction. */
  ackSeq: number;
}

/** Structure of arrays. Only the first `count` entries are valid. */
export interface SoldierView {
  /** 0 normal, 1 sit, 2 eat, 3 guard, 4 work, 5 talk, 6 spectate, 7 flee, 8 on patrol, with his ordinary walk. */
  pose?: Uint8Array;
  /** Water state 1 swimming, 2 submerged, 3 sinking, 4 on deck. */
  water?: Uint8Array;
  /** Remaining shield quadrants (low left, low right, high left, high right). */
  shield?: Uint8Array;
  /** 1 trebuchet, 2 ballista, 3 ram, 4 siege tower, 5 mantlet. */
  engine?: Uint8Array;
  count: number;
  id: Uint16Array;
  unit: Uint8Array;
  anim: Uint8Array;
  /** 0..1 through the current animation. */
  phase: Float32Array;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  yaw: Float32Array;
  /** Seed that picks helmet, armor, cloth, heraldry, weapon, build and dirt. */
  look: Uint16Array;
  /** Bit 0 shield, bit 1 helmet, bit 2 on fire, bit 3 mounted. */
  flags: Uint8Array;
}

export interface VehicleState {
  driveSpeed?: number;
  slip?: number;
  throttleLocked?: boolean;
  id: EntityId;
  kind: VehicleId;
  position: Vec3;
  rotation: Quat;
  velocity: Vec3;
  steer: number;
  wheelSpin: number;
  health: number;
  occupants: PlayerId[];
}

export interface Snapshot {
  heroSets?: import('./city.ts').HeroSets;
  /** Absolute state for every changed parked row. Omitted rows use their original placement. */
  parked?: import('./parked.ts').ParkedChange[];
  weaponsLowered?: boolean;
  people?: {id:string;kind:'neighbour'|'prisoner'|'student'|'wounded';position:Vec3;mode:'wait'|'follow'|'hide'|'carry';player?:number;hideAt?:Vec3}[];
  ladders?: number[];
  tanks?: {position:Vec3;velocity:Vec3}[];
  flood?: {startZ:number;endZ:number;frontZ:number;drawdown:number;crest:number};
  duel?: { soldier: number; player: number; center: Vec3; radius: number; accepted: boolean } | null;
  props?: { id: string; position: Vec3; active: boolean }[];
  bossPhase?: string;
  smoke?: { soldier: number; position: Vec3; radius: number; ticks: number }[];
  birds?: { soldier: number; position: Vec3; target: number; ticks: number }[];
  lightsOut?: number;
  weather?: WeatherId;
  hour?: number;
  pickups?: { position: Vec3; reward: WeaponId | "heal" | "repair" | "ammo" }[];
  fires?: { position: Vec3; radius: number; ticks: number }[];
  tick: number;
  players: PlayerState[];
  soldiers: SoldierView;
  vehicles: VehicleState[];
  objective: { id: string; target: Vec3 | null; progress: number; startTick?: number;
    /** Missions made of acts. id is then the act, target the beacon, and only goal is meant to be read. */
    act?: number; goal?: string } | null;
}

export type SimEvent =
  | { type:'collapseWarning'; building:number; panels:number[]; position:Vec3; ticks:number; seed:number }
  | { type:'rangedWarning'; soldier:number; player:number; unit:UnitId; position:Vec3; ticks:number }
  | { type: 'shot'; shooter: PlayerId; weapon: WeaponId; origin: Vec3; direction: Vec3; seed: number }
  | { type: 'impact'; position: Vec3; normal: Vec3; surface: SurfaceId; energy: number; seed: number }
  | { type: 'soldierHit'; soldier: number; position: Vec3; impulse: Vec3; part: 'head' | 'torso' | 'arm' | 'leg'; armor: 'none' | 'deflect' | 'pierce' }
  | { type: 'soldierDeath'; soldier: number; unit: UnitId; look: number; position: Vec3; yaw: number; impulse: Vec3; cause: 'bullet' | 'blast' | 'vehicle' | 'melee' | 'fall' | 'fire' | 'crush' }
  | { type: 'projectile'; kind: 'arrow' | 'bolt' | 'firePot' | 'boulder' | 'grenade' | 'rocket'; id: number; origin: Vec3; velocity: Vec3 }
  | { type: 'explosion'; position: Vec3; radius: number; kind: 'grenade' | 'dynamite' | 'propane' | 'firework' | 'firePot' | 'boulder'; seed: number }
  | { type: 'panelBreak'; building: number; panel: number; impulse: Vec3; point: Vec3; seed: number }
  | { type: 'collapse'; building: number; panels: number[]; seed: number }
  | { type: 'playerHurt'; player: PlayerId; from: Vec3; amount: number }
  | { type: 'playerDowned'; player: PlayerId }
  | { type: 'playerRevived'; player: PlayerId; by: PlayerId | null }
  | { type: 'pickup'; player: PlayerId; weapon: WeaponId }
  | { type: 'supply'; player: PlayerId; reward: 'heal' | 'ammo' | 'repair'; amount: number; weapon?: WeaponId }
  | { type: 'line'; speaker: string; id: string }
  | { type: 'mission'; id: string; phase: string; at?: Vec3 };

export interface Hit {
  point: Vec3;
  normal: Vec3;
  distance: number;
  surface: SurfaceId;
  building: number;
  panel: number;
}

export interface SessionConfig {
  mission: string;
  /** What earlier missions decided. Missions play without it. */
  campaign?: import('../../content/missions/campaign.ts').Campaign;
  seed: number;
  players: { id: PlayerId; character: CharacterId; name: string }[];
}

/** The client's only link to the simulation, whether it runs in a worker or on a server. */
export interface Transport {
  readonly playerId: PlayerId;
  readonly latencyMs: number;
  send(input: InputFrame): void;
  onSnapshot(listener: (snapshot: Snapshot) => void): void;
  onEvents(listener: (events: SimEvent[]) => void): void;
  close(): void;
}
