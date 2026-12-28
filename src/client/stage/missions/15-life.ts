import type { Vec3 } from '../../../shared/types.ts';
import { BEDS, BROOM, beside, GOAL, LAMP, LINE, MARE, PANE, spotOn, sweeps, swept, TIES, TREAD, WAITS, WALL, WASH } from '../../../../content/missions/15-open-gym/life.ts';
import { face, mix, type Frame, type Model } from '../score.ts';
import { hall } from './15-blanco.ts';

// What the ten small situations of this mission are done with (content/missions/15-open-gym/life.ts). The people and horses in them are
// soldiers, persons and vehicles of the simulation. Here is only what they hold, and what stays behind. Everything follows from
// signals and ticks, so somebody who joins late sees the same.
const BEFORE = ['stable', 'ready', 'stampede', 'ride'] as const;
const HOUSE = ['duel', 'officers', 'ridge'] as const;
const near = (f: Frame, at: Vec3, r: number) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < r);
/** On the same floor, or the next. */
const close = (f: Frame, at: Vec3, r: number) => f.s.players.some((p) => Math.abs(p.position[1] - at[1]) < 4.5 && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < r);
const put = (f: Frame, key: string, model: Model, at: Vec3, yaw = 0, size = 1, more?: { pitch?: number; roll?: number }) => f.put('life/' + key, model, at, { yaw, size, far: 45, ...more });
/** The soldier who stands nearest to this place. */
function man(f: Frame, at: Vec3, r: number): { at: Vec3; yaw: number } | null {
  const a = f.s.soldiers;
  let best = r, k = -1;
  for (let i = 0; i < a.count; i++) { const d = Math.hypot(a.x[i] - at[0], a.z[i] - at[2]); if (d < best && Math.abs(a.y[i] - at[1]) < 1.2) [best, k] = [d, i]; }
  return k < 0 ? null : { at: [a.x[k], a.y[k], a.z[k]], yaw: a.yaw[k] };
}
/** A halter rope from the ring under her chin to the hand of whoever leads her, as many pieces as it takes, and what hangs from the hand. */
function halter(f: Frame, tag: string, v: Frame['s']['vehicles'][number] | undefined, who: Vec3 | undefined) {
  if (!v || !who) return;
  const chin = f.at(v.position, 0, 1.36, -1.44, 2 * Math.atan2(v.rotation[1], v.rotation[3])), far = Math.hypot(who[0] - chin[0], who[2] - chin[2]);
  if (far > 2.6) return;
  const k = Math.min(0.5, 0.28 / Math.max(far, 0.01)), hand: Vec3 = [who[0] + (chin[0] - who[0]) * k, who[1] + 0.98, who[2] + (chin[2] - who[2]) * k];
  const n = Math.max(4, Math.ceil(Math.hypot(hand[0] - chin[0], hand[1] - chin[1], hand[2] - chin[2]) / 0.13)), sag = 0.05 + 0.08 * Math.max(0, 1 - far);
  const on = (t: number): Vec3 => { const p = mix(chin, hand, t); return [p[0], p[1] - sag * 4 * t * (1 - t), p[2]]; }, turn = Math.atan2(hand[0] - chin[0], hand[2] - chin[2]);
  for (let i = 0; i < n; i++) { const p = on(i / n), q = on((i + 1) / n), d = Math.hypot(q[0] - p[0], q[2] - p[2]); f.put(`${tag}/rope${i}`, 'leadRope', mix(p, q, 0.5), { yaw: turn, pitch: -Math.atan2(q[1] - p[1], d), size: Math.hypot(d, q[1] - p[1]) / 0.155, far: 45 }); }
  f.put(tag + '/snap', 'leadSnap', chin, { yaw: turn, pitch: 0.7, far: 25 });
  f.put(tag + '/end', 'leadEnd', hand, { yaw: turn, roll: 0.06 * Math.sin(f.t * 2.3), far: 45 });
}
/** The horse that somebody leads here. One that nobody holds any more has no rope. */
const led = (f: Frame, at: Vec3, r: number) => f.s.vehicles.find((v) => v.kind === 'horse' && v.health > 0 && v.held !== undefined && Math.hypot(v.position[0] - at[0], v.position[2] - at[2]) < r);

// The light reaches the running lanes from the tall windows. Leave
// the straw and tackle after the horses bolt.
function rails(f: Frame) {
  for (const { at, key, yaw, groom } of TIES) {
    if (!close(f, at, 35)) continue;
    if (!f.has(key + '/over')) halter(f, key, led(f, at, 1.4), man(f, groom, 0.6)?.at);
    for (let i = 0; i < 10; i++) {
      const spot = beside(at, yaw, 0.56 * Math.sin(i * 4.6), (i - 4) * 0.44, 0.025);
      put(f, key + '/straw' + i, 'straw', spot, yaw + 1.1 * i, 0.39 + (i % 3) * 0.08);
    }
    // Leather over the low rail between the upper lobby and weight floor.
    if (at[1] < 21) for (let j = 0; j < 2; j++)
      f.put(key + '/saddle' + j, j ? 'workSaddleDark' : 'workSaddle', beside(at, yaw, -1.5, -5.5 - j * 0.92, 2.02), { yaw });
    const source = beside(at, yaw, -2.25, 4.6, 3.1), aim = beside(at, yaw, 0, -1.8);
    const length = Math.hypot(aim[0] - source[0], aim[1] - source[1], aim[2] - source[2]);
    f.put(key + '/window', 'light', source, { dir: aim.map((n, j) => (n - source[j]) / length) as Vec3, cd: 3600, angle: 0.56, radius: 16, color: 0xffd69d });
    if (f.recent(key + '/over', 2.4)) {
      const t = f.age(key + '/over');
      f.put(key + '/dust', 'silt', beside(at, yaw, 0, 0.6 - t * 1.5, 0.3), { size: 1.35 * Math.sin(t * Math.PI / 2.4), far: 35 });
    }
  }
}

export function life(f: Frame) {
  hall(f);
  if (f.is(...BEFORE)) {
    rails(f);
    if (near(f, LINE[0], 55)) line(f);
    if (near(f, TREAD.at, 45)) rome(f);
  }
  if (near(f, MARE.round, 60)) mare(f);
  if (!f.is('last') && near(f, GOAL.at, 90)) goal(f);
  if (f.is(...HOUSE)) {
    if (close(f, BEDS.rest, 40)) beds(f);
    if (close(f, WALL.one, 32)) wall(f);
    if (near(f, PANE.under, 60)) pane(f);
    if (close(f, WASH.bench, 32)) wash(f);
    if (f.has('banner/down') && f.has('life/wash/tore')) half(f);
  }
  if (f.is('field', ...HOUSE, 'last')) {
    if (near(f, WAITS.stake, 90)) waits(f);
    lantern(f);
  }
}

// ---- The free-throw line
function line(f: Frame) {
  const along = face(LINE[0], LINE[1]) + Math.PI / 2, done = f.has('life/broom/done'), gone = f.has('life/broom/over'), begun = f.has('life/broom/from');
  for (const u of [0.21, 0.5, 0.79]) put(f, 'line' + u, 'stripe', mix(LINE[0], LINE[1], u), along);
  const boots = f.has('life/broom/again') && f.age('life/broom/again') < f.age('life/broom/from'), t = sweeps(f.age('life/broom/from')), clean = done ? BROOM.stations : gone || boots ? 0 : begun ? swept(t) : 4;
  // What the horses leave behind on it.
  for (let k = clean; k < BROOM.stations; k++) { const [x, y, z] = spotOn(k + 0.5); put(f, 'straw' + k, 'straw', [x + 0.07 * Math.sin(k * 3), y, z + 0.07 * Math.cos(k * 2)], along + 0.5 * Math.sin(k * 5), 0.24); }
  if (done) { const [x, y, z] = BROOM.at; put(f, 'broom', 'hallBroom', [x, y + 0.035, z], along - 0.1, 1, { pitch: 1.24 }); return; }
  if (gone) { const [x, y, z] = spotOn(4); put(f, 'broom', 'hallBroom', [x, y + 0.035, z + 0.5], 0.7, 1, { pitch: 1.24 }); return; }
  const him = begun && man(f, t < 24 ? spotOn(Math.min(BROOM.stations, t / BROOM.each)) : BROOM.at, t < 24 ? 1.7 : 6);
  if (him) put(f, 'broom', 'hallBroom', f.at(him.at, 0.12 + (t < 21 ? 0.2 * Math.sin(f.t * 2.7) : 0), 0, -0.72, him.yaw), him.yaw, 1, { pitch: 0.12 });
}

// ---- The way to Rome
function rome(f: Frame) {
  const at = (right: number, back: number, up = 0) => beside(TREAD.at, TREAD.yaw, right, back, up);
  // Five strokes for every five miles since the morning, on the deck beside him.
  let miles = 23;
  for (let k = 0; k <= 5; k++) if (f.has('life/tread/' + k)) miles = 23 + k;
  for (let i = 0; i < miles; i++) { const five = Math.floor(i / 5), k = i % 5; put(f, 'mile' + i, 'stripe', at(0.78 + 0.24 * (five % 2) + (k < 4 ? 0.035 * k : 0.052), 0.9 + 0.2 * Math.floor(five / 2), -0.23), TREAD.yaw + (k < 4 ? Math.PI / 2 : 0.5), k < 4 ? 0.065 : 0.09); }
  put(f, 'romeBook', 'register', at(1.1, 0.4, -0.22), TREAD.yaw + 0.3, 0.5);
  put(f, 'romeStaff', 'staff', at(-0.62, -0.7, 1.09), TREAD.yaw, 0.9, { roll: 1.4 });
  for (const s of [0, 1]) put(f, 'romeBoot' + s, 'riderBoot', at(0.75 + 0.16 * s, 1.75, -0.24), TREAD.yaw + 0.2 * s, 1);
  put(f, 'romeCandle', 'candle', at(0.95, -0.3, -0.24), 0, 1.3);
  if (!f.has('life/tread/over')) { put(f, 'romeFlame', 'flame', at(0.95, -0.3, -0.09), 0, 0.5); f.light('life/romeLight', at(0.95, -0.3, 0.2), 140, 3, 0xffb469, 60); }
}

// ---- The mare
function mare(f: Frame) {
  const [x, y, z] = MARE.bucket;
  f.put('life/bucket', 'bucket', [x + 0.7, y - 0.3, z + 0.3], { yaw: 0.4, far: 45, ground: true });
  f.put('life/blanket', 'blanketHeap', [x + 0.9, y - 0.2, z - 0.8], { yaw: 1.1, far: 45, ground: true });
  halter(f, MARE.tag, led(f, MARE.round, 8), f.s.people?.find((p) => p.id === 'life/vet')?.position);
  if (!f.is('last')) f.lamp('life/mareLamp', [x + 0.3, y, z + 0.8], true, 160);
}

// ---- The goal
function goal(f: Frame) {
  const at = (right: number, back: number, up = 0) => beside(GOAL.at, GOAL.yaw, right, back, up);
  put(f, 'bar', 'fieldGoal', at(0, 0.35), GOAL.yaw);
  put(f, 'ball', 'fieldBall', at(1.3, 0.95, 0.115), 0.4);
}

// ---- The hall with the beds
function beds(f: Frame) {
  const [x, y, z] = BEDS.rest;
  // Two nights, one stroke for every time he got up.
  for (let i = 0; i < 27; i++) { const five = Math.floor(i / 5), k = i % 5; put(f, 'night' + i, 'stripe', [x + 0.5 + 0.2 * (five % 3) + (k < 4 ? 0.035 * k : 0.052), y, z + 0.35 + 0.16 * Math.floor(five / 3)], k < 4 ? Math.PI / 2 : 0.5, k < 4 ? 0.06 : 0.085); }
  put(f, 'bedCandle', 'candle', [x + 0.3, y, z + 0.4], 0, 1);
  if (!f.has('life/beds/over')) { put(f, 'bedFlame', 'flame', [x + 0.3, y + 0.12, z + 0.4], 0, 0.4); f.light('life/bedLight', [x + 0.3, y + 0.4, z + 0.4], 90, 3, 0xffb469, 30); }
  // The laces of the boots in the row, once somebody has been at them.
  if (f.has('life/beds')) for (let i = 0; i < 4; i++) put(f, 'lace' + i, 'shoeLace', f.at(BEDS.boots, -0.9 + 0.6 * i, 0.2, 0.2, -2.39), -2.39 + 0.3 * i, 0.8, { pitch: 0.5 });
}

// ---- The wall between two rooms
function wall(f: Frame) {
  // Who goes past, and when. They have written it down for nine days, on both sides of it.
  for (const [n, at] of [WALL.one, WALL.two].entries()) for (let i = 0; i < 18; i++) { const five = Math.floor(i / 5), k = i % 5; put(f, `watch${n}/${i}`, 'stripe', [at[0] + (n ? -0.5 : 0.35) + 0.2 * (five % 2) + (k < 4 ? 0.035 * k : 0.052), at[1], at[2] + 0.5 + 0.16 * Math.floor(five / 2)], k < 4 ? Math.PI / 2 : 0.5, k < 4 ? 0.06 : 0.085); }
  const met = f.has('life/wall/met'), hush = f.recent('life/wall/hush', 14), knocks = f.recent('life/wall/knock', 1.6), answers = f.recent('life/wall/answer', 1.6), counts = f.recent('life/wall/count', 8);
  for (const [id, knock] of [['one', knocks], ['two', answers]] as const) {
    const him = f.notes.find((n) => n.key === 'person:life/' + id), at = WALL[id], other = WALL[id === 'one' ? 'two' : 'one'];
    if (!him) continue;
    him.role = id === 'one' ? 'student' : 'roommate';
    if (met) { const mate = f.notes.find((n) => n.key === 'person:life/' + (id === 'one' ? 'two' : 'one')); him.pose = f.recent('life/wall/met', 5) ? 'hug' : 'talk'; if (mate) him.yaw = face(him.position, mate.position); continue; }
    if (f.has('life/wall/clear') && id === 'one') continue;
    him.yaw = face(at, other);
    him.pose = hush ? 'hide' : knock ? 'bang' : counts ? 'write' : 'listen';
  }
}

// ---- The one with the broken leg
function pane(f: Frame) {
  const [x, y, z] = PANE.side;
  if (!close(f, PANE.side, 30)) return;
  put(f, 'splint', 'legSplint', f.at(PANE.cot, 0.1, 0.02, -0.4, PANE.looks), PANE.looks);
  const horse = led(f, PANE.under, 14);
  if (horse) halter(f, PANE.tag, horse, man(f, horse.position, 2.4)?.at);
  put(f, 'mug', 'tinMug', f.has('life/pane') ? f.at(PANE.cot, -0.3, 0.3, 0, PANE.looks) : [x - 0.4, y, z + 0.9], 0, 1.1);
  put(f, 'jug', 'flask', [x - 0.2, y, z + 0.95], 0.4);
  put(f, 'saddleLeft', 'riderBoot', [x + 0.5, y, z + 1.2], 0.9);
}

// ---- The laundry
function wash(f: Frame) {
  const tore = f.has('life/wash/tore'), over = f.has('life/wash/over'), hold = f.age('life/wash/holds'), held = hold >= 0 && hold < 7 && !tore && !over, him = held ? man(f, WASH.sews, 2.6) : null, look = face(WASH.sews, WASH.bench);
  // A banner that is as long as a child is tall. It was as long as a bus.
  if (tore) put(f, 'small0', 'oldBannerHalf', f.at(WASH.sews, -0.7, 0.04, 0.4), 0.8, 1, { pitch: 1.5 });
  else if (him) put(f, 'small', 'oldBanner', f.at(him.at, 0, 1.75, -0.45, him.yaw), him.yaw);
  else put(f, 'small', 'oldBanner', f.at(WASH.bench, 0.1, 0.04, 0.4, look), look, 1, { pitch: 1.5 });
  // The dryer has gone on since yesterday, because nobody knows how one stops it.
  const [x, y, z] = WASH.dryer;
  if (!tore) { const beat = Math.abs(Math.sin(f.t * 5.2)); put(f, 'dryerSock', 'droppedSock', [x, y + 1.25 + 0.03 * beat, z], 0.6 + 0.1 * beat); f.light('life/dryerLight', [x - 0.5, y + 1, z + 0.6], 120 + 40 * beat, 3, 0xbfe6ff, 30); }
  put(f, 'thread', 'sewingKit', f.at(WASH.bench, -0.55, 0.002, 0.1, look), look);
}
/** The other half. When the great one is down, somebody has hung it up in its place. */
function half(f: Frame) {
  if (f.age('banner/down') > 6) f.put('life/half', 'oldBannerHalf', [-1326.6, 35.2, 212.59], { yaw: 0.75 + 0.12 * Math.sin(f.t * 1.3), far: 120 });
}

// ---- The stake on the road
function waits(f: Frame) {
  const [x, y, z] = WAITS.stake;
  f.put('life/stake', 'post', [x, y, z], { size: 1.05, yaw: 0.4, far: 100 });
  if (!f.has('life/waits/taken')) f.put('life/stakeHelmet', 'helmet', [x, y + 1.4, z], { yaw: 1.2 + 0.02 * Math.sin(f.t), roll: 0.12, size: 1.1, far: 100 });
  f.put('life/stakeCandle', 'candle', [x + 0.25, y, z + 0.2], { size: 1.2, far: 60 });
}

// ---- The lantern below the ridge, and the one that answers
const FLASH = 0.22;
function lantern(f: Frame) {
  const beats = (age: number, at: readonly number[]) => age >= 0 && at.some((b) => age >= b && age < b + FLASH);
  const over = f.has('life/lamp/over'), yours = f.has('life/lamp/yours'), asks = f.age('life/lamp/asks'), mine = f.age('life/lamp/yours'), [x, y, z] = LAMP.stand;
  // The five that he sends, given back to somebody he has never seen.
  const five = LAMP.beats.map((b) => b + 3.4), far = over ? beats(f.age('life/lamp/still'), LAMP.reply) : yours ? beats(mine, five) : beats(asks, LAMP.reply);
  if (near(f, LAMP.at, 110)) {
    const open = !over && beats(yours ? mine : asks, LAMP.beats), looks = face(LAMP.stand, LAMP.far);
    f.put('life/lampPost', 'post', [x, y - 0.058, z], { size: 0.75, far: 90 });
    f.put('life/lampCase', open ? 'shutterLampOpen' : 'shutterLamp', [x, y + 0.963, z], { yaw: looks, far: 90 });
    if (open) f.put('life/lampFlame', 'flame', f.at(LAMP.stand, 0, 1.02, -0.13, looks), { size: 0.8, far: 200 });
    f.light('life/lampLight', [x, y + 1.3, z], open ? 900 : 25, open ? 9 : 2, 0xffc070, 200);
  }
  if (far) f.put('far/life/answer', 'torchFire', LAMP.far, { size: 6, far: 1600 });
}
