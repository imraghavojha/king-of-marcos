import type { Vec3 } from '../../../../shared/types.ts';
import { opening, take } from '../compose.ts';
import { campYaw, room, start } from '../../../../../content/missions/03-dine-in/places.ts';

/** The violet sign, and five men on the roof who have it on ropes. That is planted here: it comes back during supper. */
const SIGN = room(0, -9.5, 5);
/** The same night. Somebody in armour says thank you for soup. Then what they are doing to the sign, and the walk towards it. */
export const soup = opening('Dine In', [
  // Fires on parking spaces, helmets, and somebody who feeds them.
  take(4, { from: [2706, -29.6, -404], to: [2709, -28.6, -406], look: [2672, -31.6, -396], lens: 34, lensTo: 38, hand: 0.8 }),
  // From below, through the rain: the sign gives a hand's breadth, and they pull again.
  take(3.4, { from: room(4.5, -21, 1.5), to: room(3.6, -20.2, 1.5), look: SIGN, lookTo: room(-0.4, -8, 5.2), lens: 30, lensTo: 27, sharp: SIGN, hand: 0.9 }),
  // Behind the four, who have their guns down. At the end of the lane it is violet.
  take(4.4, { from: [start[0] + 5.4, start[1] + 2.5, start[2] + 0.9], to: [start[0] + 3.4, start[1] + 2.05, start[2] + 0.6], look: SIGN, lookTo: [2705.5, -30.8, -383.3], lens: 40, lensTo: 50, hand: 1 }),
], { facing: campYaw, grade: { stops: -0.25, saturation: 0.86, contrast: 1.3, vignette: 0.44 } });
