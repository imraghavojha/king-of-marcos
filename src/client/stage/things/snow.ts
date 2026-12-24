import { thing } from './make.ts';
import { chalk } from './tower.ts';

export const snow = {
  /** One pull of chalk, a metre long and as wide as the stick, broken where the wall is rough. It does not shine. Origin in its middle, lying flat: `size` is its length. */
  chalkStroke: thing('hand', [1, 0.002, 0.034], (m) => chalk(m, 1, 0.034, 3)),
};
