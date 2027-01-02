import type { Vec3 } from '../../../shared/types.ts';
import { beside, BOX, BRAZIER, CHEST, COIN, CUP, DRIVE, flats, FLIES, FORGE, FREE, GUARD, HISS, JURY, KITE, LANDS, LAWN, lifted, METER, rolling, seat, SITS, slope, SLOPE_WAY, step, turn, WHEEL, WON, type Id, type Past } from '../../../../content/missions/11-last-mile/life.ts';
import { clamp, mix, type Frame } from '../score.ts';

// What the small situations of this mission are done with (content/missions/11-last-mile/life.ts). Soldiers and the dog belong to the
// simulation. Here are the people of the town, what everybody holds, and what stays behind. Every round comes from the tick and every
// change from a cue, so whoever joins late sees the same.
export function life(f: Frame) {
  if (seen(f, METER, 90)) shrine(f);
  if (seen(f, SITS, 60)) f.put('life/bag', 'bag', f.at(SITS, 0.7, 0, 0.5), { ground: true, yaw: 0.7, size: 0.9 });
  if (seen(f, JURY.at, 130)) jury(f);
  if (seen(f, GUARD.at, 190)) guard(f);
  if (seen(f, FORGE.at, 140)) smith(f);
  const horse = f.s.props?.find((p) => p.id === 'life/mare')?.position;
  if (horse && seen(f, horse, 150)) mare(f, horse);
  if (seen(f, slope(0.5), 150)) drum(f);
  if (seen(f, WON.at, 150)) joust(f);
  if (seen(f, KITE, 420)) kite(f);
  if (seen(f, DRIVE, 170)) light(f);
}
const seen = (f: Frame, at: Vec3, far: number) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < far);
const past = (f: Frame): Past => (signal) => { const t = f.age(signal); return t < 0 ? Infinity : t; };
const now = (f: Frame, id: Id) => turn(id, f.t);
/** 0 to 1 and back to 0: up in `rise` seconds, stays until `end`. */
const raised = (t: number, end: number, rise = 0.25) => (t < 0 || t > end ? 0 : clamp(t / rise) * (1 - clamp((t - end + rise) / rise)));

// ---- 1 A pole, a box with a slit, a round steel head. Somebody has lit candles for it.
function shrine(f: Frame) {
  const t = now(f, 'shrine') % COIN, buzz = f.recent('life/shrine/used', 2.5), shake = buzz ? 0.05 * Math.sin(f.t * 70) : 0, over = t > 11 || t < 2.6 || buzz;
  const at = (x: number, y: number, z: number): Vec3 => [METER[0] + x, METER[1] + y, METER[2] + z];
  f.put('life/meter', 'parkingMeter', METER, { yaw: 1.57, roll: 0.3 * shake, far: 90 });
  // A coin, and somebody turns the handle.
  f.put('life/meterHandle', 'meterHandle', f.at(METER, 0, 1.17, -0.07, 1.57), { yaw: 1.57, roll: -1.5 * raised(t - 1.5, 1.1, 0.5) + 6 * shake, far: 40 });
  // The red flag behind the glass: time is up.
  if (over) f.put('life/meterFlag', 'meterFlag', METER, { yaw: 1.57, roll: 0.3 * shake, far: 90 });
  const fallen = f.has('life/shrine/spoiled');
  for (let i = 0; i < 5; i++) {
    const a = 2.2 + i * 0.75, r = 0.42 + 0.06 * (i % 2), foot = at(Math.cos(a) * r, 0, Math.sin(a) * r);
    f.put('life/candle' + i, 'candle', foot, { size: 1.6 - 0.2 * (i % 3), ground: true, roll: fallen ? 1.5 : 0 });
    if (!fallen) f.put('life/wick' + i, 'flame', f.at(foot, 0, 0.22 - 0.02 * (i % 3), 0), { size: 0.24 + 0.03 * Math.sin(f.t * 11 + i * 2) });
  }
  if (!fallen) f.light('life/shrineLight', at(-0.2, 0.4, 0.3), 26, 3.5);
}

// ---- 3 Three shields, and as many of them go up as your driving was worth.
function jury(f: Frame) {
  const { at, yaw, way } = JURY, left = f.has('life/jury/spoiled'), row = Math.atan2(way[0], way[1]);
  for (const s of [-1, 1]) f.put('life/bench' + s, 'propTimber', [at[0] + way[0] * s * 0.95, at[1], at[2] + way[1] * s * 0.95], { yaw: row, size: 0.8, ground: true, far: 130 });
  if (!f.has('life/jury/used')) f.put('life/cup', 'bucket', CUP, { ground: true, far: 130 });
  const given = [0, 1, 2, 3].map((n) => ({ n, t: f.age('life/jury/' + n) })).filter((v) => v.t >= 0).sort((a, b) => a.t - b.t)[0], t = now(f, 'jury'), low = f.recent('life/jury/ducks', 5);
  for (let k = 0; k < 3; k++) {
    const p = seat(k);
    if (left) { f.put('life/score' + k, 'juryShield', f.at(p, 0.3 * Math.sin(k * 5), 0.05, 0.5, yaw), { yaw: k, ground: true, far: 130 }); continue; }
    // From the left, one after the other, as fast as one can see it. In between they try how it looks.
    const up = given && given.t < 5 ? (k < given.n ? raised(given.t - 0.12 * k, 4.4) : 0) : low ? 0 : raised(t - 27 - 0.5 * k, 2);
    const over = low ? 1.05 : 0.52 + 1.5 * up, ahead = low ? 0.05 : -0.42 + 0.3 * up;
    f.put('life/score' + k, 'juryShield', f.at(p, 0, over, ahead, yaw), { yaw, pitch: low ? 0 : 0.12 * up - 1.57, size: 1.05, far: 130 });
  }
}

// ---- 4 A red disc on a stick, and it points to the half of the street that is free.
function guard(f: Frame) {
  const { at, way } = GUARD, shows = f.age('life/guard/shows'), t = now(f, 'guard'), low = f.recent('life/guard/ducks', 7), jump = raised(f.age('life/guard/jumps'), 3, 0.35);
  const sad = f.recent('life/guard/despairs', 9), up = raised(shows, 9), coming = Math.atan2(way[0], way[1]);
  // Nobody comes: she looks both ways, holds up the traffic there is not, and lets somebody across who is not there either.
  const alone = up ? 0 : raised(t - 9, 8, 0.6), side = Math.sign((FREE[0] - at[0]) * Math.cos(coming) - (FREE[2] - at[2]) * Math.sin(coming)) || 1;
  const p = f.at(at, 0, 0, -3 * jump, JURY_AWAY), yaw = coming;
  f.actor('life/guard', 'coach', p, low ? 'cower' : sad ? 'despair' : up ? 'beckon' : alone > 0.5 ? 'beckon' : 'wait', yaw, { ground: true, far: 190 });
  if (!f.has('life/guard/used')) f.put('life/guardAid', 'aid', f.at(at, 0.9, 0, 0.3, yaw), { ground: true, size: 1.1, yaw, gives: true });
  if (low || sad) { f.put('life/paddle', 'stopStick', f.at(p, 0.4, 0.09, 0, yaw), { yaw, roll: 1.4, far: 190 }); f.put('life/disc', 'stopDisc', f.at(p, 0.4 - 1.3 * Math.sin(1.4), 0.09 + 1.3 * Math.cos(1.4), 0, yaw), { yaw, roll: 1.4, far: 190 }); return; }
  // Over the kerb and level when she shows the way, straight up when she stops the street.
  const lean = side * (0.12 + 1.12 * up) * (alone ? 0.3 : 1), hand = f.at(p, side * 0.36, 1.12, -0.18, yaw), long = 1.3;
  f.put('life/paddle', 'stopStick', hand, { yaw, roll: -lean, far: 190 });
  f.put('life/disc', 'stopDisc', f.at(hand, Math.sin(lean) * long, Math.cos(lean) * long, 0, yaw), { yaw, roll: -lean, far: 190 });
  f.put('life/blink', 'strobe', f.at(hand, Math.sin(lean) * long, Math.cos(lean) * long, -0.05, yaw), { yaw, size: f.t % 0.8 < 0.4 || !up ? 0.3 : 0.42, far: 190 });
}
const JURY_AWAY = GUARD.yaw + Math.PI;

// ---- 5 A car that goes down on one corner after the other, and a fire beside it.
function smith(f: Frame) {
  const { at, way } = FORGE, gone = f.age('life/smith/spoiled'), t = turn('smith', gone < 0 ? f.t : f.t - gone), flat = flats(t), row = Math.atan2(-way[0], -way[1]);
  // Right front, right back, left back, left front, seen up the street.
  const [rf, rb, lb, lf] = flat, sum = rf + rb + lb + lf;
  f.put('life/shoed', 'sedan', [at[0], at[1] - 0.035 * sum, at[2]], { yaw: row, ground: false, roll: 0.05 * (lf + lb - rf - rb), pitch: 0.03 * (rb + lb - rf - lf), far: 140 });
  f.put('life/forge', 'tollBrazier', BRAZIER, { ground: true, far: 140 });
  if (gone < 0) { f.put('life/forgeFire', 'flame', f.at(BRAZIER, 0, 1.0), { size: 2.2 + 0.3 * Math.sin(f.t * 9), far: 140 }); f.light('life/forgeLight', f.at(BRAZIER, 0, 1.2), 160, 6, 0xff9a4a); }
  f.put('life/anvil', 'anvil', f.at(BRAZIER, 0.9, 0, 0.5, row), { ground: true, yaw: row + 0.4, far: 100 });
  if (!f.has('life/smith/used')) f.put('life/chest', 'tools', CHEST, { ground: true, yaw: row + 1.3, size: 1.2, gives: f.active('life/smith') });
  // What one hears of it, seen: white breath at the wheel that has just had its nail.
  const k = Math.floor(t / WHEEL), hiss = t % WHEEL - HISS;
  if (gone < 0 && k < 4 && hiss > 0 && hiss < 2.4) {
    const x = k < 2 ? 1 : -1, z = k === 0 || k === 3 ? 1.35 : -1.35;
    for (let i = 0; i < 3; i++) { const u = (hiss * 1.5 + i / 3) % 1; f.put('life/hiss' + i, 'steam', [at[0] - way[1] * x * (1 + u) + way[0] * z, at[1] + 0.25 + 0.3 * u, at[2] + way[0] * x * (1 + u) + way[1] * z], { size: 0.25 + 0.5 * u }); }
  }
}

// ---- 6 A horse with an empty saddle. She is where her prop is, and her legs follow from how far she has come.
function mare(f: Frame, at: Vec3) {
  const from = course(at), run = f.age('life/mare/runs'), stand = f.age('life/mare/stands'), going = run >= 0 && (stand < 0 || stand > run);
  const calm = going ? 0 : 1, way = from.way, yaw = Math.atan2(-way[0], -way[1]) + calm * 0.35 * Math.sin(now(f, 'mare') / 30 * Math.PI * 2);
  // One stride of a gallop is about five metres.
  const phase = from.gone * (Math.PI * 2 / 5.2), swing = going ? 0.62 : 0.05, bob = going ? 0.07 * Math.cos(phase) : 0, tilt = going ? 0.07 * Math.sin(phase) : -0.02;
  const p: Vec3 = [at[0], at[1] + bob, at[2]];
  f.put('life/mare', 'mare', p, { yaw, pitch: tilt, far: 150 });
  for (const s of [-1, 1]) for (const z of [-1, 1]) {
    const k = phase + (s < 0 ? 0.7 : 0) + (z > 0 ? Math.PI * 0.8 : 0), lift = Math.sin(k) * swing, knee = lift + (z > 0 ? -0.8 : 0.9) * Math.max(0, Math.cos(k)) * (going ? 1 : 0);
    const hip = f.at(p, s * 0.196, 1.183, z * 0.539, yaw), joint = f.at(hip, 0, -0.595 * Math.cos(lift), -0.595 * Math.sin(lift) + (z > 0 ? 0.143 : 0), yaw);
    f.put(`life/mareLeg${s}:${z}`, z > 0 ? 'hind' : 'fore', hip, { yaw, pitch: lift, far: 150 });
    f.put(`life/mareHoof${s}:${z}`, 'hoof', joint, { yaw, pitch: knee, far: 150 });
  }
  if (!f.has('life/mare/used')) f.put('life/saddlebag', 'saddlePocket', f.at(p, 0.325, 1.33, 0.42, yaw), { yaw, pitch: tilt, far: 110 });
  if (going) for (let i = 0; i < 2; i++) { const u = (f.t * 2 + i / 2) % 1; f.put('life/turf' + i, 'dust', f.at(at, 0, 0.2 + 0.4 * u, 1.6 + 2 * u, yaw), { size: 0.35 * (1 - u) + 0.05, far: 150 }); }
}
/** How far she has come from where she began, straight over the grass, and which way she looks. */
function course(at: Vec3) {
  let best = LAWN.from, far = Infinity;
  for (let i = LAWN.from; i <= LAWN.to; i++) { const q = beside(i, LAWN.off, 0).at, d = (q[0] - at[0]) ** 2 + (q[2] - at[2]) ** 2; if (d < far) [best, far] = [i, d]; }
  const { at: q, way } = beside(best, LAWN.off, 0);
  return { way, gone: (best - LAWN.from) * 2 + (at[0] - q[0]) * way[0] + (at[2] - q[2]) * way[1] };
}

// ---- 7 A kettle drum as high as a table, two students, and a slope.
function drum(f: Frame) {
  const s = rolling(past(f), f.t), hit = f.age('life/drum/hit'), low = f.recent('life/drum/ducks', 8), yaw = Math.atan2(-SLOPE_WAY[0], -SLOPE_WAY[1]);
  // Driven into: it flies, it bounces, and it stays where it is.
  const when = hit < 0 ? s : rolling((signal) => { const t = past(f)(signal) - hit; return t < 0 ? Infinity : t; }, f.t - hit), at = slope(when.u, hit < 0 ? 0 : -5 * clamp(hit / 1.4));
  const up = s.does === 'up' && hit < 0, jump = hit < 0 ? 0 : hit < 1.4 ? 2.2 * Math.sin((hit / 1.4) * Math.PI) : 0;
  if (up) f.put('life/drum', 'drum', at, { ground: true, yaw, far: 150 });
  // On its side it is a metre high, and as wide as it was tall.
  else f.put('life/drum', 'drum', f.at(at, 0.45, 0.5 + jump, 0, yaw), { yaw, roll: Math.PI / 2, pitch: hit < 0 ? -(s.u * 28) / 0.5 : hit < 1.4 ? hit * 9 : 1.1, far: 150 });
  const beat = Math.min(...[0, 0.55, 1.1].map((d) => f.age('life/drum/beats') - d).filter((t) => t >= 0), 9);
  for (const k of [0, 1]) {
    // Below it and behind it, one on each side.
    const p = hit >= 0 ? slope(when.they, k ? 3 : 1.6) : slope(s.they, (k ? 0.45 : -0.45)), down = up ? 0.75 * (k ? 1 : -1) : -0.95;
    const at2: Vec3 = [p[0] + SLOPE_WAY[0] * down, p[1], p[2] + SLOPE_WAY[1] * down];
    const pose = hit >= 0 ? (k ? 'despair' : 'head') : low ? 'cower' : up ? (beat < 0.4 ? 'bang' : 'wait') : s.does === 'push' ? 'carry' : s.does === 'rolls' ? (s.they > 0.02 && s.they < s.u + 0.9 ? 'point' : 'head') : 'breathless';
    f.actor('life/student' + k, 'student', at2, pose, up ? yaw + (k ? 0 : Math.PI) : yaw, { ground: true, far: 150 });
  }
}

// ---- 8 A car that has lost. The other one left his helmet, and nobody has told the alarm.
function joust(f: Frame) {
  const { at, way } = WON, yaw = Math.atan2(way[0], way[1]), dead = f.age('life/joust/shot'), quiet = f.has('life/joust/used');
  const rings = !quiet && (dead >= 0 ? dead < 6 : f.recent('life/joust/alarm', 9) || f.recent('life/joust/chirps', 1.2)), on = rings && f.t % 0.7 < 0.36;
  f.put('life/lost', 'sedan', at, { yaw, ground: true, far: 150 });
  // Through the windscreen, from somebody who sat a good deal higher.
  const tip = f.at(at, 0.15, 1.05, 0.2, yaw), sway = 0.02 * Math.sin(f.t * 1.7) + (rings ? 0.02 * Math.sin(f.t * 40) : 0);
  f.put('life/lance', 'lance', tip, { yaw, pitch: -1.05, roll: sway, far: 150 });
  f.put('life/lancePennant', 'lancePennant', f.at(tip, 0, Math.cos(1.05) * 2.7, -Math.sin(1.05) * 2.7, yaw), { yaw, pitch: -1.05, roll: sway + 0.08 * Math.sin(f.t * 3.1), far: 150 });
  f.put('life/crown', 'helmet', f.at(at, -0.4, 0.98, -1.5, yaw), { yaw: yaw + 0.8, roll: 0.35, size: 1.1 });
  for (const [k, x, z] of [[0, -0.75, -2.2], [1, 0.75, -2.2], [2, -0.75, 2.2], [3, 0.75, 2.2]] as const) if (on) f.put('life/hazard' + k, 'tollBlinker', f.at(at, x, 0.68, z, yaw), { yaw, size: 1.4, far: 150 });
  if (on) f.light('life/hazardLight', f.at(at, 0, 1, -2.6, yaw), 420, 11, 0xff9a2e, 120);
}

// ---- 9 Half a tent in the wind, and at the other end of the rope somebody who had not thought about it.
const WIND = Math.atan2(-(LANDS[0] - KITE[0]), -(LANDS[2] - KITE[2]));
function kite(f: Frame) {
  const free = f.age('life/kite/free'), up = lifted(past(f), f.t), calm = f.has('life/kite/used') ? 0.4 : 1;
  const hand: Vec3 = [KITE[0], KITE[1] + 1.9 + up, KITE[2]], t = f.t;
  const sky = f.at(hand, calm * (4 * Math.sin(t * 0.5) + 1.5 * Math.sin(t * 1.3)), 17 + calm * 2 * Math.sin(t * 0.8) + up, -13, WIND);
  const gone = free < 0 ? 0 : clamp(free / FLIES), at: Vec3 = free < 0 ? sky : mix(sky, LANDS, gone);
  if (free >= 0) at[1] += 26 * Math.sin(gone * Math.PI);
  const down = gone === 1, far = 420;
  if (down) { f.put('life/kite', 'tentLanded', at, { yaw: WIND + 0.4, ground: true, far }); return; }
  // The edge towards him is the high one, or it would not fly. What is tied to it turns with it.
  const yaw = WIND + 0.25 * Math.sin(t * 0.7) + (free > 0 ? free * 0.35 : 0), tilt = -(0.75 + 0.12 * Math.sin(t * 1.9)), on = (y: number, z: number) => f.at(at, 0, y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt), yaw), knot = on(-1.5, 0);
  f.put('life/kite', 'tentKite', at, { yaw, pitch: tilt, roll: 0.1 * Math.sin(t * 1.1), far });
  f.put('life/kiteTail', 'tentWall', on(-0.35, -1), { yaw: WIND + 0.5 * Math.sin(t * 2.1), pitch: 0.7 + 0.25 * Math.sin(t * 2.7), far });
  // The rope goes to his hands, or hangs down from it once he has let go.
  const end: Vec3 = free < 0 ? hand : [at[0] + 2 * Math.sin(t), at[1] - 14, at[2] + 2], dx = knot[0] - end[0], dy = knot[1] - end[1], dz = knot[2] - end[2], flat = Math.hypot(dx, dz);
  f.put('life/kiteRope', 'line', end, { yaw: Math.atan2(-dz, dx), roll: Math.atan2(dy, flat), size: Math.hypot(flat, dy) / 23, far: 160 });
}

// ---- 10 One battery is under the light, one is in somebody's arms, and one is always empty.
function light(f: Frame) {
  const t = now(f, 'light'), low = f.age('life/light/ducks') >= 0 && f.age('life/light/ducks') < 12, used = f.has('life/light/used'), yaw = Math.atan2(DRIVE[0] - BOX[0], DRIVE[2] - BOX[2]);
  // To the door, swap, and back with the empty one.
  const u = used ? 1 : t < 8 ? 0 : t < 20 ? (t - 8) / 12 : t < 28 ? 1 : t < 40 ? 1 - (t - 28) / 12 : 0, near = mix(DRIVE, BOX, 0.12), p = mix(near, BOX, 0.93 * u), walks = !used && ((t > 8 && t < 20) || (t > 28 && t < 40));
  const back = t >= 28 && t < 40, turnTo = back ? yaw + Math.PI : yaw;
  f.put('life/drive', 'sedan', DRIVE, { ground: true, yaw: yaw + 1.9, far: 170 });
  for (let i = 0; i < 3; i++) if (!(used && i > 1)) f.put('life/spare' + i, 'battery', f.at(DRIVE, 1.5 + 0.45 * i, 0.02, 0.8 + 0.1 * i, yaw + 1.9), { ground: true, yaw: i * 0.7 });
  f.actor('life/bearer', 'cardigan', p, low ? 'cower' : walks ? 'carry' : used ? 'wave' : t < 8 ? 'work' : t < 28 ? 'work' : 'cold', low ? yaw : turnTo, { ground: true, far: 170 });
  if (walks && !low) f.put('life/carried', 'battery', f.at(p, 0, 1.05, -0.38, turnTo), { yaw: turnTo, size: 1.1 });
  f.put('life/inBox', 'battery', BOX, { ground: true, yaw: yaw + 0.4, size: 1.1 });
  // It gets weaker for a minute, goes out for as long as four hands need, and is bright again.
  const since = (t + 60 - 25.5) % 60, dark = low || (!used && t > 23.8 && t < 25.5), power = dark ? 0 : used ? 1.25 : (1 - 0.6 * (since / 60)) * (since > 45 ? 0.85 + 0.15 * Math.sin(f.t * 17) : 1);
  const wall = step(0.25, 0, 2.75), out = step(1.25, 0, 2.75), along = Math.atan2(wall[0] - out[0], wall[2] - out[2]);
  f.put('life/bulbCord', 'bulbCord', wall, { yaw: along, far: 170 });
  for (let i = 0; i < 9; i++) {
    const at = step(0.25, -3.2 + 0.8 * i, 2.75 - 0.16 * Math.sin((i + 0.5) * 1.05) ** 2);
    f.put('life/bulb' + i, power > 0 ? 'bulbLit' : 'bulbDark', at, { yaw: along, size: 1.3, far: 170 });
  }
  if (power > 0) f.light('life/string', step(1.1, 0.4, 2.5), 700 * power, 13, 0xffb45c, 200);
}
