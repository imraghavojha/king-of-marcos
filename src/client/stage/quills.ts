import type { Vec3 } from '../../shared/types.ts';
import { shift, type Frame, type Note } from './score.ts';

/** From somebody's feet to the nib, along the ground: as far as he gets without leaning over. */
const REACH = 0.85;
/** The fingers are this far up the shaft. */
const GRIP: Vec3 = [0.035, 0.06, 0];

/**
 * A pen does not write by itself. `writing`: somebody is to write with it now. The nearest person who can reach it has it in his right hand, and it goes along the
 * line with him. Without one it lies still. Called when everybody of this picture is on the stage.
 */
export function quills(f: Frame): void {
  for (const pen of f.notes) {
    if (!pen.writes) continue;
    let who: Note | undefined, best = REACH;
    for (const n of f.notes) {
      if (n.model !== 'actor' || n.rightHand || Math.abs(pen.position[1] - n.position[1] - 0.6) > 0.75) continue;
      const far = Math.hypot(n.position[0] - pen.position[0], n.position[2] - pen.position[2]);
      if (far < best) { best = far; who = n; }
    }
    if (!who) { pen.roll = LIES; continue; }
    // Along the line, letter by letter, and back to the next one.
    const u = (f.t * 0.16) % 1, line = u < 0.88 ? u / 0.88 : 0.5 + 0.5 * Math.cos(((u - 0.88) / 0.12) * Math.PI);
    pen.position = shift(pen.position, 0.09 * (line - 0.5), 0.004 * Math.abs(Math.sin(f.t * 11)), 0.004 * Math.sin(f.t * 17), pen.yaw);
    pen.roll = 0.12 + 0.05 * Math.sin(f.t * 13);
    who.rightHand = shift(pen.position, ...GRIP, pen.yaw);
  }
}
/** Flat beside the page. */
export const LIES = -1.02;
