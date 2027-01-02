import type { Vec3 } from '../../../shared/types.ts';
import { Course, toWorld, type Pose } from '../../../shared/course.ts';
import { across, along, BANK, bays, crownY, damZ, down, inBed, PIN, wedges } from '../../../../content/missions/07-high-water/places.ts';
import { MEN, torch } from '../../../../content/missions/07-high-water/bed.ts';
import { course, GONE, MAST } from '../../../../content/missions/07-high-water/course.ts';
import { nests, PILE, POST, TOW as TOWED } from '../../../../content/missions/07-high-water/posts.ts';
import { ANGLER, BOATS, CRATE, DRY, first, GRAVES, HEAP, HOOK, LOADS, MUD, NORTH, PLANTS, RICE, SOUTH, TABLE } from '../../../../content/missions/07-high-water/life.ts';
import { LAKE, RIVER } from '../../../../content/missions/07-high-water/basin.ts';
import { afloat, CLING, crewOf, GROUND, queue, served, vests } from '../../../../content/missions/07-high-water/shallows.ts';
import { CHAIR, DECK_Y, FLOTSAM, spots, turns } from '../../../../content/missions/07-high-water/lakeside.ts';
import { CREW, farAlong, FLIES, pontoon, RAFT, RINGS, RING_UP } from '../../../../content/missions/07-high-water/pontoon.ts';
import { car, CAR, PLANKS, SCREENS, tilt, TREE } from '../../../../content/missions/07-high-water/hands.ts';
import { ANIMS } from '../../../shared/constants.ts';
import { gestured, MORE } from '../gestures.ts';
import { head } from '../../world/terrain/head.ts';
import { render } from '../../render/api.ts';
import { GRADES } from '../../render/grade.ts';
import { bolt } from '../../render/weather.ts';
import { clamp, face, mix, type Frame, type Model, type Score } from '../score.ts';
import { SPILLS } from '../flood.ts';

const FIRE = 0xff9a48;
const flicker = (f: Frame, k: number) => 1 + 0.16 * Math.sin(f.t * 11 + k * 5) + 0.1 * Math.sin(f.t * 23 + k);
const DEATH = 21;
/** Fires that stand in the bed and on the banks: where, on the ground as it is there, and whether the crest reaches them. A basket finds the ground by itself, its flame does not: at -44 the one below the dam burned 1.2 m down in the gravel. */
const FIRES: [at: Vec3, wet: boolean][] = [
  [[472.4, -42.77, 62], true], [[462.4, -42.84, 74], true], [[474.6, -42.83, 86], true],
  [[451.4, -41.5, 114.6], false], [[481.5, -41.6, 121], false], [[461.5, -41.74, 136.5], false], [[420, -41.62, 137.5], false], [[441.5, -41.4, 163], false],
];

/** The course as the simulation has it at this moment: what stands, what moves, what is gone. */
const works = new Course(course), [WAGON, STANDARD, ADRIFT, DOOR] = ['wagon', 'mast', 'adrift', 'door'].map((id) => works.piece(id));
/** Yaw, pitch and roll of a rotation, column by column, in the order the stage turns things. */
const angles = (r: ArrayLike<number>) => ({ yaw: Math.atan2(r[6], r[8]), pitch: Math.asin(-Math.max(-1, Math.min(1, r[7]))), roll: Math.atan2(r[1], r[4]) });
/** Where the river stands now, dammed, let go or over the lawns. */
const surface = (f: Frame) => RIVER - Math.min(0, f.s.flood?.drawdown ?? 0);
/** The front of the wave has been here. */
const drowned = (f: Frame, z: number) => f.has('lake/rises') || (f.has('dam/breaks') && (f.s.flood?.frontZ ?? 0) > z);

/** What one length of the wall breaks into. */
const SPLIT: Model[] = ['plank', 'damPost', 'plank', 'propTimber', 'shield', 'plank'];
/** Where the wall lets water through: x along it, how far below the river behind it, and how thick. In the seams between the bays, and two in the middle of one. */
const LEAKS: [x: number, down: number, size: number][] = [[457.8, 0.12, 0.2], [461.2, 0.35, 0.3], [462.9, 0.7, 0.18], [466.3, 0.3, 0.26], [467.4, 0.62, 0.32], [470.7, 0.1, 0.22]];
function workingAt(f: Frame, at: Vec3) {
  const to = f.s.objective?.target;
  return f.is('dam') && to && Math.hypot(at[0] - to[0], at[2] - to[2]) < 1;
}
function dam(f: Frame) {
  const age = f.age('dam/breaks'), shaking = f.has('wave/birds') ? 0.045 : f.has('dam/groan') ? 0.012 : 0;
  // The bays, the middle first. Each of them leans, turns and goes with the water.
  for (const [k, at] of bays.entries()) {
    const t = age < 0 ? -1 : age - Math.abs(k - 2.5) * 0.6 + 0.3;
    if (t > 2.6) continue;
    const u = Math.max(0, t), model = (['damBayA', 'damBayB', 'damBayC'] as const)[(k * 2 + (k >> 1)) % 3];
    f.put('bay' + k, model, [at[0] + shaking * Math.sin(f.t * 31 + k), at[1] - 1.35 - 0.5 * u * u, at[2] + 3.4 * u * u], { pitch: 0.75 * u, yaw: 0.35 * u * Math.sin(k * 3), roll: 0.3 * u * Math.sin(k * 7), far: 210 });
  }
  // Each bay tears as it tips: boards, a post, whatever stood against it. They fly, and the water has them.
  if (age >= 0) for (const [k, at] of bays.entries()) for (const [i, model] of SPLIT.entries()) {
    const t = age - Math.abs(k - 2.5) * 0.6 + 0.15 - 0.09 * i, n = k * 7 + i;
    if (t < 0 || t > 1.7) continue;
    const y = at[1] + 0.9 - 0.5 * i + (2.6 + 1.7 * Math.sin(n * 1.9)) * t - 4.9 * t * t;
    if (y > -44) f.put('split' + n, model, [at[0] + 1.3 * Math.sin(n * 2.7) + 1.8 * Math.sin(n * 1.3) * t, y, at[2] + 0.4 + (5.5 + 2.5 * Math.cos(n)) * t], { yaw: n + 3 * t * Math.sin(n), pitch: (4 + 2 * Math.sin(n * 3)) * t, roll: 3 * t * Math.cos(n * 2), far: 170 });
  }
  if (age > 2.6) return;
  // Two fire baskets on it. They are what one sees from the lawn, ninety metres away.
  // At the edge over the water: in the middle a rider who comes along the planks went through them.
  for (const [k, x] of [458.2, 470.4].entries()) {
    if (age > 0.4 + k * 0.6) continue;
    f.put('basket' + k, 'fireBasket', [x, crownY, damZ + 0.42], { far: 210 });
    f.put('basketBlaze' + k, 'torchFire', [x, crownY + 1.12, damZ + 0.42], { size: f.is('drum') ? 0.8 : 1.35, far: 260 });
    f.light('basketFire' + k, [x, crownY + 2.1, damZ + 0.4], (f.is('drum') ? 1500 : 3000) * flicker(f, k), 22, FIRE, 210);
  }
  // It leaks from the first look at it, long before anybody says a word: a jet out of every seam, at the height the river stands behind it, and the
  // more the wall groans the harder. Whoever comes down the path sees that this is not a fence.
  if (age < 0 && !f.is('drift', 'after')) for (const [k, [x, down, size]] of LEAKS.entries()) {
    const more = f.has('dam/burst') ? 1.5 : f.has('dam/groan') ? 1.3 : 1;
    f.put('leak' + k, 'gush', [x, RIVER - down, damZ + 0.62], { size: size * more * (1 + 0.05 * Math.sin(f.t * 5.3 + k * 2.1)), height: size, yaw: 0.22 * Math.sin(k * 2.7), far: 150 });
  }
  // The one in the middle, as thick as a leg, low down where the mud is. It has been there all evening.
  if (!f.has('pin/out')) {
    // Both hands round it, one on each side, just behind the iron at its end. It comes out with them, and goes the rest of the way when the wall lets go of it.
    f.handled('pin', 'dropPin', { use: 'pin', done: false, hold: [[-0.15, 0.03, 0.47], [0.15, 0.03, 0.47]], round: [0, 0, 1], under: false, part: 1, pose: (k) => ({ position: [PIN[0], PIN[1] + 0.1, PIN[2] - 0.15 + 0.22 * k], yaw: 0, roll: k * 0.12 * Math.sin(f.t * 9) }) }, { far: 130 });
    if (f.active('pin')) f.light('pinLight', [PIN[0], PIN[1] + 0.9, PIN[2] + 0.9], 900, 7, 0xffc887, 120);
  } else if (f.has('dam/burst')) {
    // What was behind it, and more of it every second.
    const full = clamp(f.age('dam/burst') / 4.2);
    // The first is there at once, as thick as an arm and white, and goes over his head. The two beside it are as thick as a man.
    for (const [i, x] of [0, -1.5, 1.7].entries()) { const t = f.age('dam/burst') - 1.9 * Math.min(1, i) - 0.5 * Math.max(0, i - 1); if (t > 0 && age < 0.5) f.put('burst' + i, 'gush', [PIN[0] + x, PIN[1] + 0.2 + 0.35 * i, PIN[2] - 0.5], { size: (i ? 1.25 : 0.8 + 0.5 * full) * clamp(0.35 + t * 3), height: 1.25, yaw: 0.16 * x, pitch: i ? -0.12 : -0.5 + 0.3 * full, far: 190 }); }
  }
  for (const [k, at] of wedges.entries()) {
    if (f.active('wedge' + k)) {
      const worked = f.s.objective?.id === 'dam' && f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 3.6) ? (f.s.objective.progress ?? 0) : 0;
      // It holds, and one sees that it is hard for it. Under it the water comes through.
      const trembles = f.is('bed', 'dam') ? 0.007 * Math.sin(f.t * 27 + k * 2) * (0.6 + 0.4 * Math.sin(f.t * 1.7 + k)) : 0;
      if (f.is('bed', 'dam')) f.put('seep' + k, 'gush', [at[0] + 0.3, Math.min(at[1] - 0.45, RIVER - 0.1), damZ + 0.62], { size: 0.15 + 0.12 * worked, height: 0.2, yaw: 0.3, far: 110 });
      f.put('wedge' + k, (['oakWedge', 'damBrace', 'damPost'] as const)[k], at, { roll: trembles + worked * (k ? 0.03 : 0.12) * Math.sin(f.t * (k ? 9 : 21)), pitch: k === POST ? -0.12 * worked : 0, far: 130 });
      if (f.is('bed', 'dam')) {
        // Keep all three ways usable. Put the strongest light at the
        // piece they are working on, unless they need timber or the bus.
        const next = workingAt(f, at);
        f.light('wedgeLight' + k, f.at(at, 0, 0.7, 0.5), next ? 3600 : 260, next ? 6 : 4.5, 0xffc887);
      }
    } else if (f.has('dam/jet' + k)) {
      const out = clamp(f.age('dam/jet' + k) / 1.5);
      f.put('jet' + k, 'gush', [at[0], at[1] - 0.85, at[2] - 0.35], { size: 0.45 + 0.45 * out, height: 0.9, yaw: 0.08 * Math.sin(k * 5), far: 160 });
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
  if (works.state.gone.includes(STANDARD)) return;
  const pose = works.poseAt(STANDARD, f.s.tick), wagon = works.pose(WAGON, f.s.tick), lie = angles(pose.r), falls = f.age('mast/falls'), blown = falls > 0 ? clamp(falls / 2) : 0;
  const under = drowned(f, wagon.p[2]);
  for (let i = 0; i < 3; i++) {
    const sway = 0.09 * Math.sin(f.t * 1.9 + i * 0.8) + 0.05 * Math.sin(f.t * 4.3 + i) - 0.7 * blown * Math.abs(Math.sin(f.t * 5 + i));
    f.put('standard' + i, i === 1 ? 'warClothMiddle' : 'warCloth', toWorld(pose, [(i - 1) * 0.94, MAST - 0.56, 0.02 * (i % 2)]), { ...lie, pitch: lie.pitch + sway, far: 330 });
  }
  if (under) return;
  // The big drum looks up the bed, towards the dam. Rain jumps off its skin at every stroke, and there are fifty between two.
  const beat = f.age('drum/beat'), ours = f.has('drum') && f.recent('drum/beat', 1.6), hit = beat >= 0 ? Math.max(0, 1 - beat / 0.35) : 0, skin = toWorld(wagon, [0, 1.04, -1.25]), side = angles(wagon.r).yaw;
  f.put('warDrum', 'bigDrum', skin, { yaw: side, size: 1 + 0.012 * hit * Math.sin(f.t * 60), far: 150 });
  if (hit > 0) for (let i = 0; i < 5; i++) f.put('skinRain' + i, 'spray', f.at(skin, 0.5 * Math.sin(i * 2.5), 1 + 0.4 * Math.cos(i * 2.5), -0.6 - 0.7 * (1 - hit), side), { size: 0.3 + 0.3 * (1 - hit), far: 60 });
  if (!ours) for (const k of [0, 1]) f.put('mallet' + k, 'drumBeater', f.at(skin, 0.75 - 0.2 * k, 0.03, -0.62, side), { yaw: side + 1.2 + 0.3 * k, far: 50 });
  else for (const [k, p] of f.s.players.filter((q) => Math.hypot(q.position[0] - skin[0], q.position[2] - skin[2]) < 4.2).slice(0, 2).entries()) for (const s of [-1, 1]) {
    // One arm after the other, over the shoulder.
    const up = Math.max(0, Math.sin((beat / 1.5) * Math.PI + (s + 1) * 0.6 + k)), yaw = face(p.position, skin);
    f.put('mallet' + k + s, 'drumBeater', f.at(p.position, 0.28 * s, 1.15 + 0.45 * up, -0.35, yaw), { yaw, pitch: 0.9 * up - 0.1 });
  }
  const at = toWorld(wagon, [0, 1.04, 1.45]);
  f.put('wagonFire', 'fireBasket', at, { yaw: 0.4, size: 0.8, far: 170 });
  // Somebody throws the rest of the wood on it when it is about the drum.
  const high = f.is('drum') ? 1.4 : 1;
  f.put('wagonBlaze', 'torchFire', f.at(at, 0, 0.92), { size: 1.05 * high, far: 260 });
  f.light('wagonLight', f.at(at, 0, 2), 3200 * high * flicker(f, 17), 19, FIRE, 230);
}
/** The crossbows on the banks have a fire of their own beside them. One sees them from the dam before one hears them. */
function posted(f: Frame) {
  for (const [k, { id, at: [x, y, z] }] of nests.entries()) {
    if (!f.has('fire/' + id) || f.has('lake/rises')) continue;
    const at: Vec3 = [x + (k ? 1.7 : -1.7), y, z + 0.6];
    f.put('nestFire' + k, 'fireBasket', at, { ground: true, far: 170 });
    if (f.has('dam/breaks')) continue;
    f.put('nestBlaze' + k, 'blaze', f.at(at, 0, 1.2), { size: 0.7, far: 240 });
    f.light('nestLight' + k, f.at(at, 0, 1.9), 2400 * flicker(f, k + 31), 15, FIRE, 200);
  }
}
/** The fires at both ends of their bridge, and one on the length that floats away with it. It is what one swims towards. */
function crossing(f: Frame) {
  const pose: Pose = works.poseAt(ADRIFT, f.s.tick), age = f.age('bridge/breaks'), up = age < GONE.adrift - 0.8;
  const west = !f.has('bridge/struck'), fires: [at: Vec3, on: boolean][] = [[across(BANK + 3.1, -42, -3.9), true], [across(-11.4, -41.6, 2.6), west], [toWorld(pose, [1.6, 0, 1.25]), up]];
  for (const [k, [at, on]] of fires.entries()) {
    if (!on || f.has('lake/rises')) continue;
    f.put('bridgeFire' + k, 'fireBasket', at, { ground: k < 2, size: k < 2 ? 1 : 0.7, far: 180 });
    f.put('bridgeBlaze' + k, 'torchFire', f.at(at, 0, k < 2 ? 1.12 : 0.8), { size: k < 2 ? 1.1 : 0.8, far: 260 });
    // Seen from far they are what one swims towards. When the bridge is in pieces he is right below them, and they would bleach the river. At the look back it is about what lies beyond it.
    f.light('bridgeLight' + k, f.at(at, 0, 1.9), (k === 0 && f.has('moment/lookback') ? 700 : age < 0 ? 2700 : k === 2 ? 700 : 1200) * flicker(f, k + 21), age < 0 ? 17 : 11, FIRE, 220);
  }
}

/** Where the wave is in this picture, in metres down the bed. The simulation says it thirty times a second; between two of those it rolls on. */
const rolls = { s: 0, tick: -1, target: 0, speed: 0, clock: 0 };
function rolling(f: Frame, depth: number) {
  // From the depth of the front to a place down the bed.
  let s = 0;
  while (s < 205 && down(s).z < depth - 1) s += 1.5;
  if (s > 0) { const a = down(s - 1.5).z, b = down(s).z; s -= 1.5 * Math.max(0, Math.min(1, (b - depth + 1) / Math.max(0.01, b - a))); }
  const now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, now - rolls.clock));
  rolls.clock = now;
  if (rolls.tick < 0 || f.s.tick < rolls.tick || Math.abs(s - rolls.s) > 5) Object.assign(rolls, { s, target: s, speed: 8, tick: f.s.tick });
  if (f.s.tick > rolls.tick) { rolls.speed += (Math.min(24, Math.max(0, (s - rolls.target) * 30 / (f.s.tick - rolls.tick))) - rolls.speed) * 0.25; rolls.target = s; rolls.tick = f.s.tick; }
  rolls.s = Math.max(rolls.s, rolls.s + rolls.speed * dt + (rolls.target - rolls.s) * Math.min(1, 6 * dt));
  return rolls.s;
}
/** What it has torn along: on its face, over its lip and behind it. */
const LOAD: Model[] = ['plank', 'cart', 'shield', 'damBrace', 'plank', 'crate', 'torchPole', 'plank', 'kayak', 'shield', 'propTimber', 'plank', 'crate', 'shield', 'damPost', 'plank', 'table', 'torchPole'];
/** Those of them that still burn, on its back and not under it: the light of the camp goes down the river with him. */
const DEEP: Partial<Record<Model, number>> = { cart: 0.75, table: 0.45, crate: 0.3, tent: 0.45, kayak: 0.12, cooler: 0.15, drum: 0.3 };
const BURNS = [[2.6, -0.35], [5.4, 0.45], [9.5, -0.1]] as const;
const THROWN: Model[] = ['cart', 'shield', 'crate', 'shield', 'plank', 'drum', 'shield', 'cart', 'propTimber', 'shield', 'table', 'plank'];
/** What drifts over the lawns when they look back. */
const FIELD: Model[] = ['shield', 'plank', 'damPost', 'torchPole', 'shield', 'tent', 'plank', 'kayak', 'shield', 'damBrace', 'torchPole', 'drum', 'shield', 'plank', 'warCloth', 'crate', 'plankDoor', 'torchPole', 'shield', 'tube', 'plank', 'shield', 'cart', 'damPost', 'torchPole', 'shield', 'plank', 'tent'];
/** White, higher than a man, with everything in it they had. The river behind it is drawn by the terrain. */
/** What drifts goes round the players and never through them. */
function round(f: Frame, at: Vec3, far: number): Vec3 {
  for (const p of f.s.players) {
    const x = at[0] - p.position[0], z = at[2] - p.position[2], d = Math.hypot(x, z);
    if (d < far && Math.abs(at[1] - p.position[1] - 0.8) < 2) at = [p.position[0] + (d > 0.01 ? x / d : 1) * far, at[1], p.position[2] + (d > 0.01 ? z / d : 0) * far];
  }
  return at;
}
/**
 * Cold water against warm fire. While it is about the river the picture is cold and clear, and only what a torch reaches is warm. It takes a second and a half,
 * and the acts after it have the brown evening back.
 */
const COLD = { warmth: -0.16, tint: 0, saturation: 0.92, stops: -0.05, haze: 0.8, navy: 0.55, shadows: [-0.012, 0.001, 0.02], highlights: [0.004, 0.003, -0.002] } as const;
const chill = { k: 0, clock: 0 };
function cools(f: Frame) {
  const now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, now - chill.clock)), want = f.is('water') ? 1 : 0, k = Math.abs(want - chill.k) < 0.004 ? want : chill.k + (want - chill.k) * (1 - Math.exp(-dt / (want ? 1.5 : 6))), usual = GRADES['07'];
  chill.clock = now;
  if (k === chill.k) return;
  chill.k = head.cold = k;
  const at = (a: number, b: number) => a + (b - a) * k, three = (a: readonly number[], b: readonly number[]) => a.map((v, i) => at(v, b[i])) as [number, number, number];
  render.setGrade({ warmth: at(usual.warmth, COLD.warmth), saturation: at(usual.saturation, COLD.saturation), stops: at(usual.stops, COLD.stops), haze: at(usual.haze, COLD.haze), navy: at(usual.navy, COLD.navy), shadows: three(usual.shadows, COLD.shadows), highlights: three(usual.highlights, COLD.highlights) });
}
/** Lightning, where the mission wants it: behind the wave as they see it who run from it, and at the end over the drowned field. */
const strikes = { last: -1 };
function storms(f: Frame) {
  bolt.kept = f.has('bed/turns') && !f.has('lake/rises');
  for (const cue of ['storm/strikes/0', 'storm/strikes/1', 'storm/strikes/2', 'storm/last']) {
    const tick = f.cues.get(cue);
    if (tick === undefined || tick <= strikes.last || !f.recent(cue, 0.5)) { if (f.s.tick < strikes.last) strikes.last = -1; continue; }
    strikes.last = tick;
    const field = cue === 'storm/last', him = f.s.players.find((p) => p.health > 0)?.position ?? PIN, to = down(Math.max(0, along(him[0], him[2]).s - 14));
    // A little beside the middle of the picture: in the middle he would stand before it.
    const x = field ? 0.29 : to.x - him[0], z = field ? -0.96 : to.z - him[2], long = Math.hypot(x, z) || 1, C = Math.cos(field ? 0 : 0.17), S = Math.sin(field ? 0 : 0.17);
    Object.assign(bolt, { asked: bolt.asked + 1, x: (x * C - z * S) / long, z: (x * S + z * C) / long, up: field ? 0.42 : 0.3, long: field ? 2 : 0.4 });
  }
}
function wave(f: Frame) {
  const age = f.age('dam/breaks'), front = f.s.flood?.frontZ ?? 0;
  head.on = false;
  if (age < 0) { rolls.tick = -1; return; }
  if (f.s.flood && f.s.flood.drawdown > 0 && age > 0.25 && front < 262) {
    // It stands up in the gap first, behind the bays that fall.
    const s = rolling(f, Math.max(44.6, front)), w = down(s), up = clamp((age - 0.25) / 1.5), rise = 2.7 * (1 - up) * (1 - up), yaw = Math.atan2(-w.dx, -w.dz), size = w.half + SPILLS + 1.2 * clamp(1 - s / 6);
    const at: Vec3 = [w.x + w.dx * 1.6, -43.8 - rise, w.z + w.dz * 1.6];
    Object.assign(head, { on: true, x: w.x, z: w.z, dx: w.dx, dz: w.dz });
    f.put('bore', 'bore', at, { yaw, size, far: 300 });
    f.put('crest', 'crest', at, { yaw, size, far: 260 });
    if (up > 0.6) for (const [i, model] of LOAD.entries()) {
      // Each goes round by itself: up the face, over the lip, back under. Never two at the same place.
      const turn = (f.t * (0.28 + 0.038 * (i % 5)) + i * 0.618) % 1;
      const rise = Math.min(1, turn / 0.58), sink = Math.max(0, (turn - 0.58) / 0.42);
      const side = 0.8 * Math.sin(i * 2.4 + 0.35 * Math.sin(f.t + i)), off = w.half * side;
      // It rolls up the sloping face, then turns over and sinks. Both ends of the cycle are underwater.
      const ahead = 1.6 + 3.35 * (1 - rise) - sink * 5.4, lift = (1.1 - 0.26 * side * side) * (1.27 - 0.27 * rise) * rise;
      const y = -43.8 + 3.16 * lift - 3.95 * sink - (DEEP[model] ?? 0.22) - 1.6 * Math.max(0, 1 - rise * 5) + 0.27 * Math.sin(f.t * 5 + i);
      const at: Vec3 = [w.x + w.dx * ahead - w.dz * off, y, w.z + w.dz * ahead + w.dx * off];
      f.put('load' + i, model, round(f, at, 1.5), { yaw: yaw + i * 1.7 + 0.55 * Math.sin(f.t * 1.4 + i), pitch: 0.55 * Math.sin(f.t * 3.1 + i), roll: i + 2 * Math.PI * turn, clear: 2.6, far: 200 });
    }
    // It throws what it has picked up: over its lip, before the sky, and down again before its foot. One thing every 0.8 s, for as long as somebody runs from it.
    if (up > 0.6 && !f.has('wave/takes')) for (let k = 0; k < 2; k++) {
      const clock = f.t / 1.6 + k * 0.5, n = Math.floor(clock) * 2 + k, t = (clock % 1) * 1.6, d = down(s + 0.2 + 1.3 * t), off = d.half * 0.7 * Math.sin(n * 2.4), model = THROWN[n % THROWN.length], heavy = (DEEP[model] ?? 0) > 0.4;
      // What is light flies. A cart only heaves up out of the lip and goes under again: a metre above the water it hung in the air like a toy.
      const y = heavy ? -42.5 + 3.4 * t - 4.9 * t * t : -41.6 + 5.6 * t - 4.9 * t * t;
      if (y < -43.6) continue;
      f.put('thrown' + k, model, round(f, [d.x - d.dz * off, y, d.z + d.dx * off], 1.9), { yaw: n * 1.7 + 1.1 * t, pitch: (n % 2 ? 2.6 : -2.1) * (heavy ? 0.4 : 1) * t, roll: 1.9 * t * Math.sin(n * 3.1), clear: 2.6, far: 200 });
    }
    if (up > 0.6) for (const [i, [back, side]] of BURNS.entries()) {
      if (s - back < 2) continue;
      const d = down(s - back), off = d.half * side, y = -43.8 - (i === 1 ? DEEP.crate! : DEEP.cart!) + mix([0, 2.7, 0], [0, 1.5, 0], clamp((back - 2) / 7))[1] + 0.12 * Math.sin(f.t * 2.3 + i * 2), at = round(f, [d.x - d.dz * off, y, d.z + d.dx * off], 2.1);
      f.put('burns' + i, i === 1 ? 'crate' : 'cart', at, { yaw: i * 2 + 0.4 * f.t, pitch: 0.25 * Math.sin(f.t * 1.7 + i), roll: 0.3 * Math.cos(f.t * 1.4 + i), clear: 3.2, far: 200 });
      f.put('burnsFire' + i, 'torchFire', [at[0], y + (i === 1 ? 0.75 : 1), at[2]], { size: 1.5, clear: 3.2, far: 240 });
      // Right beside him it would bleach the water and his face.
      const away = Math.min(...f.s.players.map((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2])));
      f.light('burnsLight' + i, [at[0], y + 1.7, at[2]], (f.has('wave/takes') ? 1300 : 2600) * flicker(f, i) * Math.max(0.12, clamp((away - 1.5) / 7)), f.has('wave/takes') ? 13 : 18, FIRE, 240);
    }
  }
  // Those who run with a torch are beside him: he is the one of three hundred whom one knows.
  if (f.has('bed/turns') && !f.has('wave/takes')) for (const p of f.s.players) if (!p.stunt && p.health > 0) { const { dx, dz } = down(along(p.position[0], p.position[2]).s); f.light('runs' + p.id, [p.position[0] + dx * 1.7 - dz * 0.9, p.position[1] + 2.25, p.position[2] + dz * 1.7 + dx * 0.9], 300 * flicker(f, p.id + 3), 5, 0xffc490, 120); }
  // Each of them has something to hold on to.
  for (const p of f.s.players) if (p.stunt?.kind === 'swept' && course.lines![p.stunt.on].afloat) f.put('beam' + p.id, 'propTimber', p.position, { carrier: p.id, hugged: true, size: 0.62 });
  // The look back: it comes out of the bed and over the lawns, and what it brings goes round slowly between the trees. Four pieces still burn, one of them below the elm with the men in it.
  if (f.has('moment/lookback') && !f.has('lake/rises')) {
    const t = f.age('moment/lookback'), y = surface(f);
    for (const [i, model] of FIELD.entries()) {
      const s = 88 + ((i * 37) % 92), d = down(s), off = (i % 2 ? 1 : -1) * (d.half * 0.4 + ((i * 53) % 100) * 0.16), near = i === 2, x = near ? 443 + 0.3 * t : d.x - d.dz * off + d.dx * 0.35 * t, z = near ? 192.4 + 0.12 * t : d.z + d.dx * off + d.dz * 0.35 * t, flat = model === 'shield' || model === 'tube' || model.startsWith('warCloth');
      f.put('field' + i, model, [x, y - (DEEP[model] ?? 0) + 0.03 * Math.sin(f.t * 1.6 + i), z], { yaw: i * 2.1 + 0.1 * f.t * (i % 2 ? 1 : -1), pitch: flat ? 1.5 : 0.1 * Math.sin(f.t * 0.9 + i), roll: model === 'torchPole' ? 1.5 : 0.08 * Math.cos(f.t + i), far: 240 });
      if (i % 7 !== 2) continue;
      f.put('fieldBlaze' + i, 'torchFire', [x, y + 0.08, z], { size: 0.9, far: 260 });
      f.light('fieldLight' + i, [x, y + 0.9, z], 1900 * flicker(f, i), 15, FIRE, 240);
    }
  }
  if (!f.has('wave/after')) return;
  // Slow, brown, and it has everything they had.
  const things: Model[] = ['shield', 'helmet', 'kayak', 'plank', 'shield', 'drum', 'plank', 'warCloth', 'tube', 'shield', 'propTimber', 'helmet', 'plank', 'cooler', 'shield', 'boot', 'plank', 'warClothMiddle'];
  for (const [i, model] of things.entries()) {
    const s = 24 + ((i * 10 + f.age('wave/after') * 1.5) % 180), d = down(s), off = d.half * 0.62 * Math.sin(i * 3.7);
    const flat = model === 'shield' || model === 'tube' || model.startsWith('warCloth');
    f.put('adrift' + i, model, [d.x - d.dz * off, surface(f) + 0.03 - 0.0022 * (d.z - 42) + 0.03 * Math.sin(f.t * 1.7 + i), d.z + d.dx * off], { yaw: i * 2 + 0.22 * f.t * (i % 2 ? 1 : -1), pitch: flat ? 1.5 : 0.06 * Math.sin(f.t + i), roll: model === 'drum' ? 1.45 : model === 'helmet' ? 2.6 : 0.05 * Math.sin(f.t * 1.3 + i), far: 140 });
  }
}

// ---- Life. What the men of ../../../../content/missions/07-high-water/life.ts have in their hands, and what lies about
interface Man { at: Vec3; yaw: number; anim: string; floats?: boolean }
/** Everybody with something else to do, by his number. Those too far away to be sent are missing. */
function folk(f: Frame) {
  const a = f.s.soldiers, last = first('gang') + 3, men = new Map<number, Man>();
  for (let i = 0; i < a.count; i++) { const n = a.id[i] - 1; if (n >= MEN && n < last && a.anim[i] !== DEATH) men.set(n, { at: [a.x[i], a.y[i], a.z[i]], yaw: a.yaw[i], anim: ANIMS[a.anim[i]], floats: gestured(a, i) === MORE.float }); }
  return men;
}
const TOW = 1;
/** The man with the lamp, the men at the post, the timber on somebody's shoulder, and the chain. */
function pins(f: Frame) {
  if (f.has('dam/breaks')) return;
  const men = folk(f), he = men.get(first('watch')), gang = first('gang');
  if (he && !f.has('life/watch/over')) {
    // The light on the crown says when he looks. It is there a moment before he is.
    const hand = f.at(he.at, 0.3, he.anim === 'spot' ? 1.05 : 0.85, he.anim === 'spot' ? -0.7 : -0.25, he.yaw), looks = he.anim === 'spot';
    f.put('watchLamp', 'lamp', hand, { far: 90 });
    f.light('watchFire', f.at(hand, 0, looks ? -0.5 : 0.2, looks ? -1.6 : 0, he.yaw), looks ? 1500 * flicker(f, 5) : 220, looks ? 8 : 5, 0xffd9a0, 150);
  }
  // Two of them hold a beam against the post, for as long as all three believe in it.
  if (men.has(gang + 1) && !f.has('life/gang/over') && f.active('wedge2')) f.put('gangBeam', 'propBeam', [wedges[POST][0] + 1.25, crownY + 0.75, damZ + 0.5], { yaw: 1.35, pitch: 0.42 + 0.02 * Math.sin(f.t * 3), far: 90 });
  f.put('timberPile', 'timberPile', PILE, { ground: true, yaw: 0.7, far: 110 });
  f.lamp('pileLamp', f.at(PILE, -1, 0.05, -0.6), true, workingAt(f, PILE) ? 470 : 120);
  for (const p of f.s.players) if (f.has('plank/up/' + p.id) && !(f.age('plank/down/' + p.id) >= 0 && f.age('plank/down/' + p.id) <= f.age('plank/up/' + p.id))) f.put('timber' + p.id, 'propBeam', p.position, { carrier: p.id, falls: true });
  // From the brace to the bus. What was a brace a moment ago goes behind it over the lawn.
  const bus = f.s.vehicles.find((v) => v.kind === 'bus');
  if (!bus) return;
  const [qx, qy, qz, qw] = bus.rotation, nose = Math.atan2(2 * (qw * qy + qx * qz), 1 - 2 * (qy * qy + qx * qx));
  const back = (d: number, y: number): Vec3 => [bus.position[0] + Math.sin(nose) * d, bus.position[1] + y, bus.position[2] + Math.cos(nose) * d], rear = back(5.05, 0.55), out = f.age('tow/out');
  // The chain is hard to follow in the rain. Light its far end on
  // the rear bumper only while the bus is the way to pull the brace.
  if (bus.health > 0 && f.active('wedge' + TOWED) && workingAt(f, bus.position))
    f.light('towLamp', back(5.45, 0.85), 420, 6, 0xff8836);
  if (f.active('wedge' + TOWED)) { const ring = f.at(wedges[TOWED], 0.2, 0.12, -0.05), long = Math.hypot(rear[0] - ring[0], rear[2] - ring[2]); rope(f, 'chain', ring, rear, Math.max(0.02, 0.9 - 0.06 * long), 'towChain', 18); }
  else if (out >= 0) {
    const log = back(8.4, 0.1), jump = 0.25 * Math.max(0, 1 - out) * Math.abs(Math.sin(out * 9));
    f.put('dragged', 'damBrace', [log[0], log[1] + 0.2 + jump, log[2]], { ground: out > 1, yaw: nose, pitch: 1.15, far: 110 });
    rope(f, 'chain', rear, back(7.3, 0.3), 0.12, 'towChain', 4);
  }
}
/** A rope from here to there, hanging a little. */
function rope(f: Frame, key: string, a: Vec3, b: Vec3, slack: number, model: Model = 'tow', most = 9) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.min(most, Math.max(1, Math.ceil(long / TOW)));
  const on = (t: number): Vec3 => { const p = mix(a, b, t); return [p[0], p[1] - slack * 4 * t * (1 - t), p[2]]; };
  for (let i = 0; i < n; i++) { const p = on(i / n), q = on((i + 1) / n), d = Math.hypot(q[0] - p[0], q[2] - p[2]); f.put(key + i, model, mix(p, q, 0.5), { yaw: Math.atan2(q[0] - p[0], q[2] - p[2]), pitch: -Math.atan2(q[1] - p[1], d), size: (Math.hypot(d, q[1] - p[1]) / TOW) * 1.02, far: 60 }); }
}
const lie = (f: Frame, key: string, model: Model, [x, z]: readonly [number, number], y: number, opts: Parameters<Frame['put']>[3] = {}) => f.put(key, model, [x, y, z], { ground: true, ...opts });
function life(f: Frame) {
  const men = folk(f), who = (id: string, k = 0) => men.get(first(id) + k), gone = f.has('dam/breaks'), under = (z: number) => drowned(f, z);
  // The ford: one thing after the other, on the shore it has reached.
  const he = who('ford'), lost = f.has('life/shield');
  if (!under(NORTH[1])) {
    f.lamp('fordLamp', [NORTH[0] - 1.9, -42.68, NORTH[1] - 1.1], !gone, 60);
    f.lamp('fordLamp2', [SOUTH[0] + 2.6, -42.83, SOUTH[1] + 1.6], !gone, 60);
    for (let k = 0; k < LOADS; k++) {
      const over = f.has('life/ford/over' + k), up = f.has('life/ford/up' + k), model = (['shield', 'shield', 'coatHeap', 'drum'] as const)[k], size = k === 3 ? 0.55 : 1;
      if (k === 1 && lost) { const t = f.age('life/shield'); if (t < 7) f.put('load/ford1', 'shield', [NORTH[0] - 0.8 + 0.2 * t, -42.8 - 0.23 * t, NORTH[1] + 0.8 * t], { yaw: t, pitch: 0.2 }); continue; }
      if (up && !over) { if (he?.anim === 'carry') f.put('load/ford' + k, model, f.at(he.at, 0, k < 2 ? 1.12 : 1, k < 2 ? 0.26 : -0.36, he.yaw), { yaw: he.yaw, pitch: k < 2 ? 1.45 : 0, size }); else if (he) f.put('load/ford' + k, model, f.at(he.at, 0.5, 0.05, 0, he.yaw), { ground: true, size }); continue; }
      const [x, z] = over ? [SOUTH[0] + 2.5 - 0.7 * k, SOUTH[1] + 0.1 - 0.35 * k] : [NORTH[0] - 1 - 0.5 * k, NORTH[1] - 0.4 - 0.25 * k];
      lie(f, 'load/ford' + k, model, [x, z], -42.6, { yaw: k, pitch: k < 2 ? 0.3 : 0, size });
    }
  }
  // The life jackets: one on whoever has his turn, one on its hook.
  const worn = [0, 1, 2].filter((k) => f.has('life/vest/' + k)).sort((a, b) => f.age('life/vest/' + a) - f.age('life/vest/' + b))[0] ?? 0, him = who('vests', worn);
  if (him) {
    // Lying down, the chest is where the knees were.
    const flat = him.anim === 'knockdown';
    f.put('jacket', 'lifeJacket', f.at(him.at, 0, flat ? 0.3 : him.floats ? 1.13 : 1.22, flat ? 0.55 : him.floats ? 0.36 : 0, him.yaw), { yaw: him.yaw, pitch: flat ? 1.5 : him.floats ? 1.45 : 0, far: 120 });
  }
  if (f.active('life/vest')) { lie(f, 'hook', 'pole', HOOK, -37.7, { size: 0.7 }); f.put('jacketLeft', 'lifeJacket', [HOOK[0], -36.55, HOOK[1]], { yaw: 0.6 }); f.light('hookLight', [HOOK[0], -36.2, HOOK[1] - 0.5], 90, 4, 0xffc887); }
  // The one in the mud, his friends, and the boot that stays.
  if (!under(150)) {
    const deep = who('stuck'), near = who('stuck', 1), far = who('stuck', 2), out = f.has('life/stuck/free'), hole = inBed(MUD, 0, -43.98);
    if (!out && deep && near && far) {
      const pulled = near.anim === 'brace', hand = f.at(near.at, 0, pulled ? 0.95 : 0.55, -0.35, near.yaw);
      rope(f, 'tow/a', f.at(deep.at, 0, 1.25, -0.3, deep.yaw), hand, pulled ? 0.03 : 0.3);
      rope(f, 'tow/b', hand, f.at(far.at, 0, pulled ? 0.95 : 0.5, -0.35, far.yaw), pulled ? 0.02 : 0.2);
    } else if (out) {
      f.put('lostBoot', 'boot', [hole[0], hole[1] + 0.1, hole[2]], { yaw: 1.9, pitch: 0.5 });
      rope(f, 'tow/a', [hole[0] - 0.5, hole[1] + 0.12, hole[2]], inBed(MUD, 3.4, -43.6), 0);
    }
    f.lamp('mudLamp', inBed(MUD - 1.4, 3.6, -43.62), !gone, 75);
  }
  // The table: what holds a dam, for people who have to be shown.
  if (!under(TABLE[1]) || TABLE[0] > 484) {
    const y = -40.21, top = y + 0.825, here: Vec3 = [TABLE[0], top, TABLE[1]], over = f.has('life/table/over'), rebuilt = f.age('life/table/again'), age = (id: string) => { const t = f.age('life/table/' + id); return t < 0 || (rebuilt >= 0 && rebuilt < t) ? -1 : t; };
    lie(f, 'toyTable', 'table', TABLE, y);
    const burst = age('middle'), left = age('left'), right = age('right');
    f.put('toyRiver', 'tableRiver', here, { roll: over ? 0.5 : 0 });
    if (!over) {
      const fall = burst < 0 ? 0 : clamp(burst / 0.35), full = burst >= 0 ? 1 - clamp(burst / 1.4) : f.has('life/table/pour') ? clamp((f.age('life/table/pour') - 1) / 4) : 0;
      f.put('toyDam', 'stickDam', f.at(here, 0, 0.036, 0.14 * fall), { pitch: 1.45 * fall });
      if (full > 0) f.put('toyLake', 'tableWater', f.at(here, 0, 0.035 + 0.07 * full, -0.18), {});
      if (burst >= 0 && burst < 6) f.put('toyFlood', 'tableWater', f.at(here, 0, 0.05, 0.1 + 0.2 * clamp(burst * 2)), { size: 1.05 });
      if (burst >= 0 && burst < 1.1) for (let i = 0; i < 4; i++) f.put('toySpill' + i, 'spray', f.at(here, 0.12 * (i - 1.5), -0.15 - 0.5 * burst, 0.42 + 0.1 * burst), { size: 0.4 });
      for (const [k, [x, t]] of ([[-0.25, left], [0.25, right], [0, burst]] as const).entries()) {
        const off = t < 0 ? 0 : clamp(t / 0.6);
        f.put('toyPeg' + k, 'stickPeg', f.at(here, x + (x || 0.3) * 1.5 * off, 0.03 + 0.12 * Math.sin(off * Math.PI), 0.03 + 0.2 * off), { roll: off * 1.4 });
      }
    }
    f.lamp('toyLamp', f.at(here, -0.5, 0.03, -0.2), true, 130);
  }
  const burnt = f.age('life/wedges');
  if (burnt < 0) lie(f, 'spares', 'wedgeCrate', CRATE, -39.9, { yaw: 0.4 });
  else if (burnt < 240) { const u = clamp(burnt / 3) * (1 - clamp((burnt - 200) / 40)), p: Vec3 = [CRATE[0], -39.86, CRATE[1]]; if (burnt < 150) lie(f, 'spares', 'wedgeCrate', CRATE, -39.9, { yaw: 0.4 }); f.put('sparesBurn', 'torchFire', f.at(p, 0, 0.35), { size: 0.4 + 1.1 * u, far: 200 }); f.light('sparesLight', f.at(p, 0, 1), 2300 * u * flicker(f, 31), 14, FIRE, 160); }
  // Folded, with a helmet on it. The helmets of both, once both have gone.
  lie(f, 'kit', 'kit', HEAP, -39.4, { yaw: 0.7 });
  lie(f, 'kitHelmet', 'helmet', [HEAP[0] + 0.05, HEAP[1]], -39.22, { ground: false, yaw: 2 });
  if (f.has('life/leavers/away')) lie(f, 'kitHelmet2', 'helmet', [HEAP[0] + 0.62, HEAP[1] - 0.4], -39.42, { yaw: 0.4, roll: 1.9 });
  // Small boats. The rain puts out what he has lit, except under the bridge.
  const pray = who('boats');
  for (const [k, [x, z]] of BOATS.entries()) {
    const kept = f.has('life/keep/' + k), crushed = f.has('life/crushed/' + k), y = BOAT_Y[k];
    if (under(z)) {
      // What somebody has kept from the rain goes down the river after all. That is what it was for.
      if (!kept || crushed || !f.has('wave/after')) continue;
      const t = f.age('wave/after'), a = 0.7 * k + 0.045 * t, p = across(-1.5 + (2.6 + 0.45 * k) * Math.cos(a), surface(f) + 0.03 + 0.02 * Math.sin(f.t * 1.4 + k), 3 + (2.2 + 0.4 * k) * Math.sin(a));
      f.put('boat' + k, 'smallBoat', p, { yaw: -a, roll: 0.06 * Math.sin(f.t * 1.7 + k), far: 120 });
      f.put('boatFlame' + k, 'flame', f.at(p, 0, 0.11), { far: 120 });
      f.light('boatLight' + k, f.at(p, 0, 0.35), 70 * flicker(f, k), 4.5, 0xffb060, 110);
      continue;
    }
    if (crushed) { lie(f, 'boat' + k, 'crushedBoat', [x, z], y); continue; }
    // The rain gets to them in the end, and a boat is a boat.
    const level = -42.36 - (f.s.flood?.drawdown ?? 3), swims = level > y, at = swims ? level - 0.015 + 0.008 * Math.sin(f.t * 1.6 + k * 2) : y;
    const lit = kept || DRY.includes(k) || f.recent('life/lit/' + k, 21), yaw = k * 1.7 + (swims ? 0.3 * Math.sin(f.t * 0.23 + k) : 0);
    f.put('boat' + k, 'smallBoat', [x, at, z], { yaw, far: 90 });
    if (!lit) continue;
    const base: Vec3 = [x, at, z];
    f.put('boatFlame' + k, 'flame', f.at(base, 0, 0.11, 0.06, yaw), { far: 120 });
    f.light('boatLight' + k, f.at(base, 0, 0.36), (kept ? 75 : 55) * flicker(f, k), 4, 0xffb060, 110);
  }
  if (pray && pray.anim === 'operate') f.put('taper', 'flame', f.at(pray.at, 0.1, 0.62, -0.42, pray.yaw), {});
  // Four spades, four helmets. The fourth is a cap of the river centre: he was only the one who knew the river.
  for (let k = 0; k < 4; k++) {
    const x = GRAVES[0] - 2.1 + k * 1.4, z = GRAVES[1] - 2.2 + 0.12 * Math.sin(k * 3), y = GRAVE_Y[k];
    lie(f, 'grave' + k, 'grave', [x, z], y, { yaw: 0.05 * Math.sin(k * 5), far: 90 });
    lie(f, 'graveSpade' + k, 'spade', [x, z - 1.15], y, { roll: 0.06 * Math.sin(k * 4), far: 90 });
    if (k < 3) f.put('graveHelmet' + k, 'helmet', [x, y + 1.14, z - 1.15], { yaw: k, roll: 0.12 * Math.sin(k * 7), far: 90 });
    else f.put('graveCap', 'riverCap', [x, y + 1.17, z - 1.15], { yaw: 0.6, roll: 0.14, far: 90 });
    // One of them is always about to go out.
    const kept = f.has('life/candles'), c: Vec3 = [x, y - 0.1, z + 1.25], lit = kept || (Math.floor(f.t / 9) + k) % 4 !== 0 && k !== 2;
    lie(f, 'graveCandle' + k, 'candle', [c[0], c[2]], y);
    if (lit) { f.put('graveFlame' + k, 'flame', f.at(c, 0, 0.1), { size: kept ? 1 : 0.75 + 0.25 * Math.sin(f.t * 5 + k), far: 120 }); if (kept || k !== 1) f.light('graveLight' + k, f.at(c, 0, 0.35), kept ? 95 : 45 * flicker(f, k), kept ? 5 : 3.5, 0xffb060, 110); }
  }
  // Somebody came down the river in the night with a saw, and got as far as this.
  const wedge = wedges[0], sawn = clamp(f.age('life/saw') * 2);
  if (!gone) {
    if (f.active('wedge0') && !f.has('dam/mended0')) f.put('saw', 'bowSaw', f.at(wedge, 0.02, 0.16 - 0.08 * sawn, 0.02), { yaw: 0.35 + (sawn && f.s.objective?.progress ? 0.06 * Math.sin(f.t * 17) : 0), roll: 0.1, far: 60 });
    else f.put('saw', 'bowSaw', [wedge[0] - 0.5, crownY + 0.02, damZ + 0.3], { pitch: 1.5, yaw: 1 });
    const rock = 0.03 * Math.sin(f.t * 1.1), boat: Vec3 = [458.6, -42.2 + rock, 41];
    f.put('hisKayak', 'kayak', boat, { yaw: 1.42 + 0.05 * Math.sin(f.t * 0.5), roll: rock * 2, far: 110 });
    f.put('hisPaddle', 'kayakPaddle', f.at(boat, 0.1, 0.2, 0.1), { yaw: 1.3 });
    f.put('hisFlask', 'flask', [wedge[0] - 0.75, crownY + 0.02, damZ + 0.1], {});
    f.lamp('hisLamp', [wedge[0] - 0.95, crownY + 0.02, damZ - 0.2], f.t % 7 > 0.4, 45);
    rope(f, 'mooring', f.at(boat, 1.4, 0.15, 0), [wedge[0] + 1.6, crownY + 0.05, damZ - 0.5], 0.12);
  }
  town(f);
}
/** The ground at the four spades. The candles stand a hand lower. A test compares it with the ground. */
export const GRAVE_Y = [-39.7, -39.79, -39.88, -39.96];
/** The mud under each boat. A test compares it with the ground. */
export const BOAT_Y = [-44.39, -44.27, -44.46, -44.55, -44.49, -44.55, -44.47, -44.32, -44.33];
/** One of the park's lamps, up to the shade in the water. `dim`: nobody is there any more, and the water is in the wires. */
// The top bar of parkLamp is 1.1 m across with a 7 cm radius.
const onBar = (f: Frame, side: number) => f.at(spot('rice').at, side * 0.4, 0.07, 0, 0.3);
const atBar = (f: Frame, p: Vec3): Vec3 => {
  const [x, , z] = spot('rice').at;
  return Math.hypot(p[0] - x, p[2] - z) < 0.12 ? onBar(f, -1) : [...p];
};
function lampPost(f: Frame, id: 'rice' | 'post', dim: boolean) {
  const [x, top, z] = spot(id).at, foot = id === 'rice' ? -40.63 : -40.98, high = id === 'rice' ? 2.08 : 1.38, low = Math.min(top - high, foot);
  f.put('parkLamp' + id, 'parkLamp', [x, low, z], { size: (top - low) / high, yaw: 0.3, far: 260 });
  f.light('parkLight' + id, [x, top + 2.6, z], dim ? 60 : 900 * (id === 'post' && f.t % 5 < 0.12 ? 0.2 : 1), 15, 0xffd9a0, 260);
}
/** The two from town: someone with a tub, and someone with a rod. */
function town(f: Frame) {
  const people = f.s.people ?? [], her = people.find((p) => p.id === 'gardener'), him = people.find((p) => p.id === 'angler'), wild = f.has('dam/alarm');
  f.notes = f.notes.filter((n) => n.key !== 'person:gardener' && n.key !== 'person:angler');
  if (f.has('lake/rises') && f.s.vehicles.some(v => v.kind === 'glassBoat')) return;
  let plants = 0;
  while (plants < PLANTS && f.has('life/rice/' + (plants + 1))) plants++;
  const up = f.has('life/rice/up'), later = f.has('wave/after') && !up, tub: Vec3 = up ? onBar(f, 1) : [later ? RICE.bank[0] + 0.9 : RICE.tub[0], later ? -41.9 : -41.34, later ? RICE.bank[1] - 0.5 : RICE.tub[1] + 0.9];
  // After the water she sets them where they came from. With hers in it, it is a river again.
  if (up) { f.put('riceTub', 'riceTub', tub, { size: 0.8, far: 160 }); if (!f.has('lake/rises')) lampPost(f, 'rice', false); } else lie(f, 'riceTub', 'riceTub', [tub[0], tub[2]], tub[1]);
  for (let i = 0; i < plants; i++) {
    const back = later && f.age('wave/after') > 4 + i * 3;
    if (back) lie(f, 'rice' + i, 'rice', [RICE.bank[0] - 2.2 - 0.3 * Math.sin(i * 2), RICE.bank[1] - 2.6 + 0.7 * i], -42.1);
    else f.put('rice' + i, 'rice', f.at(tub, 0.2 * Math.cos(i * 1.1), 0.21, 0.2 * Math.sin(i * 1.1)), { yaw: i * 2 });
  }
  if (!later && !up) for (let i = 0; i < 5; i++) lie(f, 'riceHeap' + i, 'rice', [RICE.edge[0] - 0.7 - 0.22 * (i % 3), RICE.edge[1] + 0.4 * i - 0.8], -41.42, { yaw: i, roll: 1.1 });
  if (f.active('life/bucket')) lie(f, 'riceBucket', 'bucket', [RICE.edge[0] + 1.2, RICE.edge[1] + 1.2], -41.4);
  if (her) {
    const [x, y, z] = her.position, by = (p: readonly [number, number]) => Math.hypot(x - p[0], z - p[1]) < 0.35, ducks = f.recent('life/rice/duck', 6), here: Vec3 = up ? atBar(f, her.position) : [x, y, z];
    const at = by(RICE.edge) ? 'edge' : by(RICE.tub) ? 'tub' : by(RICE.bank) ? 'bank' : '';
    const back = at === 'bank' && later, pose = up ? 'point' : ducks ? 'hide' : at === 'edge' && f.recent('life/bucket', 3) ? 'help' : at === 'edge' || at === 'tub' || back ? 'tend' : at === 'bank' ? 'wait' : wild ? 'run' : 'carry';
    const goes = trail(f, 'gardener', here), yaw = up ? face(here, across(0, y, 0)) : at === 'edge' ? face(here, [RICE.edge[0] - 1, y, RICE.edge[1] + 0.3]) : at === 'tub' ? face(here, tub) : at === 'bank' ? face(here, later ? [RICE.bank[0] - 2.2, y, RICE.bank[1]] : [434, y, 190]) : goes;
    f.actor('person:gardener', 'nurse', here, pose, yaw);
    if (pose === 'carry') f.put('riceArm', 'rice', f.at(here, 0, 0.95, -0.35, yaw), { yaw, pitch: 0.9, size: 1.2 });
    if (!later) f.light('riceLight', f.at(here, 0.1, 1.5, -0.4, yaw), ducks ? 0 : 55, 3.5, 0xdfe8ff);
  }
  if (him) {
    const [x, y, z] = him.position, here: Vec3 = [x, y, z], pool = Math.hypot(x - ANGLER.pool[0], z - ANGLER.pool[1]) < 1.6, seat = Math.hypot(x - ANGLER.seat[0], z - ANGLER.seat[1]) < 0.4, west = Math.PI / 2;
    if (!pool) lie(f, 'hisCooler', 'cooler', [ANGLER.seat[0] + 0.9, ANGLER.seat[1] + 0.75], -40.3, { yaw: 0.3 });
    if (!pool) f.lamp('anglerLamp', [ANGLER.seat[0] + 0.9, -39.86, ANGLER.seat[1] + 0.7], true, 90);
    if (f.active('life/cup')) f.put('hisCup', 'tinMug', [ANGLER.seat[0] + 1.1, -39.86, ANGLER.seat[1] + 0.85], {});
    if (seat || pool) {
      const door = works.poseAt(DOOR, f.s.tick), facing = angles(door.r);
      const yaw = pool ? facing.yaw + Math.PI : west, u = f.t % 44, hush = f.recent('life/angler/hush', 7), bite = u > 33 && u < 41 && !wild;
      if (pool) {
        if (!f.has('lake/rises')) f.put('frontDoors', 'frontDoors', door.p, { ...facing, far: 260 });
        f.put('hisChair', 'chair', here, { yaw, far: 120 });
      } else lie(f, 'hisChair', 'chair', [x, z], y + 0.05, { yaw });
      f.actor('person:angler', 'elder', here, hush ? 'point' : wild && !pool ? 'stand' : 'sit', yaw + (hush ? 2.4 : 0), { nerve: 'eyes' }); // The rod is in both hands.
      // His float goes where the river goes: to the middle of the wall. It has done that all evening.
      const out = clamp((u - 2) / 26), float: Vec3 = pool ? across(2 - 2 * out, -42.34, 7 + 3 * out) : [466.3 - 3.3 * out, -42.23, 12.4 + 5.4 * out], up = bite ? clamp((u - 33) / 2) : 0;
      const tip = f.at(here, 0.22, 1.62 + 0.45 * up, -2.6 + 0.5 * up, yaw), end = mix(float, f.at(here, 0.2, 1, -1, yaw), up);
      f.put('hisRod', 'rod', f.at(here, 0.22, 0.85, -0.35, yaw), { yaw, pitch: 0.1 + 0.25 * up + (bite ? 0.03 * Math.sin(f.t * 14) : 0) });
      if (up < 1) f.put('bobber', 'bobber', [end[0], end[1] + 0.02 * Math.sin(f.t * 2), end[2]], { far: 60 });
      else f.put('hisFish', 'fish', end, { yaw: yaw + 1.6, roll: 1.4 + 0.3 * Math.sin(f.t * 9) });
      rope(f, 'hisLine', tip, end, 0.1, 'cast');
    } else {
      const yaw = trail(f, 'angler', here);
      f.actor('person:angler', 'elder', here, 'walk', yaw);
      f.put('hisRod', 'rod', f.at(here, 0.25, 1.35, 0.4, yaw), { yaw: yaw + Math.PI, pitch: 0.35 });
    }
  }
}
// ---- The park as a lake
const spot = (id: string) => spots.find((s) => s.id === id)!;
/** 0 where he has been all evening, 1 in the boat, 2 ashore. */
const rescued = (f: Frame, id: string) => (f.has('lake/ashore/' + id) ? 2 : f.has('lake/aboard/' + id) ? 1 : 0);
const LOOSE: Model[] = ['tent', 'kayak', 'picnicTable', 'shield', 'cooler', 'plank', 'tent', 'drum', 'propTimber', 'kayak', 'shield', 'tube', 'plank', 'helmet'];
/** The ride on the door: its planks, the tree it goes under, and a car. hands.ts has where they are. */
function carried(f: Frame, pose: Pose, yaw: number, leans: number, y: number) {
  PLANKS.forEach(([x, up, z], n) => {
    if (n && f.s.players.length < 3) return;
    // The signal says who has it now: his number in the crowd.
    const gives = [...f.cues.keys()].find((cue) => cue.startsWith(`raft/gives/${n}/`)), i = gives ? +gives.slice(13) : -1, men = f.s.soldiers;
    if (i < 0) f.put('raftPlank' + n, 'plank', toWorld(pose, [x, up - x * Math.sin(leans), z]), { yaw: yaw + 1.57, roll: -leans, far: 90 });
    else if (men.x[i] !== undefined) f.put('raftPlank' + n, 'plank', [men.x[i] - 0.35 * Math.sin(men.yaw[i]), Math.max(y, men.y[i] + 0.1) + 0.02, men.z[i] - 0.35 * Math.cos(men.yaw[i])], { yaw: men.yaw[i] + 1.57, roll: 0.05 * Math.sin(f.t * 1.6), far: 120 });
  });
  const [ax, az] = TREE.from, [bx, bz] = TREE.to, stem = Math.max(-41.7, y) + 0.1, turned = Math.atan2(bx - ax, bz - az), high = y + TREE.height + 0.06;
  // Its trunk lies across the current, and what was once its crown stands up and hangs over.
  f.put('treeTrunk', 'driftLog', [ax - 0.7 * Math.sin(turned), stem, az - 0.7 * Math.cos(turned)], { yaw: TREE.lies, pitch: 0.05 * Math.sin(f.t * 0.7), size: 2.1, far: 260 });
  // On the far side of the trunk from the lane: the bus came past with a corner of its roof in it.
  f.put('treeFork', 'driftLog', [ax - 1.5 * Math.sin(turned), (stem + high) / 2, az - 1.5 * Math.cos(turned)], { yaw: turned, pitch: -1.57, size: 0.62, far: 200 });
  f.put('treeBranch', 'driftLog', [(ax + bx) / 2, high + 0.02 * Math.sin(f.t * 1.9), (az + bz) / 2], { yaw: turned, size: Math.hypot(bx - ax, bz - az) / 4.3, far: 200 });
  // Whoever still shoots has his lamp beside him, and it goes on two and a half seconds before the first bolt.
  const calls = f.age('raft/believes'), over = f.age('raft/enough');
  if (calls >= 0 && (over < 0 || over < 3)) f.light('roofShooter', [SCREENS[0][0] - 0.7, SCREENS[0][1] + 0.3, SCREENS[0][2] + 0.9], 700 * Math.min(1, calls * 3) * (over < 0 ? 1 : 1 - over / 3), 12, 0xffb060, 260);
  const at = car(f.age('raft/car')), ground = -40.2, bobs = 0.06 * Math.sin(f.t * 1.1), struck = f.age('raft/bump');
  f.put('riverCar', 'sedan', [at.at[0], Math.max(ground, y - 1) + bobs, at.at[1]], { yaw: at.yaw, pitch: 0.09 + bobs * 0.5, roll: struck >= 0 ? 0.12 * Math.exp(-struck) * Math.cos(struck * 5) : bobs * 0.4, far: 260 });
  // Its lights are still on, under water. Later one of them.
  for (const side of [-1, 1]) if (side > 0 || f.age('raft/car') < CAR.comes) f.light('riverCarLight' + side, f.at([at.at[0], y - 0.15, at.at[1]], side * 0.6, 0, -2.2, at.yaw), 500, 9, 0xfff0c8, 200);
}
/** Their pontoon, and its two ropes on the bus. pontoon.ts has where it is, and the signals say what it does. */
function theirs(f: Frame, y: number) {
  // When the chained bus was wrecked, the river brought a second one.
  const bus = f.s.vehicles.findLast((v) => v.kind === 'bus');
  if (!bus) return;
  const [qx, qy, qz, qw] = bus.rotation, nose = Math.atan2(2 * (qw * qy + qx * qz), 1 - 2 * (qy * qy + qx * qx)), t = f.age('drift/comes');
  // The metre at which the last rope came off is in the name of the signal.
  const free = [...f.cues.keys()].find((cue) => cue.startsWith('drift/free/')), at = pontoon(t < 0 ? 0 : farAlong(bus.position[0], bus.position[2]), Math.max(0, t), free ? f.age(free) : -1, free ? +free.slice(11) : 0);
  // As high as the feet of those who stand on it: it floats, and later it lies on the lawn. Never lower than it floats: under it, on the bed, others lie.
  const men = f.s.soldiers;
  let deck = y + RAFT.up;
  const s = Math.sin(at.yaw), k = Math.cos(at.yaw), spots = CREW.map(({ at: [u, w] }) => [at.x + u * k + w * s, at.z - u * s + w * k]);
  for (let i = 0; i < men.count; i++) if (men.y[i] > deck - 0.3 && men.y[i] < deck + 3 && spots.some(([x, z]) => Math.hypot(men.x[i] - x, men.z[i] - z) < 0.45)) { deck = men.y[i]; break; }
  const mid: Vec3 = [at.x, deck, at.z], sways = 0.02 * Math.sin(f.t * 1.2), on = (k: number, x: number, up: number, z: number, opts: Parameters<Frame['put']>[3] = {}) => ({ at: f.at(mid, x, up, z, at.yaw), opts: { yaw: at.yaw, roll: sways, far: 260, ...opts }, k });
  // Three beams, seventeen boards.
  for (const x of [-1.3, 0, 1.3]) for (const z of [-1.35, 1.35]) { const p = on(0, x, -0.24, z, { size: 1.12 }); f.put(`pontoonBeam${x}/${z}`, 'propTimber', p.at, p.opts); }
  for (let k = 0; k < 17; k++) { const p = on(k, 0, -0.06, -2.56 + 0.32 * k, { yaw: at.yaw + 1.57, size: 1.34 }); f.put('pontoonBoard' + k, 'plank', p.at, p.opts); }
  // One lamp at the bow. One sees it come long before one sees the men.
  const lamp = on(0, 1.35, 0.02, -2.3).at;
  f.lamp('pontoonLamp', lamp, f.age('drift/enough') < 0, 420);
  for (const k of [0, 1]) {
    // Whoever has lost his rope to a knife whirls the hook over his head, until it flies. The rest is the hookman's own.
    const whirls = f.age('drift/whirls/' + k), whose = CREW[k].at;
    if (whirls >= 0 && whirls < 2.2) { const a = whirls * 9, over = on(k, whose[0] + 0.9 * Math.cos(a), 2.35, whose[1] + 0.9 * Math.sin(a)).at; rope(f, 'whirl' + k, on(k, whose[0], 1.95, whose[1]).at, over as Vec3, 0.05, 'tow', 4); }
    const thrown = f.age('drift/throws/' + k), off = Math.max(f.age('drift/cut/' + k), f.age('drift/slips/' + k)), hand = on(k, k ? 1.05 : -1.05, 0.95, 2.35).at;
    if (thrown < 0 || off > 6) continue;
    const ring: Vec3 = [bus.position[0] + Math.sin(nose) * RINGS[k], bus.position[1] + 1.55 + RING_UP, bus.position[2] + Math.cos(nose) * RINGS[k]], flies = Math.min(1, thrown / FLIES);
    // In the air, tight, and when it is off its end trails in the water behind them.
    const end = off >= 0 ? mix(ring, f.at(mid, k ? 1.05 : -1.05, y - deck, 6.5, at.yaw), Math.min(1, off / 0.7)) : mix(hand, ring, flies);
    if (off < 0 && flies < 1) end[1] += 1.6 * Math.sin(flies * Math.PI);
    rope(f, 'hook' + k, hand, end as Vec3, off >= 0 ? 0.25 : flies < 1 ? 0.4 : 0.06, 'tow', 14);
  }
}
/** What floats, who sits on what, and what has got caught where. The water over the lawns is in film/scenes/high-water.ts. */
function park(f: Frame) {
  if (!f.has('lake/rises')) return;
  const y = surface(f), t = f.age('lake/rises'), gone = f.has('lake/gone'), boat = f.s.vehicles.find((v) => v.kind === 'glassBoat'), people = f.s.people ?? [];
  // The doors of the river centre.
  const pose = works.poseAt(DOOR, f.s.tick), lies = angles(pose.r), bob = gone ? 0 : 0.03 * Math.sin(f.t * 1.3);
  // Whoever hangs from its edge pulls that side down.
  const leans = tilt((k) => f.age('raft/holds/' + k), (k) => f.age('raft/off/' + k));
  f.put('frontDoors', 'frontDoors', pose.p, { ...lies, pitch: lies.pitch + bob, roll: lies.roll + bob * 0.7 - leans, far: 260 });
  carried(f, pose, lies.yaw, leans, y);
  theirs(f, y);
  if (f.age('lake/bolt') > 0.45) f.put('strayBolt', 'arrow', toWorld(pose, [0.7, 0, 0.9]), { yaw: lies.yaw + 0.5, pitch: -2.39 });  // Head first in the door, three centimetres deep.
  // Two lamps, each with somebody on it, and a table.
  for (const id of ['rice', 'post'] as const) lampPost(f, id, rescued(f, id) !== 0);
  const table = spot('table').at, armed = rescued(f, 'table') === 0;
  f.put('hisTable', 'picnicTable', [table[0], table[1], table[2]], { yaw: 0.35, far: 220 });
  // Whoever waits has something that burns. Out here nobody is found who sits in the dark.
  if (armed) f.lamp('tableLamp', [table[0] + 0.55, table[1] + 0.04, table[2] + 0.3], true, 900);
  if (!gone && !rescued(f, 'roof')) { const [rx, ry, rz] = spot('roof').at, held: Vec3 = [rx + 0.4, ry + 1.5, rz]; f.put('roofTorch', 'torchPole', held, { pitch: 0.2 * Math.sin(f.t * 1.7), far: 170 }); f.put('roofBlaze', 'torchFire', f.at(held, 0, 0.52), { size: 0.5, far: 230 }); f.light('roofLight', f.at(held, 0, 1.1), 1200 * flicker(f, 41), 12, FIRE, 200); }
  if (!armed) f.put('hisIron', 'laidArmour', [table[0], table[1], table[2]], { yaw: 0.35, far: 90 });
  // The drum turns, with him or without.
  const [dx, dz] = turns(t);
  f.put('drumBoat', 'drumBoat', [dx, Math.max(-41.1, y) + 0.05, dz], { yaw: f.t * 0.35, pitch: 0.07 * Math.sin(f.t), roll: 0.07 * Math.cos(f.t * 0.8), far: 230 });
  // What was lying about in the park. Afterwards it lies about somewhere else.
  for (const [i, [x, z, ground]] of FLOTSAM.entries()) {
    const swims = y > ground + 0.15, away = Math.min(1, t / 60), px = x + away * 2.2 * Math.sin(i * 2.1 + t * 0.03), pz = z + away * 2.2 * Math.cos(i * 1.7 + t * 0.026), flat = LOOSE[i] === 'shield' || LOOSE[i] === 'tube';
    if (swims) f.put('loose' + i, LOOSE[i], [px, y - (LOOSE[i] === 'tent' ? 0.5 : 0.05) + 0.03 * Math.sin(f.t * 1.4 + i), pz], { yaw: i * 1.9 + 0.05 * f.t * (i % 2 ? 1 : -1), pitch: flat ? 1.5 : 0.08 * Math.sin(f.t * 0.9 + i), roll: LOOSE[i] === 'tent' ? 0.5 : 0.06 * Math.cos(f.t + i), far: 170 });
    else f.put('loose' + i, LOOSE[i], [px, ground + 0.12, pz], { ground: true, yaw: i * 1.9, pitch: flat ? 1.5 : 0, roll: LOOSE[i] === 'tent' ? 0.4 : 0, far: 170 });
  }
  // At the edge: planks for three who cannot swim, a jacket, tubes, and two in one kayak.
  const wet = (where: keyof typeof GROUND, at: readonly [number, number], up = 0): Vec3 => [at[0], Math.max(GROUND[where](at), y) + up, at[1]];
  if (f.has('lake/rises')) {
    const told = f.has('lake/deep') ? f.age('lake/deep') : -1, since = f.has('lake/vests') ? f.age('lake/vests') : 0, [he, ...them] = vests(since, told);
    CLING.forEach((at, k) => { const has = them[k].holds; f.put('cling' + k, 'plank', wet('vests', at, has ? 0.02 : 0.04), { yaw: 0.8 * k + 0.1 * Math.sin(f.t + k) + (has ? 0 : f.t * 0.03), far: 130 }); });
    if (!f.has('life/vest')) f.put('hisJacket', 'lifeJacket', [he.at[0], GROUND.vests(he.at) + 0.95, he.at[1]], { yaw: he.yaw, far: 90 });
  }
  if (f.has('lake/queue')) {
    const t = f.age('lake/queue');
    queue(t).forEach((is, k) => { if (served(t, k)) f.put('hisTube' + k, 'tube', wet('queue', is.at, is.anim === 'kneel' ? 0.55 : 0.95), { yaw: is.yaw, pitch: 1.5, far: 120 }); });
  }
  if (f.has('lake/kayak')) {
    const both = afloat(f.age('lake/kayak'), f.has('lake/pushed') ? f.age('lake/pushed') : -1, f.has('lake/jam') ? f.age('lake/jam') : -1), at = wet('kayak', both.at, 0.02);
    f.put('twoInOne', 'kayak', at, { yaw: both.yaw, roll: y > GROUND.kayak(both.at) + 0.1 ? 0.06 * Math.sin(f.t * 2.2) : 0.16, far: 200 });
    crewOf(both).forEach((is, k) => f.put('theirPaddle' + k, 'kayakPaddle', f.at([is.at[0], at[1], is.at[1]], 0.35, 0.55, -0.3, is.yaw), { yaw: is.yaw + 1.57, roll: 0.5 * Math.sin(f.t * 3.4 + k), far: 90 }));
  }
  // One of twelve.
  if (f.has('lake/jam')) f.put('kayakBridge', 'kayak', [437.4, -39.22, 187.1], { yaw: 0.5, roll: 0.4, far: 200 });
  if (!boat) return;
  const [qx, qy, qz, qw] = boat.rotation, nose = Math.atan2(2 * (qw * qy + qx * qz), 1 - 2 * (qy * qy + qx * qx)), stern = (d: number, up: number): Vec3 => [boat.position[0] + Math.sin(nose) * d, boat.position[1] + up, boat.position[2] + Math.cos(nose) * d];
  // Her riding light, at the stern. Bright as long as nobody is at the wheel, so that one finds her.
  f.lamp('boatLamp', stern(1.9, DECK_Y), true, boat.occupants.length ? 220 : 900);
  if (f.has('lake/fouls') && !f.has('lake/free')) f.put('weed', 'tent', stern(3.5, -0.75), { yaw: nose + 0.4, pitch: 0.5 + 0.06 * Math.sin(f.t * 2), roll: 0.25, size: 0.8, far: 120 });
  // A rope for somebody who does not get into boats.
  const mare = f.s.vehicles.find((v) => v.kind === 'horse' && Math.hypot(v.position[0] - boat.position[0], v.position[2] - boat.position[2]) < 14);
  if (mare && rescued(f, 'horse') === 1) rope(f, 'reins', stern(2.6, 0.6), [mare.position[0], mare.position[1] + 0.75, mare.position[2]], 0.25);
  // Two from town, wherever they are.
  const her = people.find((p) => p.id === 'gardener'), him = people.find((p) => p.id === 'angler');
  if (her) {
    const is = rescued(f, 'rice'), at: Vec3 = is === 0 ? atBar(f, her.position) : [...her.position], yaw = is === 1 ? nose + 1.2 : is === 2 ? trail(f, 'gardener', at) : face(at, boat.position);
    f.actor('person:gardener', 'nurse', at, is === 0 ? 'point' : is === 1 ? 'sit' : 'wait', yaw);
    // First the tub.
    const tub: Vec3 = is === 0 ? onBar(f, 1) : is === 1 ? stern(-0.6, DECK_Y) : f.at(at, 0.7, 0.02, 0.3);
    f.put('riceTub', 'riceTub', tub, { size: 0.8, far: 160 });
    for (let i = 0; i < 6; i++) f.put('rice' + i, 'rice', f.at(tub, 0.16 * Math.cos(i * 1.1), 0.17, 0.16 * Math.sin(i * 1.1)), { yaw: i * 2, far: 90 });
  }
  if (him) {
    const at: Vec3 = [...him.position] as Vec3, is = rescued(f, 'chair'), on = !is && !gone, yaw = on ? lies.yaw + (f.recent('lake/slips', 60) || f.has('lake/jam') ? 0.4 : Math.PI) : is === 1 ? nose - 1 : is === 2 ? trail(f, 'angler', at) : face(at, across(0, at[1], 4));
    f.actor('person:angler', 'elder', at, is === 2 ? 'wait' : on && f.has('lake/jam') ? 'point' : 'sit', yaw, { nerve: 'eyes' });
    if (is !== 2) f.put('hisChair', 'chair', on ? at : is === 1 ? toWorld(pose, CHAIR) : at, { yaw: on ? yaw : lies.yaw, far: 120 });
    f.put('hisRod', 'rod', f.at(at, 0.22, 0.85, -0.35, yaw), { yaw, pitch: 0.12 + 0.03 * Math.sin(f.t * 0.8), far: 90 });
    if (on) f.lamp('anglerLamp', toWorld(pose, [-0.6, 0.07, -1.6]), true, 900);
  }
}
/** The one from the beginning, who sat on the dry bed and waited. She has her river back, and goes round and round in it. Only for whoever looks under. */
function turtleAgain(f: Frame) {
  const t = f.age('lake/rises');
  if (t < 24 || f.has('lake/gone')) return;
  const [a, b] = [TURTLE_AT(t * 0.16), TURTLE_AT(t * 0.16 + 0.05)], stroke = Math.sin(f.t * 2.1);
  f.put('turtle', 'turtle', [a[0], a[1] + 0.05 * stroke, a[2]], { yaw: face(a, b), pitch: 0.12 * Math.cos(f.t * 2.1), roll: 0.16 * Math.sin(t * 0.7), far: 70 });
  f.put('turtleHead', 'turtleHead', f.at([a[0], a[1] + 0.05 * stroke, a[2]], 0, 0.045, -0.115, face(a, b)), { yaw: face(a, b), far: 70 });
}
/** Round the middle of the old bed, a metre and a half below the surface. */
const TURTLE_AT = (u: number): Vec3 => [470 + 4.2 * Math.cos(u), LAKE - 1.6 + 0.35 * Math.sin(u * 2.3), 112 + 7.5 * Math.sin(u)];
/** Which way somebody goes who only has a place. Kept from frame to frame, for the picture only. */
const trails = new Map<string, { at: Vec3; yaw: number }>();
function trail(f: Frame, id: string, at: Vec3) {
  const was = trails.get(id);
  if (!was || Math.hypot(at[0] - was.at[0], at[2] - was.at[2]) > 3) { trails.set(id, { at: [...at], yaw: 0 }); return 0; }
  if (Math.hypot(at[0] - was.at[0], at[2] - was.at[2]) > 0.05) { was.yaw = face(was.at, at); was.at = [...at]; }
  return was.yaw;
}

export const highWater: Score = (f) => {
  // The river fires are beyond the rise. The lamp by the hut is visible
  // from the lawn, on the same side as the drum, even through the rain.
  if (!f.has('dam/burst')) f.lamp('hutApproach', [486, -40.84, 157], true, 475);
  if (f.s.course) works.state = f.s.course;
  works.now = f.s.tick;
  dam(f);
  pins(f);
  standard(f);
  crossing(f);
  posted(f);
  turtleAgain(f);
  torches(f);
  cools(f);
  storms(f);
  wave(f);
  // The last basket down in the bed was brighter than the work on
  // the dam. Leave the approach lit for a friend still coming upstream.
  const arrived = f.s.players.reduce((a, p) => p.health <= 0 ? a : Math.min(a, clamp((73 - p.position[2]) / 18)), 1);
  const rain = f.is('dam') ? clamp(f.elapsed / 4) : f.is('drum', 'water') ? 1 : 0;
  for (const [k, [at, wet]] of FIRES.entries()) {
    if (f.has('lake/rises')) {
      // The lake takes its time, and one basket after the other.
      if (wet || surface(f) > at[1] + 1 || f.has('lake/jam')) {
        const t = f.age('lake/rises') - ((at[1] + 1 - RIVER) / (LAKE - RIVER)) * 32;
        if (!wet && t >= 0 && t < 4) for (let i = 0; i < 2; i++) f.put('steam' + k + i, 'steam', f.at(at, Math.sin(i * 2) * t, 1.6 + t * 0.8, Math.cos(i * 2) * t), { size: 1.4 + 1.4 * t, far: 180 });
        continue;
      }
    }
    if (wet && drowned(f, at[2])) {
      // Fire goes out in steam.
      const t = f.age('dam/breaks') - at[2] / 12 + 2.6;
      if (t < 3) for (let i = 0; i < 3; i++) f.put('steam' + k + i, 'steam', f.at(at, Math.sin(i * 2) * t, 2 + t * (1.4 + i * 0.4), Math.cos(i * 2) * t), { size: 2 + 2.2 * t, far: 200 });
      continue;
    }
    f.put('fire' + k, 'fireBasket', at, { ground: true, far: 150 });
    // Once it is about the dam nobody feeds the ones further down, and the rain gets at them. The brightest thing in the bed is where one has to go.
    const low = 1 - rain * Math.max(wet ? 0.68 * arrived : 0, at[2] > 70 ? 0.55 : 0);
    // One fights beside these. The flat flame of the far ones is red grass from two metres away.
    f.put('fireBlaze' + k, 'blaze', f.at(at, 0, 1.2), { size: 0.75 * low, far: 230 });
    f.light('fireLight' + k, f.at(at, 0, 1.9), (wet ? 2600 : 2100) * low * low * flicker(f, k + 3), 16, FIRE, 150);
  }
  // ---- The river centre: one warm lamp, and water coming off the roof
  for (let i = 0; i < 4; i++) f.put('gutter' + i, 'spray', f.at('breezeway', 1.26 * i - 1.8, 2.1 - ((f.t * 1.4 + i * 0.3) % 1)), { size: 1.05 });
  f.lamp('hireLamp', f.at('hire', 0.6, 0, 0.4), true, 900);
  f.light('breezeFire', f.at('breezeway', 0, 0.7), 1700 * flicker(f, 9), 12, FIRE);
  for (let i = 0; i < 5; i++) f.put('tube' + i, 'tube', f.at('hire', i * 0.9 - 1.8, 1.72, 1.5), { yaw: 0.2 });
  // Under the oaks and on both banks: shelters of what was in the shed.
  for (const [k, [x, z, yaw]] of ([[492.6, 84.6, 0.4], [497.4, 92.4, 1.9], [434.2, 70.4, 0.2], [439.6, 78.4, 2.1], [444.8, 99.4, 1.1], [384, 152.6, 0.3], [389.8, 160.8, 1.4], [458.6, 172.6, 0.9]] as const).entries())
    f.put('shelter' + k, 'tent', [x, x < 400 ? -37.2 : -38.6, z], { yaw, far: 120 });
  for (const [k, [x, y, z, yaw]] of ([[486, -41.3, 112.8, 0.5], [481.6, -41.4, 131.6, 1.7], [451.8, -41.3, 109, 2.2]] as const).entries()) f.put('kayak' + k, 'kayak', [x, y, z], { yaw, ground: true, roll: 0.3 * k });

  life(f);
  park(f);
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
  if (f.is('lake', 'horse', 'drift', 'after', 'complete')) {
    // He holds on at the wall through the flood and settles back onto
    // the ledge as it drains. His boot stays on the ledge until then.
    const at = BOOTMAN, yaw = BOOTMAN_YAW;
    const after = f.is('after', 'complete'), tips = after && f.elapsed > 9;
    const rise = after ? 0 : Math.max(0, surface(f) - at[1] - 1.15);
    f.actor('bootman', 'mechanic', f.at(at, 0, rise), rise > 0 ? 'afloat' : 'sit', yaw);
    f.put('hisBoot', 'boot', f.at(at, 0.32, 0.72, -0.42, yaw), { yaw, pitch: tips ? 2.3 : 0.4 });
    if (tips && f.elapsed < 13) f.put('hisWater', 'stream', f.at(at, 0.32, 0.6, -0.5, yaw), { size: 1.6 });
    if (after) f.light('bootLight', f.at(at, 0.4, 1.7, -1), 520, 6, 0xffb676);
  }
};
export const TURTLE: Vec3 = [474.1, -43.9, 115];
/** On the timber of the west bank, his feet on the paving before it, across the pool from where the river put everybody down. He looks at the water. */
export const BOOTMAN: Vec3 = across(-9.5, -41.56, -1.5), BOOTMAN_YAW = face(BOOTMAN, across(-8.6, -41, -6));
