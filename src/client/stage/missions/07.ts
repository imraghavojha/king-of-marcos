import type { Vec3 } from '../../../shared/types.ts';
import { Course, toWorld, type Pose } from '../../../shared/course.ts';
import { across, BANK, bays, crownY, damZ, down, PIN, wedges } from '../../../../content/missions/07-high-water/places.ts';
import { MEN, torch } from '../../../../content/missions/07-high-water/bed.ts';
import { course, GONE, MAST } from '../../../../content/missions/07-high-water/course.ts';
import { clamp, face, type Frame, type Model, type Score } from '../score.ts';

const FIRE = 0xff8a34;
const flicker = (f: Frame, k: number) => 1 + 0.16 * Math.sin(f.t * 11 + k * 5) + 0.1 * Math.sin(f.t * 23 + k);
const DEATH = 21;
/** Fires that stand on the banks: where, how far from the edge, and whether the crest reaches them. */
const FIRES: [at: Vec3, wet: boolean][] = [
  [[472.4, -44, 62], true], [[462.4, -43.2, 74], true], [[474.6, -43.4, 86], true],
  [[451.4, -41.5, 114.6], false], [[481.5, -41.6, 121], false], [[461.5, -41.4, 136.5], false], [[420, -41.4, 137.5], false], [[441.5, -41.4, 163], false],
];

/** The course as the simulation has it at this moment: what stands, what moves, what is gone. */
const works = new Course(course), [WAGON, STANDARD, ADRIFT] = ['wagon', 'mast', 'adrift'].map((id) => works.piece(id));
/** Yaw, pitch and roll of a rotation, column by column, in the order the stage turns things. */
const angles = (r: ArrayLike<number>) => ({ yaw: Math.atan2(r[6], r[8]), pitch: Math.asin(-Math.max(-1, Math.min(1, r[7]))), roll: Math.atan2(r[1], r[4]) });
/** The front of the wave has been here. */
const drowned = (f: Frame, z: number) => f.has('dam/breaks') && (f.s.flood?.frontZ ?? 0) > z;

function dam(f: Frame) {
  const age = f.age('dam/breaks'), shaking = f.has('wave/birds') ? 0.045 : f.has('dam/groan') ? 0.012 : 0;
  // The bays, the middle first. Each of them leans, turns and goes with the water.
  for (const [k, at] of bays.entries()) {
    const t = age < 0 ? -1 : age - Math.abs(k - 2.5) * 0.6 + 0.3;
    if (t > 2.6) continue;
    const u = Math.max(0, t), model = (['damBayA', 'damBayB', 'damBayC'] as const)[(k * 2 + (k >> 1)) % 3];
    f.put('bay' + k, model, [at[0] + shaking * Math.sin(f.t * 31 + k), at[1] - 1.35 - 0.5 * u * u, at[2] + 3.4 * u * u], { pitch: 0.75 * u, yaw: 0.35 * u * Math.sin(k * 3), roll: 0.3 * u * Math.sin(k * 7), far: 210 });
  }
  if (age > 2.6) return;
  // Two fire baskets on it. They are what one sees from the lawn, ninety metres away.
  for (const [k, x] of [458.2, 470.4].entries()) {
    if (age > 0.4 + k * 0.6) continue;
    f.put('basket' + k, 'fireBasket', [x, crownY, damZ - 0.35], { far: 210 });
    f.put('basketBlaze' + k, 'torchFire', [x, crownY + 1.12, damZ - 0.35], { size: 1.35, far: 260 });
    f.light('basketFire' + k, [x, crownY + 2.1, damZ + 0.4], 3000 * flicker(f, k), 22, FIRE, 210);
  }
  // The one in the middle, as thick as a leg, low down where the mud is. It has been there all evening.
  if (!f.has('pin/out')) {
    const worked = f.active('pin') && f.s.objective?.id === 'water' ? (f.s.objective.progress ?? 0) : 0;
    f.put('pin', 'pin', [PIN[0], PIN[1] + 0.1, PIN[2] - 0.15 + 0.22 * worked], { yaw: 0, roll: worked * 0.3 * Math.sin(f.t * 9), far: 130 });
    if (f.active('pin')) f.light('pinLight', [PIN[0], PIN[1] + 0.9, PIN[2] + 0.9], 420, 6, 0xffc887, 120);
  } else if (f.has('dam/jet2')) {
    // What was behind it, and more of it every second.
    const full = clamp(f.age('dam/jet2') / 4.2);
    for (const [i, x] of [0, -0.7, 0.8].entries()) if (full > i * 0.3) f.put('burst' + i, 'jet', [PIN[0] + x * full, PIN[1] + 0.25 - 0.1 * i, PIN[2] - 0.4], { size: 0.8 + 1.5 * full + 0.07 * Math.sin(f.t * 29 + i), yaw: 0.22 * x, far: 190 });
    for (let i = 0; i < 4; i++) f.put('burstFoot' + i, 'boil', [PIN[0] + 1.9 * Math.sin(i * 1.7 + f.t), -43.7, PIN[2] + 2.4 + (2 + i) * full], { size: 0.4 + 0.7 * full, yaw: f.t * 3 + i, far: 140 });
  }
  for (const [k, at] of wedges.entries()) {
    if (f.active('wedge' + k)) {
      f.put('wedge' + k, 'wedge', at, { size: 1.15, roll: (f.s.objective?.id === 'dam' ? (f.s.objective.progress ?? 0) : 0) * 0.12 * Math.sin(f.t * 21), far: 90 });
      if (f.is('bed', 'dam')) f.light('wedgeLight' + k, f.at(at, 0, 0.7, 0.5), 260, 4.5, 0xffc887);
    } else if (f.has('dam/jet' + k)) {
      const out = clamp(f.age('dam/jet' + k) / 1.5);
      f.put('jet' + k, 'jet', [at[0], at[1] - 0.85, at[2] - 0.35], { size: 0.5 + 0.8 * out + 0.05 * Math.sin(f.t * 27 + k), yaw: 0.08 * Math.sin(k * 5), far: 160 });
      f.put('jetFoot' + k, 'boil', [at[0], -43.75, at[2] + 3.6 * (0.6 + 0.6 * out)], { size: 0.42 + 0.06 * Math.sin(f.t * 19 + k), yaw: f.t * 3, far: 120 });
    }
  }
}

/** A torch in every second rank, in the hand of whoever stands there. A few of them are lamps, the rest is only fire. */
function torches(f: Frame) {
  const a = f.s.soldiers;
  let lit = 0;
  for (let i = 0; i < Math.min(MEN, a.count); i++) {
    const id = a.id[i] - 1;
    if (id >= MEN) break;
    if (!torch(id) || a.anim[i] === DEATH) continue;
    if (a.water?.[i] || (a.y[i] < -42.2 && drowned(f, a.z[i]))) continue;
    const yaw = a.yaw[i], at: Vec3 = [a.x[i] + 0.36 * Math.cos(yaw) - 0.12 * Math.sin(yaw), a.y[i] + 1.42, a.z[i] - 0.36 * Math.sin(yaw) - 0.12 * Math.cos(yaw)];
    f.put('torch' + id, 'torchPole', at, { yaw, pitch: -0.1, roll: 0.05 * Math.sin(f.t * 1.3 + id), far: 170 });
    f.put('torchBlaze' + id, 'torchFire', f.at(at, 0.06 * Math.sin(yaw), 0.52, 0.06 * Math.cos(yaw)), { size: 0.5, far: 230 });
    if (lit++ % 3 === 0) f.light('torchLight' + id, f.at(at, 0, 1.15), 1500 * flicker(f, id), 13, FIRE, 170);
  }
}

/** Three strips of sailcloth on the highest pole they have, lit from below. It says where the middle of the army is. */
function standard(f: Frame) {
  const pose = works.poseAt(STANDARD, f.s.tick), wagon = works.pose(WAGON, f.s.tick), lie = angles(pose.r), falls = f.age('mast/falls'), blown = falls > 0 ? clamp(falls / 2) : 0;
  const under = drowned(f, wagon.p[2]);
  for (let i = 0; i < 3; i++) {
    const sway = 0.09 * Math.sin(f.t * 1.9 + i * 0.8) + 0.05 * Math.sin(f.t * 4.3 + i) - 0.7 * blown * Math.abs(Math.sin(f.t * 5 + i));
    f.put('standard' + i, i === 1 ? 'warClothMiddle' : 'warCloth', toWorld(pose, [(i - 1) * 0.94, MAST - 0.56, 0.02 * (i % 2)]), { ...lie, pitch: lie.pitch + sway, far: 330 });
  }
  if (under) return;
  const at = toWorld(wagon, [0, 1.04, 1.45]);
  f.put('wagonFire', 'fireBasket', at, { yaw: 0.4, size: 0.8, far: 170 });
  f.put('wagonBlaze', 'torchFire', f.at(at, 0, 0.92), { size: 1.05, far: 260 });
  f.light('wagonLight', f.at(at, 0, 2), 3200 * flicker(f, 17), 19, FIRE, 230);
  f.put('wagonDrum', 'drum', toWorld(wagon, [0, 1.04, -0.9]), { yaw: 0.3, far: 130 });
}
/** The fires at both ends of their bridge, and one on the length that floats away with it. It is what one swims towards. */
function crossing(f: Frame) {
  const pose: Pose = works.poseAt(ADRIFT, f.s.tick), age = f.age('bridge/breaks'), up = age < GONE.adrift - 0.8;
  const west = !f.has('bridge/struck'), fires: [at: Vec3, on: boolean][] = [[across(BANK + 1.5, -42.1, -2.6), true], [across(-11.4, -41.6, 2.6), west], [toWorld(pose, [1.6, 0, 1.25]), up]];
  for (const [k, [at, on]] of fires.entries()) {
    if (!on) continue;
    f.put('bridgeFire' + k, 'fireBasket', at, { ground: k < 2, size: k < 2 ? 1 : 0.7, far: 180 });
    f.put('bridgeBlaze' + k, 'torchFire', f.at(at, 0, k < 2 ? 1.12 : 0.8), { size: k < 2 ? 1.1 : 0.8, far: 260 });
    f.light('bridgeLight' + k, f.at(at, 0, 1.9), 2700 * flicker(f, k + 21), 17, FIRE, 220);
  }
}

/** Brown and white, over the edges, with things in it. The water itself is drawn by the terrain. */
function wave(f: Frame) {
  const age = f.age('dam/breaks'), front = f.s.flood?.frontZ ?? 0;
  if (age < 0) return;
  if (f.s.flood && f.s.flood.drawdown > 0 && front > 43 && front < 262) {
    // From the depth of the front to a place down the bed.
    let s = 0;
    while (s < 205 && down(s).z < front - 1) s += 1.5;
    const w = down(s);
    f.put('bore', 'bore', [w.x + w.dx * 2.4, -43.8, w.z + w.dz * 2.4], { yaw: Math.atan2(-w.dx, -w.dz), size: w.half + 0.9, far: 280 });
    // Two rows of spray: a brown one that leans over at the foot, and a pale one torn off the top.
    for (let i = 0; i < 34; i++) {
      const foot = i % 2 === 0, turn = f.t * (foot ? 2.1 : 3.2) + i * 0.37, u = Math.sin(i * 2.4 + Math.floor(turn) * 1.9), life = turn % 1;
      f.put('spume' + i, foot ? 'silt' : 'spume', [w.x - w.dz * u * (w.half + 0.6) + w.dx * (foot ? 1.4 + life : -life), foot ? -42.7 + 0.8 * life : -41.3 + 0.9 * Math.sin(life * 3) * (1 - 0.4 * u * u), w.z + w.dx * u * (w.half + 0.6) + w.dz * (foot ? 1.4 + life : -life)], { size: foot ? 1.5 + 0.9 * life : 0.7 + 1.1 * life, far: 240 });
    }
    const load: Model[] = ['plank', 'kayak', 'rail', 'tube', 'plank', 'tent', 'cooler', 'propTimber', 'plank', 'shield', 'kayak', 'drum'];
    for (const [i, model] of load.entries()) {
      const d = down(Math.max(0, s - 1 - i * 1.7)), off = d.half * 0.75 * Math.sin(i * 2.3 + f.t * 0.7);
      f.put('load' + i, model, [d.x - d.dz * off, -41.75 + 0.45 * Math.sin(f.t * 7 + i * 3) - 0.05 * i, d.z + d.dx * off], { yaw: i + f.t * 1.7 * (i % 2 ? 1 : -1), pitch: 0.8 * Math.sin(f.t * 5 + i), roll: 0.7 * Math.cos(f.t * 4 + i * 2), far: 200 });
    }
  }
  if (!f.has('wave/after')) return;
  // Slow, brown, and it has everything they had.
  const things: Model[] = ['shield', 'helmet', 'kayak', 'plank', 'shield', 'drum', 'plank', 'warCloth', 'tube', 'shield', 'propTimber', 'helmet', 'plank', 'cooler', 'shield', 'boot', 'plank', 'warClothMiddle'];
  for (const [i, model] of things.entries()) {
    const s = 24 + ((i * 10 + f.age('wave/after') * 1.5) % 180), d = down(s), off = d.half * 0.62 * Math.sin(i * 3.7);
    const flat = model === 'shield' || model === 'tube' || model.startsWith('warCloth');
    f.put('adrift' + i, model, [d.x - d.dz * off, -42.33 - 0.0022 * (d.z - 42) + 0.03 * Math.sin(f.t * 1.7 + i), d.z + d.dx * off], { yaw: i * 2 + 0.22 * f.t * (i % 2 ? 1 : -1), pitch: flat ? 1.5 : 0.06 * Math.sin(f.t + i), roll: model === 'drum' ? 1.45 : model === 'helmet' ? 2.6 : 0.05 * Math.sin(f.t * 1.3 + i), far: 140 });
  }
}

export const highWater: Score = (f) => {
  if (f.s.course) works.state = f.s.course;
  works.now = f.s.tick;
  dam(f);
  standard(f);
  crossing(f);
  torches(f);
  wave(f);
  for (const [k, [at, wet]] of FIRES.entries()) {
    if (wet && drowned(f, at[2])) {
      // Fire goes out in steam.
      const t = f.age('dam/breaks') - at[2] / 12 + 2.6;
      if (t < 3) for (let i = 0; i < 3; i++) f.put('steam' + k + i, 'steam', f.at(at, Math.sin(i * 2) * t, 2 + t * (1.4 + i * 0.4), Math.cos(i * 2) * t), { size: 2 + 2.2 * t, far: 200 });
      continue;
    }
    f.put('fire' + k, 'fireBasket', at, { ground: true, far: 150 });
    f.put('fireBlaze' + k, 'torchFire', f.at(at, 0, 1.12), { size: 1.1, far: 230 });
    f.light('fireLight' + k, f.at(at, 0, 1.9), (wet ? 2600 : 2100) * flicker(f, k + 3), 16, FIRE, 150);
  }
  // ---- The river centre: one warm lamp, and water coming off the roof
  for (let i = 0; i < 4; i++) f.put('gutter' + i, 'spray', f.at('breezeway', 1.26 * i - 1.8, 2.1 - ((f.t * 1.4 + i * 0.3) % 1)), { size: 1.05 });
  f.lamp('hireLamp', f.at('hire', 0.6, 1.02, 0.4), true, 900);
  f.light('breezeFire', f.at('breezeway', 0, 0.7), 1700 * flicker(f, 9), 12, FIRE);
  for (let i = 0; i < 5; i++) f.put('tube' + i, 'tube', f.at('hire', i * 0.9 - 1.8, 1.72, 1.5), { yaw: 0.2 });
  // Under the oaks and on both banks: shelters of what was in the shed.
  for (const [k, [x, z, yaw]] of ([[492.6, 84.6, 0.4], [497.4, 92.4, 1.9], [434.2, 70.4, 0.2], [439.6, 78.4, 2.1], [444.8, 99.4, 1.1], [384, 152.6, 0.3], [389.8, 160.8, 1.4], [458.6, 172.6, 0.9]] as const).entries())
    f.put('shelter' + k, 'tent', [x, x < 400 ? -37.2 : -38.6, z], { yaw, far: 120 });
  for (const [k, [x, y, z, yaw]] of ([[486, -41.3, 112.8, 0.5], [481.6, -41.4, 131.6, 1.7], [451.8, -41.3, 109, 2.2]] as const).entries()) f.put('kayak' + k, 'kayak', [x, y, z], { yaw, ground: true, roll: 0.3 * k });

  if (f.is('rain') && f.elapsed < 14) {
    const slow = Math.sin(f.elapsed * 0.9), out = clamp(f.elapsed / 1.6) - clamp((f.elapsed - 2.6) / 0.25) * 0.8;
    f.put('turtle', 'turtle', TURTLE, { yaw: 2.3, ground: true });
    f.put('turtleHead', 'turtleHead', f.at(TURTLE, 0, 0.045, -0.085 - 0.034 * out, 2.3), { yaw: 2.3 + 0.24 * slow, pitch: 0.12 * out });
  }
  // The birds know first.
  if (f.recent('wave/birds', 9)) {
    const t = f.age('wave/birds');
    for (let i = 0; i < 22; i++) {
      const p = f.at('crown', -26 + (i % 8) * 7 + t * (2 + (i % 3)), 7 + (i % 5) * 1.6 + 2.6 * t, -14 - (i % 4) * 5 + t * (8 + (i % 4)));
      f.put('flock' + i, Math.sin(15 * t + i) > 0 ? 'gull' : 'glide', p, { yaw: Math.PI + 0.3 * Math.sin(i), roll: 0.15 * Math.sin(t * 2 + i), far: 200 });
    }
  }
  if (f.is('after', 'complete')) {
    // The man on the other bank.
    const at = BOOTMAN, yaw = face(at, across(BANK, -41, -2));
    f.actor('bootman', 'mechanic', at, 'sit', yaw);
    f.put('hisBoot', 'boot', f.at(at, 0.32, 0.72, -0.42, yaw), { yaw, pitch: f.elapsed > 9 ? 2.3 : 0.4 });
    if (f.elapsed > 9 && f.elapsed < 13) f.put('hisWater', 'stream', f.at(at, 0.32, 0.6, -0.5, yaw), { size: 1.6 });
    f.light('bootLight', f.at(at, 0.4, 1.7, -1), 520, 6, 0xffb676);
  }
};
export const TURTLE: Vec3 = [474.1, -43.9, 115];
/** On the wall of the west bank, across the pool from where the river put everybody down. */
export const BOOTMAN: Vec3 = across(-10.5, -41.6, -2.2);
