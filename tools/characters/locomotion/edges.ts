// He stands still at the edge of a step, at many places and turned many ways: do his feet or his hips move without a reason? No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/edges.ts [part of 3]
import { B } from '../../../src/client/characters/players/data.ts';
import type { MovementWorld } from '../../../src/shared/movement.ts';
import { shots } from './leaps.ts';
const part = Number(process.argv[2] ?? -1), RISE = 0.17, TREAD = 0.3;
/** Flat until z = 0, then steps up along -z. */
const top = (z: number) => (z >= 0 ? 0 : (Math.floor(-z / TREAD + 1e-9) + 1) * RISE);
const stairs: MovementWorld = { groundHeight: (_x, z, max = Infinity) => { let h = top(z); while (h > max && h > 0) h -= RISE; return Math.max(0, h); }, blocked: () => false };
let n = 0, bad = 0; const list: [number, string][] = [];
for (let k = 0; k < 12; k++) for (let e = 0; e < 6; e++) { if (part >= 0 && (n++) % 3 !== part) continue; else if (part < 0) n++;
  const z = 0.36 - k * 0.06, yaw = (e * Math.PI) / 3 + 0.2, low = [9, 9, 9], high = [-9, -9, -9]; let was = [NaN, 0, 0], moves = 0;
  shots([{ name: 'turns', flick: [yaw, 0.3], time: 1.4 }, { name: 'stands', time: 3 }], {}, (a, _t, leg, s) => {
    if (leg !== 'stands') return; const p = a.pose.p, now = [B.footL, B.footR, B.pelvis].map((b) => s.position[1] + p[b * 3 + 1]);
    now.forEach((h, i) => { low[i] = Math.min(low[i], h); high[i] = Math.max(high[i], h); if (Math.abs(h - was[i]) > 0.004) moves++; }); was = now;
  }, 1, stairs, [0, top(z), z]);
  const far = Math.max(...low.map((l, i) => high[i] - l)); if (far > 0.03) { bad++; list.push([far, `z ${z.toFixed(2)} yaw ${((yaw * 180) / Math.PI).toFixed(0)}: footL ${((high[0] - low[0]) * 100).toFixed(0)} footR ${((high[1] - low[1]) * 100).toFixed(0)} hips ${((high[2] - low[2]) * 100).toFixed(0)} cm, ${moves} pictures in motion`]); } }
console.log(`${bad} of ${part < 0 ? n : Math.ceil(n / 3)} places move while he stands`); for (const [, l] of list.sort((a, b) => b[0] - a[0]).slice(0, 8)) console.log('  ' + l);
