import type { Fitting } from '../../../src/shared/fittings.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { HALL, areas } from './places.ts';
import { BELT, FIRE } from './life.ts';

export const early = ['yard', 'doors', 'keys', 'pens'] as const;
export const night = ['dark', 'zero', 'roof'] as const;
export const CASES: Vec3[] = [[602.3, -36.11, 104.05], [596.6, -36.11, 104.05]];
const [x, y, z] = areas.dock.center;
export const cart: Vec3 = [x + 2.4, y, z + 2.3];
export const mill: Vec3 = [BELT[0], BELT[1] - 0.1, BELT[2]];
export const fittings: Fitting[] = [
  ...CASES.map(at => ({ model: 'trophyCase' as const, at, yaw: HALL + Math.PI })),
  { model: 'dryingBasket', at: FIRE, yaw: 0, size: 0.8, visible: s => early.some(id => id === s.objective?.id) },
  { model: 'cart', at: cart, yaw: HALL, visible: s => [...early, 'roof', 'star'].includes(s.objective?.id ?? '') },
  { model: 'treadmill', at: mill, yaw: Math.PI, visible: s => ![...night, 'star'].includes(s.objective?.id ?? '') },
];
