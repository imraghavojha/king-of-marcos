// What the switches cost the processor per picture: 4 players, 300 awake men of whom 220 are near, 24 horses. The build without the patches, then the copy
// with them: all off, each part alone, all on. Every version runs in a process of its own, as in the game, one after the other and in turns, so that a busy
// machine hits all alike. The median of the rounds counts and the spread is said. Nothing else may run beside it. About a minute.
//   node --experimental-strip-types --no-warnings src/client/characters/motion/bench/cost.ts <root without the patches> <root with them>
import './asked.ts';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { packed } from './army.ts';
import { stable } from './mounts.ts';
import { ramp, SCENES, play } from './scenes.ts';
import { animator } from './today.ts';
import type { Shown } from '../../players/animator.ts';

const MEN = 300, NEAR = 220, HORSES = 24, ROUNDS = 3, [plain, patched, alone] = process.argv.slice(2), median = (l: number[]) => l.sort((p, q) => p - q)[l.length >> 1];
const time = (frames: number, skip: number, go: (f: number) => number) => { const ms: number[] = []; for (let f = 0; f < frames; f++) { const t = go(f); if (f > skip) ms.push(t); } return median(ms); };

/** Four who play: one runs, one walks, one stands and turns, one helps a friend up. */
async function players(root: string) {
  const { make } = await animator(root), world = { groundHeight: (x: number, z: number) => ramp.groundHeight(x, z, 9) } as never, films = (['run', 'walk', 'turn', 'stand'] as const).map((n) => { const list: { state: Shown['state']; position: [number, number, number]; yaw: number; dt: number }[] = [], scene = SCENES[n] ?? Object.values(SCENES)[0]; play(scene, (t) => { list.push({ state: structuredClone(t.state), position: [...t.position] as [number, number, number], yaw: t.yaw, dt: t.dt }); }); return list; });
  const four = films.map((film, i) => ({ film, a: make(), s: { state: film[0].state, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: i === 3, lowered: false, safe: false, cold: false, friend: i === 3 ? [film[0].position[0] - 0.1, 0.55, film[0].position[2] - 0.6] : null, watched: false } as unknown as Shown }));
  return (f: number) => { const now = four.map(({ film }) => film[f % film.length]); four.forEach(({ s }, i) => { s.state = now[i].state; s.position = now[i].position; s.yaw = now[i].yaw; }); const t = performance.now(); four.forEach(({ a, s }, i) => a.update(now[i].dt, s, world, null)); return performance.now() - t; };
}
async function crowd(root: string, far: boolean) {
  const load = (f: string) => import(pathToFileURL(`${root}/src/client/characters/army/${f}`).href), { Man, pose } = await load('march.ts'), { COMMAND_WORDS } = await load('compute.ts'), data = await packed(root), c = { data, commands: new Uint32Array(MEN * COMMAND_WORDS) }, men = Array.from({ length: MEN }, (_, i) => new Man(data, { stance: 'onehand', look: { height: 0.95 + (i % 9) / 90, posture: 0, unit: 'spearman', contingent: '', age: 0.3 }, dress: new Uint32Array(64) }, i, 0, i)), view = () => ({ count: MEN, id: new Uint16Array(MEN), unit: new Uint8Array(MEN), anim: new Uint8Array(MEN), phase: new Float32Array(MEN), x: new Float32Array(MEN), y: new Float32Array(MEN), z: new Float32Array(MEN), yaw: new Float32Array(MEN), look: new Uint16Array(MEN), flags: new Uint8Array(MEN).fill(3) }), a = view(), b = view(), ground = (x: number, z: number) => ramp.groundHeight(x, z, 9), ctx = { world: { groundHeight: ground, floorBelow: ground }, snapshot: { players: [0, 1, 2, 3].map((i) => ({ position: [i, 0, 0], stance: 'stand' })) } };
  const at = (v: ReturnType<typeof view>, n: number) => { for (let i = 0; i < MEN; i++) { const s = i % 3 === 0 ? 0 : i % 3 === 1 ? 1.4 : 3.6, t = (n / 30) % 6; v.x[i] = i % 25; v.z[i] = -s * t - (i % 12); v.y[i] = ground(v.x[i], v.z[i]); v.yaw[i] = s ? 0 : Math.sin(n / 40 + i); v.anim[i] = s > 3 ? 2 : s ? 1 : 0; } };
  return (f: number) => { at(a, f >> 1); at(b, (f >> 1) + 1); const t = performance.now(); for (let i = 0; i < MEN; i++) { men[i].distance = i < NEAR ? (far ? 4 + (i / NEAR) * 26 : 10) : 60; men[i].sample(b, i, a, i, (f & 1) / 2, 1 / 60, f === 0); pose(c, men[i], i * COMMAND_WORDS, ctx, 1 / 60, f / 60, f === 0, i < NEAR, 0); } return performance.now() - t; };
}
async function herd(root: string) {
  const { MountHorse } = await import(pathToFileURL(`${root}/src/client/characters/army/mounts.ts`).href), { standOn } = await import(pathToFileURL(`${root}/src/client/characters/motion/mount.ts`).href), data = await stable(root), world = { groundHeight: () => 0 }, ctx = { world, level: { world }, environment: { wetness: 0 } }, all = Array.from({ length: HORSES }, (_, i) => new MountHorse(data, i, i)); standOn(ctx);
  return (f: number) => { const states = all.map((_, i) => { const v = [0, 1.5, 3.4, 9][i % 4], at = (n: number) => ({ position: [i * 3, 0, (-v * n) / 30], rotation: [0, 0, 0, 1], velocity: [0, 0, -v], health: 1e4, occupants: [] }); return [at((f >> 1) + 1), at(f >> 1)]; }), t = performance.now(); all.forEach((h, i) => h.vehicle(states[i][0], states[i][1], (f & 1) / 2, 1 / 60, f, ctx)); return performance.now() - t; };
}
if (!plain || !patched) { console.log('Say where the build without the patches is, and where the copy with them. Nothing was measured.'); process.exit(1); }
// Each version measures only what its switches can touch: 0 players, 1 and 2 soldiers, 3 horses.
const JOBS = [async (r: string) => time(1500, 300, await players(r)), async (r: string) => time(800, 200, await crowd(r, false)), async (r: string) => time(800, 200, await crowd(r, true)), async (r: string) => time(600, 150, await herd(r))];
if (alone) { const out: number[] = []; for (const d of alone) out.push(await JOBS[+d](plain)); console.log(JSON.stringify(out)); }
else {
  const every = 'feet,weight,rise,hands,horse', versions = [['build, no patches', plain, '', '0123'], ['patched, all off', patched, '', '0123'], ...[['feet', '0'], ['feet,weight', '0'], ['rise', '02'], ['hands', '0'], ['weight', '12'], ['ranks', '12'], ['ranks,weight', '12'], ['horse', '3'], [every, '0123'], [`${every},ranks`, '0123']].map(([s, d]) => [s, patched, s, d])], got = versions.map(() => [[], [], [], []] as number[][]);
  for (let k = 0; k < ROUNDS; k++) versions.forEach(([, root, MOTION, jobs], v) => (JSON.parse(execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', fileURLToPath(import.meta.url), root, root, jobs], { encoding: 'utf8', env: { ...process.env, MOTION } })) as number[]).forEach((ms, i) => got[v][+jobs[i]].push(ms)));
  const say = (l: number[]) => { if (!l.length) return ''; median(l); return `${l[l.length >> 1].toFixed(3)} (${l[0].toFixed(3)} to ${l[l.length - 1].toFixed(3)})`; }; console.log(`Milliseconds per picture, median of ${ROUNDS} rounds`); console.table(versions.map(([name], v) => ({ switches: name, '4 players': say(got[v][0]), '300 men, near ones at 10 m': say(got[v][1]), '300 men, 4 to 30 m': say(got[v][2]), '24 horses': say(got[v][3]) })));
}
