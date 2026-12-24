import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Scene, Shot } from './film.ts';

/**
 * The short way to write an opening or an ending. World metres, seconds, and lenses by name. One take after another:
 *
 *   export const open = opening('Toll Road', [
 *     take(4, { from: [10, 2, 5], to: [9, 2, 5], look: [0, 1, 0], lens: 'normal' }),
 *     take(6, { from: [...], look: [...], lens: 'wide', sharp: [...] }),
 *   ], { facing: 1.2 });
 *   export const end = ending([take(14, { from: [...], to: [...], look: [...] })]);
 *
 * docs/references/openings-and-endings.md says what they should tell. The README says how a mission starts them.
 */
export type Lens = 'wide' | 'normal' | 'portrait' | 'long' | number;
/** Height of the picture in degrees: about 28, 40, 75 and 135 mm. */
const LENS = { wide: 46, normal: 33, portrait: 18.5, long: 10.3 };
export interface Take {
  /** Where the camera stands, and where it has got to at the end. Left out, it stays. Slow is better: 0.2 to 0.6 m/s. */
  from: Vec3; to?: Vec3;
  look: Vec3; lookTo?: Vec3;
  lens?: Lens; lensTo?: Lens;
  /** What is sharp. Everything else melts. Left out, everything is sharp. */
  sharp?: Vec3; sharpTo?: Vec3; range?: number;
  /** 0 a crane or a tripod, 1 held by somebody calm, 3 by somebody who runs. */
  hand?: number;
  /** This take's own frame, for example `face`. Then `from`, `look` and `sharp` are right, up and back from there. */
  place?: Shot['place'];
  /** Only for this take, for example `{ haze: 0.4 }` to see further. */
  grade?: Shot['grade'];
}
export type Timed = Take & { seconds: number };
export const take = (seconds: number, t: Take): Timed => ({ seconds, ...t });
const height = (l: Lens) => (typeof l === 'number' ? l : LENS[l]);

function shots(takes: readonly Timed[]): { list: Shot[]; seconds: number } {
  let at = 0;
  const list = takes.map((t): Shot => {
    const a = at, b = (at += t.seconds), lens = height(t.lens ?? 'normal');
    return {
      at: a, eye: [[a, t.from], [b, t.to ?? t.from]], look: [[a, t.look], [b, t.lookTo ?? t.look]], lens: [[a, lens], [b, height(t.lensTo ?? lens)]],
      ...(t.sharp && { focus: [[a, t.sharp], [b, t.sharpTo ?? t.sharp]] }), ...(t.range !== undefined && { range: t.range }), ...(t.place && { place: t.place }), ...(t.grade && { grade: t.grade }), hand: t.hand ?? 1,
    };
  });
  return { list, seconds: at };
}
const world = { origin: [0, 0, 0] as Vec3, yaw: 0 };
type More = Partial<Pick<Scene, 'place' | 'grade' | 'lines' | 'noises' | 'voice' | 'dress' | 'star' | 'leave' | 'title'>>;

/** 9 to 18 s. The last take slides into the player's own view, so it should stand behind them and look at the goal. `facing` is the player's yaw at the end. */
export function opening(name: string, takes: readonly Timed[], more: More & { facing: number; pitch?: number }): Scene {
  const { list, seconds } = shots(takes), { facing, pitch, ...rest } = more, slide = Math.min(1.8, takes[takes.length - 1].seconds * 0.5);
  return { place: world, shots: list, name, control: seconds - 0.2, home: [seconds - slide, seconds + 0.3], facing: [facing, pitch ?? -0.04], ...rest };
}
/** 12 to 22 s. It starts on the last action, looks back once, and goes black while something still moves. Plays by itself when the mission is complete. */
export function ending(takes: readonly Timed[], more: More & { facing?: number } = {}): Scene {
  const { list, seconds } = shots(takes), { facing, ...rest } = more;
  return { place: world, shots: list, control: Infinity, home: [Infinity, Infinity], facing: [facing ?? 0, 0], black: seconds - 0.75, leave: 0.9, ...rest };
}
/** Left 4 Dead's nine seconds: from the air behind the party down to their backs, then into one head. `at` is where they stand, `yaw` where they look, `goal` what they want. */
export function arrive(at: Vec3, yaw: number, goal: Vec3): Timed[] {
  const back = (m: number, up: number, side = 0): Vec3 => [at[0] + Math.sin(yaw) * m + Math.cos(yaw) * side, at[1] + up, at[2] + Math.cos(yaw) * m - Math.sin(yaw) * side];
  return [take(5.5, { from: back(9, 6), to: back(3.4, 2.3, 0.5), look: [goal[0], goal[1] + 14, goal[2]], lookTo: goal, lens: 38, lensTo: 42, hand: 0.6 }), take(3.5, { from: back(3.4, 2.3, 0.5), to: back(3, 2.1, 0.5), look: goal, lens: 42, hand: 0.6 })];
}
/** The player's head, looking towards `goal`: `from: [0.1, 0, -0.9]` is a close-up from the front. In a car it is seen through the driver's window. */
export const face = (goal: Vec3): Shot['place'] => (ctx, head) => {
  const id = ctx.local?.state.vehicle ?? null, car = id === null ? undefined : ctx.snapshot?.vehicles.find((v) => v.id === id);
  if (!car) return { origin: head, yaw: Math.atan2(head[0] - goal[0], head[2] - goal[2]) };
  return { origin: head, yaw: 2 * Math.atan2(car.rotation[1], car.rotation[3]) + 1.05 };
};
/** For scenes that happen wherever the player stands: x to their right, y up from their feet, z behind them. */
export const around = (yaw?: number) => (ctx: ClientContext) => {
  const l = ctx.local; return { origin: [...(l?.position ?? ctx.level!.mission.start)] as Vec3, yaw: yaw ?? l?.yaw ?? 0 };
};
