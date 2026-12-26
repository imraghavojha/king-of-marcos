// The second set of recorded takes, recorded.ts: whole steps to the side and backwards, which moves.ts searches like the others, and single strides of a
// trunk with its arms, which are laid over legs that have to go their own way: up a stair, down it, through a bend.
import { B } from '../players/data.ts';
import { qblend, qeuler, qinvmul, qmul } from '../players/maths.ts';
import type { MovesFile } from './moves.ts';
import { RECORDED } from './recorded.ts';

const ints = (text: string) => { const s = atob(text), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return new Int16Array(b.buffer); };
const JOINTS = RECORDED.joints.map((n) => B[n as keyof typeof B] as number), STORED = 28;

/** The side steps in the shape of moves.bin: joints that nobody took down hang as in the rest pose. `from`: how many pictures there are before them. */
export function sides(from: number, width: number): { bin: Int16Array; takes: MovesFile['takes'] } {
  const raw = ints(RECORDED.bin), wide = JOINTS.length * 4 + 7, count = raw.length / wide, bin = new Int16Array(count * width), takes: MovesFile['takes'] = []; let n = 0;
  for (let i = 0; i < count; i++) {
    const a = i * wide, o = i * width; for (let j = 0; j < STORED; j++) bin[o + j * 4 + 3] = 32767; JOINTS.forEach((b, j) => { for (let c = 0; c < 4; c++) bin[o + b * 4 + c] = raw[a + j * 4 + c]; });
    for (let c = 0; c < 4; c++) bin[o + STORED * 4 + c] = raw[a + JOINTS.length * 4 + c];
  }
  for (const [name, long] of RECORDED.takes) { const path: [number, number, number][] = []; for (let i = n; i < n + long; i++) { const a = i * wide + JOINTS.length * 4 + 4; path.push([raw[a] / 2048, raw[a + 1] / 2048, raw[a + 2] / 4096]); } takes.push({ name, start: from + n, count: long, path }); n += long; }
  return { bin, takes };
}

export type Stride = 'climb' | 'descend' | 'bend' | 'run';
/** Joints of the trunk and of the arms, and which one stands for each when left is right. */
const TRUNK = [B.pelvis, B.spine1, B.spine2, B.chest], ARMS = [B.clavL, B.upperarmL, B.forearmL, B.clavR, B.upperarmR, B.forearmR], OTHER = new Map<number, number>([[B.clavL, B.clavR], [B.upperarmL, B.upperarmR], [B.forearmL, B.forearmR]].flatMap(([a, b]) => [[a, b], [b, a]]));
let laid: Float32Array | null = null; const q0 = new Float32Array(4), q1 = new Float32Array(4), q2 = new Float32Array(4), was = new Float32Array(4);
/** One joint of a stride at a moment of it, 0 where the left foot lands. */
function at(name: Stride, joint: number, phase: number, mirror: boolean, out: Float32Array) {
  const all = (laid ??= Float32Array.from(ints(RECORDED.laid), (v) => v / 32767)), P = RECORDED.phases as number, t = ((phase + (mirror ? 0.5 : 0)) % 1 + 1) % 1 * P, i = Math.floor(t) % P, j = (i + 1) % P, k = (JOINTS as readonly number[]).indexOf(mirror ? OTHER.get(joint) ?? joint : joint), o = RECORDED.strides.indexOf(name) * P * JOINTS.length * 4 + k * 4;
  qblend(out, 0, all, o + i * JOINTS.length * 4, all, o + j * JOINTS.length * 4, t - Math.floor(t)); if (mirror) { out[1] = -out[1]; out[2] = -out[2]; }
}
/** Lays the trunk of a recorded stride over the pose. The legs keep to where they were. `turned`: radians the way he goes lies to the left of where his hips face. */
export function trunk(local: Float32Array, name: Stride, phase: number, much: number, mirror = false, turned = 0) {
  if (much < 0.002) return; was.set(local.subarray(0, 4));
  for (const b of TRUNK) { at(name, b, phase, mirror, q0); if (b === B.pelvis && turned) { qeuler(q1, 0, turned, 0, 0); qmul(q0, 0, q1, 0, q0, 0); } qblend(local, b * 4, local, b * 4, q0, 0, much); }
  for (const t of [B.thighL, B.thighR]) { qmul(q2, 0, was, 0, local, t * 4); qinvmul(local, t * 4, local, 0, q2, 0); }
}
/** The same for shoulders and arms. */
export function arms(local: Float32Array, name: Stride, phase: number, much: number, mirror = false) { if (much > 0.002) for (const b of ARMS) { at(name, b, phase, mirror, q0); qblend(local, b * 4, local, b * 4, q0, 0, much); } }
