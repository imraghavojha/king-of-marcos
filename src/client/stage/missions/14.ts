import type { Vec3 } from '../../../shared/types.ts';
import { FELLED, TRAILS, areas, hall, LANDING_RAILS, LOW, outdoors, porch, porchYaw, RAILS, targets, TOP_RAILS } from '../../../../content/missions/14-office-hours/places.ts';
import { armAt, JIB, loadAt, MAST, seat } from '../../../../content/missions/14-office-hours/crane.ts';
import { LAY, MASTER, PROOF, TABLE, TANK } from '../../../../content/missions/14-office-hours/bench.ts';
import { clamp, face, type Score } from '../score.ts';
import { WHEEL } from '../levers.ts';
import { life } from './14-life.ts';

const GUN: Vec3 = [areas.gun.center[0], areas.gun.center[1] + 1.75, areas.gun.center[2]];
const YELLOW = 0xe6c81e, FORGE = 0xff8a32;
/** Hammer blows, two and then a pause, from the clock that everybody shares. */
const blow = (t: number) => { const p = t % 2.4; return Math.max(Math.exp(-p * 7), p > 0.62 ? Math.exp(-(p - 0.62) * 7) * 0.7 : 0); };

const ENDED = ['won', 'caught', 'drawn', 'silent', 'stays'];

export const officeHours: Score = (f) => {
  life(f);
  const hot = !f.has('boiler/burst'), smoke = !f.has('store/gone'), talk = f.has('bench/rule') && !ENDED.some((e) => f.has('bench/' + e)), hit = !talk && (f.has('forge/hammer') || f.t < 60) ? blow(f.t) : 0, w = f.t;

  // ---- The crane. It has a lamp at each end, one under the trolley, and one on the load
  {
    // The brake takes twelve ticks.
    const t = clamp((f.age('crane/out') - 0.4) / 24) * 24, a = armAt(t), top: Vec3 = [MAST[0], JIB, MAST[2]], hook = loadAt(t, [seat(0, 0)[0], 4.95, seat(0, 0)[2]]), far = 420, snapped = f.has('crane/rope');
    for (let i = 0; i < 8; i++) f.put('mast' + i, 'mastLength', [MAST[0], MAST[1] + i * 6.02, MAST[2]], { far });
    for (let i = 0; i < 12; i++) f.put('jib' + i, 'jibLength', f.at(top, -4 - i * 6.12, 0.1, 0, a), { yaw: a, far });
    for (let i = 0; i < 3; i++) f.put('short' + i, 'jibLength', f.at(top, 3.1 + i * 5.2, 0.1, 0, a), { yaw: a, far });
    f.put('craneHead', 'craneHead', f.at(top, 0, 0.1, 0, a), { yaw: a, far });
    const under: Vec3 = [hook[0], JIB - 0.1, hook[2]], long = under[1] - 0.7 - hook[1], n = Math.max(1, Math.ceil(long / 6)), step = long / n;
    f.put('trolley', 'craneTrolley', under, { yaw: a, far });
    // Two ropes. One of them goes, and what is left of it whips about under the trolley.
    for (const s of [-1, 1]) {
      if (s > 0 && snapped) { const q = f.age('crane/rope') - 0.4, swing = 0.9 * Math.exp(-Math.max(0, q) * 0.16) * Math.sin(w * 2.1); for (let i = 0; i < 2; i++) f.put('rope+' + i, 'wireRope', f.at(under, 0.3 + Math.sin(swing) * i * 6, -0.7 - Math.cos(swing) * i * 6, 0, a), { yaw: a, roll: swing * (1 + i * 0.3), far: 260 }); continue; }
      for (let i = 0; i < n; i++) f.put('rope' + s + i, 'wireRope', f.at(under, s * (snapped ? 0.12 : 0.28) * (1 - i / n * 0.6), -0.7 - i * step, 0, a), { size: step / 6, far: 260 });
    }
    // The torn rope comes down over the load: twice across the deck at the height of their heads, and then it hangs over the rail.
    const lash = f.age('crane/rope') - 0.3;
    if (lash > 0 && f.is('site')) {
      const turn = a + (lash < 2.6 ? 5.2 * Math.sin(lash * 2.7) * Math.exp(-lash * 0.55) : 0.35), drop = lash < 2.6 ? 1.15 + 0.7 * Math.abs(Math.sin(lash * 4.1)) * Math.exp(-lash * 0.7) : 0.4;
      for (let i = 0; i < 5; i++) { const out = 0.35 + i * 0.62, y = 4.6 - (4.6 - drop) * Math.min(1, i / 2.4) - (lash > 2.6 ? i * 0.35 : 0); f.put('lash' + i, 'wireRope', f.at(loadAt(t, seat(0, 0)), Math.cos(turn - a) * out, y, Math.sin(turn - a) * out, a), { size: 0.13, yaw: turn, roll: i < 2 ? 0.25 : 1.35, far: 90 }); }
      if (lash < 0.5) f.light('lashSpark', [hook[0], hook[1], hook[2]], 26000 * (1 - lash * 2), 15, 0xfff0c8, 200);
    }
    const blink = f.t % 1.6 < 0.8;
    f.light('craneTop', [MAST[0], JIB + 7.4, MAST[2]], blink ? 5200 : 0, 14, 0xff3a26, far); f.light('craneTip', f.at(top, -74, 0.6, 0, a), blink ? 0 : 4200, 12, 0xff3a26, far);
    if (f.is('site')) {
      // Hang the work light under the near spreader so it catches the
      // gangway and the mouth of the load, away from the covered lift shaft.
      f.light('loadWork', loadAt(t, [seat(-1.6, 0)[0], 3.38, seat(0, 0)[2]]), 3200, 8, 0xffe2b0, 200);
      f.light('loadBlink', [hook[0], hook[1] + 0.4, hook[2]], blink ? 3000 : 600, 8, 0xffa32e, 260);
    }
    // Dust in the hole it has made, and the porch light through it.
    if (f.has('crane/in') && f.age('crane/in') < 1.8) for (let i = 0; i < 6; i++) f.put('crashDust' + i, 'steam', f.at([-654.4, -4.6, 238.2], Math.sin(i * 2.3) * 2.4, 0.4 + f.age('crane/in') * 0.35 + (i % 3) * 0.9, Math.cos(i * 1.7) * 2), { size: (1.4 + f.age('crane/in') * 0.45) * Math.min(1, (1.8 - f.age('crane/in')) * 2) });
    // Sparks where the drum of the winch slips, high above them.
    if (f.recent('crane/rope', 1.6) || f.recent('crane/low', 2.2)) f.light('winch', f.at(top, 9, 1.4, 0, a), 9000 * (0.5 + 0.5 * Math.sin(w * 47)), 16, 0xffc070, 260);
  }

  if (f.is('site')) for (const [i, r] of [...TOP_RAILS, ...LANDING_RAILS].entries()) f.put('deckRail' + i, 'deckRail', r.at, { yaw: r.yaw });
  if (f.is('site')) for (const [i, r] of RAILS.entries()) f.put('siteRail' + i, 'siteRail', [-794.7, Math.min(r.west, r.east), r.z], { yaw: r.east > r.west ? 0 : Math.PI });

  // What the axes have left of the elm on the lawn. The load of the crane passes over it.
  f.put('elmStump', 'elmStump', [FELLED[0][0], -6.52, FELLED[0][1]], { yaw: 0.7, ground: true, far: 90 });

  // ---- The forge: seen from the bank across the street, through the big window, before anything else is
  if (hot) {
    // While they talk the bellows rest, and the hall behind the lamp goes dark.
    const [x, y, z] = areas.forge.center, low = talk && f.has('bench/come') ? Math.max(0.4, 1 - f.age('bench/come') * 0.25) : 1;
    f.light('forge', [x, y + 1.5, z], (5200 + 900 * Math.sin(w * 7) + 4200 * hit) * low, 17, FORGE, 150);
    f.light('forgeRoof', [-648, -2.2, 221], (1900 + 2200 * hit) * low, 15, FORGE, 150);
    // It comes up through the well of the lobby and out over the forecourt.
    f.light('glow', [-629, 0.6, 214], 12000 + 16000 * hit, 22, 0xff9440, 150);
    f.light('door', [-622.6, -2.6, 220.4], 6500 + 7000 * hit, 17, 0xff9a48, 150);
    for (const [i, at] of ([[-640.6, -2.4, 228.6], [-654, -2.4, 240.4]] as Vec3[]).entries()) f.light('roll' + i, at, 5200 + 4200 * hit, 15, FORGE, 150);
    f.put('forgeFire', 'blaze', [x, y + 0.75, z], { size: 0.7 });
    f.put('chimney', 'blaze', [-655, 23.2, 226], { size: 0.5 });
  } else if (f.age('boiler/burst') < 25) for (const [i, at] of ([[-656, -5, 228], [-652, -5, 224.6], [-660, -5, 226]] as Vec3[]).entries()) f.put('burnt' + i, 'blaze', at, { size: 1.5 - i * 0.3 });
  if (f.has('boiler/valve') && hot) for (let i = 0; i < 3; i++) f.put('valve' + i, 'steam', [TANK[0] + i * 0.3, -3.3 + i * 0.4, TANK[2]], { size: 1 + f.age('boiler/valve') * 0.2 });

  // ---- The ways, for somebody who has never been here: one light always in sight of the last, each a little brighter
  const trail = f.is('site') && !f.has('crane/out') ? 'stair' : f.is('store') && smoke ? 'store' : f.is('gun') && !f.has('gun/fired') ? 'gun' : f.is('learned') ? 'home' : null;
  const last = Math.min(...f.s.players.filter((p) => p.health > 0).map((p) => p.position[1])), ahead = (floor: number) => clamp((floor + 1.2 - last) / 0.5);
  const street = f.s.players.some((p) => p.health > 0 && outdoors(p.position));
  if (trail) for (const [i, at] of TRAILS[trail].entries()) { f.put('way' + trail + i, 'torchPole', f.at(at, 0, 0.55)); f.light('wayLight' + trail + i, f.at(at, 0, 1.9), ((trail === 'gun' ? 3100 : 1700) + i * (trail === 'gun' ? 700 : trail === 'store' ? 300 : 420) + 160 * Math.sin(w * 8 + i * 2)) * (trail === 'stair' ? (i > 3 ? 0.04 + 0.96 * ahead(at[1] - 0.7) : 0.1 + 0.9 * ahead(at[1])) : trail === 'gun' && i < 2 && !street ? 0 : 1), 9, 0xff9a48, 160); }
  if (trail === 'store') f.lamp('wayLow', LOW, true, 2600);
  // Work lamps up the open stair of Sima Hall, two for every storey: over the foot of a flight, and over the landing where one turns. Each hangs
  // above a place where one stands, or people walk to the spot below it.
  // What the last of them has climbed past goes dark, or it draws them down again.
  if (trail === 'stair') for (let k = 0; k < 6; k++) {
    const y = -1.4 + k * 4.4;
    if (k === 0) f.light('stairLow0', [-791.8, y + 2, 268.4], 2600 * ahead(y), 8, 0xffe2b0, 170);
    // From the half landing the floor above hides the lamp over the
    // next turn. Hang it over the last tread of the return flight instead.
    f.light('stairLow' + (k + 1), [-793.4, y + 5.95, 267.5], (3100 + k * 500) * ahead(y + 4.4), 8, 0xffe2b0, 170);
    // On the last steps that one is beside him, and nothing was lit ahead: the floor itself, and from there the next flight.
    const next = Math.min(...f.s.players.filter((p) => p.health > 0).map((p) => Math.abs(p.position[1] - y - 4.4)), 99);
    f.light('stairLand' + k, [-791.4, y + 6.4, 268.5], next < 4 ? 2300 * ahead(y + 4.4) : 0, 7, 0xffe2b0, 170);
    // The returning flight hid the light above the middle of the landing.
    // Catch the top tread on the climbing side of the handrail instead.
    f.light('stairHigh' + k, [-796.25, y + 3.15, 269.15], (1500 + k * 250) * ahead(y + 2.2), 7, 0xffe2b0, 170);
    // People stopped under that one, on the last steps, where the next flight is hidden. The brighter one hangs at the back, where one turns.
    f.light('stairTurn' + k, [-797.1, y + 3.3, 268.5], (3200 + k * 500) * ahead(y + 2.2), 7, 0xffe2b0, 170);
  }
  if (trail === 'gun') for (const [i, at] of ([[-730.4, 15.65, 80.6], [-738.6, 15.9, 78.4]] as Vec3[]).entries()) { f.put('gunBasket' + i, 'fireBasket', at); f.put('gunBlaze' + i, 'blaze', f.at(at, 0, 1.2), { size: 0.85, far: 170 }); f.light('gunFire' + i, f.at(at, 0, 1.5), 9000 + 1100 * Math.sin(w * 9 + i * 3), 17, 0xff8a34, 220); }

  // ---- Her bench: printers that never stop, and what comes out of them
  const bench: Vec3 = [-650.9, -5.07, 219.2];
  f.put('bench', 'table', bench, { yaw: 0.72 });
  // The table between them and the prisoner, the one on the right with a gun on it, and on the left what nobody is to look at.
  const floor = -5.07, top = floor + 0.8;
  if (hot) f.put('greenTank', 'greenTank', [TANK[0], floor, TANK[2]], { yaw: face(TANK, MASTER) });
  // His table, two of them end to end. They stand on one side of it and he on the other.
  TABLE.forEach((at, i) => f.put('talkTable' + i, 'table', at)); f.put('proofTable', 'table', [PROOF[0], floor, PROOF[2]], { yaw: 2.29 });
  if (f.has('bench/laid')) f.put('shopGun', 'shopGun', [LAY[0], top, LAY[2]], { yaw: 0.9 });
  else if (f.has('bench/taken')) {
    // In both hands, held out a little, until it is put down.
    const by = f.s.players[[0, 1, 2, 3].find((i) => f.has('bench/by/' + i)) ?? 0];
    if (by && !ENDED.some((e) => f.has('bench/' + e))) f.put('shopGun', 'shopGun', f.at(by.position, 0.05, 1.08, -0.42, by.yaw), { yaw: by.yaw + 0.25, roll: 0.12 });
  } else f.put('shopGun', 'shopGun', [PROOF[0], top, PROOF[2]], { yaw: 2.5 });
  if (talk) {
    // One lamp over the table where they stand, and a small one that makes the gun shine.
    f.light('talkLamp', [-650.85, -2.85, 223.45], 1400, 5, 0xffd2a0); if (!f.has('bench/laid')) f.light('proofLamp', [PROOF[0], top + 0.75, PROOF[2]], 170, 2.6, 0xfff0d8);
  }
  if (f.active('chain')) { f.light('benchLamp', f.at(bench, 0.2, 1.5, 0.2), 900, 5, 0xfff0d8); }
  f.put('chainEnd', 'chain', [-650.4, -4.96, 219.9], { pitch: Math.PI / 2, yaw: 0.6 });
  if (f.active('printers')) for (let i = 0; i < 3; i++) { const at: Vec3 = [-646.19 + (i - 1) * 0.273, -4.12, 220.84 - (i - 1) * 0.455]; f.put('printer' + i, 'printer', at, { yaw: -2.11 }); f.light('print' + i, f.at(at, 0, 0.3, -0.35), 130 + 60 * Math.sin(w * 3 + i * 2), 3, 0xbfe0ff); }
  if (f.active('bell')) f.put('alarm', 'bell', [-630.17, -3.5, 206.04], { yaw: 2.3, roll: f.has('bell/rung') ? Math.sin(w * 11) * 0.5 : 0 });

  // ---- The store. One window, and the only colour on the hill
  if (smoke) {
    for (let i = 0; i < 11; i++) f.put('drum' + i, 'chemDrum', hall(-5 + i * 1.0, i % 3 === 1 ? 2.1 : 1.35, 0), { yaw: i * 1.3 });
    const pulse = f.has('store/tap') ? 2 + Math.sin(w * 14) : 1;
    for (const [i, u] of [-4.4, 0, 4.6].entries()) f.light('storeIn' + i, hall(u, 0.6, 1.6), (3200 + 700 * Math.sin(w * 2.3 + i)) * pulse, 9, YELLOW, 150);
    // It comes out of the two windows and stands over the path.
    for (const [k, at] of ([[-713.2, 11.8, 155.6], [-721.1, 11.8, 165.4]] as Vec3[]).entries()) {
      f.light('storeOut' + k, at, 9500 + 1500 * Math.sin(w * 2.3 + k), 20, YELLOW, 220);
      for (let i = 0; i < 4; i++) { const t = (w * 0.15 + i / 4 + k * 0.13) % 1; f.put('fume' + k + i, 'fume', [at[0] + 0.5 + t * 1.6, at[1] + 0.4 + t * 6.5, at[2] + 0.4 + t * 1.2], { size: 0.9 + t * 2.6, far: 190 }); }
    }
    f.put('tapPipe', 'valve', f.at('tap'), { yaw: 0.9 });
    f.handled('tapWheel', 'valveWheel', { ...WHEEL, use: 'tap', done: f.has('store/tap'), part: 0.6, pose: (k) => ({ position: f.at('tap'), yaw: 0.9, roll: 2 * WHEEL.turn * k }) });
    if (f.active('tap')) { f.light('tapLight', f.at('tap', 0, 0.5), 420, 4, 0xffd27a); }
  } else if (f.age('store/gone') < 40) for (let i = 0; i < 5; i++) f.put('storeFire' + i, 'blaze', hall(-4.6 + i * 2.3, 0.6 + (i % 2) * 0.8), { size: 1.8 - i * 0.12, far: 190 });

  // ---- The gun
  const aim = f.s.props?.find((p) => p.id === 'aim')?.position ?? ([0, 24, -11] as Vec3), yaw = face(GUN, aim), shot = f.age('gun/fired'), back = shot < 0 ? 0 : 3.4 * (1 - Math.exp(-shot * 5)), turning = f.has('gun/turns') && !f.has('gun/lit') && !f.active('hoist');
  const pivot = f.at(GUN, 0, shot > 0 ? -0.35 * clamp(shot * 2) : 0, back, yaw), shiver = turning ? Math.sin(w * 31) * 0.004 : 0;
  f.put('gunBed', 'gunBed', areas.gun.center, { yaw: 0.3, far: 190 });
  f.put('cannon', 'cannon', pivot, { yaw: yaw + shiver, pitch: 0.05 - (shot > 0 ? 0.14 * clamp(shot * 2) : 0), roll: shot > 0 ? 0.16 * clamp(shot * 1.6) : 0, far: 190 });
  f.put('carriage', 'carriage', pivot, { yaw: yaw + shiver, roll: shot > 0 ? 0.16 * clamp(shot * 1.6) : 0, far: 190 });
  if (shot >= 0 && shot < 0.5) f.light('muzzle', f.at(GUN, 0, 0.3, -4.6, yaw), 60000 * (1 - shot * 2), 34, 0xffc890, 190);
  if (shot >= 0 && shot < 9) for (let i = 0; i < 6; i++) f.put('gunsmoke' + i, 'steam', f.at(GUN, Math.sin(i * 2.1) * (0.6 + shot * 0.4), 0.2 + shot * 0.4 + i * 0.12, -4 - i * 0.7 - shot * 0.5, yaw), { size: 1.6 + shot * 0.7, far: 190 });
  f.put('hoistRig', 'chainHoist', areas.hoist.center, { yaw: face(areas.hoist.center, GUN) });
  if (shot < 0) { const a = f.at(areas.hoist.center, 0, 1.1), b = f.at(GUN, 0.6, -0.4, 1.8, yaw); for (let i = 0; i < 8; i++) { const t = i / 7; f.put('hoistChain' + i, 'chain', [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - (turning ? 0 : 0.3) * Math.sin(Math.PI * t), a[2] + (b[2] - a[2]) * t], { yaw: face(a, b), pitch: 1.57, size: 0.8 }); } }
  if (f.active('hoist')) f.light('hoistLight', f.at('hoist', 0, 0.6), 620, 5, 0xffd27a);
  if (f.active('fuse')) { f.put('fuseFlame', 'flame', f.at('fuse', 0, -0.2)); f.light('fuseLight', f.at('fuse', 0, 0.2), 700, 5, 0xff9a4a); }
  if (f.has('gun/lit') && shot < 0) { f.light('match', f.at(GUN, 0, 0.6, 1.7, yaw), 1400 + 700 * Math.sin(w * 40), 6, 0xffc070); f.put('spark', 'flame', f.at(GUN, 0, 0.45, 1.7, yaw)); }
  for (let i = 0; i < 4; i++) f.put('charge' + i, 'keg', f.at(areas.gun.center, 2.6 + (i % 2) * 0.6, 0, -2 - (i >> 1) * 0.65), { yaw: i, ground: true });
  const gone = f.has('gun/hits') ? f.age('gun/hits') : -1;
  // What it can hit: powder on carts, a camp, a tower.
  for (const [i, t] of targets.entries()) {
    if (i === 0 && gone < 0) for (let k = 0; k < 9; k++) f.put('powder' + k, 'keg', f.at(t.at, ((k % 3) - 1) * 0.75, (k >> 2) * 0.02, (Math.floor(k / 3) - 1) * 0.75), { yaw: k, ground: true, far: 130 });
    if (i === 1 && gone < 0) { f.put('campFire', 'blaze', f.at(t.at, 0, 0.05), { size: 0.6 }); f.light('campLight', f.at(t.at, 0, 1), 1300 + 260 * Math.sin(w * 9), 11, FORGE, 150); }
  }
  if (gone >= 0 && gone < 30) for (let i = 0; i < 4; i++) { const at = targets.reduce((a, t) => (Math.abs(Math.sin(yaw - face(GUN, t.at))) < Math.abs(Math.sin(yaw - face(GUN, a.at))) ? t : a)).at; f.put('struck' + i, 'blaze', f.at(at, Math.cos(i * 1.7) * 2.6, 0, Math.sin(i * 1.7) * 2.6), { size: 2 - i * 0.3 }); }

  // ---- McCoy's door
  const lit = f.is('learned', 'last', 'complete');
  if (lit) {
    f.light('porchLamp', porch(0, 2.7, 1.2), 4200, 10, 0xffd9a0, 170);
    f.light('porchOut', porch(0, 2.5, 4), 2200, 13, 0xffca86, 170);
    // Its feet are 14 cm above the mark: the slab in front of the doors.
    f.put('tableIn', 'table', porch(1.2, 0.14, 2.5), { yaw: porchYaw });
    f.lamp('tableLamp', porch(1.7, 0.94, 2.35), true, 300);
    if (f.is('complete')) {
      f.put('pinsOut', 'pinRow', porch(1.15, 0.942, 2.62), { yaw: porchYaw });
      // Keep her place and identity across the final step. Only a closing
      // snapshot without people needs a stand-in beside the table.
      if (!f.s.people?.some(p => p.id === 'classmate')) f.actor('person:classmate', 'student', porch(1.25, 0.05, 1.75), 'work', porchYaw, { ground: true });
    }
  }
};
