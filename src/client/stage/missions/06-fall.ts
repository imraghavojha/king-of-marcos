import { ANIMS, UNITS } from '../../../shared/constants.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { T } from '../../../../content/missions/06-home-court/board.ts';
import { court, HALL, row } from '../../../../content/missions/06-home-court/places.ts';
import { clamp, face, type Frame } from '../score.ts';

// The weight of the big moment, for the eye: the lights under the roof swing and go one after another, cables whip past, what
// their army carried lies about, and at the end seats fly. All of it follows from the seconds since the brake went, so everybody sees the same.

const LEVY = UNITS.indexOf('levy'), SPEAR = UNITS.indexOf('spearman'), DEAD = ANIMS.indexOf('death'), ROOF = 12.7;
/** From -1 to 1, always the same one for the same number. */
const dice = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return 2 * (x - Math.floor(x)) - 1; };
/** The nine frames of lights over the court: where they hang, and when they burst. One stays, over the way out. The model leaves their places free. */
const LIGHTS: [x: number, z: number, bursts: number][] = [
  [-10.95, -12.9, T.runs + 0.3], [0.05, -12.9, 11.6], [11.05, -12.9, T.hits + 0.1],
  [-10.95, 0, T.drops + 0.35], [0.05, -3.4, T.snaps + 0.05], [11.05, 0, T.swings + 2.3],
  [-10.95, 12.9, Infinity], [0.05, 12.9, 23.3], [11.05, 12.9, 20.9],
];
/** Which of them the six great lamps of the hall belong to, in the order of strahan/venue.json. */
const LAMPS = [0, 2, 3, 5, 6, 8];
const BLOWS: [t: number, much: number][] = [[0.1, 0.05], [T.level, 0.09], [T.snaps, 0.3], [T.drops, 0.24], [T.swings, 0.34], [T.runs, 0.16], [T.hits, 0.5]];
const swings = (t: number, i: number) => BLOWS.reduce((sum, [at, much]) => (t < at ? sum : sum + much * (0.75 + 0.35 * dice(i)) * Math.exp(-(t - at) * 0.33) * Math.sin((t - at) * (4.1 + 0.3 * dice(i + 9)))), 0.012 * Math.sin(t * 1.3 + i));

/** `age` in seconds since the brake went, or 0. `off`: no power in the hall. */
export function roofLights(f: Frame, age: number, off: boolean) {
  const dead = (i: number) => age > 0 && age > LIGHTS[i][2], faint = (i: number) => {
    // Every blow goes through the wires: they all dip, and the last one never quite recovers.
    const blow = BLOWS.filter(([t]) => age >= t && t > 1).pop();
    if (!age || !blow) return 1;
    const u = age - blow[0], dip = u < 0.9 ? 1 - (1 - u / 0.9) * (0.45 + 0.4 * Math.abs(dice(Math.floor(age * 14) + i))) : 1;
    return age > T.hits && age < T.lies + 14 ? dip * (0.75 + 0.25 * Math.abs(dice(Math.floor(age * 9) + i))) : dip;
  };
  f.house = LAMPS.map((i) => (dead(i) ? 0 : faint(i)));
  LIGHTS.forEach(([x, z, bursts], i) => {
    const roll = age ? swings(age, i) : 0, out = off || dead(i), u = age - bursts, at = court(x, ROOF, z);
    f.put('roofLights' + i, out ? 'roofLightsDead' : 'roofLights', at, { yaw: HALL, pitch: roll, roll: 0.35 * roll + (dead(i) ? 0.12 * dice(i + 4) : 0), far: 95 });
    if (off || !age || u < 0 || u > 2.6) return;
    if (u < 0.3) f.light('bursts' + i, court(x, ROOF - 0.9, z), 6500 * (1 - u / 0.3) * (f.t % 0.07 < 0.035 ? 1 : 0.35), 16, 0xe8f0ff, 95);
    // Glass and sparks. They bounce once.
    for (let k = 0; k < 8; k++) {
      const s = i * 40 + k, v = u - 0.03 * k * Math.abs(dice(s));
      if (v < 0) continue;
      const high = ROOF - 0.6 + 1.6 * Math.abs(dice(s + 3)) * v - 4.9 * v * v;
      if (high > 0.05) f.put(`spark${i}/${k}`, 'flame', court(x + (0.9 * dice(s + 1) + 1.7 * dice(s + 2) * v), high, z + 1.7 * dice(s + 4) * v), { size: (0.2 + 0.14 * dice(s + 5)) * (1 - v / 2.6), far: 80 });
    }
    f.put('burstSmoke' + i, 'dust', court(x, ROOF - 0.5 - 0.2 * u, z), { size: 0.7 + u * 0.7, far: 80 });
  });
}
/** A steel cable that has let go, from the roof: it cracks like a whip, and then it hangs and swings. `u`: seconds since. */
export function whip(f: Frame, i: number, x: number, z: number, u: number) {
  // At rest half the pieces do.
  const n = u > 5 ? 4 : 8, step = 4.5 / n, wild = 2.5 * Math.exp(-u * 1.25), way = HALL + i * 1.9 + 0.5;
  let p: Vec3 = [x, 13.4, z];
  for (let k = 0; k < n; k++) {
    // The blow runs down it, and the free end gets the most of it.
    const s = (k + 1) / n, bend = wild * s * Math.sin(u * 11 - s * 5 + i) + 0.35 * Math.exp(-u * 0.22) * Math.sin(u * 2.5 + 1.2 - s * 0.7);
    const q: Vec3 = [p[0] + step * Math.sin(bend) * Math.cos(way), p[1] - step * Math.cos(bend), p[2] + step * Math.sin(bend) * Math.sin(way)], a = court(...p), b = court(...q);
    f.put(`whip${i}/${k}`, 'rope', a, { yaw: face(a, b), pitch: Math.atan2(Math.hypot(a[0] - b[0], a[2] - b[2]), a[1] - b[1]) + Math.PI, size: (step * 1.03) / 1.95, far: 60 });
    p = q;
  }
}
/** Torches in every fourth fist. The light of four of them is enough for all. */
export function torches(f: Frame, age: number) {
  const a = f.s.soldiers;
  let lit = 0, shown = 0;
  for (let i = 0; i < a.count && shown < 15; i++) {
    if ((a.unit[i] !== LEVY && a.unit[i] !== SPEAR) || a.id[i] % 4 || a.anim[i] === DEAD) continue;
    const from: Vec3 = [a.x[i], a.y[i], a.z[i]], hand = f.at(from, 0.32, 1.42, -0.18, a.yaw[i]), lean = 0.12 + 0.1 * Math.sin(f.t * 6 + a.id[i]);
    // In the tunnel one sees only that something burns.
    f.put('torch' + a.id[i], 'pitchTorch', hand, { yaw: a.yaw[i], pitch: lean, far: 60 });
    f.put('torchFire' + a.id[i], 'flame', f.at(hand, 0, 0.5, 0.06, a.yaw[i]), { size: 1.05 + 0.25 * Math.sin(f.t * 13 + a.id[i]), far: 90 });
    shown++;
    if (lit < 4 && age > 2 && a.id[i] % 3 === 0) { f.light('torchLight' + lit++, f.at(hand, 0, 0.7), 420 + 90 * Math.sin(f.t * 11 + i), 8.5, 0xffa24e, 90); }
  }
}
/** What they had in their hands when they looked up. */
const DROPPED = Array.from({ length: 18 }, (_, i) => {
  const model = (['shield', 'pitchTorch', 'staff', 'shield', 'pitchTorch', 'helmet'] as const)[i % 6];
  return { model, x: -2.2 + 6.4 * dice(i * 3 + 1), z: 0.2 + 7.4 * dice(i * 3 + 2), yaw: 3 * dice(i + 50), at: T.drops + 0.2 + 2.6 * Math.abs(dice(i + 70)) };
});
const LADDERS = [{ x: 1.4, z: -3.2, yaw: 0.5 }, { x: -3.6, z: 4.4, yaw: -0.8 }, { x: 4.2, z: 3.4, yaw: 1.4 }];
export function dropped(f: Frame, age: number) {
  if (!age) return;
  // The ram that broke the dock comes in with the first of them, and lies where they were when the cable snapped.
  if (age > 1.9) {
    const u = age - 1.9, x = u < 2.2 ? -14.2 + 5 * u : Math.min(1.2, -3.2 + 2.2 * (u - 2.2)), fall = clamp((age - T.snaps - 0.7) / 0.42), y = 0.98 + 0.03 * Math.sin(u * 11) * (1 - fall) - 0.79 * fall * fall;
    f.put('ram', 'handRam', court(x, y, 0.5 + 0.06 * u * clamp(1 - fall)), { yaw: HALL - Math.PI / 2 + 0.14 * fall, roll: 0.5 * fall, far: 70 });
  }
  DROPPED.forEach((d, i) => {
    const u = clamp((age - d.at) / 0.5);
    if (!u) return;
    const flat = d.model === 'shield' ? 1.5 : d.model === 'helmet' ? 0.6 : 1.52, y = d.model === 'shield' ? 0.05 : d.model === 'helmet' ? 0.02 : 0.06, at = court(d.x, y + 1.1 * (1 - u * u), d.z);
    f.put('dropped' + i, d.model, at, { yaw: d.yaw, pitch: flat * u, far: 46 });
    // A few burn on for a while on the maple.
    if (d.model === 'pitchTorch' && age < d.at + 14 + 5 * dice(i)) f.put('droppedFire' + i, 'flame', f.at(at, 0, 0.05, 0.42, d.yaw), { size: 0.75 + 0.2 * Math.sin(f.t * 12 + i), far: 60 });
  });
  LADDERS.forEach((l, i) => { const u = clamp((age - T.drops - 0.9 - i * 0.5) / 0.6); if (u) f.put('droppedLadder' + i, 'ladder', court(l.x, 0.08 + 0.9 * (1 - u * u), l.z), { yaw: l.yaw, pitch: 1.5, height: 3.4, far: 46 }); });
}
/** What it does to the stand it goes into: seats that fly, splinters, and a wall of dust that rolls over the court towards whoever looks. */
export function strikes(f: Frame, hit: number) {
  if (hit < 0) return;
  for (let i = 0; i < 18; i++) {
    const z = 0.6 + 3.3 * dice(i + 1), x0 = -12.4 - 1.8 * Math.abs(dice(i + 2)), vx = i % 3 ? 2.2 + 3 * Math.abs(dice(i + 3)) : -2.4 * Math.abs(dice(i + 3)), up = 4.4 + 3.6 * Math.abs(dice(i + 4)), vz = 2.6 * dice(i + 5), y0 = row(x0) + 0.5;
    // Until it is on the floor, or on the rows.
    let t = hit, x = x0 + vx * t; const ends = (up + Math.sqrt(up * up + 19.6 * (y0 - 0.2))) / 9.8;
    if (t > ends) { t = ends; x = x0 + vx * t; }
    const y = Math.max((x < -11.6 ? row(x) + 0.3 : 0.2), y0 + up * t - 4.9 * t * t);
    if (hit < 40) f.put('seat' + i, 'seatShell', court(x, y, z + vz * t), { yaw: 3 * dice(i + 6) + 2 * t, pitch: (4 + 3 * dice(i + 7)) * t, roll: 3 * dice(i + 8) * t, far: 60 });
  }
  if (hit < 7) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2.6 - 1.3, far = 7.5 * (1 - Math.exp(-hit * (0.55 + 0.2 * Math.abs(dice(i)))));
    f.put('rolls' + i, 'dust', court(-12.2 + Math.cos(a) * far, 0.5 + 0.55 * Math.abs(dice(i + 20)) * (1 + hit) + (i % 3) * 0.4, 0.5 + Math.sin(a) * far * 1.25), { size: (1.1 + 0.75 * hit) * (1 - clamp((hit - 5) / 2) * 0.6), yaw: i, far: 80 });
  }
  if (hit < 6) for (let i = 0; i < 5; i++) f.put('climbs' + i, 'dust', court(-13.4 - 0.9 * hit - 0.5 * i, row(-13.4 - 0.9 * hit - 0.5 * i) + 0.8 + 0.2 * (i % 3), -3.4 + i * 1.8), { size: 0.9 + 0.45 * hit, yaw: i * 2, far: 80 });
}
