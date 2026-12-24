// Hooves today and with horse.ts. Today's paths are the formula of tools/characters/army/motion_beasts.py, played as mounts.ts plays them:
// the clip by speed, its phase by the way, the whole horse turned like a turret.
//   node --experimental-strip-types --no-warnings src/client/characters/motion/bench/horses.ts
import { fileURLToPath } from 'node:url';
import type { Ground } from '../feet.ts';
import { Hooves, STAND } from '../horse.ts';
import { ramp, stairs } from './scenes.ts';

export interface Ride { name: string; seconds: number; ground?: Ground; at: (t: number) => [v: number, spin: number] }
const upTo = (t: number, a: number, v: number) => Math.min(v, Math.max(0, (t - 0.5) * a));
export const RIDES: Ride[] = [
  { name: 'walks', seconds: 6, at: (t) => [upTo(t, 2, 1.6), 0] }, { name: 'trots', seconds: 5, at: (t) => [upTo(t, 3, 3.6), 0] }, { name: 'gallops', seconds: 5, at: (t) => [upTo(t, 5, 10), 0] }, { name: 'from a stand to a gallop and back', seconds: 9, at: (t) => [t < 5 ? upTo(t, 3, 11) : Math.max(0, 11 - (t - 5) * 5), 0] },
  { name: 'turns on the spot', seconds: 4, at: (t) => [0, t > 0.5 && t < 2.6 ? 1.2 : 0] }, { name: 'trots in a circle', seconds: 6, at: (t) => [upTo(t, 3, 3.6), 0.7] }, { name: 'gallops round a bend', seconds: 5, at: (t) => [upTo(t, 5, 9), t > 2 && t < 3.6 ? 1.1 : 0] },
  { name: 'walks up steps', seconds: 6, ground: stairs.groundHeight as Ground, at: () => [1.6, 0] }, { name: 'trots over a slope', seconds: 6, ground: ramp.groundHeight as Ground, at: (t) => [upTo(t, 3, 3.4), 0] },
];
const CLIPS = [{ stride: 1.75, duty: 0.62, beat: [0.75, 0.25, 0, 0.5], lift: 0.13 }, { stride: 2.7, duty: 0.42, beat: [0.5, 0, 0, 0.5], lift: 0.2 }, { stride: 5.4, duty: 0.24, beat: [0.62, 0.5, 0, 0.88], lift: 0.34 }], flat: Ground = () => 0;
export interface Hoofprint { steps: number; slide: number; mean: number; float: number; sink: number; jump: number; reach: number; carried: number }
export function ride(planted: boolean, r: Ride, seen?: (t: number, soles: Float32Array, body: readonly number[]) => void): Hoofprint {
  const h = new Hooves(), ground = r.ground ?? flat, dt = 1 / 60, now = new Float32Array(12), old = new Float32Array(12), slides: number[] = [], open = [-1, -1, -1, -1], out = { steps: 0, slide: 0, mean: 0, float: 0, sink: 0, jump: 0, reach: 0, carried: 9 }; let x = 0, z = 0, yaw = 0, phase = 0, y = ground(0, 0, 9), blend = 1, clip = -1, before = -1;
  for (let f = 0; f * dt < r.seconds; f++) {
    const [v, spin] = r.at(f * dt); yaw += spin * dt; const c = Math.cos(yaw), s = Math.sin(yaw), vx = -s * v, vz = -c * v; x += vx * dt; z += vz * dt; y = ground(x, z, y + 0.45);
    if (planted) { h.step(dt, x, y, z, yaw, vx, vz, ground); now.set(h.at); }
    else {
      const g = v < 0.16 ? -1 : v < 2.4 ? 0 : v < 5.5 ? 1 : 2; if (g !== clip) { before = clip; clip = g; blend = f ? 0 : 1; } blend = Math.min(1, blend + dt * 6); if (g >= 0) phase += (v * dt) / CLIPS[g].stride;
      for (let i = 0; i < 4; i++) { const b = [0, 0, 0]; for (const [n, w] of [[before, 1 - blend], [clip, blend]] as const) { if (w <= 0) continue; const k = CLIPS[n]; let py = 0, pz = 0; if (k) { const u = phase + k.beat[i] - Math.floor(phase + k.beat[i]), span = k.stride * k.duty; if (u < k.duty) pz = span * (u / k.duty - 0.5); else { const e = (u - k.duty) / (1 - k.duty); pz = span / 2 - span * e * e * (3 - 2 * e); py = k.lift * Math.sin(Math.PI * e ** 0.85); } } b[0] += STAND[i * 2] * w; b[1] += py * w; b[2] += (STAND[i * 2 + 1] + pz) * w; } now[i * 3] = x + b[0] * c + b[2] * s; now[i * 3 + 1] = y + b[1]; now[i * 3 + 2] = z - b[0] * s + b[2] * c; }
    }
    seen?.(f * dt, now, [x, y, z, yaw, h.lift, h.pitch, h.roll]);
    if (f > 8) { let on = 0; for (let i = 0; i < 4; i++) {
      const o = i * 3, high = now[o + 1] - ground(now[o], now[o + 2], y + 1), was = old[o + 1] - ground(old[o], old[o + 2], y + 1), d = Math.hypot(now[o] - old[o], now[o + 2] - old[o + 2]); out.sink = Math.max(out.sink, -high); if (high < 0.03) on++;
      const down = high < 0.02 && was < 0.02; // Seen from outside, never asked of the planner: what is drawn on the floor is on the floor.
      if (down) { if (open[i] < 0) { open[i] = slides.length; slides.push(0); } slides[open[i]] += d; out.float = Math.max(out.float, high); } else open[i] = -1;
      const rel = Math.hypot(now[o] - x - (STAND[i * 2] * c + STAND[i * 2 + 1] * s), now[o + 2] - z - (-STAND[i * 2] * s + STAND[i * 2 + 1] * c)); out.reach = Math.max(out.reach, rel); out.jump = Math.max(out.jump, Math.hypot(now[o] - old[o] - vx * dt, now[o + 1] - old[o + 1], now[o + 2] - old[o + 2] - vz * dt));
    } if (v < 2) out.carried = Math.min(out.carried, on); } old.set(now);
  }
  out.steps = slides.length; out.slide = Math.max(0, ...slides); out.mean = slides.reduce((a, b) => a + b, 0) / Math.max(1, slides.length); return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cm = (n: number) => +(n * 100).toFixed(1); for (const planted of [false, true]) { console.log(planted ? 'With horse.ts' : 'Today'); console.table(RIDES.map((r) => { const v = ride(planted, r); return { ride: r.name, steps: v.steps, 'slide max': cm(v.slide), 'slide mean': cm(v.mean), floats: cm(v.float), sinks: cm(v.sink), jump: cm(v.jump), 'from its place': cm(v.reach), 'down below 2 m/s': v.carried }; })); }
  const all = Array.from({ length: 24 }, () => new Hooves()); let ms = 0; for (let f = 0; f < 1260; f++) { if (f === 60) ms = performance.now(); for (let i = 0; i < 24; i++) all[i].step(1 / 60, i, 0, -f * 0.06, 0, 0, -3.6, flat); } console.log(`${((performance.now() - ms) / 1200).toFixed(3)} ms per frame for 24 horses`);
}
