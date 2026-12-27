import type { Fitting } from '../../../src/shared/fittings.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { areas } from './places.ts';
import { course } from './sign.ts';

const sign = course.pieces.findIndex(piece => piece.id === 'sign');
export const kitchenOpen: NonNullable<Fitting['visible']> = s =>
  ['among', 'kitchen', 'supper'].includes(s.objective?.id ?? '') &&
  !s.told?.some(e => e.id === 'truce/broken' || e.id === 'truce/over' || e.id === 'now/over') &&
  !s.course?.starts[sign];
export const stockAt = (i: number): Vec3 => [2640 + i * 1.7, i === 2 ? -32.33 : -32.24, -379 + (i % 2) * 0.4];
const [x, , z] = areas.cook.center;
export const soupCart: Vec3 = [x + 1.5, -32.15, z + 2.6];
export const fittings: Fitting[] = [
  ...[2, 5].map((i): Fitting => ({ model: 'cart', at: stockAt(i), yaw: 0.05 * i,
    visible: s => !['hide', 'home', 'complete'].includes(s.objective?.id ?? '') })),
  { model: 'cart', at: soupCart, yaw: 1.2, visible: kitchenOpen },
];
