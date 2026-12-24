// Measures the soldiers' feet as the crowd's shader places them today and with crowd.ts. The army's own clips are built on the Mac and are
// not here; the walk, run and stand of the players stand in for them, they have the same 28 bones. So: true for the method, not for each clip.
//   node --experimental-strip-types --no-warnings src/client/characters/motion/bench/soldiers.ts
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Balance } from '../balance.ts';
import { feetOf, ORDER, OUT, Ranks, track, type Track } from '../crowd.ts';
import type { Ground } from '../feet.ts';
import { legsPlanted, legsToday } from '../legs.ts';
import { judge, newFilm, row, sum, type Film } from '../measure.ts';
import { clipsHere, HERE } from './today.ts';
import { ramp, stairs } from './scenes.ts';

export interface Walk { name: string; seconds: number; ground?: Ground; /** Position, yaw and push at a time, as the simulation has them at 30 steps a second. */ at: (t: number) => [x: number, z: number, yaw: number, push?: number] }
const flat: Ground = () => 0, line = (speed: number, stop = 99) => (t: number): [number, number, number] => [0, -speed * Math.min(t, stop), 0];
/** Yaw that turns with at most `rate` towards a new direction at time `at`. */
const swing = (t: number, at: number, to: number, rate = 5) => Math.min(Math.abs(to), Math.max(0, (t - at) * rate)) * Math.sign(to);
export const WALKS: Walk[] = [
  { name: 'march', seconds: 4, at: line(1.35, 3) }, { name: 'run', seconds: 3, at: line(4.2, 2.2) }, { name: 'slow, in the press', seconds: 5, at: (t) => [0.12 * Math.sin(t * 1.3), -0.5 * t, 0.2 * Math.sin(t)] },
  { name: 'turns on the spot', seconds: 5, at: (t) => [0, 0, swing(t, 0.6, 1.6) + swing(t, 2.6, -2.6)] }, { name: 'follows a player with his eyes', seconds: 5, at: (t) => [0, 0, 1.1 * Math.sin(t * 1.6)] }, { name: 'rounds a corner', seconds: 4, at: (t) => { const u = Math.max(0, t - 1) * 1.6, a = Math.min(1.57, u); return t < 1 ? [0, -1.6 * t, 0] : [-(1 - Math.cos(a)) - Math.max(0, u - 1.57), -1.6 - Math.sin(a), a]; } },
  { name: 'is hit and pushed 25 cm', seconds: 2.5, at: (t) => [0, 0, 0, t < 0.8 ? 0 : 0.25 * Math.exp(-5 * (t - 0.8))] }, { name: 'is shoved 90 cm', seconds: 3, at: (t) => [0, t < 0.8 ? 0 : 0.9 * (1 - Math.exp(-6 * (t - 0.8))), 0] },
  { name: 'stairs up and down', seconds: 7.5, ground: stairs.groundHeight as Ground, at: line(1.5, 7) }, { name: 'slope up and down', seconds: 8.5, ground: ramp.groundHeight as Ground, at: line(2.6, 7.6) },
];

export function clips() {
  const folder = `${HERE}/assets/built/characters/players/`, info = JSON.parse(readFileSync(`${folder}motion.json`, 'utf8')), bin = readFileSync(`${folder}motion.bin`); return { info, frames: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)) };
}
/** One soldier through one walk. `ranks` null shows today's shader. */
export async function film(planted: boolean, w: Walk): Promise<Film> {
  const { Rig, Pose } = await import('../../players/skeleton.ts'), { info, frames } = clips(), named = Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), rest = Float32Array.from(info.rest.flat() as number[]), rig = new Rig({ frames, clips: named, parent: info.parents, rest, tips: info.tips } as never, {} as never), pose = new Pose(), other = new Pose();
  const all: Record<string, Track> = {}; for (const k of ['walk', 'run', 'stand']) all[k] = track((phase, foot, out) => { rig.sample(other, named[k], phase, 1, 0); rig.solve(other, 0, 28); const j = (foot ? 27 : 23) * 3; out[0] = other.p[j]; out[1] = other.p[j + 1] - rest[j + 1]; out[2] = other.p[j + 2]; }, named[k].stride);
  const balance = new Balance(0.25), ranks = new Ranks(1), o = ranks.orders, ground = w.ground ?? flat, dt = 1 / 60, out = newFilm(dt); let cycle = 0, vx = 0, vz = 0, hit = false, last = w.at(0); const share: Record<string, number> = { stand: 0, walk: 0, run: 0 };
  for (let f = 0; f * dt < w.seconds; f++) {
    // Snapshots come 30 times a second and are shown in between.
    const t = f * dt, a = w.at(Math.floor(t * 30) / 30), b = w.at((Math.floor(t * 30) + 1) / 30), k = t * 30 - Math.floor(t * 30), now: [number, number, number, number] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, (a[3] ?? 0) + ((b[3] ?? 0) - (a[3] ?? 0)) * k];
    if (planted && w.at(t)[3] !== undefined) { if ((w.at(t)[3] ?? 0) > 0.2 && !hit) { hit = true; balance.push(0, 0.25 * 5); } balance.step(dt); now[3] = balance.z; }
    const [x, z, yaw, push] = now, ya = ground(a[0], a[1], 9), yb = ground(b[0], b[1], 9), y = ya + (yb - ya) * k, travel = Math.hypot(x - last[0], z - last[1]); if (f) { vx += ((x - last[0]) / dt - vx) * Math.min(1, dt * 14); vz += ((z - last[1]) / dt - vz) * Math.min(1, dt * 14); } else { vx = (b[0] - a[0]) * 30; vz = (b[1] - a[1]) * 30; } last = now;
    const speed = Math.hypot(vx, vz), name = speed > 3 ? 'run' : speed > 0.35 ? 'walk' : 'stand', clip = named[name], stride = Math.abs(clip.stride) || 1; cycle += name === 'stand' ? dt / clip.seconds : travel / stride; let sum = 0; for (const n in share) { share[n] = f ? Math.min(1, Math.max(0, share[n] + (n === name ? 7 : -7) * dt)) : +(n === name); sum += share[n]; }
    let mixed = 0; for (const n in share) if (share[n] > 0) mixed = rig.sample(pose, named[n], cycle, share[n] / sum, mixed); rig.solve(pose, 0, 28);
    const P = pose.p.slice(0, 84), G = pose.q.slice(0, 112); let hips = yaw;
    if (planted) {
      o[0] = x; o[1] = y; o[2] = z; o[3] = yaw; o[4] = vx; o[5] = vz; o[6] = 1; o[7] = 1; feetOf(all[name], cycle, true, o, 0); o[9] = stride / Math.max(speed, 0.3); o[20] = 0; o[21] = push; o[23] = balance.vz; ranks.step(0, dt, ground); hips = ranks.out[11]; legsPlanted(P, G, rest, ranks.out, 0);
    } else { const c = Math.cos(yaw), s = Math.sin(yaw), sx = Math.max(-0.55, Math.min(0.55, (ground(x + 0.25, z, 9) - ground(x - 0.25, z, 9)) * 2)), sz = Math.max(-0.55, Math.min(0.55, (ground(x, z + 0.25, 9) - ground(x, z - 0.25, 9)) * 2)); legsToday(P, G, rest, c * sx - s * sz, s * sx + c * sz); }
    const c = Math.cos(hips), s = Math.sin(hips), joints = new Float32Array(84), soles = new Float32Array(12), put = (to: Float32Array, i: number, px: number, py: number, pz: number, moved: number) => { to[i] = x + px * c + pz * s; to[i + 1] = y + py; to[i + 2] = z - px * s + pz * c + moved; };
    for (let j = 0; j < 28; j++) put(joints, j * 3, P[j * 3], P[j * 3 + 1], P[j * 3 + 2], push);
    [[22, 0, -0.0723, 0.055], [23, 0, -0.0084, 0], [26, 0, -0.0723, 0.055], [27, 0, -0.0084, 0]].forEach(([j, ax, ay, az], i) => { const q = j * 4, tx = 2 * (G[q + 1] * az - G[q + 2] * ay), ty = 2 * (G[q + 2] * ax - G[q] * az), tz = 2 * (G[q] * ay - G[q + 1] * ax); put(soles, i * 3, P[j * 3] + ax + G[q + 3] * tx + G[q + 1] * tz - G[q + 2] * ty, P[j * 3 + 1] + ay + G[q + 3] * ty + G[q + 2] * tx - G[q] * tz, P[j * 3 + 2] + az + G[q + 3] * tz + G[q] * ty - G[q + 1] * tx, push); });
    const local = new Float32Array(112); for (let j = 0; j < 28; j++) { const p = info.parents[j]; if (p < 0) local.set(G.subarray(j * 4, j * 4 + 4), j * 4); else { const [ax, ay, az, aw] = [-G[p * 4], -G[p * 4 + 1], -G[p * 4 + 2], G[p * 4 + 3]], [bx, by, bz, bw] = G.subarray(j * 4, j * 4 + 4); local.set([ax * bw + aw * bx + ay * bz - az * by, ay * bw + aw * by + az * bx - ax * bz, az * bw + aw * bz + ax * by - ay * bx, aw * bw - ax * bx - ay * by - az * bz], j * 4); } }
    out.joints.push(joints); out.soles.push(soles); out.turns.push(local); out.body.push(Float32Array.of(x, y, z + push, hips));
  } return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!clipsHere()) { console.log('No clips here: assets/built/characters/players is missing. Nothing was measured.'); process.exit(1); }
  for (const planted of [false, true]) { const rows = [], steps = []; for (const w of WALKS) { const v = judge(await film(planted, w), (w.ground ?? flat) as Ground, 14); rows.push(row(w.name, v)); steps.push(...v.steps); } console.log(planted ? 'With crowd.ts' : 'Today'); console.table(rows); console.log(sum(steps)); }
  // Cost: 220 men who walk, turn and stop.
  const ranks = new Ranks(220), o = ranks.orders; let ms = 0; for (let f = 0; f < 660; f++) { if (f === 60) ms = performance.now(); for (let i = 0; i < 220; i++) { const k = i * ORDER, v = i % 3 ? 1.4 : 0; o[k] = i; o[k + 2] = -v * f / 60; o[k + 3] = i % 5 ? 0 : Math.sin(f / 40 + i); o[k + 5] = -v; o[k + 6] = 1; o[k + 7] = 1; o[k + 8] = (f / 60 + i * 0.13) % 1; o[k + 9] = 1; o.set([0, 0.6, 0.5, 0.6, -0.1, -0.1, 0, 0.1, 0.1, 0], k + 10); ranks.step(i, 1 / 60, flat); } }
  console.log(`${((performance.now() - ms) / 600).toFixed(3)} ms per frame for 220 men, ${OUT} numbers each`);
}
