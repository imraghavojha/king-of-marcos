// Writes the test sheets: positions over time, to play back and film. One JSON file each, small enough to read by eye.
//   node --experimental-strip-types --no-warnings src/client/characters/motion/bench/sheets.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Balance } from '../balance.ts';
import { friend, handle, Rail, Reach } from '../reach.ts';
import type { Film } from '../measure.ts';
import { ride, RIDES } from './horses.ts';
import { film, WALKS } from './soldiers.ts';
import { clipsHere } from './today.ts';

const n = (v: number) => Math.round(v * 1000) / 1000;
/** Every second frame of 60: 30 pictures a second are enough for a film. */
export interface Sheet { name: string; about: string; fps: 30; /** What each frame holds, in this order. */ columns: string[]; frames: number[][] }
const soldier = (name: string, about: string, f: Film): Sheet => ({ name, about, fps: 30, columns: ['body x', 'y', 'z', 'yaw of the hips', 'heel left x', 'y', 'z', 'ball left x', 'y', 'z', 'heel right x', 'y', 'z', 'ball right x', 'y', 'z', 'hips x', 'y', 'z', 'chest x', 'y', 'z', 'head x', 'y', 'z', 'knee left x', 'y', 'z', 'knee right x', 'y', 'z'], frames: f.joints.filter((_, i) => i % 2 === 0).map((j, i) => [...f.body[i * 2], ...f.soles[i * 2], ...[0, 3, 5, 21, 25].flatMap((b) => [...j.subarray(b * 3, b * 3 + 3)])].map(n)) });
export async function sheets(): Promise<Sheet[]> {
  const out: Sheet[] = []; if (clipsHere()) for (const w of WALKS) for (const planted of [false, true]) out.push(soldier(`soldier ${w.name}, ${planted ? 'planted' : 'today'}`, planted ? 'crowd.ts and legs.ts' : 'as the shader places feet today', await film(planted, w)));
  for (const r of RIDES) for (const planted of [false, true]) { const frames: number[][] = []; let k = 0; ride(planted, r, (_, s, b) => { if (k++ % 2 === 0) frames.push([...b, ...s].map(n)); }); out.push({ name: `horse ${r.name}, ${planted ? 'planted' : 'today'}`, about: 'left fore, right fore, left hind, right hind', fps: 30, columns: ['body x', 'y', 'z', 'yaw', 'trunk up', 'nose up', 'right side up', 'lf x', 'y', 'z', 'rf x', 'y', 'z', 'lh x', 'y', 'z', 'rh x', 'y', 'z'], frames }); }
  for (const v of [0.3, 0.8, 1.3, 2.2]) { const b = new Balance(1), frames: number[][] = []; b.push(0, v); for (let k = 0; k < 300; k++) { if (k % 2 === 0) frames.push([b.x, b.z, b.tipZ, b.steps, b.alarm].map(n)); b.step(1 / 60); } out.push({ name: `push ${v} m per s`, about: 'hips against where he stood, how far the back gives, steps taken, how hard he fights for it', fps: 30, columns: ['x', 'z', 'back', 'steps', 'alarm'], frames }); }
  // Hands: a door leaf that swings open, a rail on stairs, a friend who is pulled up.
  const goal = new Float32Array(3), door = new Reach(), a: number[][] = []; for (let k = 0; k < 150; k++) { const t = k / 60; handle(0, 1.05, 0, 0, Math.min(1.2, Math.max(0, t - 0.7) * 1.4), 0.8, goal); if (k === 12) door.take(0.35, 0.95, -0.35, goal[0], goal[1], goal[2]); if (k === 110) door.drop(); door.step(1 / 60, goal[0], goal[1], goal[2], goal[0] + 0.2, 1.42, goal[2] + 0.25); if (k % 2 === 0) a.push([door.x, door.y, door.z, door.weight, goal[0], goal[1], goal[2], door.phase === 'holds' ? door.miss : 0].map(n)); } const hand = ['hand x', 'y', 'z', 'how much it counts', 'thing x', 'y', 'z', 'miss']; out.push({ name: 'hand on a door', about: 'takes the handle at 0.2 s, the leaf opens at 0.7 s, lets go at 1.8 s', fps: 30, columns: hand, frames: a });
  const rail = new Rail(), b: number[][] = []; for (let k = 0; k < 300; k++) { const d = (k / 60) * 1.2, y = d * 0.6; rail.step(1 / 60, [0.45, 0.95, 0], [0.45, 0.95 + 3.6, -6], 0.2, y + 1.42, -d, 0.25, y + 0.9, -d - 0.1, 0, -1.2); const h = rail.hand; if (k % 2 === 0) b.push([h.x, h.y, h.z, h.weight, rail.place[0], rail.place[1], rail.place[2], h.phase === 'holds' ? h.miss : 0].map(n)); } out.push({ name: 'hand on a rail', about: 'up a flight at 1.2 m/s, the hand stays and then moves on ahead', fps: 30, columns: hand, frames: b });
  const pal = new Reach(), c: number[][] = []; for (let k = 0; k < 180; k++) { const up = Math.min(1, Math.max(0, (k - 40) / 90)); friend(0, 0, 0, 0, true, 0.6, 0, goal); goal[1] += up * up * (3 - 2 * up) * 1.12; if (k === 6) pal.take(0.6, 0.9, 0.1, goal[0], goal[1], goal[2]); pal.step(1 / 60, goal[0], goal[1], goal[2], 0.5, 0.7 + up * up * (3 - 2 * up) * 0.72, 0); if (k % 2 === 0) c.push([pal.x, pal.y, pal.z, pal.weight, goal[0], goal[1], goal[2], pal.phase === 'holds' ? pal.miss : 0].map(n)); } out.push({ name: 'hand for a friend', about: 'takes the arm of someone on the floor and stays on it while they rise', fps: 30, columns: hand, frames: c });
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const to = fileURLToPath(new URL('../sheets/', import.meta.url)); mkdirSync(to, { recursive: true }); let size = 0; const all = await sheets(); for (const s of all) { const text = `{"name":${JSON.stringify(s.name)},"about":${JSON.stringify(s.about)},"fps":30,"columns":${JSON.stringify(s.columns)},"frames":[\n${s.frames.map((f) => JSON.stringify(f)).join(',\n')}\n]}\n`; size += text.length; writeFileSync(`${to}${s.name.replace(/[^a-z0-9.]+/g, '-')}.json`, text); } console.log(`${all.length} sheets, ${(size / 1024).toFixed(0)} KB in ${to}`);
}
