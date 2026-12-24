// The same walks as soldiers.ts, but through the army's own march.ts and rig.ts of any copy of the game: this tries the patch, not the idea.
// The players' clips are packed the way the army's are. The CPU skeleton has never had feet on the ground, so "today" is worse here than on the
// graphics chip; for today's numbers take soldiers.ts, for the patch take these.
//   node --experimental-strip-types --no-warnings src/client/characters/motion/bench/army.ts [root of a copy with the patch]
import { pathToFileURL, fileURLToPath } from 'node:url';
import type { Ground } from '../feet.ts';
import { judge, newFilm, row, sum, type Film, type Step } from '../measure.ts';
import { clips, WALKS, type Walk } from './soldiers.ts';
import { clipsHere, HERE } from './today.ts';

const flat: Ground = () => 0;
/** The players' clips in the army's packing: 60 words of rotations, then the hips. */
export async function packed(root: string) {
  const load = (f: string) => import(pathToFileURL(`${root}/src/client/characters/${f}`).href), { Rig, Pose } = await load('players/skeleton.ts'), { backup } = await load('army/standin.ts'), { info, frames } = clips(), named = Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), rest = Float32Array.from(info.rest.flat() as number[]), rig = new Rig({ frames, clips: named, parent: info.parents, rest, tips: info.tips }, {}), pose = new Pose(), data = backup();
  const take = [['idle_a', 'stand'], ['walk_a', 'walk'], ['run_a', 'run'], ['cut_high', 'slash'], ['death_back', 'deathBack']], words = new Uint32Array(take.length * 32 * 64), raw = new Int16Array(words.buffer), pos = new Float32Array(words.buffer);
  data.skeletons[0].rest.set(rest.subarray(0, 84)); take.forEach(([to, from], j) => { const c = data.clip.get(to); c.seconds = named[from].seconds; c.stride = named[from].stride; c.loop = named[from].loop; c.start = j * 32; c.count = 32; for (let i = 0; i < 32; i++) { rig.sample(pose, named[from], Math.min(0.9999, c.loop ? i / 32 : i / 31), 1, 0); rig.solve(pose, 0, 28); const o = (j * 32 + i) * 128; for (let b = 0; b < 28 * 4; b++) raw[o + b] = Math.round(pose.local[b] * 32767); raw[o + 115] = raw[o + 119] = 32767; for (let k = 0; k < 3; k++) pos[(j * 32 + i) * 64 + 60 + k] = pose.p[k] - rest[k]; } }); data.frames = words; return data;
}
export async function through(root: string, w: Walk, data: Awaited<ReturnType<typeof packed>>, late = 0, distance = 5): Promise<Film> {
  const load = (f: string) => import(pathToFileURL(`${root}/src/client/characters/army/${f}`).href), { Man, pose } = await load('march.ts'), { Rig } = await load('rig.ts'), { COMMAND_WORDS } = await load('compute.ts'), ground = w.ground ?? flat, outfit = { stance: 'onehand', look: { height: 1, posture: 0, unit: 'spearman', contingent: '', age: 0.3 }, dress: new Uint32Array(64) }, m = new Man(data, outfit, 1, 0, 1), rig = new Rig(data), c = { data, commands: new Uint32Array(COMMAND_WORDS) };
  const view = () => ({ count: 1, id: Uint16Array.of(1), unit: Uint8Array.of(0), anim: Uint8Array.of(0), phase: Float32Array.of(0), x: new Float32Array(1), y: new Float32Array(1), z: new Float32Array(1), yaw: new Float32Array(1), look: Uint16Array.of(1), flags: Uint8Array.of(3) }), a = view(), b = view(), ctx = { world: { groundHeight: (x: number, z: number) => ground(x, z, 9), floorBelow: ground }, snapshot: { players: [] } }, dt = 1 / 60, out = newFilm(dt), qi = [0, 0, 0, 0], sole = [[22, 0, -0.0723, 0.055], [23, 0, -0.0084, 0], [26, 0, -0.0723, 0.055], [27, 0, -0.0084, 0]]; let hit = false;
  const at = (v: ReturnType<typeof view>, n: number) => { const [x, z, yaw] = w.at(n / 30), [px, pz] = w.at((n - 1) / 30), s = Math.hypot(x - px, z - pz) * 30; v.x[0] = x; v.z[0] = z; v.y[0] = ground(x, z, 9); v.yaw[0] = yaw; v.anim[0] = s > 3 ? 2 : s > 0.05 ? 1 : 0; };
  const f0 = Math.round(late / dt); for (let f = f0; f * dt < w.seconds; f++) {
    const t = f * dt, n = Math.floor(t * 30 + 1e-6); at(a, n); at(b, n + 1); m.distance = distance; m.sample(b, 0, a, 0, t * 30 - n, dt, f === f0); if (w.at(t)[3] && !hit) { hit = true; m.staggerZ = 0.25; } pose(c, m, 0, ctx, dt, t, f === f0, true, 0); rig.sample(m, t);
    const joints = new Float32Array(84), local = new Float32Array(112), soles = new Float32Array(12); for (let j = 0; j < 28; j++) { const p = rig.p[j], q = rig.q[j], up = data.skeletons[0].parents[j]; joints.set([p.x, p.y, p.z], j * 3); if (up < 0) q.toArray(qi); else rig.q[up].clone().invert().multiply(q).toArray(qi); local.set(qi, j * 4); }
    sole.forEach(([j, x, y, z], i) => { const v = rig.p[j].clone().set(x, y, z).applyQuaternion(rig.q[j]).add(rig.p[j]); soles.set([v.x, v.y, v.z], i * 3); }); out.joints.push(joints); out.turns.push(local); out.soles.push(soles); out.body.push(Float32Array.of(m.position[0], m.position[1], m.position[2], m.yaw));
  } return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!clipsHere()) { console.log('No clips here: assets/built/characters/players is missing. Nothing was measured.'); process.exit(1); }
  // Beyond 14 m a man is worked out in every second picture only: both have to hold.
  const root = process.argv[2] ?? HERE, data = await packed(root); for (const far of [5, 20]) { const rows = [], steps: Step[] = []; for (const w of WALKS) { const v = judge(await through(root, w, data, 0, far), w.ground ?? flat, 14); rows.push(row(w.name, v)); steps.push(...v.steps); } console.log(`Seen from ${far} m:`); console.table(rows); console.log(sum(steps)); }
}
