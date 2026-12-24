import { Course, toWorld } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { areas, bearing, BELLS, booth, FLOOR, hall, HALL, LAKE, MID, STAND, start } from '../../../../content/missions/05-still-water/places.ts';
import { course, GLASS, RISES, T } from '../../../../content/missions/05-still-water/room.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';

// Almost no colour: grey, black, and the amber of a few flames. The only blue comes from below, and from there it is wrong.
const FLAME = 0xffa24e, GREY = 0xc9d6e2, BELOW = 0x8ecbff;
const room = new Course(course), ROOM = room.piece('room');
/** Lamps on the floor of the ballroom, in front of those who kneel. */
const LAMPS: Vec3[] = Array.from({ length: 12 }, (_, i) => [-7.6 + i * 1.55, 0, i % 2 ? -3.3 : -5.3 + (i < 5 || i > 8 ? 1.9 : 0)]);
const TRAIL: Vec3[] = [[start[0] - 3, start[1], start[2] - 6], [896, -36.4, -508], hall(12, 3.4, 12), hall(0.2, FLOOR, 7)];

/** The ballroom, wherever it is by now: lamps, the key, and the light that stands in it once the glass is gone. */
function ballroom(f: Frame) {
  if (f.s.course) room.state = f.s.course;
  const start = room.state.starts[ROOM], age = start ? Math.max(0, (f.s.tick - start) / 30) : 0, lies = !start && (f.has('room/gone') || f.has('lake/begins'));
  if (lies || age > T.gone + 25) return;
  const pose = room.poseAt(ROOM, f.s.tick), at = (p: Vec3) => toWorld(pose, p), yaw = Math.atan2(pose.r[6], pose.r[8]), pitch = Math.asin(Math.max(-1, Math.min(1, -pose.r[7])));
  LAMPS.forEach(([x, , z], i) => {
    // They roll to the windows when it tips, and burn on under water.
    const roll = clamp((age - T.slides) / 3), p = at([x + Math.sin(i * 2.1) * roll, 0.02, z + (-5.2 - z) * roll * 0.8]);
    f.put('prayer' + i, 'lamp', p, { yaw, roll: roll * 1.4 });
    f.put('prayerFlame' + i, 'flame', f.at(p, 0, 0.18), { size: p[1] < LAKE ? 0.7 : 1 });
    if (i % 3 === 0) f.light('prayerLight' + i, f.at(p, 0, 0.5), p[1] < LAKE ? 260 : 120, 6, FLAME, 110);
  });
  const stand = at([GLASS.x, 0.84, STAND.z + 0.9]);
  f.put('keyStand', 'post', stand, { yaw });
  if (!f.has('key/taken') && f.active('key')) { f.put('boatKey', 'keys', f.at(stand, 0, 1.05), { yaw, roll: 0.07 * Math.sin(f.t * 2), size: 1.5 }); f.light('keyLight', f.at(stand, 0, 1.4), 60, 3, FLAME); }
  // Grey day through the hole, with the dust of a hundred years in it.
  if (f.has('glass/falls')) {
    for (const [i, y] of [0.6, 1.8, 3].entries()) f.light('shaft' + i, at([GLASS.x, y, GLASS.z]), 900 + i * 500, 6 + i, GREY, 120);
    for (let i = 0; i < 10; i++) { const u = (f.t * 0.09 + i * 0.1) % 1; f.put('mote' + i, 'dust', at([GLASS.x + Math.sin(i * 2.4 + u * 2) * 1.2, 3 - u * 2.8, GLASS.z + Math.cos(i * 1.7 + u) * 1.2]), { size: 0.32 }); }
  }
  if (age > T.drops && age < T.drops + 5) for (let i = 0; i < 9; i++) f.put('plaster' + i, 'dust', at([-9 + i * 2.2, 0.4 + (i % 3) * 0.7, 5.6 - (age - T.drops) * 0.3]), { size: 1.6 + (age - T.drops) * 0.5 });
  // The bow wave, and after it white water along the windows.
  const wash = age - T.splash;
  if (wash > -0.7 && wash < 5) for (let i = 0; i < 8; i++) f.put('wash' + i, 'spume', f.at(at([-9.8 + i * 2.8, 0, -7.4 - wash * 0.5]), 0, LAKE - at([-9.8 + i * 2.8, 0, -7.4])[1] + 0.3 * Math.sin(i + wash * 5)), { yaw: yaw + i, size: 1.5 * (1 - clamp(wash / 5)) + 0.4 });
  if (age > T.floats && age < T.under) for (const [i, x] of [-11.4, -4, 5, 11.4].entries()) { const p = at([x, 0, i % 3 ? -6.6 : 0]); f.put('gush' + i, 'springBoil', [p[0], LAKE + 0.05, p[2]], { yaw: yaw + i, size: 1.3 + 0.2 * Math.sin(f.t * 4 + i) }); }
  if (age > T.under - 3 && age < T.gone) for (let i = 0; i < 6; i++) { const p = at([-9 + i * 3.6, 0, 6.8 - (i % 2) * 13]); f.put('foam' + i, 'bubbles', [p[0], LAKE + 0.06, p[2]], { yaw: i, size: 1.1 }); }
  passes(f, at, yaw, pitch);
}
/** What slides past the roof. Longer than the roof, no head, no end, and it takes its time. */
function passes(f: Frame, at: (p: Vec3) => Vec3, yaw: number, _pitch: number) {
  const t = f.age('deep/passes');
  if (t < 0 || t > 10) return;
  const lift = clamp(t / 1.6) * (1 - clamp((t - 6.4) / 2.6));
  for (let i = 0; i < 4; i++) {
    const p = at([RISES[0], 0, RISES[2] + 13 - t * 2.6 + (i - 1.5) * 5.4]);
    // Its back goes up and down once along its length, as a swimmer's does.
    f.put('back' + i, 'turtle', [p[0], LAKE - 3.3 + lift * (2.5 + 0.7 * Math.sin(t * 0.9 - i * 0.8)), p[2]], { yaw, size: 21 - Math.abs(i - 1.5) * 3, far: 160 });
    f.put('backFoam' + i, 'bubbles', [p[0] - Math.cos(yaw) * 3.4, LAKE + 0.08, p[2] + Math.sin(yaw) * 3.4], { yaw: yaw + 1.57, size: 1.5 * lift + 0.2 });
  }
  f.light('backLight', [at(RISES)[0], LAKE - 1.6, at(RISES)[2]], 5200 * lift, 24, BELOW, 160);
}

function shore(f: Frame) {
  f.put('boothPost', 'post', booth);
  f.lamp('boothLamp', f.at(booth, 0, 1.3), !f.has('booth/dark'), 90);
  if (!f.is('shore', 'hall')) return;
  // Bare feet, wet, from the car park to the door on the hill. They lead there and not back.
  for (let i = 0; i < 48; i++) {
    const k = Math.min(TRAIL.length - 2, Math.floor((i / 48) * (TRAIL.length - 1))), u = (i / 48) * (TRAIL.length - 1) - k;
    f.put('wet' + i, 'wetPrint', f.at(mix(TRAIL[k], TRAIL[k + 1], u), i % 2 ? 0.14 : -0.14), { ground: true, yaw: face(TRAIL[k], TRAIL[k + 1]), size: 0.8 });
  }
  // In front of the tanks, one for each of them.
  if (!f.has('room/slides')) for (let i = 0; i < 7; i++) f.lamp('lobby' + i, hall(-9 + i * 1.7, 0.23, 1.2 + (i % 2) * 0.5), true, i % 2 ? 0 : 120);
  f.lamp('hillLamp', hall(-0.1, FLOOR, 7.4), true, 130);
  f.lamp('stairLamp', hall(4, 0.23, -8), true, 90);
}

const yawOf = (r: ArrayLike<number>) => Math.atan2(2 * (r[0] * r[2] + r[3] * r[1]), 1 - 2 * (r[0] * r[0] + r[1] * r[1]));
/** Everything of theirs that floats has one lamp at the bow. When the last bell is still they are all out. */
function boats(f: Frame) {
  const dark = f.has('lake/dark') && !f.is('far');
  for (const v of f.s.vehicles) {
    if (v.kind !== 'glassBoat' || !(v.health > 0) || v.held !== undefined) continue;
    const yaw = yawOf(v.rotation), bow = f.at(v.position, -1.2, 0.87, -3.9, yaw);
    if (!v.occupants.length && v.id > 0) f.lamp('bow' + v.id, bow, !dark, f.recent('lake/listens', 6) ? 60 : 190);
    if (v.id === 0 && f.recent('boat/dead', 3)) f.put('hook', 'chain', f.at(v.position, 0.3, 1.1, -1.4, yaw), { size: 0.18 });
    if (f.recent('deep/bumps', 1.6)) f.put('bump' + v.id, 'springBoil', f.at(v.position, 1.8, 0.1, 0.4, yaw), { yaw, size: 1.7 });
    // Whoever looks down through the glass sees what they are above.
    if (f.is('sky') && f.has('sky/opens')) f.light('well' + v.id, f.at(v.position, 0, 0.25, 0.4, yaw), v.occupants.length ? 380 : 0, 4, BELOW);
  }
  if (f.is('shore', 'hall')) return;
  BELLS.forEach((b, i) => {
    const hush = f.has('bell/hush/' + i) && !f.recent('bell/rings/' + i, 9), t = f.age('bell/' + i), swing = t >= 0 && t < 5 ? Math.sin(t * 4.4) * 0.5 * Math.exp(-t * 0.6) : 0, buoy: Vec3 = [b[0], LAKE + 0.04 * Math.sin(f.t + i), b[2]];
    f.put('raft' + i, 'crate', f.at(buoy, 0, -0.25), { yaw: i, size: 1.7 });
    for (const s of [-1, 1]) f.put(`leg${i}${s}`, 'propTimber', f.at(buoy, 0, 1.5, s * 0.55, bearing), { yaw: bearing, pitch: 1.5708 - s * 0.32 });
    f.put('ring' + i, 'bell', f.at(buoy, 0, 2, 0), { yaw: bearing, roll: swing, size: 1.7 - i * 0.2 });
    f.lamp('bellLamp' + i, f.at(buoy, 0.5, 0.45), !hush, 150);
  });
}
/** The lamp that follows. On the water it is only a lamp, and that is what is wrong with it. */
function follower(f: Frame) {
  const at = f.at('follower');
  if (f.is('shore', 'hall') || !Number.isFinite(at[0])) return;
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
  if (f.is('shore', 'far', 'complete')) return;
  REEDS.forEach((r, k) => {
    for (let i = 0; i < 3; i++) {
      const at: Vec3 = [r[0] + Math.sin(i * 2.4 + f.t * 0.05) * 2.2, LAKE, r[2] + Math.cos(i * 2.4 + f.t * 0.05) * 2.2];
      const near = Math.min(...f.s.players.map((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]))), up = clamp((near - 6.5 - i * 0.8) / 2.5);
      if (near > 45 || up <= 0) continue;
      f.put(`reed${k}${i}`, 'pole', f.at(at, 0, 0.02 + 0.3 * up), { roll: Math.PI - 0.16, yaw: i * 2, size: 0.2 });
      f.put(`reedRing${k}${i}`, 'bubbles', f.at(at, 0, 0.04), { yaw: i, size: 0.25 });
    }
  });
}
/** A sky with a crack in it, on the ground of the lake. */
function sky(f: Frame) {
  const t = f.age('sky/opens');
  if (t < 0 || f.is('shore', 'hall', 'lake')) return;
  const [x, , z] = areas.spring.center, k = clamp(t / 6) * (f.has('sky/closes') || f.is('far') ? 0.3 : 1);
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
  f.put('lastLamp', 'lamp', wick);
  f.put('lastHood', 'hood', f.at(wick, 0, out ? 0.05 + 0.5 * (1 - clamp(t < 0 ? 1 : t * 2.2)) : 0.62));
  if (!out) { f.put('lastFlame', 'flame', f.at(wick, 0, 0.18), { size: 1.2 }); f.light('lastLight', f.at(wick, 0, 0.5), 520, 12, FLAME, 190); }
  else if (t >= 0 && t < 5) f.put('lastSmoke', 'fume', f.at(wick, 0, 0.6 + t * 0.2), { size: 0.4 });
}
/** Three herons that stand still until somebody comes. */
function herons(f: Frame) {
  (f.m.areas.heron1 ? ['heron1', 'heron2', 'heron3'] : []).forEach((name, i) => {
    const t = f.age('heron/' + i), a = i * 2.2 + 0.6;
    if (t < 0) f.put(name, 'gull', name, { yaw: a, size: 1.7 });
    else if (t < 7) f.put(name, 'glide', f.at(name, Math.sin(a) * t * 5, 0.6 + t * 1.5, Math.cos(a) * t * 5), { yaw: a + Math.PI, roll: 0.3 * Math.sin(t * 9), size: 1.7 });
  });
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
};
