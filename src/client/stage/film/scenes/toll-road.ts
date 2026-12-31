import type { Vec3 } from '../../../../shared/types.ts';
import { clamp, face, mix } from '../../score.ts';
import type { SetPiece } from '../film.ts';
import { ending, opening, take } from '../compose.ts';
import { areas, deck, SOUTH } from '../../../../../content/missions/02-toll-road/places.ts';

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

const FROM: Vec3 = [2722, -32.2, -409], HERE = areas.tray.center, SETS_OUT = 2.6, ARRIVES = 10.6;
/** The tray on one hand, the lamp in the other. At the end he holds it out, and nobody has taken it when it goes dark. */
export const steward = (): SetPiece => ({
  staged(f, t) {
    f.notes = f.notes.filter((n) => !n.key.startsWith('steward'));
    const k = clamp((t - SETS_OUT) / (ARRIVES - SETS_OUT)), at = mix(FROM, HERE, k), yaw = face(FROM, HERE), walks = k > 0 && k < 1, out = clamp((t - ARRIVES - 0.5) / 0.9), bob = walks ? 0.012 * Math.sin(t * 11) : 0;
    // Before his own shoulder: in front of his belly the forearm lay across him, and the hand hung sideways under the rim.
    const x = -0.25, y = 1.13 + 0.05 * out + bob, z = -0.4 - 0.12 * out, swing = walks ? 0.03 * Math.sin(t * 5.5) : 0;
    f.actor('steward', 'cook', at, walks ? 'walk' : 'wait', yaw, { ground: true, leftHand: f.at(at, x, y - 0.035, z, yaw), rightHand: f.at(at, 0.31, 0.89 + bob, -0.12 + swing, yaw) });
    f.put('stewardTray', 'tray', f.at(at, x, y, z, yaw), { yaw });
    f.put('stewardCup', 'tinMug', f.at(at, x + 0.1, y + 0.04, z, yaw));
    f.put('stewardSteam', 'steam', f.at(at, x + 0.1, y + 0.24, z, yaw), { size: 0.14 });
    f.put('stewardCloth', 'foldedTowel', f.at(at, x - 0.09, y + 0.04, z, yaw), { yaw, size: 0.7 });
    const lamp = f.at(at, 0.31, 0.41 + bob, -0.12 + swing, yaw);
    f.put('stewardLamp', 'tollLantern', lamp, { yaw });
    f.light('stewardLampcandle', f.at(lamp, 0, 0.18), 520 * (1 + 0.05 * Math.sin(t * 9.1)), 6, 0xffa24a);
    // The sign he comes from, on his shoulders.
    f.light('stewardSign', f.at(at, -1.1, 2.5, 1.9, yaw), 420, 6, 0x9a5cff);
  },
});

/** The motel yard. Everybody is in. One man comes through the rain with a tray. It goes dark while he is still holding it out. */
export const tray = ending([
  take(4.6, { from: [2741.6, -30.2, -436.5], to: [2742.8, -30.3, -438.4], look: [2750, -31, -450], lookTo: [2751.4, -30.9, -452], lens: 'wide', lensTo: 40, hand: 1.1 }),
  // Out from the yard, past shoulders, into the dark: a lamp comes across the road.
  take(4.2, { from: [2749.6, -30.45, -447], to: [2748.8, -30.45, -445.6], look: [2726, -31.2, -413], lookTo: [2738, -31.1, -425], lens: 27, lensTo: 23, hand: 0.8 }),
  // Close. White cloth, a paper cup with steam on it, violet light a long way behind him.
  take(6.2, { from: [2744.2, -30.75, -432.6], to: [2743.6, -30.75, -431.6], look: [2740.8, -30.98, -427.7], lookTo: [2740.8, -30.82, -427.7], lens: 19, lensTo: 17, sharp: [2741, -31, -428], range: 1.2, hand: 0.6 }),
], { dress: steward, grade: { stops: -1, saturation: 0.7, contrast: 1.25, vignette: 0.42 } });
