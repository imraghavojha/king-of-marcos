import type { WeaponId } from '../../../shared/types.ts';
import { SOCKETS } from '../../combat/sockets.ts';

type V3 = [number, number, number];
/** Where the grip sits, measured from the middle of the shoulders in the direction of aim: right, up, back. Then the muzzle's yaw, pitch and roll. */
export interface Carry { at: V3; yaw?: number; pitch?: number; roll?: number }
export interface Hold {
  /** 'pole' is swung with both fists on a shaft and 'hand' is anything held in one fist. */
  kind: 'long' | 'short' | 'heavy' | 'hand' | 'pole';
  aim: Carry; ready: Carry; rest: Carry; run: Carry;
  /** How far the chest turns away from the target when aiming and when ready, radians, for a right-handed hold. */
  blade: [number, number];
  /** Slope of the grip: 0 is a straight pistol grip, 1 a classic rifle stock. */
  slope: number;
  /** What the hands do between shots. */
  cycle?: 'bolt' | 'pump' | 'lever';
  load: 'magazine' | 'shell' | 'break' | 'belt';
  support: V3 | null;
}

const long: Omit<Hold, 'support' | 'slope' | 'load'> = {
  kind: 'long', blade: [-0.62, -0.42],
  aim: { at: [0.082, 0.078, -0.285] }, ready: { at: [0.135, -0.075, -0.265] },
  rest: { at: [0.115, -0.235, -0.255], yaw: 0.62, pitch: -0.5, roll: 0.12 }, run: { at: [0.125, -0.2, -0.27], yaw: 0.95, pitch: 0.42, roll: 0.1 },
};
/** Low ready, for a jog with the recorded walk: stock at the right hip, left hand on the fore-end, the muzzle at the ground two to three metres ahead. */
export const LOW: Carry = { at: [0.1, -0.27, -0.13], yaw: 0.5, pitch: -0.42, roll: 0.14 };
const short: Omit<Hold, 'support' | 'slope' | 'load'> = {
  kind: 'short', blade: [-0.12, -0.2],
  aim: { at: [0.028, 0.1, -0.5] }, ready: { at: [0.07, -0.055, -0.41] },
  rest: { at: [0.045, -0.27, -0.33], yaw: 0.35, pitch: -0.75 }, run: { at: [0.17, -0.1, -0.25], yaw: 0.25, pitch: 0.95 },
};
const heavy: Omit<Hold, 'support' | 'slope' | 'load'> = {
  kind: 'heavy', blade: [-0.6, -0.7],
  aim: { at: [0.1, 0.045, -0.26] }, ready: { at: [0.19, -0.27, -0.16] },
  rest: { at: [0.15, -0.33, -0.19], yaw: 0.55, pitch: -0.3 }, run: { at: [0.14, -0.27, -0.24], yaw: 0.9, pitch: 0.3 },
};
const hand: Omit<Hold, 'support' | 'slope' | 'load'> = {
  kind: 'hand', blade: [-0.25, -0.2],
  aim: { at: [0.2, -0.1, -0.33], pitch: 0.35 }, ready: { at: [0.21, -0.2, -0.3], pitch: 0.45, yaw: 0.25 },
  rest: { at: [0.24, -0.36, -0.2], pitch: 0.1 }, run: { at: [0.23, -0.2, -0.24], pitch: 0.7 },
};
const make = (id: WeaponId, base: Omit<Hold, 'support' | 'slope' | 'load'>, slope: number, load: Hold['load'], more: Partial<Hold> = {}): Hold => ({ ...base, slope, load, support: SOCKETS[id].left, ...more });

export const HOLDS: Record<WeaponId, Hold> = {
  knife: make('knife', hand, 0, 'magazine'), pistol: make('pistol', short, 0, 'magazine'), revolver: make('revolver', short, 0.15, 'break'),
  pumpShotgun: make('pumpShotgun', long, 0.75, 'shell', { cycle: 'pump' }), doubleBarrel: make('doubleBarrel', long, 1, 'break'), autoShotgun: make('autoShotgun', long, 0.7, 'magazine'),
  huntingRifle: make('huntingRifle', long, 0.85, 'magazine', { cycle: 'bolt' }), leverAction: make('leverAction', long, 1, 'shell', { cycle: 'lever' }), carbine: make('carbine', long, 0.05, 'magazine'),
  battleRifle: make('battleRifle', long, 0.05, 'magazine'), fiftyCal: make('fiftyCal', heavy, 0.1, 'magazine', { cycle: 'bolt' }), beltFed: make('beltFed', heavy, 0.05, 'belt'),
  grenadeLauncher: make('grenadeLauncher', long, 0.3, 'break'), grenade: make('grenade', hand, 0, 'magazine'), dynamite: make('dynamite', hand, 0, 'magazine'),
  propane: make('propane', hand, 0, 'magazine'), firework: make('firework', hand, 0, 'magazine'), crossbow: make('crossbow', long, 0.4, 'break'),
  poleaxe: make('poleaxe', hand, 0, 'magazine', { kind: 'pole' }),
};
