// Both hands on the weapon, on foot: the drawn wrist against its place on the drawn weapon, centimetres. At 60, 30, 20, 15 and uneven pictures a second.
//   node --experimental-strip-types --no-warnings tools/reuse/animation/holds.ts [weapon ...]
import { stepMovement } from '../../../src/shared/movement.ts';
import { Button } from '../../../src/shared/types.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { rotate } from '../../../src/client/characters/players/maths.ts';
import { player } from './rig.ts';
const { aim, sprint, crouch } = Button, COURSES: Record<string, [seconds: number, x: number, y: number, buttons: number, spin: number][]> = {
  'stands, turns': [[1.5, 0, 0, 0, 0], [1, 0, 0, 0, 2.5], [1, 0, 0, 0, -5], [0.5, 0, 0, 0, 0]], 'walks, jogs, stops': [[0.5, 0, 0, 0, 0], [1.2, 0, 0.45, 0, 0], [1.6, 0, 1, 0, 0.8], [0.8, 0, 0, 0, 0]], 'sprints, aims': [[0.5, 0, 0, 0, 0], [1.6, 0, 1, sprint, 0], [1.2, 0, 0, aim, 0]],
  'aims, steps aside': [[0.8, 0, 0, aim, 0], [1, -1, 0, aim, 0.6], [1, 1, 0, aim, -0.6], [1, 0, -1, aim, 0]], 'sneaks, aims': [[0.6, 0, 0, crouch, 0], [1.2, 0, 1, crouch, 0], [1, 0, 0, crouch | aim, 0]] };
const RATES: Record<string, number[]> = { 60: [1 / 60], 30: [1 / 30], 20: [1 / 20], 15: [1 / 15], uneven: [1 / 60, 1 / 25, 1 / 60, 1 / 14, 1 / 40] }, top = (v: number[], k: number) => (v.length ? [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * k))] * 100 : NaN).toFixed(1).padStart(5), v = new Float32Array(3);
console.log('weapon   pictures/s | trigger hand: half 99% most | other hand while he aims: half 99% most | other hand else: half 99% most, where');
for (const weapon of process.argv.length > 2 ? process.argv.slice(2) : ['carbine', 'shotgun', 'pistol']) for (const [rate, beat] of Object.entries(RATES)) {
  const main: number[] = [], aimed: number[] = [], loose: number[] = []; let worst = 0, where = '';
  for (const [name, keys] of Object.entries(COURSES)) { const { a, s, rig } = player(weapon), held = rig.grips[weapon]; let old = s.state.position, t = 0, tick = 0, yaw = 0, f = 0, end = 0;
    for (const [seconds, x, y, buttons, spin] of keys) { const from = t; end += seconds; while (t < end - 1e-6) { const dt = beat[f++ % beat.length]; t += dt; while (tick < t * 30) { yaw += spin / 30; old = s.state.position; s.state = stepMovement(s.state, { seq: tick++, buttons, moveX: x, moveY: y, yaw, pitch: 0, weaponSlot: 0 }); }
      const k = Math.min(1, Math.max(0, 1 - (tick - t * 30))); s.position = s.state.position.map((p, i) => old[i] + (p - old[i]) * k) as typeof s.position; s.yaw = yaw - spin / 30 * (1 - k); s.zoom += ((buttons & aim ? 1 : 0) - s.zoom) * (1 - Math.exp(-dt * 14)); a.update(dt, s, null, null); if (t < 0.4) continue;
      const c = Math.cos(a.yaw), i = Math.sin(a.yaw), p = a.pose.p, off = (j: number, at: ArrayLike<number>) => { rotate(v, 0, a.mountQuaternion, 0, at[0], at[1], at[2]); return Math.hypot(s.position[0] + c * p[j * 3] + i * p[j * 3 + 2] - a.mountPosition[0] - v[0], s.position[1] + p[j * 3 + 1] - a.mountPosition[1] - v[1], s.position[2] + c * p[j * 3 + 2] - i * p[j * 3] - a.mountPosition[2] - v[2]); };
      main.push(off(B.handR, held.main.R.p)); if (held.support) { const d = off(B.handL, held.support.L.p); if (buttons & aim && t > from + 0.35) aimed.push(d); else { loose.push(d); if (d > worst) { worst = d; where = `${name} ${t.toFixed(2)} s`; } } } } } }
  console.log(`${weapon.padEnd(9)}${rate.padStart(7)}    | ${top(main, 0.5)} ${top(main, 0.99)} ${top(main, 1)} | ${top(aimed, 0.5)} ${top(aimed, 0.99)} ${top(aimed, 1)} | ${top(loose, 0.5)} ${top(loose, 0.99)} ${top(loose, 1)} ${where}`);
}
