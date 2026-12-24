import { ending, opening, take } from '../compose.ts';
import { deck, SOUTH } from '../../../../../content/missions/02-toll-road/places.ts';

const g = -27.75;
/** December 30, ten past five. Rain, a dead car with its hazards on, four people in a truck, and what is standing on the bridge. */
export const hazard = opening('Toll Road', [
  // Low over wet asphalt. Our own headlights, not moving, and an army behind them.
  take(4.2, { from: deck(2.6, 246, g + 0.42), to: deck(2.1, 247.5, g + 0.5), look: deck(-0.6, 262, g + 1), lookTo: deck(-0.2, 262, g + 1.15), lens: 28, lensTo: 25, hand: 0.5 }),
  // From the side, close: the glass is fogged from inside.
  take(2.8, { from: deck(-2.4, 259.4, g + 1.62), to: deck(-1.9, 258.4, g + 1.6), look: deck(0.1, 261.5, g + 1.42), lens: 24, lensTo: 22, sharp: deck(-0.4, 261.6, g + 1.4), hand: 1.2 }),
  // Over the roof: the whole bridge, and it has fires on it. Then down into the player's own eyes.
  take(4.6, { from: deck(0.4, 270, g + 3.1), to: deck(0.3, 268.4, g + 2.7), look: deck(0, 60, -24.6), lookTo: deck(0, 110, -25.6), lens: 17, lensTo: 44, hand: 0.9 }),
], { facing: SOUTH, grade: { stops: -0.1, saturation: 0.74, contrast: 1.2, warmth: -0.1, vignette: 0.36 } });

/** The motel yard. Everybody is in. One man comes through the rain with a tray. It goes dark while he is still holding it out. */
export const tray = ending([
  take(4.6, { from: [2741.6, -30.2, -436.5], to: [2742.8, -30.3, -438.4], look: [2750, -31, -450], lookTo: [2751.4, -30.9, -452], lens: 'wide', lensTo: 40, hand: 1.1 }),
  // Out from the yard, past shoulders, into the dark: a lamp comes across the road.
  take(5.6, { from: [2749.6, -30.45, -447], to: [2748.8, -30.45, -445.6], look: [2726, -31.2, -413], lookTo: [2738, -31.1, -425], lens: 27, lensTo: 23, hand: 0.8 }),
  // Close. White cloth, a paper cup with steam on it, violet light a long way behind him.
  take(5.6, { from: [2744.2, -30.75, -432.6], to: [2743.6, -30.75, -431.6], look: [2740.7, -31, -427.6], lens: 26, lensTo: 21, sharp: [2741, -31, -428], hand: 0.6 }),
], { grade: { stops: -0.2, saturation: 0.7, contrast: 1.25, vignette: 0.42 } });
