// Doors somebody opens. A leaf is a panel of the real building: shut it stops bullets and breaks like any other, and once it is opened it swings on its hinge, rolls up or slides aside, as a
// piece of the course, with its real mesh, its body, and the same place on every machine. Start it with { piece: id, do: 'start' }.
import type { Piece } from './course.ts';
import type { Vec3 } from './types.ts';
export interface Leaf { /** None: a leaf of its own, which stands there shut from the beginning, and the stage draws it. */ building?: number; /** Middle of the panel, its half size and its turn, as the building has it. */ at: Vec3; half: Vec3; yaw: number; }
const takes = ({ building, at, yaw }: Leaf): Piece['from'] => building === undefined ? undefined : ({ building, boxes: [{ at, half: [0.3, 0.3, 0.3], yaw }] });
/**
 * `hinge`: at which end of the panel, along its own x. `into`: to which side it opens, along its own z. It is pushed, swings out and comes to rest `angle` radians further.
 * Nobody is crushed by a door: it shoves him aside.
 */
export function swings(id: string, leaf: Leaf, hinge: 1 | -1, into: 1 | -1, { angle = 1.75, seconds = 1.5 } = {}): Piece {
  const { at: [x, y, z], half: [w, h, d], yaw } = leaf, turn = (k: number): Vec3 => [hinge * into * angle * k, 0, 0];
  return { id, at: [x + Math.cos(yaw) * w * hinge, y, z - Math.sin(yaw) * w * hinge], yaw, from: takes(leaf), gentle: true, whole: true,
    blocks: [{ at: [-hinge * w, 0, 0], half: [w - 0.03, h - 0.03, Math.max(d, 0.04)], surface: 'metal', look: 'none' }],
    keys: [{ t: seconds * 0.3, turn: turn(0.27), ease: 'fall' }, { t: seconds, turn: turn(1), ease: 'stop' }], cues: [{ t: 0.02, what: 'creak', energy: 0.25, dust: 0 }] };
}
/** A rolling door goes up into the wall above it. */
export function rolls(id: string, leaf: Leaf, { seconds = 1.6 } = {}): Piece {
  const { at, half: [w, h, d], yaw } = leaf;
  return { id, at, yaw, from: takes(leaf), gentle: true, whole: true, blocks: [{ at: [0, 0, 0], half: [w - 0.03, h - 0.03, Math.max(d, 0.04)], surface: 'metal', look: 'none' }],
    keys: [{ t: seconds * 0.25, move: [0, h * 0.25, 0], ease: 'fall' }, { t: seconds, move: [0, h * 2 - 0.12, 0], ease: 'stop' }], cues: [{ t: 0.02, what: 'creak', energy: 0.25, dust: 0 }] };
}
/** A gate of bars slides along the others, a hand before them. `way`: along its own x. `into`: on which side of the bars it runs, along its own z. `short`: so much of it stays in the opening, metres. */
export function slides(id: string, leaf: Leaf, way: 1 | -1, into: 1 | -1, { seconds = 1.9, off = 0.17, short = 0.1 } = {}): Piece {
  const { at, half: [w, h, d], yaw } = leaf, far = (w * 2 - short) * way, [s, c] = [Math.sin(yaw), Math.cos(yaw)], move = (k: number): Vec3 => [s * off * into + c * far * k, 0, c * off * into - s * far * k];
  return { id, at, yaw, from: takes(leaf), gentle: true, whole: true, blocks: [{ at: [0, 0, 0], half: [w - 0.03, h - 0.03, Math.max(d, 0.04)], surface: 'metal', look: 'none' }],
    keys: [{ t: 0.2, move: move(0) }, { t: seconds * 0.35, move: move(0.2), ease: 'fall' }, { t: seconds, move: move(1), ease: 'stop' }], cues: [{ t: 0.02, what: 'creak', energy: 0.25, dust: 0 }] };
}
