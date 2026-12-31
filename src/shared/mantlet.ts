/** A wall of six boards on a frame with two wheels, while somebody builds it. `share` is how much of the work is done, 0 to 1. */
export const BOARDS = 6;
/** So long it takes to set the frame down and swing it up. */
export const FRAME = 0.16;
/** Is board `k`, from the left as its builders see it, in its place? One goes on when half of its own time is over. */
export const nailed = (share: number, k: number) => share >= FRAME + ((1 - FRAME) * (k + 0.5)) / BOARDS;
/** The quarters of it that stop something, as in `shield`: whoever shoots at its face meets board 0 with the bits 1 and 3, board 5 with 0 and 2. A half stops nothing before its last board is on. */
export const covers = (share: number) => (nailed(share, 2) ? 0b1010 : 0) | (nailed(share, 5) ? 0b0101 : 0);
