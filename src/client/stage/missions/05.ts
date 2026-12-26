import { Course, toWorld } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { areas, bearing, BELLS, booth, COAT, DECK, FLOOR, hall, HALL, house, LAKE, LONG, MID, pocket, ROPE, STAGE, STAND, start, STRINGS, TOWER, walk } from '../../../../content/missions/05-still-water/places.ts';
import { ROAD } from '../../../../content/missions/05-still-water/call.ts';
import { DECKED, HIGH, SPAN } from '../../../../content/missions/05-still-water/cable.ts';
import { COIL, TRIDENT } from '../../../../content/missions/05-still-water/house.ts';
import { planks, stand } from '../../../../content/missions/05-still-water/walk.ts';
import { course, GLASS, RISES, SINKS, T } from '../../../../content/missions/05-still-water/room.ts';
import { BOTTLES, COUNTER, CRUMBS, CUP, GRASS, LINE, LOG, RACK, SHOES, SHUTTER, WAITER, WAY } from '../../../../content/missions/05-still-water/life.ts';
import { render } from '../../render/api.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';

// Almost no colour: grey, black, and the amber of a few flames. The only blue comes from below, and from there it is wrong.
const EARLY = ['shore', 'coats', 'hall'], LAST_ACTS = ['far', 'ride', 'call', 'lamp', 'complete'];
const FLAME = 0xffa24e, GREY = 0xc9d6e2, BELOW = 0x8ecbff, SUN = 0xffc486;
/** Towards the gap in the fog, twelve degrees up over the open lake: ahead of whoever stands in the room and looks out, so it comes in against him, through the torn end and over the water. It stands still while the room turns. */
const GAP: Vec3 = (() => { const [x, y, z] = [0.845, 0.2, -0.5], c = Math.cos(HALL), s = Math.sin(HALL); return [x * c + z * s, y, z * c - x * s]; })();
const room = new Course(course), ROOM = room.piece('room');
/** Lamps on the floor of the ballroom, in front of those who kneel. */
const LAMPS: Vec3[] = Array.from({ length: 12 }, (_, i) => [-7.6 + i * 1.55, 0, i % 2 ? -3.3 : -5.3 + (i < 5 || i > 8 ? 1.9 : 0)]);
const TRAIL: Vec3[] = [[start[0] - 3, start[1], start[2] - 6], [896, -36.4, -508], hall(12, 3.4, 12), hall(0.2, FLOOR, 7)];

/** The ballroom, wherever it is by now: lamps, the key, and the light that stands in it once the glass is gone. */
function ballroom(f: Frame) {
  if (f.s.course) room.state = f.s.course;
  const start = room.state.starts[ROOM], age = start ? Math.max(0, (f.s.tick - start) / 30) : 0, lies = !start && (f.has('room/gone') || f.has('lake/begins'));
  const sinks = f.age('room/leaves');
  clears(lies ? 0 : age, sinks);
  if (lies || sinks > SINKS + 25) return;
  const pose = room.poseAt(ROOM, f.s.tick), at = (p: Vec3) => toWorld(pose, p), yaw = Math.atan2(pose.r[6], pose.r[8]), pitch = Math.asin(Math.max(-1, Math.min(1, -pose.r[7])));
  LAMPS.forEach(([x, , z], i) => {
    // They roll to the windows when it tips, and burn on under water.
    const roll = clamp((age - T.slides) / 3), p = at([x + Math.sin(i * 2.1) * roll, 0.02, z + (-5.2 - z) * roll * 0.8]);
    f.put('prayer' + i, 'lamp', p, { yaw, roll: roll * 1.4 });
    f.put('prayerFlame' + i, 'flame', f.at(p, 0, 0.18), { size: p[1] < LAKE ? 0.7 : 1 });
    if (i % 3 === 0) f.light('prayerLight' + i, f.at(p, 0, 0.5), p[1] < LAKE ? 260 : 120, 6, FLAME, 110);
  });
  const stand = at([GLASS.x, 0.84, STAND.z + 0.9]);
  f.put('keyStand', 'keyCrook', stand, { yaw, pitch });
  if (!f.has('key/taken') && f.active('key')) { f.put('boatKey', 'boatKey', f.at(stand, 0, 1.286, -0.186, yaw), { yaw, roll: 0.07 * Math.sin(f.t * 2) }); f.light('keyLight', f.at(stand, 0, 1.4), 60, 3, FLAME); }
  // Grey day through the hole, with the dust of a hundred years in it.
  if (f.has('glass/falls')) {
    for (const [i, y] of [0.6, 1.8, 3].entries()) f.light('shaft' + i, at([GLASS.x, y, GLASS.z]), 900 + i * 500, 6 + i, GREY, 120);
    for (let i = 0; i < 10; i++) { const u = (f.t * 0.09 + i * 0.1) % 1; f.put('mote' + i, 'dust', at([GLASS.x + Math.sin(i * 2.4 + u * 2) * 1.2, 3 - u * 2.8, GLASS.z + Math.cos(i * 1.7 + u) * 1.2]), { size: 0.32 }); }
  }
  if (age > T.drops && age < T.drops + 5) for (let i = 0; i < 9; i++) f.put('plaster' + i, 'dust', at([-9 + i * 2.2, 0.4 + (i % 3) * 0.7, 5.6 - (age - T.drops) * 0.3]), { size: 1.6 + (age - T.drops) * 0.5 });
  // Both ends tear off the house: the day comes in where a wall was, all at once, and the edge crumbles for as long as it goes downhill.
  const torn = age > T.slides && age < T.under ? clamp((age - T.slides) / 0.5) : 0;
  if (torn > 0) for (const side of [-1, 1]) {
    f.light('torn' + side, at([side * 10.4, 2.1, 0.6]), torn * (1 - 0.7 * clamp((age - T.floats) / (T.under - T.floats))) * 2600, 10, GREY, 120);
    if (age < T.splash) for (let i = 0; i < 3; i++) f.put('tornDust' + side + i, 'dust', at([side * 10.9, 2.9 - (i % 2) * 0.5, -2.6 + i * 3.4]), { size: age < T.slides + 1.2 ? 1.7 : 0.9 });
  }
  // The one hard light of the morning, in at the end that looks out over the lake.
  if (torn > 0) { const [x, y, z] = at([11, 2, 0.6]); beam(f, 'sunbeam', [x, Math.max(y, LAKE + 0.7), z], torn * (1 - clamp((age - T.under + 2) / 2)) * 8); }
  // The bow wave, and after it white water along the windows.
  const wash = age - T.splash;
  if (wash > -0.7 && wash < 5) for (let i = 0; i < 8; i++) f.put('wash' + i, 'spume', f.at(at([-9.8 + i * 2.8, 0, -7.4 - wash * 0.5]), 0, LAKE - at([-9.8 + i * 2.8, 0, -7.4])[1] + 0.3 * Math.sin(i + wash * 5)), { yaw: yaw + i, size: 1.5 * (1 - clamp(wash / 5)) + 0.4 });
  if (age > T.floats && age < T.under) for (const [i, x] of [-11.4, -4, 5, 11.4].entries()) { const p = at([x, 0, i % 3 ? -6.6 : 0]); f.put('gush' + i, 'springBoil', [p[0], LAKE + 0.05, p[2]], { yaw: yaw + i, size: 1.3 + 0.2 * Math.sin(f.t * 4 + i) }); }
  if (age > T.under - 3 && sinks < 2) for (let i = 0; i < 6; i++) { const p = at([-9 + i * 3.6, 0, 6.8 - (i % 2) * 13]); f.put('foam' + i, 'bubbles', [p[0], LAKE + 0.06, p[2]], { yaw: i, size: 1.1 }); }
  passes(f, at, yaw, pitch);
  if (sinks >= 0 && sinks < SINKS + 3) goesDown(f, at, yaw, sinks);
}
/** Daylight on the lake in lux. Lamps in candela mean nothing beside it, so what has to show against the morning is measured by it. */
const daylight = () => Math.max(render.lights?.sky || 0, 100);
/** The sun through one gap in the fog, `times` as bright as the grey sky. It enters at `to` and goes on from there; the edges of the hole make its edges. */
const beam = (f: Frame, key: string, to: Vec3, times: number) => { if (times > 0.01) f.put(key, 'light', [to[0] + GAP[0] * 24, to[1] + GAP[1] * 24, to[2] + GAP[2] * 24], { cd: times * daylight() * 576, radius: 80, color: SUN, dir: [-GAP[0], -GAP[1], -GAP[2]], angle: 0.2, far: 200 }); };
/** From the moment the room tears off the fog is half as thick, or the lake, the banks and in the end the hall itself are one grey. Then it closes again. */
function clears(age: number, sinks: number) {
  const want = age <= 0 ? 1 : 1 - 0.5 * clamp((age - T.drops) / (T.slides - T.drops)) * (sinks < 0 ? 1 : 1 - clamp((sinks - SINKS) / 10));
  if (Math.abs(render.grade.haze - want) > (want === 1 ? 0 : 0.004)) render.setGrade({ haze: want });
}
/** The torn end stands up out of the lake, the low sun rakes along its front, the lamps burn on behind the windows, water runs out of it, and what is left at last is air that comes up. */
function goesDown(f: Frame, at: (p: Vec3) => Vec3, yaw: number, t: number) {
  const front = -4.1, wet = (y: number) => { const a = at([-11, y, front])[1], b = at([11, y, front])[1]; return clamp((a - LAKE) / Math.max(0.1, a - b)) * 22 - 11; };
  const high = at([-11, 3.4, front])[1] - LAKE, roof = wet(3.4), floor = wet(0), up = clamp(high / 2);
  if (high > 0) {
    // White water along the line where the front goes in, from its floor to its roof, and over the roof behind it.
    for (let i = 0; i < 8; i++) { const p = at([floor + ((roof - floor) * (i + 0.5)) / 8, 0, front - 0.5]); f.put('cut' + i, i % 3 ? 'spume' : 'springBoil', [p[0], LAKE + 0.1, p[2]], { yaw: yaw + i * 1.3, size: (0.9 + 0.35 * Math.sin(f.t * 5 + i * 2)) * (0.6 + 0.6 * up) }); }
    // It pours out of the windows that have come up, less and less.
    const pours = clamp(t - 1.2) * (1 - clamp((t - 5) / 4));
    if (pours > 0) for (let i = 0; i < 5; i++) { const x = -10.6 + i * 2.3, p = at([x, 0.7, front - 0.2]); if (p[1] > LAKE + 0.2) f.put('pours' + i, 'spume', [p[0], (p[1] + LAKE) / 2, p[2]], { yaw: yaw + i, size: Math.min(1.8, p[1] - LAKE + 0.5) * pours }); }
    for (const [i, x] of [-9.3, -5.6, -2].entries()) { const p = at([x, 1.7, -1.6]); if (p[1] > LAKE - 0.3) f.light('hallLamp' + i, p, daylight() * 14 * up * (i === 1 && Math.sin(f.t * 23) > 0.7 ? 0.4 : 1), 7, FLAME, 120); }
    beam(f, 'sunsink', at([-6, 2, front]), 6 * clamp((t - 0.8) / 1.5) * clamp(high / 1.5));
  }
  const air = clamp((t - 6.5) / 2.5) * (1 - clamp((t - SINKS) / 3));
  if (air > 0) for (let i = 0; i < 7; i++) { const p = at([-9 + (i % 4) * 2.6, 0, -2 + Math.floor(i / 4) * 4.5]); f.put('lastAir' + i, i % 2 ? 'bubbles' : 'springBoil', [p[0], LAKE + 0.06, p[2]], { yaw: i, size: (0.8 + 0.25 * Math.sin(f.t * 6 + i)) * (0.4 + 1.3 * air) }); }
}
/** What slides past the roof. Longer than the roof, no head, no end, and it takes its time. */
function passes(f: Frame, at: (p: Vec3) => Vec3, yaw: number, _pitch: number) {
  const t = f.age('deep/passes');
  if (t < 0 || t > 10) return;
  const lift = clamp(t / 1.6) * (1 - clamp((t - 6.4) / 2.6));
  for (let i = 0; i < 4; i++) {
    const p = at([RISES[0], 0, RISES[2] + 13 - t * 2.6 + (i - 1.5) * 5.4]);
    // Its back goes up and down once along its length, as a swimmer's does.
    f.put('back' + i, 'deepBack', [p[0], LAKE - 3.3 + lift * (2.5 + 0.7 * Math.sin(t * 0.9 - i * 0.8)), p[2]], { yaw, pitch: 0.12 * lift * Math.cos(t * 0.9 - i * 0.8), size: 1 - Math.abs(i - 1.5) * 0.08, far: 160 });
    f.put('backFoam' + i, 'bubbles', [p[0] - Math.cos(yaw) * 3.4, LAKE + 0.08, p[2] + Math.sin(yaw) * 3.4], { yaw: yaw + 1.57, size: 1.5 * lift + 0.2 });
  }
  f.light('backLight', [at(RISES)[0], LAKE - 1.6, at(RISES)[2]], 5200 * lift, 24, BELOW, 160);
}

function shore(f: Frame) {
  f.put('boothPost', 'post', booth);
  f.lamp('boothLamp', f.at(booth, 0, 1.352), !f.has('booth/bolts') && (!f.has('booth/dark') || latest(f, 'booth/light', 'booth/dark')), 90);
  if (!f.is(...EARLY)) return;
  // Bare feet, wet, from the car park to the door on the hill. They lead there and not back.
  // The straight line crosses the water and then the hill: no prints there, they would hang in the air.
  for (let i = 0; i < 32; i++) {
    if (i > 19 && i < 28) continue;
    const k = Math.min(TRAIL.length - 2, Math.floor((i / 48) * (TRAIL.length - 1))), u = (i / 48) * (TRAIL.length - 1) - k;
    f.put('wet' + i, 'wetPrint', f.at(mix(TRAIL[k], TRAIL[k + 1], u), i % 2 ? 0.14 : -0.14), { ground: true, yaw: face(TRAIL[k], TRAIL[k + 1]), size: 0.8 });
  }
  // In front of the tanks, one for each of them. From the fourth on they stand on the two lowest steps of the stairs.
  if (!f.has('room/slides')) for (let i = 0; i < 7; i++) f.lamp('lobby' + i, hall(-9 + i * 1.7, ...(i < 3 ? [0.23, i % 2 ? 0.9 : 0.4] : i % 2 ? [0.647, 0] : [0.455, -1]) as [number, number]), true, i % 2 ? 0 : 120);
  f.lamp('hillLamp', hall(-0.1, FLOOR, 7.4), true, 130);
  // Four boards across a side way that leads nowhere.
  if (f.active('boards')) for (let i = 0; i < 4; i++) f.put('board' + i, 'propTimber', hall(32.2 + (i % 2) * 0.05, 0.55 + i * 0.52, 3.5), { yaw: HALL + Math.PI / 2, roll: [0.05, -0.09, 0.03, -0.14][i], size: 0.55 });
  // The hill door, and beside it a sign that was made for another party.
  const opens = f.age('door/opens'), shut = f.active('door');
  if (shut || opens >= 0) f.put('hillDoorLeaf', 'door', hall(-0.8 + (shut ? 0 : 0.85), FLOOR, 6.15 - (shut ? 0 : 0.8)), { yaw: HALL + (shut ? 0 : 1.45) });
  if (f.recent('door/sign', 2)) f.put('doorHand', 'glove', hall(-0.4, FLOOR + 1.5, 6.35), { yaw: HALL, pitch: 1.4 });
  f.lamp('stairLamp', hall(4, 0.23, -8), true, 90);
}

const yawOf = (r: ArrayLike<number>) => Math.atan2(2 * (r[0] * r[2] + r[3] * r[1]), 1 - 2 * (r[0] * r[0] + r[1] * r[1]));
/** Everything of theirs that floats has one lamp at the bow. When the last bell is still they are all out. */
function boats(f: Frame) {
  const dark = f.has('lake/dark') && !f.is(...LAST_ACTS);
  for (const v of f.s.vehicles) {
    if (v.kind !== 'glassBoat' || !(v.health > 0) || v.held !== undefined) continue;
    const yaw = yawOf(v.rotation), bow = f.at(v.position, -1.2, 0.87, -3.9, yaw);
    if (!v.occupants.length && v.id > 0) f.lamp('bow' + v.id, bow, !dark, f.recent('lake/listens', 6) ? 60 : 190);
    if (v.id === 0 && f.recent('boat/dead', 3)) f.put('hook', 'chain', f.at(v.position, 0.3, 1.1, -1.4, yaw), { size: 0.18 });
    if (f.recent('deep/bumps', 1.6)) f.put('bump' + v.id, 'springBoil', f.at(v.position, 1.8, 0.1, 0.4, yaw), { yaw, size: 1.7 });
    // Whoever looks down through the glass sees what they are above.
    if (f.is('sky') && f.has('sky/opens')) f.light('well' + v.id, f.at(v.position, 0, 0.25, 0.4, yaw), v.occupants.length ? 380 : 0, 4, BELOW);
  }
  if (f.is(...EARLY)) return;
  BELLS.forEach((b, i) => {
    const hush = f.has('bell/hush/' + i) && !f.recent('bell/rings/' + i, 9), t = f.age('bell/' + i), swing = t >= 0 && t < 5 ? Math.sin(t * 4.4) * 0.5 * Math.exp(-t * 0.6) : 0, buoy: Vec3 = [b[0], LAKE + 0.04 * Math.sin(f.t + i), b[2]];
    f.put('raft' + i, 'bellBuoy', buoy, { yaw: bearing });
    f.put('ring' + i, 'buoyBell', f.at(buoy, 0, 2.05, 0), { yaw: bearing, roll: swing, size: 1.08 - i * 0.08 });
    f.lamp('bellLamp' + i, f.at(buoy, 0.5, 0.45), !hush, 150);
  });
}
/** The lamp that follows. On the water it is only a lamp, and that is what is wrong with it. */
function follower(f: Frame) {
  const at = f.at('follower');
  if (f.is(...EARLY) || !Number.isFinite(at[0])) return;
  if (f.active('follower')) {
    f.put('lone', 'lamp', [at[0], LAKE + 0.9, at[2]], { yaw: f.t * 0.2 });
    f.put('loneFlame', 'flame', [at[0], LAKE + 1.08, at[2]]);
    f.light('loneLight', [at[0], LAKE + 1.3, at[2]], 330, 9, FLAME, 130);
  }
  const under = f.age('follower/under');
  if (under >= 0) {
    // The same lamp, now below the surface. It never went out.
    const deep = LAKE - 0.5 - clamp(under / 2) * 0.7;
    f.light('sunk', [at[0], deep, at[2]], 560 + 90 * Math.sin(f.t * 3), 8, FLAME, 130);
    f.put('sunkWake', 'bubbles', [at[0], LAKE + 0.05, at[2]], { yaw: f.t * 0.3, size: 0.8 + 0.2 * Math.sin(f.t * 2) });
    f.put('sunkBack', 'lakeShadow', [at[0], LAKE + 0.03, at[2]], { yaw: f.t * 0.12, size: 5.5 });
  }
  const t = f.age('deep/takes');
  if (t >= 0 && t < 7) for (let i = 0; i < 7; i++) f.put('taken' + i, i % 2 ? 'springBoil' : 'spume', f.at('taken', Math.sin(i * 0.9) * (0.6 + t * 0.7), 0.1, Math.cos(i * 0.9) * (0.6 + t * 0.7)), { yaw: i, size: 1.8 * (1 - clamp(t / 7)) + 0.2 });
}
const FACES = ['held2', 'neighbour', 'held5', 'owner', 'held1'];
/** Reeds that stand where no reeds grow. Whoever comes near them sees them go under, one after the other. */
const REEDS: Vec3[] = [[846, LAKE, -506], [812, LAKE, -484], [771, LAKE, -469], [716, LAKE, -431], [690, LAKE, -418], [655, LAKE, -389], [627, LAKE, -340]];
function reeds(f: Frame) {
  if (f.is('shore', 'house', ...LAST_ACTS)) return;
  REEDS.forEach((r, k) => {
    for (let i = 0; i < 3; i++) {
      const at: Vec3 = [r[0] + Math.sin(i * 2.4 + f.t * 0.05) * 2.2, LAKE, r[2] + Math.cos(i * 2.4 + f.t * 0.05) * 2.2];
      const near = Math.min(...f.s.players.map((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]))), up = clamp((near - 6.5 - i * 0.8) / 2.5);
      if (near > 45 || up <= 0) continue;
      f.put(`reed${k}${i}`, 'breathReed', f.at(at, 0, 0.02 + 0.3 * up), { roll: -0.16, yaw: i * 2 });
      f.put(`reedRing${k}${i}`, 'bubbles', f.at(at, 0, 0.04), { yaw: i, size: 0.25 });
    }
  });
}
/** A sky with a crack in it, on the ground of the lake. */
function sky(f: Frame) {
  const t = f.age('sky/opens');
  if (t < 0 || f.is(...EARLY, 'lake')) return;
  const [x, , z] = areas.spring.center, k = clamp(t / 6) * (f.is('reeds', ...LAST_ACTS) ? 0.3 : 1);
  f.put('otherSide', 'spring', [x, LAKE - 1.2, z], { yaw: bearing, size: 2.6 * k + 0.1, far: 140 });
  for (let i = -3; i <= 3; i++) f.put('split' + i, 'crack', [x + Math.sin(bearing) * i * 4.3 + Math.sin(i * 2) * 0.9, LAKE + 0.03, z + Math.cos(bearing) * i * 4.3], { yaw: bearing + Math.sin(i * 1.7) * 0.4, size: (1.35 - Math.abs(i) * 0.16) * k + 0.05, far: 140 });
  for (let i = -1; i <= 1; i++) f.light('open' + i, [x + Math.sin(bearing) * i * 9, LAKE - 1, z + Math.cos(bearing) * i * 9], (4200 + 500 * Math.sin(f.t * 0.8 + i)) * k, 20, BELOW, 170);
  // Ash Lake has trees down there. This has people, on their backs, and they look up.
  if (f.is('sky')) for (const v of f.s.vehicles) if (v.id === 0 && v.occupants.length && v.held === undefined) for (let i = 0; i < 5; i++) {
    const u = (f.t * 0.022 + i * 0.2) % 1, side = i % 2 ? 0.45 : -0.5, r = yawOf(v.rotation);
    f.actor('face' + i, FACES[i], f.at(v.position, side, -1.15 - 0.5 * Math.abs(u - 0.5), 4.6 - u * 8, r), 'wait', r + i * 1.3, { pitch: 1.5708 });
  }
  if (f.recent('dive/down', 9)) for (let i = 0; i < 5; i++) f.put('breath' + i, 'bubbles', [x + Math.sin(i * 2) * 2, LAKE + 0.06, z + Math.cos(i * 2) * 2], { yaw: i, size: 0.9 });
}
function bank(f: Frame) {
  const [x, , z] = areas.lamp.center, wick: Vec3 = [x - 0.25, -35.2, z - 0.45], out = f.has('lamp/snuff') || f.is('complete'), t = f.age('lamp/snuff');
  f.put('lastStand', 'lampStand', f.at(wick, 0, -1.485), { yaw: 0.6 });
  f.put('lastLamp', 'lamp', wick);
  // While somebody still steers by it there is a hand on the hood: down when they ring, up when he knocks.
  const down = f.is('ride', 'call') && latest(f, 'call/dark', 'call/lit') && !f.has('call/home'), moved = clamp(Math.min(...['call/dark', 'call/lit'].map((id) => (f.has(id) ? f.age(id) : 9))) * 4);
  const over = down ? moved : f.is('ride', 'call') && f.has('call/lit') ? 1 - moved : 0;
  f.put('lastHood', 'lampHood', f.at(wick, 0, out ? 0.57 * (1 - clamp(t < 0 ? 1 : t * 2.2)) : 0.57 * (1 - over)), { yaw: 0.6 });
  if (down) f.light('lastGap', f.at(wick, 0, 0.05), 26, 2, FLAME);
  else if (!out) { f.put('lastFlame', 'flame', f.at(wick, 0, 0.18), { size: 1.2 }); f.light('lastLight', f.at(wick, 0, 0.5), 520, 12, FLAME, 190); }
  else if (t >= 0 && t < 5) f.put('lastSmoke', 'fume', f.at(wick, 0, 0.6 + t * 0.2), { size: 0.4 });
}
/** Three herons that stand still until somebody comes. */
function herons(f: Frame) {
  (f.m.areas.heron1 ? ['heron1', 'heron2', 'heron3'] : []).forEach((name, i) => {
    const t = f.age('heron/' + i), a = i * 2.2 + 0.6;
    if (i === 1) f.put('heronLog', 'driftLog', [f.at(name)[0], LAKE + 0.08, f.at(name)[2]], { yaw: a + 1.2 });
    // One on the bank, one on a log where it is too deep for its legs, one in the shallows.
    if (t < 0) f.put(name, 'heron', i ? [f.at(name)[0], LAKE + (i === 1 ? 0.27 : -0.4), f.at(name)[2]] : name, { yaw: a, ground: !i });
    else if (t < 7) f.put(name, Math.floor(t * 4.5) % 2 ? 'heronFliesDown' : 'heronFlies', f.at(name, Math.sin(a) * t * 5, 0.6 + t * 1.5, Math.cos(a) * t * 5), { yaw: a + Math.PI, roll: 0.1 * Math.sin(t * 3) });
  });
}

// ---- Life. What one sees of the ten small situations in life.ts, and only from close by: the fog keeps the rest.
/** Has `a` happened, and after `b`? */
const latest = (f: Frame, a: string, b: string) => f.has(a) && (!f.has(b) || f.age(a) < f.age(b));
const close = (f: Frame, at: Vec3, d = 45) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < d);
const VIEW = Math.atan2(SHUTTER[0] - booth[0], SHUTTER[2] - booth[2]);
function onShore(f: Frame) {
  if (!f.is(...EARLY)) return;
  if (close(f, SHUTTER)) {
    // As wide as a hand, for three seconds, and somebody behind it.
    const up = Math.max(...['booth/looks', 'booth/gives'].map((q) => { const t = f.age(q); return t < 0 || t > 3 ? 0 : Math.min(1, t * 3, (3 - t) * 3); }));
    f.put('ticketShutter', 'shutter', [SHUTTER[0], SHUTTER[1] + 0.24 * up, SHUTTER[2]], { yaw: VIEW, size: 0.44 });
    f.put('ticketTray', 'tray', f.at(SHUTTER, 0, -0.03, 0.12, VIEW), { yaw: VIEW });
    f.put('ticketBell', 'ticketBell', f.at(SHUTTER, -0.14, 0.005, 0.2, VIEW), { yaw: VIEW + Math.PI });
    if (up > 0 && f.recent('booth/gives', 3)) f.put('ticketHand', 'glove', f.at(SHUTTER, 0.1, 0.05, 0.1 + 0.16 * up, VIEW), { yaw: VIEW, pitch: 1.4, size: 0.8 });
  }
  if (close(f, SHOES)) {
    // Eight pairs in a row, toes to the lake, as one puts them down. One pair has been kicked over in a hurry.
    for (let i = 0; i < 16; i++) {
      const pair = i >> 1, hurry = pair === 5;
      f.put('shoe' + i, 'boot', f.at(SHOES, (i % 2) * 0.17 + (hurry && i % 2 ? 0.5 : 0), 0, pair * 0.62, 0.45), { ground: true, yaw: hurry ? 2.1 + i : 1.2 + 0.09 * Math.sin(i * 2.3), roll: hurry && i % 2 ? 1.5 : 0, size: 0.78 + 0.05 * (pair % 4) });
    }
    BOTTLES.forEach((b, i) => { f.put('swimCup' + i, 'tinMug', f.at(b, 0.4, 0, 0.3 - i * 0.7), { ground: true, roll: i ? 1.5 : 0 }); f.put('swimTowel' + i, 'groundBlanket', f.at(b, 0.8, 0, -0.5), { ground: true, yaw: i * 2, size: 0.65 }); });
    // Out of the water and past their shoes, long steps, all the way to the cars.
    for (let i = 0; i < 26; i++) f.put('fled' + i, 'wetPrint', f.at(mix([882.5, -37.4, -505], [908, -36.4, -489], i / 26), (i % 2 ? 0.2 : -0.2) + 0.3 * Math.sin(i), 0, 0.2 * Math.sin(i * 1.7)), { ground: true, yaw: face([882.5, 0, -505], [908, 0, -489]), size: 0.85 });
  }
  if (close(f, WAITER)) {
    f.lamp('waiterLamp', f.at(CUP, -0.1, -0.3, 0.7), true, 110);
    f.put('waiterFlask', 'flask', f.at(WAITER, 0.7, 0.05, 0.15), { ground: true, roll: f.recent('cup/pours', 1.6) ? 1.1 : 0 });
    f.put('waiterCup', 'tinMug', f.at(WAITER, 0.55, 0.02, -0.1), { ground: true });
    const gone = f.recent('cup/shared', 40), pours = f.age('cup/gives'), rings = f.age('cup/answers');
    f.put('secondCup', 'tinMug', f.at(CUP, 0, 0, 0), { ground: true, roll: gone ? 1.5 : pours >= 0 && pours < 2 ? 1.2 : 0 });
    // It goes into the lake, and a little later a ring comes back from where there is nobody.
    const IN: Vec3 = [875.4, LAKE + 0.04, -513.6];
    if (pours >= 0 && pours < 3) f.put('poured', 'bubbles', IN, { size: 0.3 + pours * 0.2 });
    if (rings >= 0 && rings < 5) f.put('answered', 'bubbles', [IN[0] - 7 + rings * 1.4, IN[1], IN[2] - 0.6], { yaw: 1.2, size: 1.5 - rings * 0.22 });
  }
  birds(f);
  if (f.is('shore') || f.has('room/slides')) return;
  if (close(f, CRUMBS) && !f.has('flock/fed')) f.put('crust', 'breadSlice', CRUMBS, { ground: true, yaw: 0.6 });
  if (close(f, COUNTER)) {
    f.put('coatRail', 'coats', f.at(COUNTER, 0, 0, 2.6, HALL), { yaw: HALL });
    f.put('coatCounter', 'mess', COUNTER, { yaw: HALL + Math.PI, size: 0.62 });
    f.lamp('coatLamp', f.at(COUNTER, 1.1, 0.5, 0, HALL), true, 130);
    f.put('coatBook', 'ledger', f.at(COUNTER, -0.7, 0.49, 0, HALL), { yaw: HALL });
    const hands = ['coat/given', 'coat/back'].some((q) => f.recent(q, 5));
    if (hands) f.put('coatNow', 'looseCoat', f.at(COUNTER, 0.1, 0.72, 0, HALL), { yaw: HALL, pitch: 1.3 });
    f.put('coatNext', 'looseCoat', f.at(RACK, 0, 1.35, 0, HALL), { yaw: HALL });
  }
  if (close(f, LINE)) {
    const taut = f.recent('line/taut', 2) ? 1 : 0, runs = f.age('line/runs'), out = f.has('line/up') || (runs >= 0 && runs < 14), over = f.at(LINE, 0.15, 0, -1.1, HALL);
    f.put('lineCoil', 'soundingLine', f.at(LINE, 0.6, 0, 0.4, HALL), { yaw: 1 });
    if (!out) f.put('lineDown', 'rope', [over[0] + 0.03 * Math.sin(f.t * 40) * taut, LAKE - 0.6, over[2]], { yaw: HALL, roll: 0.05 * Math.sin(f.t * 1.4) * (1 - taut) });
    if (runs >= 0 && runs < 2.5) f.put('lineRuns', 'springBoil', [over[0], LAKE + 0.05, over[2]], { size: 0.5 + runs * 0.4 });
    f.put('lineBook', 'ledger', f.at(LINE, 0.9, 0.05, 0.9, HALL), { yaw: 0.4 });
    // It is still lit.
    if (f.recent('line/up', 30)) f.light('lineFound', f.at(LINE, -1.4, 0.3, 1.1, HALL), 70, 2.5, BELOW);
  }
}
function birds(f: Frame) {
  const at = f.at('flock'), gone = f.age('flock/up'), hop = f.age('flock/warns');
  if (f.is('shore') || gone > 7 || !Number.isFinite(at[0]) || !close(f, at, 60)) return;
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 0.4, x = Math.sin(a) * (0.5 + 0.22 * i), z = Math.cos(a) * (0.5 + 0.2 * i);
    if (gone >= 0) f.put('bird' + i, i % 2 === Math.floor(f.t * 11) % 2 ? 'cootFlies' : 'cootFliesDown', f.at(at, x + Math.sin(a) * gone * 4, 0.3 + gone * (1.6 + 0.2 * i), z + Math.cos(a) * gone * 4), { yaw: a + Math.PI });
    else f.put('bird' + i, hop >= 0 && hop < 2 && Math.floor(f.t * 7 + i) % 2 ? 'cootFlies' : 'coot', f.at(at, x, hop >= 0 && hop < 2 ? 0.7 * Math.sin((hop / 2) * Math.PI) : 0.02 * Math.abs(Math.sin(f.t * 5 + i)), z), { yaw: f.recent('flock/hush', 3) ? face(at, GRASS[1]) : f.t * 0.3 + a, size: 0.94 + 0.04 * i });
  }
}
/** Which way a boat lies on the skipper's course. */
const lies = (p: Vec3) => { let best = 0; for (let i = 1; i < WAY.length - 1; i++) if (Math.hypot(p[0] - WAY[i][0], p[2] - WAY[i][2]) < Math.hypot(p[0] - WAY[best][0], p[2] - WAY[best][2])) best = i; return face(WAY[best], WAY[best + 1]); };
function onLake(f: Frame) {
  if (!f.is('lake', 'sky')) return;
  if (close(f, COAT, 60)) {
    const buoy: Vec3 = [COAT[0], LAKE + 0.05 * Math.sin(f.t * 0.9), COAT[2]], off = f.has('coat/have') || f.has('coat/falls'), t = Math.min(...['coat/knock', 'coat/rings'].map((q) => (f.has(q) ? f.age(q) : 99))), swing = t < 5 ? Math.sin(t * 4.4) * 0.4 * Math.exp(-t * 0.6) : 0;
    f.put('raft3', 'bellBuoy', buoy, { yaw: bearing });
    f.put('ring3', 'buoyBell', f.at(buoy, 0, 2.05, 0), { yaw: bearing, roll: swing });
    // Both sleeves knotted round it. With every stroke it slides a little.
    const slid = off ? 0 : clamp(f.elapsed / 150) * 0.45;
    if (!off) f.put('coatRound0', 'buoyCoat', f.at(buoy, 0, 2.05 - slid, 0), { yaw: bearing, roll: swing });
    if (f.recent('coat/falls', 40)) f.put('coatFloats', 'coatAfloat', f.at(buoy, 1.6 + f.age('coat/falls') * 0.05, 0, 0.6), { yaw: f.t * 0.05 });
    f.put('bellBoat', 'kayak', f.at(buoy, 1.9, 0, 0.5 + 0.15 * Math.sin(f.t * 0.4)), { yaw: 0.5 + 0.1 * Math.sin(f.t * 0.3) });
  }
  if (f.has('coat/have')) { const v = f.s.vehicles.find((q) => q.occupants.length && q.held === undefined); if (v) f.put('coatOverMotor', 'buoyCoat', f.at(v.position, 0, 1, 3.7, yawOf(v.rotation)), { yaw: yawOf(v.rotation), size: 1.15 }); }
  const boat = f.at('skiff'), away = f.age('skipper/gone');
  if (f.is('lake') && Number.isFinite(boat[0]) && away < 7 && close(f, boat, 60)) {
    const yaw = lies(boat), at: Vec3 = [boat[0] + Math.max(0, away) * 1.1, LAKE + 0.02 * Math.sin(f.t), boat[2] - Math.max(0, away) * 2.6], flat = latest(f, 'skipper/flat', 'skipper/up') || away >= 0;
    f.put('skiffHull', 'skiff', at, { yaw });
    f.actor('skipper', 'elder', f.at(at, 0, flat ? 0.05 : 0.12, 0.9, yaw), flat ? 'lie' : f.recent('skipper/gives', 6) ? 'point' : f.recent('skipper/waves', 4) ? 'wave' : 'kerb', f.recent('skipper/gives', 6) ? face(at, COAT) : yaw);
    if (!flat) f.put('skipperPole', 'boatHook', f.at(at, 0.5, 0.2, 0.8, yaw), { roll: 0.35 + 0.12 * Math.sin(f.t * 1.6), yaw });
    // Somebody under a blanket, on the way over. On the way back the boat is empty.
    if (!latest(f, 'skipper/lands', 'skipper/fetches')) f.actor('ferried', 'resident', f.at(at, 0, 0.05, -1.1, yaw), 'lie', yaw + Math.PI);
  }
  // On an old log, in order of size, and every head turned to the same place in the water.
  if (close(f, LOG, 50)) {
    const it = f.at('follower'), down = f.age('turtles/down'), dry = down < 0 || latest(f, 'turtles/up', 'turtles/down');
    f.put('turtleLog', 'driftLog', [LOG[0], LAKE + 0.08, LOG[2]], { yaw: bearing + 1.1 });
    for (let i = 0; i < 6; i++) {
      const p = f.at([LOG[0], LAKE + 0.27, LOG[2]], 0, 0, (i - 2.5) * 0.42, bearing + 1.1), slide = dry ? 0 : clamp((down - i * 0.12) * 2.5);
      if (slide < 1) f.put('turtle' + i, 'turtle', f.at(p, slide * 0.7, -slide * 0.4, 0, bearing + 1.1), { yaw: Number.isFinite(it[0]) ? face(p, it) : 0, roll: -slide * 0.8, size: 1.9 - i * 0.17 });
      else if (down < 3) f.put('turtlePlop' + i, 'bubbles', f.at(p, 0.8, -0.24, 0, bearing + 1.1), { size: 0.25 + down * 0.1 });
    }
  }
}
/** The old man with the pole, and the last of those he takes over. And the others, of whom one sees a lamp. */
function ferry(f: Frame) {
  const boat = f.at('ferry'), home = f.age('call/home');
  if (!f.has('call/knock') && !f.is('call') && !f.has('call/home')) return;
  if (Number.isFinite(boat[0]) || home >= 0) {
    const last = ROAD[ROAD.length - 1], from = ROAD.findLast((p) => p[2] < boat[2] - 0.5) ?? ROAD[0], to = ROAD[Math.min(ROAD.length - 1, ROAD.indexOf(from) + 1)], yaw = home >= 0 ? face(ROAD[ROAD.length - 2], last) : face(from, to);
    const at: Vec3 = home >= 0 ? last : boat, knocks = f.recent('call/knock', 1.6);
    f.put('skiffHull', 'skiff', [at[0], LAKE + 0.02 * Math.sin(f.t), at[2]], { yaw });
    f.put('skipperPole', 'boatHook', f.at(at, 0.5, knocks ? 0.35 + 0.12 * Math.abs(Math.sin(f.t * 9)) : 0.2, 0.8, yaw), { roll: 0.35 + 0.12 * Math.sin(f.t * 1.6), yaw });
    if (home < 0 || home < 4) f.actor('skipper', 'elder', f.at(at, 0, 0.12, 0.9, yaw), knocks ? 'work' : 'kerb', yaw);
    else f.actor('skipper', 'elder', [579.6, -36.8, -151.4], 'wave', face([579.6, -36.8, -151.4], areas.lamp.center));
    if (home < 3) f.actor('ferried', 'resident', f.at(at, 0, 0.05, -1.1, yaw), 'lie', yaw + Math.PI);
    else f.actor('ferried', 'resident', [580.8, -36.8, -149.6], 'kerb', 1.2);
    // He has no lamp, only a cigarette. It is enough to see that somebody is there.
    if (home < 0) f.light('ferryGlow', [at[0], LAKE + 1.5, at[2]], knocks ? 46 : 16, 3, FLAME, 60);
  }
  const bell = f.at('others');
  if (f.active('others') && Number.isFinite(bell[0])) {
    const swing = 0.25 * Math.sin(f.t * 5);
    f.put('othersHull', 'skiff', [bell[0], LAKE, bell[2]], { yaw: face(bell, areas.lamp.center), size: 1.3 });
    f.put('othersMast', 'boatHook', [bell[0], LAKE - 0.6, bell[2]], { roll: -0.08 });
    f.put('othersLamp', 'lamp', [bell[0] + swing, LAKE + 2, bell[2]], { roll: swing });
    f.light('othersLight', [bell[0], LAKE + 2.4, bell[2]], f.recent('call/bell', 0.8) ? 620 : 360, 10, FLAME, 150);
  }
}
function onFarBank(f: Frame) {
  if (!f.is(...LAST_ACTS)) return;
  // He is across, and so is somebody with a blanket round the shoulders.
  ferry(f);
  const ring = f.at('ring');
  if (Number.isFinite(ring[0])) f.put('swimRing', 'tube', f.has('lesson/ring') ? ring : f.at(ring, 0, 0.1), { pitch: 1.5708, size: 0.95 });
  // Whoever has drunk with the one at the boat finds the second cup here.
  if (f.has('cup/shared')) f.put('secondCup', 'tinMug', f.at(areas.lamp.center, -1, 0, 0.5), { ground: true });
}
// ---- The theatre under the light
const POSE = (f: Frame, id: string) => { if (f.s.course) room.state = f.s.course; return room.poseAt(room.piece(id), f.s.tick); };
function theatre(f: Frame) {
  const away = f.age('house/current');
  if (!(f.is('house') || (f.is('sky') && f.has('house/knock'))) || away > 14) return;
  // The stage is lit from behind, and what one takes for a curtain hangs in that light.
  for (const [i, x] of [-3.4, 0, 3.4].entries()) f.light('stageLight' + i, house(x, -2.2, 13.4), 2600 + 400 * Math.sin(f.t * 0.7 + i), 11, BELOW, 120);
  f.light('seatLight', house(1, -2.4, -2.5), 1500, 10, 0xa9e8c8, 110);
  // A few that no bench held. They have been standing about here ever since.
  for (let i = 0; i < 9; i++) f.put('oldSeat' + i, 'chair', house(-5.4 + ((i * 3.7) % 11), -3.98, 4 + ((i * 2.3) % 3)), { yaw: i * 1.9, pitch: i % 3 === 1 ? 1.5 : 0, roll: i % 4 === 2 ? 1.3 : 0.05 });
  for (let i = 0; i < 12; i++) f.put('houseWeed' + i, 'waterWeed', house(-7.4 + ((i * 4.1) % 15), -4, -7.4 + ((i * 3.3) % 11)), { size: 1 + 0.2 * (i % 3), yaw: i * 1.7, roll: 0.16 * Math.sin(f.t * 0.6 + i), pitch: 0.12 * Math.sin(f.t * 0.5 + i * 2) });
  // Air on its way up, wherever somebody has it.
  for (let i = 0; i < 3; i++) { const p = pocket(i); f.put('tinRing' + i, 'bubbles', [p[0], LAKE + 0.04, p[2]], { yaw: f.t * 0.2 + i, size: 0.5 }); f.light('tin' + i, [p[0], LAKE + 0.6, p[2]], 45, 2.6, BELOW); }
  f.s.players.forEach((p) => { if (p.under || p.stunt?.kind === 'swept') for (let i = 0; i < 3; i++) { const u = (f.t * 0.9 + i / 3) % 1; f.put(`gasp${p.id}${i}`, 'bubbles', [p.position[0] + 0.2 * Math.sin(i * 2), p.position[1] + 1 + u * (LAKE - p.position[1] - 1), p.position[2]], { size: 0.12 + 0.2 * u }); } });
  // What their lamps reach. It goes over the benches like a hand.
  for (const v of f.s.vehicles) if (v.id > 0 && v.kind === 'glassBoat' && v.health > 0 && v.held === undefined && Math.hypot(v.position[0] - areas.theatre.center[0], v.position[2] - areas.theatre.center[2]) < 30) for (const y of [0.7, 2.2]) f.light(`beam${v.id}${y}`, [v.position[0], LAKE - y, v.position[2]], 700, 3.4, FLAME, 90);
  const prod = f.age('house/prods'), poke = f.age('house/pole');
  if (prod >= 0 && prod < 1.2) { const v = f.s.players.find((p) => p.under); if (v) f.put('prodPole', 'boatHook', [v.position[0], v.position[1] + 0.5 + prod * 0.8, v.position[2]], { roll: 0.25 }); }
  const lid = pocket(f.has('house/found') ? 2 : 1);
  if (poke >= 0 && poke < 3) f.put('hookPole', 'boatHook', [lid[0] + 0.3 * Math.sin(poke * 3), LAKE - 0.5 + 1.4 * Math.abs(poke - 1.5) / 1.5, lid[2] + 0.3 * Math.cos(poke * 2.3)], { roll: 0.12 * Math.sin(poke * 4) });
  if (!f.has('house/trident')) { f.put('trident', 'trident', f.at(TRIDENT, -0.85, 0.14, 0, STAGE + 0.6), { pitch: Math.PI / 2, yaw: STAGE + 0.6 + Math.PI / 2 }); f.light('tridentLight', f.at(TRIDENT, 0, 0.8), 160, 2.5, GREY); }
  // The box of tin has a floor of bars in one corner, and her foot is through it. Whoever has the trident has it between them.
  const bars = f.at(pocket(2, 1.03, 1.03), 0, 0.375), free = f.age('house/free'), prises = f.active('grate') && free < 0 && f.s.players.some((p) => Math.hypot(p.position[0] - bars[0], p.position[2] - bars[2]) < 2.4);
  f.put('grateFrame', 'grateFrame', bars, { yaw: STAGE });
  f.put('grateLeaf', 'grateLeaf', f.at(bars, 0, 0.012, 0.472, STAGE), { yaw: STAGE, pitch: free < 0 ? (prises ? 0.02 * Math.sin(f.t * 5) : 0) : -1.35 * clamp(free / 0.6) });
  if (prises) f.put('prising', 'trident', f.at(bars, 0, 1.6, -0.5, STAGE), { yaw: STAGE, pitch: 2.85 + 0.05 * Math.sin(f.t * 5) });
  // It lies in the pit with its face to the wall. Once she is free it lies there no longer.
  const wakes = f.age('house/wakes');
  // After the first box of air it is somewhere else, and what one sees is a back that goes past.
  const roams = f.has('house/stirs') && f.age('house/free') < 0, tail = f.at('sleeper'), nose = f.at('follower'), long = Math.hypot(nose[0] - tail[0], nose[2] - tail[2]);
  if (roams && long > 0.5) for (let i = 0; i < 3; i++) f.put('coil' + i, 'deepBack', [nose[0] + (tail[0] - nose[0]) * i * 0.8, LAKE - 3.1 + 0.12 * Math.sin(f.t * 1.6 - i * 0.9), nose[2] + (tail[2] - nose[2]) * i * 0.8], { yaw: Math.atan2(nose[0] - tail[0], nose[2] - tail[2]) + 0.16 * Math.sin(f.t * 1.6 - i), size: 0.43 - Math.abs(i - 1) * 0.06 });
  // What it brings her: a great bubble, up into the tin.
  if (f.recent('house/brings', 2)) { const p = pocket(2), up = f.age('house/brings') / 2; f.put('brought', 'bubbles', [p[0], LAKE - 3 + 2.8 * up, p[2]], { yaw: f.t, size: 0.9 }); }
  if (wakes < 0 && !f.has('house/stirs')) for (let i = 0; i < 3; i++) f.put('coil' + i, 'deepBack', f.at(COIL, (i - 1) * 2.5, -0.5 + 0.08 * Math.sin(f.t * 0.7 - i), 0.3 * Math.sin(i * 2), STAGE), { yaw: STAGE + 1.57 + 0.14 * (i - 1), size: 0.43 - Math.abs(i - 1) * 0.06 });
  // Behind the frame it was hanging down like a curtain, all of it, in folds.
  const turn = clamp(wakes / 5);
  for (let i = 0; i < 6; i++) f.put('fold' + i, 'deepBack', house(-6 + i * 2.4 + (wakes > 0 ? turn * turn * 9 : 0), -2.6 + 0.1 * Math.sin(f.t * 0.5 + i) + turn * Math.sin(f.t * 1.4 - i), 14.6 + turn * 1.5 * Math.sin(f.t - i)), { yaw: STAGE + 1.57 * turn, pitch: 1.5 * (1 - turn), roll: 0.1 * Math.sin(f.t * 0.4 + i), size: 0.52, far: 90 });
  // Their boat, glass first, and it takes its time.
  const sinks = f.age('house/sinks');
  if (sinks >= 0) {
    const d = clamp(sinks / 6), y = -0.1 - 3.05 * d * d * (3 - 2 * d), rock = (1 - d) * 0.35 * Math.sin(sinks * 1.7);
    f.put('ourBoat', 'glassWreck', house(1.6 - 1.2 * d, y, 11.2), { yaw: STAGE + 0.9 + 0.3 * d, roll: 0.25 + rock, pitch: 0.18 * (1 - d) - 0.03 });
    f.light('ourLamp', house(1.6 - 1.2 * d, y + 0.8, 11.2), 480 * (sinks < 14 ? 1 : 0.4 + 0.3 * Math.sin(f.t * 11)), 5, FLAME, 90);
    if (sinks < 9) for (let i = 0; i < 5; i++) f.put('ourAir' + i, 'bubbles', house(1.6 - 1.2 * d + Math.sin(i * 2) * 1.4, y + ((sinks * 1.3 + i * 0.6) % 3) * 0.9, 11.2 + Math.cos(i * 3)), { size: 0.7 });
  }
}
/** She sits behind the stage and knocks. Later she is always two steps behind somebody, and at last on the bank in a blanket. */
function swimmer(f: Frame) {
  const at = f.at('swimmer');
  if (!f.is('house', 'reeds', ...LAST_ACTS) || !Number.isFinite(at[0])) return;
  if (f.is('house')) { if (!f.has('house/current')) f.actor('swimmer', 'student', f.at(at, 0, 0.35), f.recent('house/knock', 2) ? 'bang' : 'cold', STAGE); return; }
  const near = f.s.players.filter((p) => p.health > 0).sort((a, b) => Math.hypot(a.position[0] - at[0], a.position[2] - at[2]) - Math.hypot(b.position[0] - at[0], b.position[2] - at[2]))[0];
  const rests = !f.is('reeds') && Math.hypot(at[0] - 596, at[2] + 158) < 1;
  f.actor('swimmer', 'student', at, rests ? 'huddle' : 'walk', near ? face(at, near.position) : 0);
}

// ---- The boardwalk
function boardwalk(f: Frame) {
  if (!f.is('reeds', 'far')) return;
  const breaks = f.age('walk/breaks');
  for (let i = 0; i <= 42; i++) {
    const s = (i * LONG) / 42, side = i % 2 ? 1 : -1, spot = walk(s, side * (1.7 + ((i * 1.7) % 2.4)), LAKE - 0.6);
    if (!close(f, spot.at, 40)) continue;
    // Whatever stands here has been moving since long before there was any wind.
    for (let j = 0; j < 2; j++) f.put(`wetReed${i}${j}`, 'reedClump', f.at(spot.at, Math.sin(i + j * 2) * 0.7, 0, Math.cos(i * 2 + j) * 0.8), { size: 0.85 + 0.15 * ((i + j) % 3), roll: 0.12 * Math.sin(f.t * 0.7 + i + j), pitch: 0.08 * Math.sin(f.t * 0.5 + i), yaw: i });
  }
  // Where one plank ends and the next begins it stands on piles. They stay when it breaks, and the end that stays up lies on them.
  planks.forEach(({ to }, i) => { const under = walk(to, 0, DECK - 0.16 - 2.6); if (close(f, under.at, 45)) f.put('walkPile' + i, 'walkPile', under.at, { yaw: under.yaw }); });
  STRINGS.forEach((s, i) => {
    const rung = f.age('string/rings/' + i), cut = f.has('string/cut/' + i), here = walk(s);
    if (!close(f, here.at, 45)) return;
    const gone = f.has('string/rings/' + i) && rung > 2.6, all = f.recent('walk/rings', 6);
    for (const d of [-1, 1]) {
      const post = walk(s, d * 1.12, LAKE - 1.4).at, swing = rung >= 0 && rung < 4 ? Math.sin(rung * 11) * 0.7 * Math.exp(-rung * 0.8) : all ? 0.5 * Math.sin(f.t * 12 + i) : 0.03 * Math.sin(f.t + i);
      f.put(`stringPost${i}${d}`, 'stringStake', post, { yaw: here.yaw + (d > 0 ? Math.PI : 0) });
      if (!gone) f.put(`stringBell${i}${d}`, 'goatBell', walk(s, d * 1.0, LAKE + 1.225).at, { yaw: here.yaw, roll: swing, size: 1.4 });
    }
    // The string itself, at the height of a knee.
    if (!cut && !gone) f.put('string' + i, 'tripString', walk(s, -1.1, DECK + 0.3).at, { yaw: here.yaw });
    // He has his lamp between his feet and a cloth over it.
    const p = stand(i).at;
    if (!gone) { f.put('reedLamp' + i, 'lamp', [p[0], p[1], p[2]], { yaw: i }); f.light('reedGlow' + i, [p[0], p[1] + 0.3, p[2]], 60, 3, FLAME, 70); }
  });
  // Somebody goes along in there. The reeds part round him, against the wind, and swing back when he stops.
  if (!f.has('walk/rings')) STRINGS.forEach((_, i) => {
    const he = f.at('reedman' + i), stops = f.age('reed/stops'), rung = f.age('string/rings/' + i), lean = f.recent('reed/along', 3.6) && !(stops >= 0 && stops < f.age('reed/along')) ? 1 : stops >= 0 && stops < 2 ? Math.cos(stops * 5) * (1 - stops / 2) : 0;
    if (!Number.isFinite(he[0]) || rung > 2.6 || !close(f, he, 25)) return;
    for (let j = 0; j < 4; j++) f.put(`parts${i}${j}`, 'reedClump', f.at(he, Math.sin(j * 1.57 + 0.5) * 0.9, -0.6, Math.cos(j * 1.57 + 0.5) * 0.9), { size: 0.9, yaw: j * 1.57 + 0.5, roll: 0.05 * Math.sin(f.t + j), pitch: 0.38 * lean });
    if (lean > 0) f.put('parting' + i, 'bubbles', [he[0], LAKE + 0.03, he[2]], { yaw: f.t * 0.4, size: 0.5 });
  });
  const at = f.at('taken'), ram = f.age('walk/ram'), front = breaks >= 0 && !f.has('walk/gone');
  if (front || (ram >= 0 && ram < 4)) {
    const k = front ? 1 : 1 - clamp(ram / 4);
    for (let i = 0; i < 6; i++) f.put('ram' + i, i % 2 ? 'springBoil' : 'spume', f.at(at, Math.sin(i * 1.1) * 1.7, 0.1 + 0.3 * Math.abs(Math.sin(f.t * 5 + i)), Math.cos(i * 1.1) * 1.7), { yaw: i + f.t, size: 1.7 * k + 0.1 });
    // One sees a back, and then the next, and no more than that.
    for (let i = 0; i < 2; i++) f.put('ramBack' + i, 'deepBack', f.at(at, 0, LAKE - at[1] - 1.5 + 1.1 * k * Math.abs(Math.sin(f.t * 1.6 + i)), (i - 0.5) * 2.8, f.t * 0.2), { yaw: f.t * 0.2, size: 0.43 });
  }
  for (let i = 0; i < 4; i++) { const t = f.age('walk/wave'); if (t >= 0 && t < 5) f.put('wave' + i, 'spume', walk(LONG - 5 + t, (i - 1.5) * 1.3, LAKE + 0.1).at, { size: 1.6 * (1 - t / 5) + 0.1, yaw: i }); }
}

// ---- The sky ride
const LEVER_Z = -1;
function cableway(f: Frame) {
  // The shells of the two cabins and the two wheels hang there whether somebody rides or not.
  for (const id of ['ours', 'theirs']) {
    const { r, p } = POSE(f, id), turned = Math.atan2(r[6], r[8]);
    if (close(f, p as Vec3, 150)) f.put('shell/' + id, 'skyCabin', p as Vec3, { yaw: turned, pitch: Math.asin(Math.max(-1, Math.min(1, -r[7]))), roll: Math.atan2(r[1], r[4]), far: 150 });
    // At its front one drives it oneself.
    if (id === 'ours' && close(f, p as Vec3, 40)) {
      f.put('skyLever', 'skyLever', toWorld({ r, p }, [0, 0, LEVER_Z]), { yaw: turned + Math.PI });
      f.put('skyLeverArm', 'skyLeverArm', toWorld({ r, p }, [0, 0.66, LEVER_Z]), { yaw: turned + Math.PI, pitch: f.has('cable/goes') ? -0.35 + clamp(f.age('cable/goes') * 3) : -0.35 });
    }
  }
  for (const [i, z] of [1, -2.5 - SPAN].entries()) { const p = f.at(TOWER, 0, HIGH + 3.1, z, ROPE); if (close(f, p, 150)) f.put('wheel' + i, 'ropeWheel', p, { yaw: ROPE + (f.recent('cable/goes', 60) ? f.t * 0.6 : 0), far: 150 }); }
  if (!f.is(...LAST_ACTS) || f.is('complete')) return;
  const theirs = POSE(f, 'theirs'), ours = POSE(f, 'ours'), there = f.has('cable/there'), goes = f.has('cable/goes'), dark = f.has('keeper/gone') && !goes;
  // Three men and three lamps, and one of them waves.
  if (!there) for (let i = 0; i < 3; i++) {
    const p = toWorld(theirs, [[-0.5, 0, -0.7], [0.45, 0, 0.1], [-0.35, 0, 0.8]][i] as Vec3), near = close(f, p, 30);
    if (!dark) f.lamp('wireLamp' + i, toWorld(theirs, [i % 2 ? 0.8 : -0.8, 0.02, -0.9 + i * 0.8]), true, 260);
    if (near) f.actor('wireMan' + i, FACES[i + 1], p, f.recent('cable/slips', 8) && i === 1 ? 'wave' : i ? 'cold' : 'wait', ROPE + (f.recent('cable/slips', 8) ? 1.57 : 0));
  } else DECKED.forEach((p, i) => f.lamp('homeLamp' + i, f.at(p, 0.5, 0.02, 0.3), true, 110));
  f.lamp('stationLamp', toWorld(ours, [0.8, 0.02, 0.9]), goes, 150);
  // All of it, once. It passes under both cabins, crosswise, and every lamp it has ever taken burns in it.
  const t = f.age('deep/whole');
  if (t >= 0 && t < 13) for (let i = 0; i < 9; i++) {
    const at = f.at('taken'), along = 30 - t * 5 + i * 5.2, lift = clamp(t / 2) * (1 - clamp((t - 10) / 3)), y = LAKE - 2.6 + 1.5 * lift + 0.5 * Math.sin(t * 0.9 - i * 0.7), p: Vec3 = [at[0] + 2.2 * Math.sin(t * 0.5 - i * 0.6), y, at[2] + along];
    f.put('whole' + i, 'deepBack', p, { yaw: 0.2 * Math.cos(t * 0.5 - i * 0.6) * -1, pitch: 0.07 * Math.cos(t * 0.9 - i * 0.7), size: 0.9 - Math.abs(i - 3) * 0.045, far: 160 });
    if (i % 2) f.light('swallowed' + i, [p[0], y - 0.2, p[2]], 900 * lift, 6, FLAME, 160);
    else f.light('wholeLight' + i, [p[0], y - 1, p[2]], 1300 * lift, 9, BELOW, 160);
  }
}
export const stillWater: Score = (f) => {
  shore(f);
  ballroom(f);
  boats(f);
  follower(f);
  sky(f);
  reeds(f);
  bank(f);
  herons(f);
  onShore(f);
  onLake(f);
  onFarBank(f);
  theatre(f);
  swimmer(f);
  boardwalk(f);
  cableway(f);
};
