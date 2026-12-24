import type { Vec3 } from '../../../shared/types.ts';
import { BROOM, beside, GOAL, LINE, MARE, spotOn, sweeps, swept, TREAD } from '../../../../content/missions/15-open-gym/life.ts';
import { face, mix, type Frame, type Model } from '../score.ts';

// What the ten small situations of this mission are done with (content/missions/15-open-gym/life.ts). The people and horses in them are
// soldiers, persons and vehicles of the simulation. Here is only what they hold, and what stays behind. Everything follows from
// signals and ticks, so somebody who joins late sees the same.
const BEFORE = ['stable', 'ready', 'stampede', 'ride'] as const;
const near = (f: Frame, at: Vec3, r: number) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < r);
const put = (f: Frame, key: string, model: Model, at: Vec3, yaw = 0, size = 1, more?: { pitch?: number; roll?: number }) => f.put('life/' + key, model, at, { yaw, size, far: 45, ...more });
/** The soldier who stands nearest to this place. */
function man(f: Frame, at: Vec3, r: number): { at: Vec3; yaw: number } | null {
  const a = f.s.soldiers;
  let best = r, k = -1;
  for (let i = 0; i < a.count; i++) { const d = Math.hypot(a.x[i] - at[0], a.z[i] - at[2]); if (d < best && Math.abs(a.y[i] - at[1]) < 1.2) [best, k] = [d, i]; }
  return k < 0 ? null : { at: [a.x[k], a.y[k], a.z[k]], yaw: a.yaw[k] };
}

export function life(f: Frame) {
  if (f.is(...BEFORE)) {
    if (near(f, LINE[0], 55)) line(f);
    if (near(f, TREAD.at, 45)) rome(f);
  }
  if (near(f, MARE.round, 60)) mare(f);
  if (!f.is('last') && near(f, GOAL.at, 90)) goal(f);
}

// ---- The free-throw line
function line(f: Frame) {
  const along = face(LINE[0], LINE[1]) + Math.PI / 2, done = f.has('life/broom/done'), gone = f.has('life/broom/over'), begun = f.has('life/broom/from');
  for (const u of [0.21, 0.5, 0.79]) put(f, 'line' + u, 'stripe', mix(LINE[0], LINE[1], u), along);
  const boots = f.has('life/broom/again') && f.age('life/broom/again') < f.age('life/broom/from'), t = sweeps(f.age('life/broom/from')), clean = done ? BROOM.stations : gone || boots ? 0 : begun ? swept(t) : 4;
  // What the horses leave behind on it.
  for (let k = clean; k < BROOM.stations; k++) { const [x, y, z] = spotOn(k + 0.5); put(f, 'straw' + k, 'straw', [x + 0.07 * Math.sin(k * 3), y, z + 0.07 * Math.cos(k * 2)], along + 0.5 * Math.sin(k * 5), 0.24); }
  if (done) { put(f, 'broom', 'broom', BROOM.at, along, 1, { pitch: -0.27 }); return; }
  if (gone) { const [x, y, z] = spotOn(4); put(f, 'broom', 'broom', [x, y + 0.1, z + 0.5], 0.7, 1, { pitch: 1.3 }); return; }
  const him = begun && man(f, t < 24 ? spotOn(Math.min(BROOM.stations, t / BROOM.each)) : BROOM.at, t < 24 ? 1.7 : 6);
  if (him) put(f, 'broom', 'broom', f.at(him.at, 0.12 + (t < 21 ? 0.2 * Math.sin(f.t * 2.7) : 0), 0, -0.72, him.yaw), him.yaw, 1, { pitch: 0.12 });
}

// ---- The way to Rome
function rome(f: Frame) {
  const at = (right: number, back: number, up = 0) => beside(TREAD.at, TREAD.yaw, right, back, up);
  // Five strokes for every five miles since the morning, on the deck beside him.
  let miles = 23;
  for (let k = 0; k <= 5; k++) if (f.has('life/tread/' + k)) miles = 23 + k;
  for (let i = 0; i < miles; i++) { const five = Math.floor(i / 5), k = i % 5; put(f, 'mile' + i, 'stripe', at(0.78 + 0.24 * (five % 2) + (k < 4 ? 0.035 * k : 0.052), 0.9 + 0.2 * Math.floor(five / 2), -0.23), TREAD.yaw + (k < 4 ? Math.PI / 2 : 0.5), k < 4 ? 0.065 : 0.09); }
  put(f, 'romeBook', 'register', at(1.1, 0.4, -0.22), TREAD.yaw + 0.3, 0.5);
  put(f, 'romeStaff', 'staff', at(-0.62, -0.7, 0.55), TREAD.yaw, 0.9, { roll: 1.4 });
  for (const s of [0, 1]) put(f, 'romeBoot' + s, 'boot', at(0.75 + 0.16 * s, 1.75, -0.24), TREAD.yaw + 0.2 * s, 1);
  put(f, 'romeCandle', 'candle', at(0.95, -0.3, -0.24), 0, 1.3);
  if (!f.has('life/tread/over')) { put(f, 'romeFlame', 'flame', at(0.95, -0.3, -0.09), 0, 0.5); f.light('life/romeLight', at(0.95, -0.3, 0.2), 140, 3, 0xffb469, 60); }
}

// ---- The mare
function mare(f: Frame) {
  const [x, y, z] = MARE.bucket;
  put(f, 'bucket', 'bucket', [x + 0.7, y - 0.05, z + 0.3], 0.4);
  put(f, 'blanket', 'shawl', [x + 0.9, y + 0.05, z - 0.8], 1.1, 1.2, { pitch: 1.5 });
  if (!f.is('last')) f.lamp('life/mareLamp', [x + 0.3, y, z + 0.8], true, 160);
}

// ---- The goal
function goal(f: Frame) {
  const at = (right: number, back: number, up = 0) => beside(GOAL.at, GOAL.yaw, right, back, up);
  for (const s of [-1, 1]) put(f, 'post' + s, 'post', at(s * GOAL.half, 0.35), GOAL.yaw, 1.66);
  put(f, 'bar', 'plank', at(0, 0.35, 2.22), GOAL.yaw + Math.PI / 2, 2.14);
  put(f, 'ball', 'ball', at(1.3, 1.2, 0.12), f.t < 1 ? 0 : 0.4);
}
