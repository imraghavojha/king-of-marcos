// Where does the gun point when it fires from the hip? Degrees between the muzzle and the view, picture by picture after the first shot. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/muzzle.ts
import { fileURLToPath } from 'node:url';
import { Button as K } from '../../../src/shared/types.ts';
import type { Object3D } from 'three/webgpu';
import type { SimEvent } from '../../../src/shared/types.ts';
import type { Leg } from './course.ts';
import { upper } from './upper.ts';
import { ShotQueue } from '../../../src/client/combat/fire-line.ts';
export const deg = 180 / Math.PI, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Yaw and pitch of the muzzle against the view, degrees, left and up positive. A shot goes through the game's own queue: it waits up to 0.08 s for
 *  the barrel, and he comes round with it meanwhile. `flash` is the picture in which it is seen; without the queue the ruler knew only the key. */
export function muzzle(legs: Leg[]): { leg: string; t: number; yaw: number; pitch: number; fires: boolean; flash: boolean; x: number; y: number }[] {
  const out: ReturnType<typeof muzzle> = [], queue = new ShotQueue(); let was = 0;
  upper(legs, (a, s, t) => { const q = a.mountQuaternion, x = -2 * (q[0] * q[2] + q[3] * q[1]), y = -2 * (q[1] * q[2] - q[3] * q[0]), z = -(1 - 2 * (q[0] * q[0] + q[1] * q[1])), shots = (a as unknown as { shots: number }).shots, line = a.mover?.line;
    const flash = !!line && !!queue.release(1 / 60)?.length;
    if (line && shots > was) { const c = Math.cos(s.pitch); queue.collect([{ type: 'shot', shooter: 'a', weapon: line.weapon, direction: [-Math.sin(s.yaw) * c, Math.sin(s.pitch), -Math.cos(s.yaw) * c] } as unknown as SimEvent], { getObjectByName: () => ({ userData: { line } }) } as unknown as Object3D); }
    out.push({ leg: '', t, yaw: wrap(Math.atan2(-x, -z) - s.yaw) * deg, pitch: (Math.asin(Math.max(-1, Math.min(1, y))) - s.pitch) * deg, fires: shots > was, flash, x: a.mountPosition[0], y: a.mountPosition[1] }); was = shots; });
  return out;
}
export const GOES: [string, [number, number] | undefined, number][] = [['stands', undefined, 0], ['jogs', [0, 1], 0], ['sprints', [0, 1], K.sprint], ['back', [0, -1], 0], ['right', [1, 0], 0], ['left', [-1, 0], 0], ['aims, right', [1, 0], K.aim], ['aims, forward', [0, 1], K.aim]];
export const fires = (move: [number, number] | undefined, keys: number): Leg[] => [{ name: 'go', move, keys, time: 2.5 }, { name: 'fires', move, keys, time: 1.2, shots: 0.12 }];
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [name, move, keys] of GOES) { const all = muzzle(fires(move, keys)), i = all.findIndex((b) => b.fires), w = all.slice(i, i + 40).filter((_, k) => k < 6 || k % 5 === 0), f = (k: 'yaw' | 'pitch') => w.map((b) => b[k].toFixed(0).padStart(4)).join(''); console.log(name.padEnd(14), 'yaw  ', f('yaw'), '\n'.padEnd(15), 'pitch', f('pitch')); }
