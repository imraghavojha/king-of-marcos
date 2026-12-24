import type { Walk } from '../walk.ts';
import type { ClientContext } from '../../../core/context.ts';
import type { Vec3 } from '../../../../shared/types.ts';
import type { Scene } from '../film.ts';
import { areas, porch, porchYaw, targets } from '../../../../../content/missions/14-office-hours/places.ts';
import { TABLE } from '../../../../../content/missions/14-office-hours/bench.ts';
import { ending, opening, take } from '../compose.ts';
import type { Handhold } from '../touch.ts';

const GUN: Vec3 = [areas.gun.center[0], areas.gun.center[1] + 1.75, areas.gun.center[2]];
const PRINT: Vec3 = [-645.6, -3.92, 218.7];

/** January 11. A small part, printed in the dark. Then the building site across the street from the house it comes from, and four people below it. */
export const printer = opening('Office Hours', [
  take(3.8, { from: [-644.98, -3.72, 219.42], to: [-645.08, -3.76, 219.3], look: PRINT, lens: 25, lensTo: 20, sharp: PRINT, range: 0.25, hand: 0.5 }),
  take(3.4, { from: [-648.6, -3.35, 219.2], to: [-648.75, -3.38, 219.35], look: [-651.6, -3.45, 222.4], lens: 24, lensTo: 21, sharp: [-651.6, -3.45, 222.4], range: 0.7, hand: 0.9 }),
  // The yard under the building site, and what hangs over it: seven open floors, and at the edge of the topmost one something that waits.
  take(5.8, { from: [-759.6, -2, 301.8], to: [-760.6, -1.3, 300.6], look: [-783, 13, 272], lookTo: [-786, 24, 267], lens: 42, lensTo: 37, hand: 0.8 }),
], { facing: 1.09, grade: { stops: -0.35, saturation: 0.8, contrast: 1.28, vignette: 0.42 } });

/** The gun's own frame: x to its right, y up, z behind it. It is read once, at the shot. */
const onGun = (ctx: ClientContext) => {
  const aim = ctx.snapshot?.props?.find((p) => p.id === 'aim')?.position ?? ([0, 24, -11] as Vec3);
  return { origin: GUN, yaw: Math.atan2(GUN[0] - aim[0], GUN[2] - aim[2]) };
};
/** In front of whatever it was turned on, looking at it from the gun's side. */
const onTarget = (ctx: ClientContext) => {
  const { yaw } = onGun(ctx), to = (at: Vec3) => Math.atan2(GUN[0] - at[0], GUN[2] - at[2]), off = (at: Vec3) => Math.abs(Math.atan2(Math.sin(to(at) - yaw), Math.cos(to(at) - yaw)));
  const { at } = targets.reduce((a, t) => (off(t.at) < off(a.at) ? t : a));
  return { origin: at, yaw: to(at) };
};
/** From the side as it goes off, and then what it was turned on. */
export const recoil: Scene = {
  place: onGun, control: 4.6, home: [4, 5.3], facing: [2.6, 0.02],
  shots: [
    { at: 0, eye: [[0, [6.4, 0.9, 3.4]], [0.8, [6.5, 1, 3.7]]], look: [[0, [0, 0, -1]], [0.8, [0, 0, 0.6]]], lens: [[0, 40], [0.8, 42]], hand: 2.4 },
    { at: 0.8, place: onTarget, eye: [[0.8, [5.5, 3.4, 17]], [4.6, [5.2, 3.2, 18.6]]], look: [[0.8, [0, 2.6, 0]], [4.6, [0, 3, 0]]], lens: [[0.8, 44], [4.6, 47]], hand: 2 },
  ],
  grade: { stops: -0.1, saturation: 0.84, contrast: 1.26, vignette: 0.36 },
};

const inPorch = { origin: porch(0, 0, 0), yaw: porchYaw };
/** McCoy, under the lamp. She empties her pockets on a table. */
export const pins = ending([
  take(4.2, { from: [-2.6, 1.7, -11.5], to: [-2.2, 1.6, -10.4], look: [0.4, 1.4, -2], lens: 36, lensTo: 32, hand: 1.2 }),
  take(4.4, { from: [0.1, 1.72, -4.7], to: [0.25, 1.7, -4.5], look: [1.22, 1.5, -1.8], lens: 25, lensTo: 21, sharp: [1.25, 1.65, -1.75], range: 0.9, hand: 0.8 }),
  take(7, { from: [0.8, 1.5, -3.25], to: [1.18, 1.36, -3.08], look: [1.15, 0.96, -2.62], lookTo: [1.24, 0.96, -2.62], lens: 30, lensTo: 21, sharp: [1.2, 0.96, -2.62], range: 0.3, hand: 0.5 }),
  // Behind them the street, and somebody very far away who is carrying something long.
  take(3.6, { from: [2.2, 1.75, -0.6], to: [2.1, 1.72, -0.8], look: [-1.5, 1.35, -9], lens: 40, lensTo: 36, hand: 0.8 }),
], {
  place: inPorch, facing: porchYaw, voice: [1.2, 1.5, -1.4], grade: { stops: -0.15, saturation: 0.82, warmth: 0.05, vignette: 0.42 },
  lines: [
    { at: 5, seconds: 2.8, speaker: 'student', text: 'That’s every one they made. Every firing pin.' },
    { at: 10.2, seconds: 1.6, speaker: 'dhruv', text: 'There’s a gap.' },
    { at: 12.6, seconds: 1.8, speaker: 'student', text: 'There were twelve.' },
  ],
});

const OVER = ['won', 'caught', 'drawn', 'silent', 'stays'];
/**
 * The talk at the bench (content/missions/14-office-hours/bench.ts). Every control stays with the player, because what they do with
 * their eyes and hands is the answer. The picture only comes nearer, and the white hall behind the lamp goes dark.
 */
/** All along his edge of the table, flat, fingers towards the master. */
const EDGE: Handhold[] = TABLE.flatMap(([x, y, z]) => [-0.6, -0.48, -0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36, 0.48, 0.6].map((u): Handhold => ({ at: [x + u, y + 0.8, z + 0.24], normal: [0, 1, 0], along: [0, 0, -1], reach: 0.78 })));
export const talk: Walk = {
  on: (f) => f.has('bench/come') && !OVER.some((e) => f.age('bench/' + e) > 1.2),
  back: 1.3, low: 0.22, lens: 40, pace: 0.5, beside: true, holds: EDGE,
  look: () => ({ stops: -3, contrast: 1.4, saturation: 0.86, warmth: 0.08, vignette: 0.5, haze: 1.2, fill: 0.05 }),
};
