import type { Vec3 } from '../../../../shared/types.ts';
import { opening, take } from '../compose.ts';
import { campYaw, start } from '../../../../../content/missions/03-dine-in/places.ts';

// The cook's cart stands at [2697.5, -405.4]. Her hands, the cup, a glove. Sixty men behind it, in line.
const CUP: Vec3 = [2697, -30.85, -405];
/** The same night. Somebody in armour says thank you for soup. Then the violet light, and the walk towards it. */
export const soup = opening('Dine In', [
  take(4.4, { from: [2699.2, -30.7, -403.4], to: [2698.9, -30.72, -403.6], look: CUP, lens: 19, lensTo: 17, sharp: CUP, hand: 0.6 }),
  // Pull back over the line: helmets, steam, fires on parking spaces.
  take(4, { from: [2706, -29.6, -404], to: [2709, -28.6, -406], look: [2672, -31.6, -396], lens: 34, lensTo: 38, hand: 0.8 }),
  // Behind the four, who have their guns down, looking at where the sign is.
  take(4.4, { from: [start[0] + 5.4, start[1] + 2.5, start[2] + 0.9], to: [start[0] + 3.4, start[1] + 2.05, start[2] + 0.6], look: [2690, -30.2, -396], lookTo: [2690, -30.6, -402], lens: 40, lensTo: 46, hand: 1 }),
], { facing: campYaw, grade: { stops: -0.25, saturation: 0.86, contrast: 1.3, vignette: 0.44 } });
