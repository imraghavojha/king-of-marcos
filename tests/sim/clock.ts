import { gait } from '../../src/shared/gait.ts';
import { heed } from '../../src/shared/stride.ts';

// Tests count ticks, and they were written for a player who jogs at 4.8 m/s. With `gait` he and the soldiers need longer for the same way,
// and a warning is longer. So that every test holds both ways (`node --import ./tools/lab/gait.ts --test …` turns the new one on):

/** Time for something that is a matter of distance. A third longer: a quarter for the pace, the rest for getting going. */
export const later = (time: number) => (gait.on ? Math.ceil(time * 1.35) : time);
/** Ticks until a blow, a net or a flame that is announced for so long. */
export const told = (ticks: number) => ticks + heed();
export { gait };
export { fit, heed, jolt } from '../../src/shared/stride.ts';
export { PACE } from '../../src/shared/gait.ts';
