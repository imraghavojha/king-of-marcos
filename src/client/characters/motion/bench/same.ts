// Is a copy with the patches the same game as this one while all switches are off? Not nearly the same: the same bits. It compares the text of every
// shader of the army (as text; nothing is compiled), all 21 scenes of the players, ten walks and 40 mixed men of the army word by word, and nine rides.
//   node --experimental-strip-types --no-warnings src/client/characters/motion/bench/same.ts <root without the patches> <root with them>
import { deal } from './asked.ts';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { packed, through } from './army.ts';
import { RIDES } from './horses.ts';
import { stable, trot } from './mounts.ts';
import { ramp, SCENES } from './scenes.ts';
import { WALKS } from './soldiers.ts';
import { animator, shoot } from './today.ts';

export async function prints(root: string): Promise<Record<string, string>> {
  const load = (f: string) => import(pathToFileURL(`${root}/src/client/characters/army/${f}`).href), out: Record<string, string> = {}, print = (name: string, ...parts: (string | ArrayBufferView)[]) => { const h = createHash('sha256'); for (const p of parts) h.update(p as string); out[name] = h.digest('hex').slice(0, 16); };
  const shaders = await load('compute.ts'); print('shader of the pose', shaders.poseShader); print('shader of what they carry', shaders.attachShader); print('shader of the lists', shaders.indexShader); out['words of a command'] = String(shaders.COMMAND_WORDS);
  const { make } = await animator(root); for (const [name, scene] of Object.entries(SCENES)) { deal(); const f = shoot(make(), scene); print(`player ${name}, ${f.joints.length} pictures`, ...f.joints, ...f.turns, ...f.soles, ...f.body); }
  const data = await packed(root); for (const w of WALKS) { deal(); const f = await through(root, w, data); print(`soldier ${w.name}, ${f.joints.length} pictures`, ...f.joints, ...f.turns, ...f.body); }
  // Every animation the simulation knows, every seat of the staging, near and far, hit and dead: the words that go to the graphics chip.
  const { Man, pose } = await load('march.ts'), N = 40, W = shaders.COMMAND_WORDS as number, c = { data, commands: new Uint32Array(N * W) }, h = createHash('sha256'), men = Array.from({ length: N }, (_, i) => new Man(data, { stance: i % 2 ? 'onehand' : 'spear', look: { height: 0.95 + i / 400, posture: i % 3 ? 0 : 0.4, unit: 'spearman', contingent: '', age: 0.3 }, dress: new Uint32Array(64) }, i, 0, i)), ground = (x: number, z: number) => ramp.groundHeight(x, z, 9), ctx = { world: { groundHeight: ground, floorBelow: ground }, snapshot: { players: [{ position: [2, 0, 1], stance: 'stand' }] } };
  const view = (n: number) => { const v = { count: N, id: new Uint16Array(N), unit: new Uint8Array(N), anim: new Uint8Array(N), phase: new Float32Array(N), x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), yaw: new Float32Array(N), look: new Uint16Array(N), flags: new Uint8Array(N).fill(3) }; for (let i = 0; i < N; i++) { v.id[i] = i; v.anim[i] = (i + (n / 45 | 0)) % 31; v.phase[i] = (n / 40) % 1; v.x[i] = i % 8; v.z[i] = -(n / 30) * (i % 4) * 1.2 - i / 8; v.y[i] = ground(v.x[i], v.z[i]); v.yaw[i] = Math.sin(n / 30 + i); } return v; };
  for (let f = 0; f < 600; f++) { const a = view(f >> 1), b = view((f >> 1) + 1); for (let i = 0; i < N; i++) { men[i].distance = i % 5 ? 8 : 40; if (f % 97 === 0 && i % 7 === 0) men[i].staggerX = 0.2; men[i].sample(b, i, a, i, (f & 1) / 2, 1 / 60, f === 0); pose(c, men[i], i * W, ctx, 1 / 60, f / 60, f === 0, i % 5 > 0, i % 6 === 5 ? (f / 100 | 0) % 11 : 0); } h.update(c.commands); }
  out['commands of 40 men, 600 pictures'] = h.digest('hex').slice(0, 16); const horses = await stable(root); for (const r of RIDES) out[`horse ${r.name}`] = String((await trot(root, r, horses)).rows); return out;
}
if (process.argv[2] && process.argv[3]) {
  const [a, b] = [await prints(process.argv[2]), await prints(process.argv[3])], all = Object.keys(a), other = all.filter((k) => a[k] !== b[k]); for (const k of other) console.log(`DIFFERENT ${k}: ${a[k]} ${b[k]}`);
  console.log(`${all.length - other.length} of ${all.length} the same.`); process.exitCode = other.length || all.length < 40 ? 1 : 0;
} else console.log('Say which two folders. Nothing was compared.');
