import type { CourseDef } from '../../../src/shared/course.ts';
import { course as hall } from './board.ts';
import { GATES } from './pens.ts';
import { SHUTTERS } from './gates.ts';
import { LEAVES } from './scent.ts';

/** Everything in the hall that moves, in one list: a game keeps the state of a piece by its place in it, so the mission and the picture have to read the same one. */
export const course: CourseDef = { ...hall, pieces: [...hall.pieces!, ...LEAVES, ...GATES, ...SHUTTERS] };
