import type { Vec3 } from '../../../shared/types.ts';
import { COIN, CUP, FREE, GUARD, JURY, METER, seat, SITS, turn, type Id } from '../../../../content/missions/11-last-mile/life.ts';
import { clamp, type Frame } from '../score.ts';

// What the small situations of this mission are done with (content/missions/11-last-mile/life.ts). Soldiers and the dog belong to the
// simulation. Here are the people of the town, what everybody holds, and what stays behind. Every round comes from the tick and every
// change from a cue, so whoever joins late sees the same.
export function life(f: Frame) {
  if (seen(f, METER, 90)) shrine(f);
  if (seen(f, SITS, 60)) f.put('life/bag', 'bag', f.at(SITS, 0.7, 0, 0.5), { ground: true, yaw: 0.7, size: 0.9 });
  if (seen(f, JURY.at, 130)) jury(f);
  if (seen(f, GUARD.at, 190)) guard(f);
}
const seen = (f: Frame, at: Vec3, far: number) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < far);
const now = (f: Frame, id: Id) => turn(id, f.t);
/** 0 to 1 and back to 0: up in `rise` seconds, stays until `end`. */
const raised = (t: number, end: number, rise = 0.25) => (t < 0 || t > end ? 0 : clamp(t / rise) * (1 - clamp((t - end + rise) / rise)));

// ---- 1 A pole, a box with a slit, a round steel head. Somebody has lit candles for it.
function shrine(f: Frame) {
  const t = now(f, 'shrine') % COIN, buzz = f.recent('life/shrine/used', 2.5), shake = buzz ? 0.05 * Math.sin(f.t * 70) : 0, over = t > 11 || t < 2.6 || buzz;
  const at = (x: number, y: number, z: number): Vec3 => [METER[0] + x, METER[1] + y, METER[2] + z];
  f.put('life/meterPole', 'pole', at(0, 0, 0), { size: 0.31, ground: true, far: 90 });
  f.put('life/meterBox', 'hood', at(0, 1.22, 0), { size: 0.56, yaw: 1.57, roll: shake, far: 90 });
  f.put('life/meterHead', 'helmet', at(0, 1.33, 0), { size: 0.8, yaw: 1.57, roll: shake, far: 90 });
  // The red flag behind the glass: time is up.
  if (over) f.put('life/meterFlag', 'flag', at(-0.02, 1.36, 0.1), { size: 0.13, yaw: 1.57, far: 90 });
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
    if (left) { f.put('life/score' + k, 'shield', f.at(p, 0.3 * Math.sin(k * 5), 0.05, 0.5, yaw), { yaw: k, ground: true, far: 130 }); continue; }
    // From the left, one after the other, as fast as one can see it. In between they try how it looks.
    const up = given && given.t < 5 ? (k < given.n ? raised(given.t - 0.12 * k, 4.4) : 0) : low ? 0 : raised(t - 27 - 0.5 * k, 2);
    const over = low ? 1.05 : 0.52 + 1.5 * up, ahead = low ? 0.05 : -0.42 + 0.3 * up;
    f.put('life/score' + k, 'shield', f.at(p, 0, over, ahead, yaw), { yaw, pitch: low ? 0 : 1.57 - 0.12 * up, size: 1.05, far: 130 });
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
  if (!f.has('life/guard/used')) f.put('life/guardAid', 'aid', f.at(at, 0.9, 0, 0.3, yaw), { ground: true, size: 1.1, yaw });
  if (low || sad) { f.put('life/paddle', 'pole', f.at(p, 0.4, 0.06, 0, yaw), { yaw, roll: 1.5, size: 0.45, far: 190 }); return; }
  // Over the kerb and level when she shows the way, straight up when she stops the street.
  const lean = side * (0.12 + 1.12 * up) * (alone ? 0.3 : 1), hand = f.at(p, side * 0.36, 1.12, -0.18, yaw), long = 1.62 * 0.8;
  f.put('life/paddle', 'pole', hand, { yaw, roll: -lean, size: 0.36, far: 190 });
  f.put('life/disc', 'shield', f.at(hand, Math.sin(lean) * long, Math.cos(lean) * long, 0, yaw), { yaw, pitch: 1.57, size: 0.8, far: 190 });
  f.put('life/blink', 'strobe', f.at(hand, Math.sin(lean) * long, Math.cos(lean) * long, -0.05, yaw), { yaw, size: f.t % 0.8 < 0.4 || !up ? 0.3 : 0.42, far: 190 });
}
const JURY_AWAY = GUARD.yaw + Math.PI;
