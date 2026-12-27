// How much of the tail of a horse in a cloth lies in that cloth, on horses saved out of played games (mission 11, ride and gold), posed by the shader the game uses. About a second.
// node --experimental-strip-types --no-warnings tools/characters/contact/tails.ts [--all] [--draw folder]
import { readFileSync, writeFileSync } from 'node:fs';
import { BONES } from '../../../src/client/characters/army/data.ts';
import { COMMAND_WORDS, poseShader } from '../../../src/client/characters/army/compute.ts';
import { point } from '../../../src/client/characters/army/flesh.ts';
import { load } from './troop.ts';
import { shader } from './wgsl.ts';

interface Horse { step: number; who: number; anim: string; cloth: string; beast: number[] }
export interface Tail { horse: Horse; /** Share of the points that have cloth before or behind them and lie in it. */ inside: number; /** Metres, the deepest. */ worst: number; tail: number[][]; cloth: number[][] }
export function tails(): Tail[] {
  const d = load(), w = d.vertices, saved = JSON.parse(readFileSync(new URL('./horses.json', import.meta.url), 'utf8')) as Horse[], bones = Array.from({ length: 2 * BONES * 3 }, () => [0, 0, 0, 0]), commands = new Uint32Array(COMMAND_WORDS * 2);
  const run = shader(poseShader)({ frame: { dt: 1 / 60, time: 1, count: 2, now: 0, wind: [1, 0, 0.5, 0], camera: [0, 0, 0, 0] }, frames: d.frames, commands, rest: d.skeletons.flatMap((s) => Array.from({ length: BONES }, (_, b) => [s.rest[b * 3], s.rest[b * 3 + 1], s.rest[b * 3 + 2], s.parents[b]])), bones, cloth: Array.from({ length: 64 }, () => [0, 0, 0, 0]), appearance: new Uint32Array(128) } as never);
  return saved.map((horse) => {
    commands.set(horse.beast, COMMAND_WORDS); commands[COMMAND_WORDS + 17] = (commands[COMMAND_WORDS + 17] & ~0x3fff) | 0x2000 | 1; run(1);
    // Everything in the frame of his croup: x to the side, y up, z to the tail.
    const M = [0, 1, 2].map((k) => bones[BONES * 3 + k].slice()), size = M[0][0] ** 2 + M[1][0] ** 2 + M[2][0] ** 2;
    const skin = (name: string) => { const p = d.part.get(name)!, all: number[][] = []; for (let v = p.vertexBase; v < p.vertexBase + p.vertexCount; v++) { const o = v * 6, [x, y, z] = point(w, o, d.range), q = [0, 0, 0]; for (let j = 0; j < 4; j++) { const s = ((w[o + 4] >>> (j * 8)) & 255) / 255; if (!s) continue; const b = (BONES + ((w[o + 3] >>> (j * 8)) & 255)) * 3; for (let k = 0; k < 3; k++) q[k] += (bones[b + k][0] * x + bones[b + k][1] * y + bones[b + k][2] * z + bones[b + k][3]) * s; } all.push([0, 1, 2].map((c) => M.reduce((n, row, k) => n + row[c] * (q[k] - row[3]), 0) / size)); } return all; };
    const tail = skin('horse_tail'), cloth = skin(horse.cloth), back = cloth.filter((c) => c[2] > 0.45); let looked = 0, inside = 0, worst = 0;
    for (let i = 0; i < tail.length; i += 3) { const q = tail[i]; let z = 0, sum = 0; for (const c of back) { const far = Math.hypot(c[0] - q[0], c[1] - q[1]); if (far < 0.06) { const g = 1 / (far + 0.01); z += c[2] * g; sum += g; } } if (!sum) continue; looked++; const deep = z / sum - q[2]; if (deep > 0.01) { inside++; worst = Math.max(worst, deep); } }
    return { horse, inside: inside / Math.max(1, looked), worst, tail, cloth };
  });
}
if (process.argv[1]?.endsWith('contact/tails.ts')) {
  const all = tails(), draw = process.argv.indexOf('--draw'), mean = (f: (t: Tail) => number) => all.reduce((n, t) => n + f(t), 0) / all.length;
  if (process.argv.includes('--all')) for (const t of all) console.log(t.horse.step, t.horse.who, t.horse.anim, t.horse.cloth, `${(t.inside * 100).toFixed(0)} %, worst ${(t.worst * 100).toFixed(0)} cm`);
  console.log(`${all.length} horses with a cloth: ${(mean((t) => t.inside) * 100).toFixed(0)} % of the tail lies in the cloth, worst ${(Math.max(...all.map((t) => t.worst)) * 100).toFixed(0)} cm`);
  // From the side, 5 mm a dot: the cloth grey, the tail red.
  if (draw > 0) for (const t of all) { const W = 480, H = 400, px = Buffer.alloc(W * H * 3, 245), dot = (q: number[], c: number[], r: number) => { const x = Math.round((q[2] + 1.05) * 200), y = Math.round(H - 15 - q[1] * 200); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H) px.set(c, ((y + b) * W + x + a) * 3); }; for (const q of t.cloth) dot(q, [150, 150, 158], 1); for (const q of t.tail) dot(q, [200, 30, 30], 1); writeFileSync(`${process.argv[draw + 1]}/${t.horse.step}-${t.horse.who}.ppm`, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), px])); }
}
