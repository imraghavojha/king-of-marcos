import { ANIMS, UNITS } from '../../../shared/constants.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Pose } from '../../../shared/course.ts';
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
  [-10.95, -12.9, T.runs + 0.3], [0.05, -12.9, T.tears], [11.05, -12.9, T.hits + 0.1],
  [-10.95, 0, T.drops + 0.35], [0.05, -3.4, T.snaps + 0.05], [11.05, 0, T.swings + 1.3],
  [-10.95, 12.9, Infinity], [0.05, 12.9, T.runs + 0.9], [11.05, 12.9, T.swings + 0.2],
];
/** Which of them the six great lamps of the hall belong to, in the order of strahan/venue.json. */
const LAMPS = [0, 2, 3, 5, 6, 8];
const BLOWS: [t: number, much: number][] = [[0.1, 0.05], [T.level, 0.09], [T.snaps, 0.3], [T.tears, 0.3], [T.drops, 0.24], [T.swings, 0.34], [T.runs, 0.16], [T.hits, 0.5]];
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
/** Yaw, pitch and roll, in the order the stage turns things, of something that lies in a piece turned about its own axes by `yaw`, `pitch` and `roll`. */
export function turned({ r }: Pose, yaw = 0, pitch = 0, roll = 0): { yaw: number; pitch: number; roll: number } {
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), g = Math.sin(roll), to = (x: number, y: number, z: number) => [r[0] * x + r[3] * y + r[6] * z, r[1] * x + r[4] * y + r[7] * z, r[2] * x + r[5] * y + r[8] * z];
  // The columns of Ry(yaw) * Rx(pitch) * Rz(roll), as in course.ts, carried along by the piece.
  const X = to(a * e + b * d * g, c * g, a * d * g - b * e), Y = to(b * d * e - a * g, c * e, b * g + a * d * e), Z = to(b * c, -d, a * c);
  return { pitch: Math.asin(Math.max(-1, Math.min(1, -Z[1]))), yaw: Math.atan2(Z[0], Z[2]), roll: Math.atan2(X[1], Y[1]) };
}
/** Something thrown: where it is after `t` seconds, and how far along its way, 0 to 1. It bounces once and stays. */
function thrown(x0: number, y0: number, z0: number, vx: number, up: number, vz: number, t: number, lies: number): { at: Vec3; u: number } {
  // The floor, or the rows, where it comes down.
  const falls = (y: number) => (up + Math.sqrt(Math.max(0, up * up + 19.6 * (y0 - y)))) / 9.8, rough = falls(0.2), end = falls((x0 + vx * rough < -11.6 ? row(x0 + vx * rough) : 0) + lies), k = Math.min(t, end), after = clamp((t - end) / 0.45);
  const slide = 0.22 * (1 - (1 - after) ** 2), x = x0 + vx * (k + slide), ground = (x < -11.6 ? row(x) : 0) + lies;
  return { at: court(x, t < end ? Math.max(ground, y0 + up * t - 4.9 * t * t) : ground + 0.22 * Math.sin(Math.PI * after), z0 + vz * (k + slide)), u: t < end ? t / end : 1 };
}
/** Rows of seats it digs out of the stand on both sides of itself. It lies between z -2.2 and 3.2, and none of them starts there or flies there. */
const ROWS = Array.from({ length: 8 }, (_, i) => { const side = i % 2 ? 1 : -1; return { x: -12.4 - 0.95 * (i % 3), z: side > 0 ? 3.7 + 0.35 * (i % 3) : -2.8 - 0.35 * (i % 3), vx: i % 4 === 3 ? -0.6 : 1.6 + 2.6 * Math.abs(dice(i + 11)), up: 4.6 + 2.8 * Math.abs(dice(i + 12)), vz: side * (0.7 + 2.2 * Math.abs(dice(i + 13))), at: 0.05 * (i % 3) + 0.03 * Math.abs(dice(i + 14)) }; });
/** And the ones it has pushed up in front of its nose: place in the board, turn. They come with it and stay. */
const HEAP: [at: Vec3, yaw: number, pitch: number, roll: number][] = [[[-2.95, 0.9, -1.2], 1.5, 0.5, 0.35], [[-3.0, 0.1, 0.4], 1.62, -0.5, -0.25], [[-2.95, 1.35, 1.5], 1.4, 0.8, -0.5], [[-3.05, -0.5, -1.6], 1.7, 0.2, 0.15], [[-3.0, -0.4, 1.7], 1.5, -0.9, 0.1]];
/** Sheets of its housing, off the two sides that are not against the stand. */
const SKINS = Array.from({ length: 9 }, (_, i) => ({ x: -12 + 0.5 * i, y: 2.8 + 1.5 * Math.abs(dice(i + 31)), z: i % 2 ? 3.3 : -2.3, vx: 1.4 + 2.8 * Math.abs(dice(i + 32)), up: 3 + 2.4 * Math.abs(dice(i + 33)), vz: (i % 2 ? 1 : -1) * (1.4 + 2.6 * Math.abs(dice(i + 34))), at: 0.04 * i }));
/** Where the housing stays torn: place in the board, turn. */
const TEARS: [at: Vec3, yaw: number, pitch: number, roll: number, model: 'boardSkin' | 'boardRib'][] = [
  [[1.2, 1.5, 2.85], 0, -0.6, -0.35, 'boardSkin'], [[-1.6, 1.2, 2.72], 0.1, 0.3, 0.15, 'boardRib'], [[-0.9, 1.1, -2.75], Math.PI, -0.5, 0.4, 'boardSkin'],
  [[2.8, 1.1, -1.4], 1.57, 0.7, 0.9, 'boardSkin'], [[2.72, 0.9, 1.3], 1.5, 0.35, -0.3, 'boardRib'], [[0.4, 2.4, -1.6], 0.4, -1.1, 0.2, 'boardSkin'],
];
/** The bridge on the court: it breaks into six lengths where it strikes, and they fall flat from exactly where they were. `down`: seconds since, `pose`: where the whole of it was then. */
export function bridge(f: Frame, down: number, pose: Pose, at: (p: Vec3) => Vec3) {
  if (down < 0) return;
  for (let i = 0; i < 6; i++) {
    const from = at([-6.67 + i * 2.667, 0, 0]), start = turned(pose), u = clamp((down - 0.03 * Math.abs(i - 2)) / 0.42), k = u * u, bounce = 0.1 * Math.abs(Math.sin(clamp((down - 0.45) / 0.5) * Math.PI)), pitch = start.pitch * (1 - k), over = Math.sign(start.roll) * Math.PI;
    // Its plate stands on its edge, already past upright (so `turned` gives it with a roll of half a turn), and goes over: never through the floor.
    const stands = (p: number) => court(0, 0.1, 0)[1] + 1.6 * Math.abs(Math.sin(p));
    f.put('span' + i, 'bridgeBit', [from[0] + 0.12 * dice(i + 80) * u, stands(pitch) + (from[1] - stands(start.pitch)) * (1 - k) + bounce, from[2] + 0.25 * dice(i + 81) * u], { yaw: start.yaw + 0.16 * dice(i + 82) * k, pitch, roll: over + (start.roll - over) * (1 - k), far: 70 });
  }
}
/** What it does to the stand it goes into. Blocks first: rows of seats, sheets of its own housing, splinters. Then the lamps in it burst one after another. The dust is a wall of its own, see `fronts` in board.ts, and rises to the roof. */
export function strikes(f: Frame, hit: number, pose: Pose, at: (p: Vec3) => Vec3) {
  if (hit < 0) return;
  ROWS.forEach((o, i) => {
    const t = hit - o.at;
    if (t < 0) return;
    // It turns over whole, and lies on its feet or on its backs.
    const { at: to, u } = thrown(o.x, row(o.x) + 0.45, o.z, o.vx, o.up, o.vz, t, 0.36), over = i % 3 === 1 ? 2 * Math.PI : i % 3 ? Math.PI * 1.5 : -Math.PI / 2;
    f.put('rowTorn' + i, 'seatRow', to, { yaw: HALL + Math.PI / 2 + 0.9 * dice(i + 16) * u, pitch: over * u, roll: 0.9 * dice(i + 17) * Math.sin(Math.PI * u), far: 70 });
  });
  HEAP.forEach(([p, yaw, pitch, roll], i) => { const u = clamp((hit - 0.03 * i) / 0.25); if (u) f.put('heap' + i, 'seatRow', at(p), { ...turned(pose, yaw, pitch * u, roll * u), far: 70 }); });
  SKINS.forEach((o, i) => {
    const t = hit - o.at;
    if (t < 0) return;
    const { at: to, u } = thrown(o.x, o.y, o.z, o.vx, o.up, o.vz, t, 0.1);
    // It ends flat, whichever way it turned.
    f.put('skin' + i, 'boardSkin', to, { yaw: HALL + (i % 2 ? 0 : Math.PI) + 2.4 * dice(i + 35) * u, pitch: -Math.PI / 2 * (1 - (1 - u) ** 2) - (i % 3 ? 0 : 2 * Math.PI * u), roll: 1.1 * dice(i + 36) * Math.sin(Math.PI * u), size: 0.8 + 0.25 * Math.abs(dice(i + 37)), far: 70 });
  });
  TEARS.forEach(([p, yaw, pitch, roll, model], i) => {
    const open = clamp((hit - 0.04 * i) / 0.3), shake = 0.12 * Math.exp(-hit * 1.1) * Math.sin(hit * 13 + i);
    if (open) f.put('torn' + i, model, at(p), { ...turned(pose, yaw, pitch * open + shake, roll * open), size: 1.15, far: 80 });
  });
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1, z = side > 0 ? 3.5 + 1.8 * Math.abs(dice(i + 1)) : -2.5 - 1.8 * Math.abs(dice(i + 1)), x0 = -12.4 - 1.8 * Math.abs(dice(i + 2)), { at: to, u } = thrown(x0, row(x0) + 0.5, z, i % 3 ? 2.2 + 3 * Math.abs(dice(i + 3)) : -2.4 * Math.abs(dice(i + 3)), 4.4 + 3.6 * Math.abs(dice(i + 4)), side * 2.4 * Math.abs(dice(i + 5)), hit, 0.24);
    if (hit < 40) f.put('seat' + i, 'seatShell', to, { yaw: 3 * dice(i + 6) + 2 * u, pitch: (5 + 3 * dice(i + 7)) * u, roll: 3.4 * dice(i + 8) * u, far: 60 });
  }
  // Its lamps, along the upper rim: in the middle of a side a bang was a white star before the whole picture. A dozen, quick at first. Later one now and then, from a wire that swings.
  for (let i = 0; i < 12; i++) {
    const t = hit - 0.04 - 0.09 * i - 0.012 * i * i, p: Vec3 = [i % 2 ? 2.75 : -2.75 + 0.5 * i, 1.9, i % 2 ? 2.2 * dice(i + 42) : 2.75];
    if (t >= 0 && t < 0.22) f.light('lampBang' + i, at(p), 2200 * (1 - t / 0.22), 13, i % 3 ? 0xffd9a0 : 0xe8f0ff, 95);
    if (t >= 0 && t < 0.5) f.put('lampSparks' + i, 'sparks', at(p), { size: 1.5, far: 90 });
  }
  // Steel on steel, along the edge that ploughs through the rows.
  for (let i = 0; i < 10; i++) {
    const t = hit - 0.08 * i, p: Vec3 = [-2.7, 1.6 - 0.28 * i + 0.3 * dice(i + 71), 2.5 * dice(i + 72)];
    if (t >= 0 && t < 0.42) f.put('grind' + i, 'sparks', at(p), { size: 1.7 + 0.5 * dice(i + 73), far: 90 });
    if (i % 3 === 0 && t >= 0 && t < 0.16) f.light('grindLight' + i, at(p), 3000 * (1 - t / 0.16), 10, 0xffc27a, 90);
  }
  if (hit > 2 && hit < 40) { const n = Math.floor((hit - 2) / 1.7), t = (hit - 2) % 1.7 - 0.5 * Math.abs(dice(n + 60)), p: Vec3 = n % 2 ? [2.8, 0.5, 1.2] : [-1.5, 1, 2.8]; if (t > 0 && t < 0.28) { f.put('wire' + (n % 2), 'sparks', at(p), { size: 1.1, far: 80 }); f.light('wireLight', at(p), 900 * (f.t % 0.08 < 0.04 ? 1 : 0.3), 8, 0xcfe2ff, 80); } }
  // The hoist has come through the roof after it: sheets and a beam, and over the wreck the last of the daylight.
  for (let i = 0; i < 5; i++) {
    const t = hit - 0.75 - 0.2 * i, lid = i < 3, turn = 3 * dice(i + 55);
    if (t < 0) continue;
    // Three stay on its lid, two come down on the court beside it.
    const end = lid ? at([-1.3 + 1.25 * i, 2.12, 1.1 * dice(i + 52)]) : court(-6.6 + 0.8 * i - 2.4, 0.1, 3 * dice(i + 52)), top = court(-9.6 + 0.6 * i, 13.6, 0.4), falls = Math.sqrt((top[1] - end[1]) / 4.9), u = clamp(t / falls), after = clamp((t - falls) / 0.4);
    const flat = lid ? turned(pose, turn, -Math.PI / 2) : { yaw: HALL + turn, pitch: -Math.PI / 2, roll: 0 };
    f.put('roofSheet' + i, 'boardSkin', [top[0] + (end[0] - top[0]) * u, top[1] + (end[1] - top[1]) * u * u + 0.18 * Math.sin(Math.PI * after), top[2] + (end[2] - top[2]) * u], { yaw: flat.yaw + 1.4 * (1 - u), pitch: flat.pitch + 0.9 * Math.sin(u * 8) * (1 - u), roll: flat.roll + 0.8 * Math.sin(u * 7) * (1 - u), size: 1.2, far: 90 });
  }
  if (hit > 0.4 && hit < 60) f.light('hole', court(-10.2, 9.6, 0.6), 3400 * clamp((hit - 0.4) / 1.2) * (1 - clamp((hit - 50) / 10)), 13, 0xcfdcec, 100);
  // Grit that keeps coming down in that light, and thin dust that climbs past it.
  if (hit > 0.5 && hit < 26) for (let i = 0; i < 4; i++) f.put('holeGrit' + i, 'dust', court(-11.4 + 1.3 * i, 12.6 - (i % 2), -0.8 + 0.9 * i), { size: 0.9, yaw: i, far: 90 });
  // It climbs over the court and on the side of the tunnel, not between those who lie in the rows and whoever looks for them.
  if (hit < 7) for (let i = 0; i < 9; i++) f.put('climbs' + i, 'dust', court(-10.6 + 1.6 * dice(i + 70) + 0.3 * hit, 1.4 + (1.6 + 0.8 * Math.abs(dice(i + 71))) * Math.sqrt(Math.max(0, hit - 0.15 * (i % 4))) * 2, -4.2 + i * 0.5), { size: 1.1 + 0.5 * hit, yaw: i * 2, far: 90 });
}
