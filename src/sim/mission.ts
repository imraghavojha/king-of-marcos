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
export interface Spawn {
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
  | { advanceBoss: true }
  | { setProp: string; active: boolean }
  | { director: boolean }
  | { spawn: Spawn }
  | { vehicle: VehicleId; at: Vec3 | string; yaw?: number; tag?: string }
  | { weather: WeatherId; hour?: number }
  | { line: string; speaker: string }
  | { collapse: number; panels?: number[] }
  | { blast: Vec3 | string; radius: number }
  | { reward: WeaponId | 'heal' | 'repair' | 'ammo'; at: Vec3 | string }
  | { alert: boolean }
  | { signal: string }
  | { checkpoint: true }
  | { goto: string };
export interface Trigger {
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
export interface Objective {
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
  ladders?: { foot: Vec3; height: number }[];
}
