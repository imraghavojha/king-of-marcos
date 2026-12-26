// The longest step anything in a body takes. A stiff spring that is reckoned in long steps swings wider with every one of them, and a planner of feet that sees him
// half a metre further on each time sets them down late: on a slow machine he ran head down (walk-11, below 32 pictures a second). So a picture is never one step:
// it is cut into as many as it needs, and what a body does no longer depends on how fast the machine draws.

/** Seconds. */
export const STEP = 1 / 60, /** A picture longer than this is a pause and not a movement: the rest of it is left out. The game itself never hands on more than 0.1. */ LONGEST = 0.5;
/** How many steps a picture of so many seconds is. */
export const cuts = (dt: number) => (dt > STEP ? Math.ceil(Math.min(dt, LONGEST) / STEP - 0.02) : 1);
/** For everybody who is drawn by the hundred: the share of its way a follower makes in a picture that made `k` sixtieths of it in one step, as if it had taken those steps one by one.
 * At 60 pictures a second it is the same as before, and no loop. */
export const share = (k: number, dt: number) => 1 - (1 - k / 60) ** (dt * 60);
