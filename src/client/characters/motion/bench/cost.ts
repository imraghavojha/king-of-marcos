// What 300 awake men cost the processor per picture in march.ts, 220 of them near, today and with the patch, measured in turns so that a busy
// machine hits both alike. The median counts.
//   node --experimental-strip-types --no-warnings src/client/characters/motion/bench/cost.ts <root with the patch>
import { pathToFileURL } from 'node:url';
import { packed } from './army.ts';
import { HERE } from './today.ts';
import { ramp } from './scenes.ts';
import { ORDER, OUT, MAN } from '../crowd.ts';

const MEN = 300, NEAR = 220, other = process.argv[2]; if (!other) { console.log('Say where the copy with the patch is. Nothing was measured.'); process.exit(1); }
async function crowd(root: string) {
  const load = (f: string) => import(pathToFileURL(`${root}/src/client/characters/army/${f}`).href), { Man, pose } = await load('march.ts'), { COMMAND_WORDS } = await load('compute.ts'), data = await packed(root), c = { data, commands: new Uint32Array(MEN * COMMAND_WORDS) }, men = Array.from({ length: MEN }, (_, i) => new Man(data, { stance: 'onehand', look: { height: 0.95 + (i % 9) / 90, posture: 0, unit: 'spearman', contingent: '', age: 0.3 }, dress: new Uint32Array(64) }, i, 0, i)), view = () => ({ count: MEN, id: new Uint16Array(MEN), unit: new Uint8Array(MEN), anim: new Uint8Array(MEN), phase: new Float32Array(MEN), x: new Float32Array(MEN), y: new Float32Array(MEN), z: new Float32Array(MEN), yaw: new Float32Array(MEN), look: new Uint16Array(MEN), flags: new Uint8Array(MEN).fill(3) }), a = view(), b = view(), ground = (x: number, z: number) => ramp.groundHeight(x, z, 9), ctx = { world: { groundHeight: ground, floorBelow: ground }, snapshot: { players: [0, 1, 2, 3].map((i) => ({ position: [i, 0, 0], stance: 'stand' })) } };
  const at = (v: ReturnType<typeof view>, n: number) => { for (let i = 0; i < MEN; i++) { const s = i % 3 === 0 ? 0 : i % 3 === 1 ? 1.4 : 3.6, t = (n / 30) % 6; v.x[i] = i % 25; v.z[i] = -s * t - (i % 12); v.y[i] = ground(v.x[i], v.z[i]); v.yaw[i] = s ? 0 : Math.sin(n / 40 + i); v.anim[i] = s > 3 ? 2 : s ? 1 : 0; } };
  return (f: number) => { at(a, f >> 1); at(b, (f >> 1) + 1); const t = performance.now(); for (let i = 0; i < MEN; i++) { men[i].distance = i < NEAR ? 10 : 60; men[i].sample(b, i, a, i, (f & 1) / 2, 1 / 60, f === 0); pose(c, men[i], i * COMMAND_WORDS, ctx, 1 / 60, f / 60, f === 0, i < NEAR, 0); } return performance.now() - t; };
}
const now = await crowd(HERE), then = await crowd(other), x: number[] = [], y: number[] = []; for (let f = 0; f < 1800; f++) { const a = now(f), b = then(f); if (f > 300) { x.push(a); y.push(b); } } const mid = (l: number[], q = 0.5) => l.sort((p, q) => p - q)[Math.floor(l.length * q)].toFixed(3);
console.log(`${MEN} men, ${NEAR} near: today ${mid(x)} ms (95%: ${mid(x, 0.95)}), with the patch ${mid(y)} ms (95%: ${mid(y, 0.95)}). ${((MAN + ORDER + OUT) * 4 * NEAR / 1024).toFixed(0)} KB for the feet, ${MEN * 32} bytes more to the graphics chip. Snapshot: 0 bytes. Simulation: not touched.`);
