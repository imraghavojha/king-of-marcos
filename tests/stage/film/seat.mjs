// node --experimental-strip-types tests/stage/film/seat.mjs [pickup]: where a seated driver's head is in the car's own frame (x right, y up from the ground, z back), without a browser.
import { load, standing } from './rig.ts';
import { SEATED } from '../../../src/client/characters/players/animator.ts';
import { SPECS } from '../../../src/client/vehicles/specs.ts';
import { B } from '../../../src/client/characters/players/data.ts';
const kind = process.argv[2] ?? 'pickup', spec = SPECS[kind], seat = spec.seats[0], { animator } = load(), s = standing([0, 0, 0], 0);
const near = (p) => p.map((v, k) => v - seat.hip[k] + SEATED[k]);
s.state.vehicle = 1; s.seat = { hands: seat.hands.map(near), feet: seat.feet.map(near), pose: seat.pose, drives: true, window: -1, recline: seat.lean, room: spec.size[1] - 0.05 - seat.hip[1] };
for (let i = 0; i < 90; i++) animator.update(1 / 30, s, null, null);
for (const n of ['pelvis', 'chest', 'head', 'handL', 'handR']) console.log(n.padEnd(7), [0, 1, 2].map((k) => (animator.pose.p[B[n] * 3 + k] - SEATED[k] + seat.hip[k]).toFixed(3)).join(' '));
console.log('B.head', B.head, '| top of the head about', (animator.pose.p[B.head * 3 + 1] - SEATED[1] + seat.hip[1] + 0.21).toFixed(2), '| car height', spec.size[1]);
