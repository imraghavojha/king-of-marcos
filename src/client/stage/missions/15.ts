import { ANIMS, UNITS } from '../../../shared/constants.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { areas, GATE, hall, TORCHES } from '../../../../content/missions/15-open-gym/places.ts';
import { COUNT, horse } from '../../../../content/missions/15-open-gym/herd.ts';
import { AT, rider, RIDE } from '../../../../content/missions/15-open-gym/ride.ts';
import { wayOf } from '../herd.ts';
import { clamp, face, mix, type Score } from '../score.ts';
import { life } from './15-life.ts';

/** The bar lies across the crack between the two leaves, on the inside, a hand wide from them. `x`, `z` of the crack, the way across it, and that way as a turn. */
const crack = (id: 'gateFront' | 'gateCourt' | 'gateEast') => {
  const [a, b] = GATE[({ gateFront: 'front', gateCourt: 'court', gateEast: 'east' } as const)[id]], x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz), [ix, , iz] = areas[id].center, side = Math.sign((ix - x) * dz - (iz - z) * dx) || 1;
  return { at: [x + (dz / d) * side * 0.13, 22.05, z - (dx / d) * side * 0.13] as Vec3, yaw: Math.atan2(dx, dz), inside: [(dz / d) * side, (-dx / d) * side] as const };
};
/** Lifted, a bar stands on one end against the wall beside the doorway, out of everybody's way and out of the picture of whoever goes through: on which side, `s`, metres from the crack, and metres inside. */
const BARS = [['gateFront', 'front', 1, 3.1, 0.42], ['gateCourt', 'court', 1, 3.3, 0.42], ['gateEast', 'east', 1, 2.6, 0.52]] as const, HALF = 1.397, FLOOR = 21.09;
const WARM = 0xffb469, CAVALRY = UNITS.indexOf('cavalry'), CHARGES = ANIMS.indexOf('mountedCharge');
export const openGym: Score = (f) => {
  const go = f.age('herd/go'), hush = f.age('herd/hush'), w = f.t;
  life(f);
  // From the street the tall windows hide the door. These two lamps
  // lead across the plaza to the front gate, clear of its swinging leaf.
  f.lamp('plaza', [-1097, 19.87, 27], true, 400);
  f.lamp('frontSteps', [-1109, 20.93, 42], true, 510);
  // From the front doors the bright weight room used to draw the whole
  // party away before they saw the horses. The lobby looks into both.
  if (f.is('stable')) {
    f.light('lobbyTurn', f.at('lobby', 0, 1.6), 2200, 10, WARM);
    f.light('courtFloor', f.at('middle', 0, 1.6), 4600, 14, WARM);
  }

  // ---- The hall: lanterns on the rails of the track, and the light that falls out of the tall windows
  const quake = go >= 0 && go < 9 ? 0.75 + 0.25 * Math.sin(w * 31) : 1;
  if (!f.is('officers', 'ridge', 'last', 'complete')) {
    for (const [i, [u, v]] of ([[-22, -16], [0, -17], [22, -16], [-22, 14], [2, 14], [24, 13]] as const).entries()) f.light('lantern' + i, hall(u, v, 25.9), (2100 + 160 * Math.sin(w * 5 + i * 2)) * quake, 13, WARM, 120);
    for (const [i, u] of [-12, 0, 12].entries()) f.light('fall' + i, hall(u, -24, 25), 2600, 15, WARM, 150);
  }
  // Which doors can be opened, and what makes the noise.
  for (const [id, way, s, foot, deep] of BARS) {
    // The lamp goes down slowly when it is done: in the dark nobody sees what he does with the bar.
    const open = f.has('gate/' + way), lit = open ? 1 - clamp((f.age('gate/' + way) - 1.2) / 2.4) : +f.active(id);
    if (lit > 0) f.light(id + 'Light', f.at(id, 0, 0.9), 520 * lit, 5, 0xffd9a0);
    if (!f.active(id) && (!open || f.is('officers', 'ridge', 'last', 'complete'))) continue;
    const { at, yaw, inside } = crack(id), along = yaw - Math.PI / 2;
    f.handled(id + 'Bar', 'plank', {
      use: id, done: open, hold: [[-0.1, 0, -1.2], [-0.1, 0, 1.2]], rail: true, round: [0, 0, 1], under: true, part: 0.2, seconds: 1.1,
      pose: (k) => {
        // It comes off the door before its foot is past the frame.
        const a = (Math.PI / 2 + 0.04) * k, low = s * (HALF + (foot - HALF) * k), t = clamp((k - 0.12) / 0.38), off = (deep - 0.13) * t * t * (3 - 2 * t);
        return { position: f.at([at[0] + inside[0] * off, FLOOR, at[2] + inside[1] * off], low - s * HALF * Math.cos(a), 0.96 - 0.92 * clamp(k / 0.85) + HALF * Math.sin(a), 0, along), yaw, pitch: s * a, roll: Math.PI / 2 };
      },
    }, { size: 1.1 });
  }
  if (f.active('alarm')) { f.put('alarmBox', 'breaker', [-1124.59, 22.3, 70.32], { yaw: -2.36, size: 0.6 }); f.light('alarmLight', f.at('alarm', 0, 0.5), 260 + 120 * Math.sin(w * 3), 4, 0xff4a30); }
  if (f.active('board')) f.light('boardLight', f.at('board', 0, -0.6), 420, 6, 0xff5a3a);
  if (hush >= 0 && hush < 9) f.light('alarmFlash', hall(0, 0, 27), Math.sin(w * 9) > 0 ? 5200 : 300, 22, 0xff3a22, 120);

  // ---- The herd's dust. On maple it is chalk and straw, outside it is the whole street
  if (go >= 0 && go < 46) {
    const to = wayOf(f);
    for (let k = 0; k < COUNT; k += 2) {
      const h = horse(k, to, go), back = horse(k, to, Math.max(0, go - 0.5));
      if (!h || !back || h.speed < 5) continue;
      f.put('dust' + k, 'silt', [back.at[0], back.at[1] + 0.7, back.at[2]], { size: 2.6 + ((k * 7) % 5) * 0.35, far: 150 });
      if (k % 4 === 0) f.put('dustHigh' + k, 'silt', [back.at[0], back.at[1] + 1.9, back.at[2]], { size: 4.2, far: 150 });
    }
    for (let i = 0; i < 9 && go < 14; i++) f.put('hallDust' + i, 'silt', hall(-20 + (i % 5) * 10, -7 + (i % 3) * 7, 22), { size: 3 + clamp(go / 6) * 2 });
  }

  if (f.is('ready', 'stable')) {
    f.put('trestle', 'saddleTrestle', [-1140, 19.89, 45.5], { ground: true });
    if (f.active('saddles')) for (let i = 0; i < 4; i++) f.put('saddle' + i, i % 3 ? 'workSaddleDark' : 'workSaddle', [-1140, 20.84, 44.57 + i * 0.62], { yaw: 0.05 * Math.sin(i * 3) });
  }
  // ---- The saddles, and their horn for whoever wants it: a lamp at each, and what has been done stays to be seen. The winch has none: nobody is sent to the pool before the ride
  if (f.is('ready', 'stable') && f.active('horn')) f.light('hornLamp', f.at('horn', 0, 0.7), f.is('stable') ? 180 : 760, 6, WARM, 90);
  if (f.is('ready', 'stable') && f.active('saddles')) f.light('saddlesLamp', f.at('saddles', 0, 1.7), f.is('stable') ? 180 : 3200, 11, WARM, 110);
  if (!f.is('officers', 'ridge', 'last', 'complete')) {
    // The ramp hangs on its chain over the water until somebody lets it down, or the first horses of the ride are on it.
    const lets = f.has('job/ramp') ? 'job/ramp' : 'ride/corner', winch: Vec3 = [-1183.6, 20.79, 77.1], turned = face(winch, [-1190, 21, 76.35]);
    // The crank turns in his hand, and the ramp comes down as far as the crank has let it.
    const crank = f.handled('rampCrank', 'winchCrank', { use: 'winch', done: f.has(lets), hold: [[0.078, 0.235, 0]], round: [1, 0, 0], part: 0.62, seconds: 1.3, pose: (k) => ({ position: f.at(winch, 0.17, 1.055, 0.112, turned), yaw: turned, pitch: -11 * k }) });
    const down = -(crank.pitch ?? 0) / 11, dip = -0.35 + 0.77 * down;
    for (let i = 0; i < 4; i++) f.put('ramp' + i, 'plank', f.at([-1188.4, 21.05 - dip * 1.6, 75.6], 0, 0, (i - 1.5) * 0.42), { yaw: 0, roll: dip, size: 1.9 });
    // From its far edge the chain goes back to a hand winch.
    const edge: Vec3 = [-1188.4 - 1.8 * Math.cos(dip), 21.05 - dip * 1.6 - 1.8 * Math.sin(dip), 76.35], drum = f.at(winch, 0, 1.06, -0.05, turned), far = Math.hypot(edge[0] - drum[0], edge[1] - drum[1], edge[2] - drum[2]);
    f.put('rampWinch', 'rampWinch', winch, { yaw: turned });
    for (let i = 0; i < 4; i++) f.put('rampChain' + i, 'chainLength', mix(drum, edge, i / 4), { yaw: turned, pitch: Math.atan2(Math.hypot(edge[0] - drum[0], edge[2] - drum[2]), drum[1] - edge[1]), size: far / 4 / 1.95 });
    f.put('hornStand', 'hornStand', [-1119.2, 24.99, 37], { yaw: 0.6 });
    if (f.active('horn')) f.put('hornHung', 'oxHorn', f.at([-1119.2, 24.99, 37], 0, 1.33, -0.05, 0.6), { yaw: 0.6 });
    // The last of the day in the west glass. It is there before they know that they will go through it.
    f.light('dusk', [-1205, 23.4, 76], 5200, 15, 0xffa850, 150);
  }

  // ---- The charge over the field: the grass behind every horse. Low in the first row, high where they have been
  if (f.is('field', 'duel') && f.has('pass/forms')) {
    const v = f.s.soldiers, eye = f.s.players[0]?.position ?? areas.centre.center;
    for (let i = 0, n = 0; i < v.count && n < 16; i++) {
      if (v.unit[i] !== CAVALRY || v.anim[i] !== CHARGES || Math.hypot(v.x[i] - eye[0], v.z[i] - eye[2]) > 130) continue;
      const x = Math.sin(v.yaw[i]), z = Math.cos(v.yaw[i]);
      f.put('turf' + n, 'silt', [v.x[i] + x * 1.6, v.y[i] + 0.5, v.z[i] + z * 1.6], { size: 1.7 + (v.id[i] % 4) * 0.3, far: 150 });
      if (n % 2 === 0) f.put('turfHigh' + n, 'silt', [v.x[i] + x * 4.5, v.y[i] + 1.5, v.z[i] + z * 4.5], { size: 3.2, far: 150 });
      n++;
    }
  }

  // ---- The ride
  const rode = f.has('ride/go') ? f.age('ride/go') - 0.4 : -1, crew = Math.max(1, f.s.players.length);
  if (f.is('ride') && rode <= 0) f.light('saddleLamp', hall(4, -1.5, 23.8), 2600, 9, 0xffd9a0, 120);
  if (rode > 0 && rode < RIDE + 3) {
    const WATER = 20.97;
    for (let k = 0; k < crew; k++) {
      const r = rider(k, Math.min(rode, RIDE)), back = rider(k, Math.max(0, Math.min(rode, RIDE) - 0.22)), wet = r.at[1] < WATER - 0.25 && r.at[0] > -1203 && r.at[0] < -1186;
      // The horse faces local -z. Launch from its breast, then fan out over the bow instead of hovering to either side.
      if (!f.low && r.at[0] < -1185 && r.at[0] > -1216) f.put('wake' + k, 'poolWake', [r.at[0] - 0.93, WATER + 0.045, r.at[2]], { yaw: Math.PI / 2, far: 65 });
      if (wet) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const lift = 0.085 * Math.sin(w * 17 + 1.6 * i + k + side);
        const p = f.at([r.at[0], WATER, r.at[2]], side * (0.33 + i * 0.34), 0.17 + 0.18 * i + lift, -0.69 + i * 0.38, r.yaw);
        f.put('spray' + k + side + i, 'spume', p, { size: 0.68 + 0.21 * i, far: 90 });
      }
      else if (rode < RIDE && k % 2 === 0) f.put('hoofDust' + k, 'silt', [back.at[0], back.at[1] + 0.35, back.at[2]], { size: r.at[0] < -1212 ? 1.9 : 1.1, far: 120 });
    }
    const dive = rode - AT.pool - 0.25;
    // The crest breaks up on the way out. Each spray falls back into the pool before it disappears.
    if (dive > 0 && dive < 1.3) for (let i = 0; i < 8; i++) {
      const t = dive - (i % 4) * 0.04, up = 3.8 + (i % 3) * 0.8, height = t * (up - 4.905 * t);
      if (height <= 0) continue;
      const size = (0.78 + t * 0.86) * clamp(height / 0.32);
      f.put('dive' + i, 'spume', f.at([-1191, WATER, 75.9], Math.sin(i * 2.4) * (0.6 + t * 2), height, Math.cos(i * 2.4) * (0.5 + t * 1.6)), { size, far: 90 });
    }
    // The low sun through the glass. It falls on the water before anybody can see where it comes from.
    if (rode > AT.pool - 4 && rode < AT.grass + 1) { f.light('sunIn', [-1205, 23.6, 75.8], 9000, 16, 0xffb060, 160); f.light('sunWater', [-1196, 21.8, 76], 4200, 11, 0xffa850, 120); }
    const burst = f.age('ride/glass');
    if (burst > 0 && burst < 5) for (let i = 0; i < 7; i++) f.put('burst' + i, 'silt', f.at([-1210, 21.6, 75.8], (i - 3) * 0.75, 0.4 + (i % 3) * 0.8 - burst * 0.25, 0, Math.PI / 2), { size: 1.6 + burst * 0.9, far: 160 });
  }

  // ---- The opening: a man in an old coat keeps the free-throw line clean
  if (f.is('stable') && w < 16) {
    // He stops when he hears something outside. His boots stay where they are. The handle of the model leans 0.3 by itself.
    const listens = w > 6.4, sway = listens ? 0 : Math.sin(w * 2.7), at = hall(-7.6, 1.2), yaw = -2.35;
    const head = f.at(at, sway * 0.22, 0, listens ? -0.42 : -0.86, yaw), lean = listens ? -0.24 : 0.12, grip = (up: number): Vec3 => f.at(head, 0, up, (listens ? 0.056 : 0.44) * up, yaw);
    f.put('broom', 'broom', head, { yaw, pitch: lean });
    f.actor('groom', 'owner', at, listens ? 'wait' : 'work', yaw, { rightHand: grip(1.18), leftHand: grip(0.84) });
    f.light('groomLamp', hall(-5.6, 2.6, 23.6), 1900, 8, 0xffc98a, 120);
  }

  // ---- The banner on Blanco's lawn
  const fell = f.age('banner/down'), base = areas.banner.center, tip = fell < 0 ? 0.02 * Math.sin(w * 1.1) : Math.min(1.5, 0.05 * Math.exp(fell * 1.9));
// Cloth and mast are the building's own.
  if (fell < 0) { f.light('bannerFire', f.at(base, 2.2, 1, 1.2), 1700 + 340 * Math.sin(w * 9), 12, 0xff8a34, 200); f.put('bannerBlaze', 'blaze', f.at(base, 2.2, 0.05, 1.2), { size: 0.7 }); }
  if (f.active('rope')) f.light('ropeLight', f.at('rope', 0, 0.3), 460, 4, 0xffd27a);
  // What holds it goes to a bollard beside the mast. That is what has to be cut.
  const bollard = f.at(base, 0.8, 0, 0.35), up = face(bollard, base);
  f.put('halyard', 'halyardPost', bollard, { yaw: up });
  if (fell < 0 && !f.has('rope/cut')) f.put('halyardLine', 'halyardLine', bollard, { yaw: up });
  if (fell > 1.6 && fell < 6) for (let i = 0; i < 5; i++) f.put('fallDust' + i, 'silt', f.at(base, -2 - i * 1.7, 0.7, 0, 0.35), { size: 2 + (fell - 1.6) * 0.6 });
  // Tents and fires of the staff.
  for (const [i, at] of ([[-1303, 21.7, 191], [-1279, 20.6, 190], [-1270, 19.4, 180]] as Vec3[]).entries()) if (f.is('field', 'officers', 'ridge')) { f.put('watch' + i, 'blaze', f.at(at, 0, 0.05), { size: 0.55 }); f.light('watchLight' + i, f.at(at, 0, 0.9), 1000 + 200 * Math.sin(w * 8 + i), 9, 0xff8a34, 160); }

  // ---- The slope below Holland Street. One after another, from the middle outwards, as they notice that somebody is up there
  if (f.is('complete')) for (const [i, at] of TORCHES.entries()) {
    const lit = f.elapsed - 4.2 - (Math.abs((i % 17) - 8) / 8) * 5.5 - ((i * 37) % 11) * 0.12;
    if (lit > 0) f.put('far/torch' + i, 'torchFire', at, { size: 2.4 * clamp(lit * 3) });
  }
};
