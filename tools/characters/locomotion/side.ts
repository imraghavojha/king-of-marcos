// Sideways and backwards with the gun up, in numbers: do the feet cross, how far do the hips turn away, how much does the head go up and down.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/side.ts
import { fileURLToPath } from 'node:url';
import { Button as K } from '../../../src/shared/types.ts';
import type { Leg } from './course.ts';
import { body } from './weight.ts';

const WAYS: [string, [number, number]][] = [['right', [1, 0]], ['left', [-1, 0]], ['back', [0, -1]], ['back right', [0.7, -0.7]], ['forward', [0, 1]]];
const turned = (degrees: number) => ((degrees + 540) % 360) - 180;
export interface Side { way: string; speed: number; /** Share of the pictures in which one foot is on the other's side. */ crossed: number; /** Metres from the left foot to the right one, across his hips. */ apart: [number, number]; /** Degrees the hips are turned away from where he looks, on average. */ hips: number; /** Centimetres his head goes up and down. */ bob: number }
export function sideways(): Side[] {
  const all = body(WAYS.flatMap(([name, move]): Leg[] => [{ name: 'stand', keys: K.aim, time: 0.8 }, { name, move, keys: K.aim, time: 2.4 }]));
  return WAYS.map(([way]) => {
    const r = all.filter((b) => b.leg === way && b.t > 0.9), mean = (f: (b: (typeof r)[number]) => number) => r.reduce((a, b) => a + f(b), 0) / r.length, heads = r.map((b) => b.head);
    const apart = r.map((b) => { const [L, R] = b.at, yaw = (b.yaws[0] * Math.PI) / 180; return (R[0] - L[0]) * Math.cos(yaw) - (R[2] - L[2]) * Math.sin(yaw); });
    return { way, speed: mean((b) => b.v), crossed: apart.filter((a) => a < 0).length / r.length, apart: [Math.min(...apart), Math.max(...apart)], hips: mean((b) => Math.abs(turned(b.yaws[0]))), bob: (Math.max(...heads) - Math.min(...heads)) * 100 };
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const s of sideways()) console.log(`${s.way.padEnd(11)} ${s.speed.toFixed(2)} m/s, feet crossed ${(s.crossed * 100).toFixed(0)} %, ${s.apart.map((a) => a.toFixed(2)).join(' to ')} m apart, hips turned away ${s.hips.toFixed(0)} degrees, head up and down ${s.bob.toFixed(1)} cm`);
