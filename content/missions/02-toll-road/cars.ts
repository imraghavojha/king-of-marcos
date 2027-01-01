import { southQueue } from './ines.ts';
import { parked } from './life.ts';
import { queue } from './places.ts';

/** All the cars that were left standing here, in the order in which the simulation counts them: bodies, picture and score read this list. */
export const cars = [...queue, ...southQueue, ...parked];
export const QUEUE = 0, STOPPED = queue.length, WINDOW = STOPPED + southQueue.length, WED = WINDOW + 1;
