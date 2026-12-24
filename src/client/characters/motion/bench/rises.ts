// Getting up from every pose a player can lie in: how far the joints jump today, and with rise.ts and inertia.ts.
//   node --experimental-strip-types --no-warnings src/client/characters/motion/bench/rises.ts
import { fileURLToPath } from 'node:url';
import { Inertia } from '../inertia.ts';
import { newRising, Risings } from '../rise.ts';
import { clips } from './soldiers.ts';
import { clipsHere } from './today.ts';

/** Clip and time in it, in seconds, that a body may be in when it begins to get up, and how far it is turned against the way it will look. */
export const LYING: [string, number, number][] = [['crawl', 0, 0], ['crawl', 0.5, 0], ['deathBack', 9, 0], ['deathKnees', 9, 0.6], ['deathSide', 9, 0], ['deathSpin', 9, -1], ['knockdown', 9, 0], ['dive', 9, 0], ['slide', 0.3, 0]];
export interface Got { name: string; /** Metres: largest way of a joint in one frame. */ jump: number; /** Metres: how suddenly it begins. */ snap: number; at: number; gap: number; seconds: number }
export async function rises(today: boolean): Promise<Got[]> {
  const { Rig, Pose } = await import('../../players/skeleton.ts'), { info, frames } = clips(), named = Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), rest = Float32Array.from(info.rest.flat() as number[]), rig = new Rig({ frames, clips: named, parent: info.parents, rest, tips: info.tips } as never, {} as never), pose = new Pose(), up = named.getUp, set = new Risings(), found = newRising();
  const show = (clip: string, t: number) => { rig.sample(pose, named[clip], Math.min(0.999, Math.max(0, t / named[clip].seconds)), 1, 0); rig.solve(pose, 0, 28); };
  // Nothing before 0.35 s: at 0.20 s the left elbow of this clip jumps 36 cm from one frame to the next.
  for (let t = 0.35; t < up.seconds * 0.7; t += 0.04) { show('getUp', t); set.add(pose.p, 0, t); }
  return LYING.map(([name, from, turned]) => {
    // Two frames of lying, in the world and turned, then he gets up. Joints of the world, local rotations for the blend.
    const inertia = new Inertia(28), q = new Float32Array(112), p = new Float32Array(3), hist: Float32Array[] = [], dt = 1 / 60, out: Got = { name: `${name} ${from < 9 ? from : 'end'}`, jump: 0, snap: 0, at: 0, gap: 0, seconds: 0.22 }; let t = 0, yaw = turned, x = 0, z = 0;
    const world = () => { const c = Math.cos(yaw), s = Math.sin(yaw), w = new Float32Array(84); for (let j = 0; j < 28; j++) { const a = pose.p[j * 3], b = pose.p[j * 3 + 2]; w[j * 3] = x + a * c + b * s; w[j * 3 + 1] = pose.p[j * 3 + 1]; w[j * 3 + 2] = z - a * s + b * c; } return w; }, turn = () => { const h = yaw / 2, a = Math.sin(h), b = Math.cos(h), [X, Y, Z, W] = pose.local.subarray(0, 4); q.set(pose.local.subarray(0, 112)); q.set([b * X + a * Z, b * Y + a * W, b * Z - a * X, b * W - a * Y], 0); const w = world(); p[0] = w[0]; p[1] = w[1]; p[2] = w[2]; };
    const place = () => { // The blended pose back into joints: the hips are at p, everything else hangs on them.
      const G = new Float32Array(112), w = new Float32Array(84); for (let j = 0; j < 28; j++) { const o = info.parents[j] as number; if (o < 0) { G.set(q.subarray(0, 4), 0); w.set(p, 0); continue; } const [ax, ay, az, aw] = G.subarray(o * 4, o * 4 + 4), [bx, by, bz, bw] = q.subarray(j * 4, j * 4 + 4); G.set([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], j * 4); const vx = rest[j * 3] - rest[o * 3], vy = rest[j * 3 + 1] - rest[o * 3 + 1], vz = rest[j * 3 + 2] - rest[o * 3 + 2], tx = 2 * (ay * vz - az * vy), ty = 2 * (az * vx - ax * vz), tz = 2 * (ax * vy - ay * vx); w[j * 3] = w[o * 3] + vx + aw * tx + ay * tz - az * ty; w[j * 3 + 1] = w[o * 3 + 1] + vy + aw * ty + az * tx - ax * tz; w[j * 3 + 2] = w[o * 3 + 2] + vz + aw * tz + ax * ty - ay * tx; } return w; };
    const start = from < 9 ? from : named[name].seconds; for (let k = 0; k < 3; k++) { show(name, start); turn(); inertia.apply(q, p, dt); hist.push(place()); }
    if (today) { t = 0.35; yaw = 0; x = z = 0; } else { set.find(hist[2], 0, found); t = found.at; yaw = found.yaw; x = found.x; z = found.z; out.gap = found.gap; out.seconds = found.seconds; out.at = found.at; }
    const y0 = yaw, x0 = x, z0 = z, t0 = t; let first = true; for (; t < up.seconds * 0.88; t += dt) { const u = Math.min(1, (t - t0) / (up.seconds * 0.8 - t0)), k = 1 - u * u * (3 - 2 * u); yaw = y0 * k; x = x0 * k; z = z0 * k; show('getUp', t); turn(); if (first) { inertia.start(q, p, out.seconds); first = false; } inertia.apply(q, p, dt); hist.push(place()); }
    for (let f = 2; f < hist.length; f++) for (const j of [0, 3, 5, 8, 9, 15, 16, 21, 22, 25, 26]) { let a = 0, b = 0; for (let k = 0; k < 3; k++) { const d = hist[f][j * 3 + k] - hist[f - 1][j * 3 + k], e = hist[f - 1][j * 3 + k] - hist[f - 2][j * 3 + k]; a += d * d; b += (d - e) ** 2; } out.jump = Math.max(out.jump, Math.sqrt(a)); out.snap = Math.max(out.snap, Math.sqrt(b)); } return out;
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!clipsHere()) { console.log('No clips here: assets/built/characters/players is missing. Nothing was measured.'); process.exit(1); }
  const cm = (n: number) => +(n * 100).toFixed(1); for (const today of [true, false]) { console.log(today ? 'Today: the clip from 0.35 s, 0.22 s of blend' : 'With rise.ts'); console.table((await rises(today)).map((g) => ({ from: g.name, 'jump cm': cm(g.jump), 'snap cm': cm(g.snap), 'fastest joint m/s': +(g.jump * 60).toFixed(1), 'joins at s': +g.at.toFixed(2), 'gap cm': cm(g.gap), 'blend s': +g.seconds.toFixed(2) }))); }
}
