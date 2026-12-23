import type { Vec3 } from '../../../src/shared/types.ts';
import { solid } from './solid.ts';

/** Where the scoreboard comes to rest: across centre court, broken through the boards, low enough to shoot over. */
export const boardAt: Vec3 = [598.71, -36.05, 81.28];
export const TOP = 1.12;
/** Seconds on its clock when the hall goes dark. */
export const CLOCK = 80;
export const board = solid(30006, 'board', 'metal', [{ at: boardAt, half: [1.86, TOP / 2, 2.44], yaw: 0.0367 }]);
