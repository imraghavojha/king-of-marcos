// Measures the players' animation without a browser, as it is in the folder that is given, by judge() in measure.ts.
//   node --experimental-strip-types --no-warnings src/client/characters/motion/bench/today.ts            the game as it is here
//   ... today.ts /tmp/copy        another copy of the game, for example one with the hooks in it, see hooks/try.sh
//   ... today.ts . --only run,stairs --trace run:2:2.3
import { deal } from './asked.ts';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { played } from '../../../../../tools/characters/locomotion/recorded.ts';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { judge, newFilm, row, type Film, type Verdict, sum } from '../measure.ts';
import { play, SCENES, type Scene } from './scenes.ts';
import type { Animator as AnimatorType, Shown } from '../../players/animator.ts';

export const HERE = fileURLToPath(new URL('../../../../../', import.meta.url));
export const clipsHere = () => existsSync(`${HERE}/assets/built/characters/players/motion.bin`);

/** The animator of one copy of the game, with the clips that are built here. */
export async function animator(root = HERE): Promise<{ make: () => AnimatorType; names: string[] }> {
  const from = (p: string) => import(pathToFileURL(resolve(root, 'src/client/characters/players', p)).href), [{ Animator }, { Rig }, { grips, B }] = await Promise.all([from('animator.ts'), from('skeleton.ts'), from('data.ts')]) as { [k: string]: any }[];
  const folder = `${HERE}/assets/built/characters/players/`, info = JSON.parse(readFileSync(`${folder}motion.json`, 'utf8')), bin = readFileSync(`${folder}motion.bin`);
  // The recordings as the game loads them. Without them this was the older gait, until 31 December.
  const motion = { ...played(), frames: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips };
  const rig = new Rig(motion, grips(JSON.parse(readFileSync(`${folder}grips.json`, 'utf8')))), names = Object.entries(B as Record<string, number>).sort((a, b) => a[1] - b[1]).map(([k]) => k);
  return { make: () => new Animator(rig), names };
}

/** Ankle to sole and back to the heel, ball to sole, in the frame of a resting foot. */
const HEEL = [0, -0.0723, 0.055], BALL = [0, -0.0084, 0];
export function shoot(a: AnimatorType, scene: Scene, clock?: { ms: number; frames: number }): Film {
  const film = newFilm(1 / 60), s = { state: null, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false } as unknown as Shown;
  const world = { groundHeight: (x: number, z: number, max = Infinity) => scene.world?.groundHeight(x, z, max) ?? 0 } as never;
  play(scene, (t) => {
    s.state = t.state; for (let i = 0; i < 3; i++) s.position[i] = t.position[i]; s.yaw = t.yaw; s.zoom += ((t.state.aiming ? 1 : 0) - s.zoom) * 0.2;
    const began = performance.now(); a.update(t.dt, s, world, null); if (clock && t.frame > 20) { clock.ms += performance.now() - began; clock.frames++; }
    const c = Math.cos(a.yaw), n = Math.sin(a.yaw), { p, q, local } = a.pose, joints = new Float32Array(84), soles = new Float32Array(12), put = (out: Float32Array, o: number, x: number, y: number, z: number) => { out[o] = s.position[0] + x * c + z * n; out[o + 1] = s.position[1] + y; out[o + 2] = s.position[2] - x * n + z * c; };
    for (let j = 0; j < 28; j++) put(joints, j * 3, p[j * 3], p[j * 3 + 1], p[j * 3 + 2]);
    [[22, HEEL], [23, BALL], [26, HEEL], [27, BALL]].forEach(([bone, at], i) => { const b = bone as number, [x, y, z] = at as number[], o = b * 4, tx = 2 * (q[o + 1] * z - q[o + 2] * y), ty = 2 * (q[o + 2] * x - q[o] * z), tz = 2 * (q[o] * y - q[o + 1] * x); put(soles, i * 3, p[b * 3] + x + q[o + 3] * tx + q[o + 1] * tz - q[o + 2] * ty, p[b * 3 + 1] + y + q[o + 3] * ty + q[o + 2] * tx - q[o] * tz, p[b * 3 + 2] + z + q[o + 3] * tz + q[o] * ty - q[o + 1] * tx); });
    film.joints.push(joints); film.soles.push(soles); film.turns.push(local.slice(0, 112)); film.body.push(Float32Array.of(...s.position, a.yaw));
  }); return film;
}
export const floorOf = (scene: Scene) => (x: number, z: number, y: number) => scene.world?.groundHeight(x, z, y + 0.45) ?? 0;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), root = args[0] && !args[0].startsWith('--') ? args[0] : HERE, opt = (k: string) => { const i = args.indexOf(k); return i < 0 ? '' : args[i + 1]; }, only = opt('--only').split(',').filter(Boolean), [traced, from, to] = opt('--trace').split(':');
  const { make, names } = await animator(root), clock = { ms: 0, frames: 0 }, all: Verdict[] = [], rows = Object.entries(SCENES).filter(([k]) => !only.length || only.includes(k)).map(([name, scene]) => {
    deal(); const film = shoot(make(), scene, clock), floor = floorOf(scene), v = judge(film, floor); all.push(v);
    if (name === traced) film.soles.forEach((s, f) => { const t = f * film.dt; if (t >= +from && t <= +to) console.log(t.toFixed(3), 'body', film.body[f][2].toFixed(3), 'hip', film.joints[f][1].toFixed(3), ...[0, 1, 2, 3].map((p) => `${'LLRR'[p]}${'hbhb'[p]} ${s[p * 3].toFixed(3)},${((s[p * 3 + 1] - floor(s[p * 3], s[p * 3 + 2], film.body[f][1])) * 100).toFixed(1)},${s[p * 3 + 2].toFixed(3)}`)); });
    return row(name, v, names);
  });
  console.table(rows); const worst = (k: 'slide' | 'float' | 'sink' | 'jump' | 'snap' | 'off' | 'knock') => (Math.max(...all.map((v) => v[k])) * 100).toFixed(1), steps = all.flatMap((v) => v.steps);
  console.log(`${sum(steps)} Worst: slide ${worst('slide')}, floats ${worst('float')}, sinks ${worst('sink')}, snap ${worst('snap')}, off feet ${worst('off')}, hip knock ${worst('knock')} cm, spin ${Math.max(...all.map((v) => v.spin)).toFixed(0)} rad/s`);
  console.log(`${(clock.ms / clock.frames).toFixed(4)} ms per player and frame`);
}
