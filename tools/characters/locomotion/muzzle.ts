// Where does the gun point when it fires from the hip? Degrees between the muzzle and the view, picture by picture after the first shot. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/muzzle.ts
import { fileURLToPath } from 'node:url';
import { Button as K } from '../../../src/shared/types.ts';
import type { Leg } from './course.ts';
import { upper } from './upper.ts';
export const deg = 180 / Math.PI, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Yaw and pitch of the muzzle against the view, degrees, left and up positive. */
export function muzzle(legs: Leg[]): { leg: string; t: number; yaw: number; pitch: number; fires: boolean; x: number; y: number }[] {
  const out: ReturnType<typeof muzzle> = []; let was = 0;
  upper(legs, (a, s, t) => { const q = a.mountQuaternion, x = -2 * (q[0] * q[2] + q[3] * q[1]), y = -2 * (q[1] * q[2] - q[3] * q[0]), z = -(1 - 2 * (q[0] * q[0] + q[1] * q[1])), shots = (a as unknown as { shots: number }).shots, look = (a as unknown as { lastYaw: number }).lastYaw; out.push({ leg: '', t, yaw: wrap(Math.atan2(-x, -z) - s.yaw) * deg, pitch: (Math.asin(Math.max(-1, Math.min(1, y))) - s.pitch) * deg, fires: shots > was, x: a.mountPosition[0], y: a.mountPosition[1] }); was = shots; void look; });
  return out;
}
export const GOES: [string, [number, number] | undefined, number][] = [['stands', undefined, 0], ['jogs', [0, 1], 0], ['sprints', [0, 1], K.sprint], ['back', [0, -1], 0], ['right', [1, 0], 0], ['left', [-1, 0], 0], ['aims, right', [1, 0], K.aim], ['aims, forward', [0, 1], K.aim]];
export const fires = (move: [number, number] | undefined, keys: number): Leg[] => [{ name: 'go', move, keys, time: 2.5 }, { name: 'fires', move, keys, time: 1.2, shots: 0.12 }];
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [name, move, keys] of GOES) { const all = muzzle(fires(move, keys)), i = all.findIndex((b) => b.fires), w = all.slice(i, i + 40).filter((_, k) => k < 6 || k % 5 === 0), f = (k: 'yaw' | 'pitch') => w.map((b) => b[k].toFixed(0).padStart(4)).join(''); console.log(name.padEnd(14), 'yaw  ', f('yaw'), '\n'.padEnd(15), 'pitch', f('pitch')); }
