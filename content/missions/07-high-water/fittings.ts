import type { Fitting, FittingState } from '../../../src/shared/fittings.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { across, BANK, crownY, damZ } from './places.ts';
import { nests } from './posts.ts';
import { RIVER } from './basin.ts';

export const crownFires = [458.2, 470.4];
export const bridgeFires = [across(BANK + 3.1, -42, -3.9), across(-11.4, -41.6, 2.6)];
/** Fires that stand on the banks: where, how far from the edge, and whether the crest reaches them. */
export const FIRES: [at: Vec3, wet: boolean][] = [
  [[472.4, -44, 62], true], [[462.4, -43.2, 74], true], [[474.6, -43.4, 86], true],
  [[451.4, -41.5, 114.6], false], [[481.5, -41.6, 121], false], [[461.5, -41.4, 136.5], false], [[420, -41.4, 137.5], false], [[441.5, -41.4, 163], false],
];

const has = (s: FittingState, cue: string) => s.told?.some(t => t.id === cue) ?? false;
const basket = (at: Vec3, visible: Fitting['visible']): Fitting => ({ model: 'fireBasket', at, yaw: 0, visible });
// Heights at the bank sockets after the stage has settled them on the terrain.
// Keep the original waterline test, which uses the unseated position.
const banks = [-42.76, -42.82, -42.82, -41.46, -41.53, -41.72, -41.61, -41.40];
export const fittings: Fitting[] = [
  ...crownFires.map((x, k) => basket([x, crownY, damZ - 0.35], s => {
    const event = s.told?.find(t => t.id === 'dam/breaks');
    return !event || ((s.time ?? s.tick ?? 0) - event.at) / 30 <= 0.4 + k * 0.6;
  })),
  ...bridgeFires.map(([x, , z], k) => basket([x, k ? -42.76 : -41.99, z], s =>
    !has(s, 'lake/rises') && (k === 0 || !has(s, 'bridge/struck')))),
  ...nests.map(({ id, at: [x, y, z] }, k) => basket([x + (k ? 1.7 : -1.7), k ? y : -41.2, z + 0.6],
    s => has(s, 'fire/' + id) && !has(s, 'lake/rises'))),
  ...FIRES.map(([[x, y, z], wet], k) => basket([x, banks[k], z], s => {
    if (has(s, 'lake/rises')) return !wet && !has(s, 'lake/jam') && RIVER - Math.min(0, s.flood?.drawdown ?? 0) <= y + 1;
    return !wet || !has(s, 'dam/breaks') || (s.flood?.frontZ ?? 0) <= z;
  })),
];
