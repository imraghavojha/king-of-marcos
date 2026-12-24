import type { Vec3 } from '../../../src/shared/types.ts';
import type { Leg, Scene } from './life.ts';
import { wedges } from './places.ts';

// Who stands at the three pins, as scenes of life.ts. pins.ts says what comes of them. No logic here, because both read it.
type P = readonly [x: number, z: number];

/** The brace in the east, the wedge in the west, the king post in the middle. The numbers of `wedges`. */
export const SAW = 0, TOW = 1, POST = 2;
/** On the narrow bridge above the crown, along its parapet, from the east end to the west one. */
const walk: P[] = [[469.6, 38.9], [458.4, 40.1], [451, 40.7]];
const go = (to: P, pace: number): Leg => ({ to, pace, anim: 'walk' });
const lean = (k: number, s: number): Leg => ({ s, anim: 'spot', face: [wedges[k][0], wedges[k][2] + 1], cue: 'watch/leans' });
/** Two men at a post and a third who is supposed to help. They face each other over it, so all of them look at the wood. */
const at: P[] = [[462.9, 44.35], [465.5, 44.35], [466.6, 44.7]];
const wood: P = [wedges[POST][0], 44.6];
const hammer = (first: number): Leg[] => [{ s: first, anim: 'operate', face: wood }, { s: 2.4, anim: 'idle', face: wood }, { s: 5, anim: 'operate', face: wood }, { s: 1.6, anim: 'spot', face: wood }];

export const posts: Scene[] = [
  {
    // One man with a lamp. Three times on each round he hangs over the parapet and looks at what holds the river. What he does not light he does not see, pins.ts, unless it is beside him.
    id: 'watch', units: ['levy'], at: [walk[0]], contingent: 'guild', sees: 3, stare: 1.6, near: 'fight', loud: 'fight', alarm: 'fight',
    ways: { '': { from: 0, men: [[lean(TOW, 3), go(walk[1], 1.15), lean(SAW, 4), go(walk[2], 1.05), { s: 2.5, anim: 'idle', face: [444, 34] }, go(walk[1], 1.05), lean(SAW, 4), go(walk[0], 1.15)]] } },
  },
  {
    id: 'gang', units: ['engineer', 'engineer', 'levy'], at, contingent: 'guild', sees: 4.4, stare: 1.6, near: 'fight', loud: 'fight', alarm: 'fight',
    ways: {
      '': { from: 0, men: [hammer(6), [{ s: 3.4, anim: 'brace', face: wood }, ...hammer(3)], [{ s: 7, anim: 'brace', face: wood }, { s: 3, anim: 'idle', face: wood }, { s: 5, anim: 'brace', face: wood }]] },
      // Something has given, over there in the west. They look, and then they work faster.
      glance: { men: [[{ s: 5, anim: 'spot', face: [wedges[SAW][0], 46] }], [{ s: 5, anim: 'point', face: [wedges[SAW][0], 46] }], [{ s: 5, anim: 'cower', face: [wedges[SAW][0], 46] }]] },
      // It is not there any more, and somebody they do not know has it in his arms.
      gone: { men: [[{ s: 9, anim: 'spot', face: wood }], [{ s: 9, anim: 'flinch', face: wood }], [{ s: 9, anim: 'spot', face: wood }]] },
    },
  },
];
/** The heap of timber on the west bank, where the crown begins. */
export const PILE: Vec3 = [447.6, -41.4, 51.4];
/** The bus that dragged the trunks here. It stands on the grass of the east bank, its nose to the road, still chained to the brace. */
export const BUS = { at: [483, -40.7, 43.4] as Vec3, yaw: -1.5, tag: 'gate' };
/** Metres it can go before the chain is tight. */
export const SLACK = 6;
