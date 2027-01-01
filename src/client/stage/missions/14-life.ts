import type { Vec3 } from '../../../shared/types.ts';
import { areas, targets } from '../../../../content/missions/14-office-hours/places.ts';
import {
  BOWS, bucket, BUCKETS, CARTRIDGES, chair, CLOCK, DESK, FAR_END, FILES, FLAGMAN, FOLDER, FORMS, HATS, LANDS, MARK, PARTS, PROF, queue, SCREW, shooter, SPARE, STACK, SUMS, TABLE, WEDGE,
} from '../../../../content/missions/14-office-hours/life.ts';
import { clamp, face, type Frame, type Model } from '../score.ts';
import { way } from './14-way.ts';

// What the ten small situations of these offices are done with (content/missions/14-office-hours/life.ts). The men are soldiers of the
// simulation. Here is only what they hold, what lies about, and what is left when it is over. Everything follows from the signals and the
// clock, so whoever joins late sees the same.
type More = { pitch?: number; roll?: number; size?: number; far?: number };
/** From one place, turned with it: right, up, back. */
const from = (f: Frame, id: string, at: Vec3, yaw: number, far = 30) => (key: string, model: Model, [x, y, z]: Vec3, turn = 0, more: More = {}) =>
  f.put(`life/${id}/${key}`, model, f.at(at, x, y, z, yaw), { yaw: yaw + turn, far, ...more });
const near = (f: Frame, at: Vec3, r: number) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < r && Math.abs(p.position[1] - at[1]) < 14);
/** The same number for the same thing, between -1 and 1. */
const odd = (n: number) => Math.sin(n * 12.9898 + 4.1);
/** 0 to 1 within so many seconds of a signal. */
const since = (f: Frame, cue: string, seconds: number, wait = 0) => (f.has(cue) ? clamp((f.age(cue) - wait) / seconds) : 0);

export function life(f: Frame) {
  if (near(f, PARTS, 34)) printer(f);
  if (near(f, DESK, 60) && f.is('site', 'forge')) { wait(f); hats(f); }
  if (near(f, FOLDER, 40)) planes(f);
  if (near(f, PROF, 26)) hours(f);
  if (near(f, bucket(3), 60)) fish(f);
  if (near(f, MARK, 55)) aim(f);
  if (f.is('gun', 'store', 'learned')) {
    if (near(f, WEDGE, 60)) wedge(f);
    if (near(f, SPARE, 90)) flag(f);
    if (near(f, TABLE, 60)) stamp(f);
  }
  way(f);
}

// ---- 1. A printer in order of size, and three more to come
function printer(f: Frame) {
  const put = from(f, 'printer', PARTS, 0), gone = since(f, 'life/printer/over', 0.5), out = gone * (2 - gone), found = f.has('life/printer');
  // Six rows. What is big lies at the back, and in front there are only screws. When somebody runs through it, it flies.
  const fly = (n: number, [x, y, z]: Vec3): Vec3 => [x + odd(n) * 1.1 * out, y + Math.abs(odd(n + 7)) * 0.5 * Math.sin(Math.PI * gone), z + odd(n + 3) * 0.9 * out];
  const turn = (n: number) => out * odd(n + 5) * 3;
  put('sheet', 'partCloth', [0, 0, 0]);
  // Ten big ones, four motors and three fans, nine pulleys, sixty-three small ones, sixteen screws: a hundred and five.
  ([['partFrame', -1.4], ['partPosts', -0.92], ['partBed', -0.52], ['partSpool', -0.13], ['partHead', 0.13], ['partPower', 0.42], ['partBoard', 0.7]] as [Model, number][]).forEach(([m, x], i) => put('big' + i, m, fly(i, [x, 0.012, -0.46]), turn(i)));
  for (let i = 0; i < 7; i++) put('spool' + i, i < 4 ? 'partMotor' : 'partFan', fly(10 + i, [-1.55 + i * 0.17, 0.012, 0.02]), 0.1 * odd(i) + turn(10 + i));
  for (let i = 0; i < 9; i++) put('pin' + i, 'partPulley', fly(20 + i, [-0.3 + i * 0.16, 0.012, 0.03]), 0.2 + turn(20 + i), { size: 1 - i * 0.07 });
  (['partBearings', 'partNuts', 'partSprings'] as Model[]).forEach((m, i) => put('row' + i, m, fly(30 + i, [-1.08 + i * 1.07, 0.012, 0.38]), turn(30 + i)));
  // The last row is the screws, and at the end of it is a gap, with a cup beside it so that nobody sweeps it up.
  for (let i = 0; i < 16; i++) if (i < 15 || found) put('screw' + i, 'partScrew', fly(40 + i, [-1.45 + i * 0.185, 0.012, 0.72]), 1.3 + turn(40 + i), { size: 1.3 - i * 0.02 });
  put('cup', 'cup', fly(60, [1.62, 0.015, 0.72]), turn(60));
  put('list', 'ledger', [-1.9, 0.03, 0.6], 0.3, { size: 0.55 });
  if (!found) f.put('life/printer/screw', 'partScrew', f.at(SCREW, 0, 0.002), { yaw: 0.9, far: 14 });
  // His box. It is shut as long as there is something missing.
  put('box', 'tools', [-1.9, 0, 2.05], 0.2, { size: 0.9 });
  const heap = from(f, 'printer', STACK, 0.12);
  heap('next0', 'printer', [0, 0, 0]); heap('next1', 'printer', [0.62, 0, 0.1], -0.2); heap('next2', 'printer', [0.05, 0.575, 0.02], 0.16);
  f.light('life/printer/glow', f.at(PARTS, -0.2, 1.5, 1.7), 420, 5, 0xffe0b0, 40);
  put('lamp', 'lamp', [-0.2, 0.02, 1.95], Math.PI);
}

// ---- 2. A night's work in chalk
/** The way round which the barrel has to go: from where it stands to the powder wagons, seen from the middle. */
const bearing = ([x, , z]: Vec3) => Math.atan2(-(x - areas.gun.center[0]), -(z - areas.gun.center[2]));
function wedge(f: Frame) {
  const [gx, , gz] = areas.gun.center, end = bearing(targets[0].at), start = bearing(WEDGE), out = f.has('life/wedge'), split = f.has('life/peg'), over = f.has('life/wedge/over');
  // An arc from the wedge to where it has to stop. Every stroke is a tenth of a second of the hoist, more or less.
  let way = end - start; while (way > Math.PI) way -= 2 * Math.PI; while (way < -Math.PI) way += 2 * Math.PI;
  const R = 5.15, on = (part: number, r = R): Vec3 => { const a = start + way * part; return [gx - Math.sin(a) * r, 15.62, gz - Math.cos(a) * r]; };
  for (let i = 0; i <= 18; i++) f.put('life/wedge/chalk' + i, 'stripe', on(i / 18), { yaw: start + way * (i / 18) + Math.PI / 2, size: i % 6 ? 0.16 : 0.34, far: 34 });
  // Here. And a string from here to the peg in the grass.
  f.put('life/wedge/peg', 'toyPeg', on(1, R + 0.5), { size: 2.4, far: 34 });
  f.put('life/wedge/mark', 'candle', on(1, R + 0.9), { size: 1.4, far: 34 });
  f.light('life/wedge/markFire', f.at(on(1, R + 0.9), 0, 0.2), 36, 3.5, 0xffb25e, 60);
  const yaw = bearing(WEDGE);
  if (split) for (const s of [-1, 1]) f.put('life/wedge/half' + s, 'wedge', f.at(WEDGE, s * (0.3 + 0.5 * since(f, 'life/peg', 0.3)), -0.06, 0.2, yaw), { yaw: yaw + s * 0.9, size: 0.55, far: 40 });
  else {
    const free = Math.max(since(f, 'life/wedge', 0.6), over ? 1 : 0);
    f.put('life/wedge/oak', 'wedge', f.at(WEDGE, 0.7 * free, 0.02 + 0.3 * Math.sin(Math.PI * free) - 0.05 * free, 0.9 * free, yaw), { yaw: yaw + 1.2 * free, roll: 0.5 * free, far: 40 });
  }
  const put = from(f, 'wedge', SUMS, 0.5);
  put('table', 'crate', [0, 0, 0], 0, { size: 0.8 });
  put('book', 'ledger', [-0.05, 0.42, 0], 0.1, { size: 0.8 });
  put('pen', 'quill', [0.18, 0.44, 0.05], 0.7, { size: 0.6 });
  put('cup', 'cup', [0.24, 0.41, -0.17], 0.3);
  // Eleven sheets that were wrong. One of them goes with the wind, every time.
  for (let i = 0; i < 11; i++) put('wrong' + i, 'leaf', [0.95 * odd(i + 2), 0.012 + 0.002 * i, 0.75 + 0.7 * odd(i * 3)], odd(i) * 3);
  put('seat', 'bag', [0.1, 0, 0.72], 0.2);
  // Which one has been here? Only the prints say it: there and back, there and back.
  if (!out && !split) for (let i = 0; i < 10; i++) f.put('life/wedge/step' + i, 'print', f.at(on(0.04 + i * 0.09, R + 1.1), 0, 0.012), { yaw: start + way * (i * 0.09) + (way > 0 ? Math.PI / 2 : -Math.PI / 2), far: 18 });
}

// ---- 3. Flag up, flag down
function flag(f: Frame) {
  const over = f.has('life/flag/over'), up = f.recent('life/flag/up', 7) && !over, went = f.age('life/flag/up');
  // As long as it is down it leans on his shoulder. Up is up.
  const rise = up ? Math.min(1, went * 2.5, (7 - went) * 2.5) : 0;
  f.put('life/flag/his', 'flag', over ? f.at(FLAGMAN, 0.8, 0.05, 0.5) : f.at(FLAGMAN, 0.34, 0.02, 0.1), { yaw: 0.6, roll: over ? 1.5 : -1.05 + 1.05 * rise, far: 170 });
  // The other one is in a crate, rolled up as the instructions say. Whoever takes it stands it upright, and there it stays until a shot.
  const mine = f.has('life/flag') && !f.has('life/flag/down'), fell = since(f, 'life/flag/down', 0.7);
  f.put('life/flag/crate', 'crate', f.at(SPARE, 0, 0), { yaw: 0.3, far: 60 });
  f.put('life/flag/spare', 'flag', f.at(SPARE, 0.1, mine ? 0.5 : 0.42, 0), { yaw: 0.2, roll: mine ? 0.04 * Math.sin(f.t * 2.1) : f.has('life/flag') ? 0.04 + 1.36 * fell : 0.95, size: mine ? 1.15 : 1, far: 170 });
  f.put('life/flag/rule', 'paper', f.at(SPARE, -0.75, 0.75, 0.1), { yaw: 0.5, size: 1.3, far: 40 });
  f.put('life/flag/ruleFoot', 'post', f.at(SPARE, -0.75, 0, 0.14), { yaw: 0.5, size: 0.5, far: 40 });
  if (mine) f.light('life/flag/lamp', f.at(SPARE, 0.4, 2.9, 0.3), 900, 8, 0xff5a40, 170);
}

// ---- 4. The stamp is right and the date is wrong
function stamp(f: Frame) {
  const over = f.has('life/stamp/over'), put = from(f, 'stamp', TABLE, -0.75, 45), blown = since(f, 'life/stamp/over', 1.6), used = f.has('life/stamp');
  put('table', 'table', [0, 0, 0], 0);
  put('ink', 'stampPad', [0.42, 0.798, -0.1]); put('book', 'ledger', [-0.36, 0.83, 0.02], 0.2, { size: 0.75 });
  // It goes up, it comes down, and it is the wrong date.
  const down = f.recent('life/stamp/down', 1.2) && !over ? Math.sin(Math.PI * clamp(f.age('life/stamp/down') / 0.5)) * 0.3 : 0;
  put('stamp', 'officeStamp', [0.08, 0.798 + down, 0.05]);
  put('lampFoot', 'lamp', [-0.53, 0.8, -0.2], 0.6);
  f.light('life/stamp/lamp', f.at(TABLE, 0, 1.7, 0), 520, 6, 0xffe2b8, 70);
  // Permits. Done on the left, refused on the right, and the right-hand heap is the higher one.
  for (let i = 0; i < 14; i++) {
    const left = i < 3, at: Vec3 = [left ? -0.12 : 0.36, 0.806 + 0.012 * (left ? i : i - 3), left ? 0.22 : 0.16], fly = blown * (2 - blown);
    if (used && i > 9) continue;
    put('permit' + i, 'leaf', over ? [at[0] + odd(i) * 3.2 * fly, Math.max(0.02, at[1] * (1 - blown * blown) + 1.5 * Math.sin(Math.PI * blown)), at[2] + odd(i + 4) * 2.8 * fly] : at, odd(i) * (over ? 3 : 0.2), { roll: over && blown < 1 ? odd(i + 1) * 1.4 : 0 });
  }
  // A line to stand behind, and where the queue ends today.
  f.put('life/stamp/line', 'stripe', f.at(queue(0), 0.35, 0.02, -0.4), { yaw: 0.75, size: 0.9, far: 40 });
  f.put('life/stamp/board', 'paper', f.at(queue(3), 0.75, 0.88, 0.6), { yaw: 2.2, size: 1.4, far: 40 });
  f.put('life/stamp/boardFoot', 'post', f.at(queue(3), 0.75, -0.05, 0.6), { yaw: 2.2, size: 0.55, far: 40 });
  // "Work on this gun has ended." It hangs where everybody can read it.
  if (used && !over) f.put('life/stamp/notice', 'lastPage', f.at(TABLE, 0.2, 1.05, -0.4), { yaw: -0.75, pitch: Math.PI / 2, size: 1.1, far: 40 });
}

// ---- 5. Number, please
const PEOPLE = ['resident', 'elder', 'student'];
/** Out along the street, one after another. */
const HOMEWARD: Vec3[] = [[-761.2, -3.3, 301.6], [-765, -3.3, 305.4], [-764.4, -3.3, 310.4], [-760.1, -3.5, 318], [-758, -3.6, 332]];
function along(way: readonly Vec3[], metres: number): { at: Vec3; yaw: number; end: boolean } {
  let left = metres;
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]], d = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (left < d) { const s = left / d; return { at: [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s], yaw: face(a, b), end: false }; }
    left -= d;
  }
  return { at: way[way.length - 1], yaw: 0, end: true };
}
function wait(f: Frame) {
  const put = from(f, 'wait', DESK, 0, 50), over = f.has('life/wait/over'), done = f.has('life/wait');
  put('desk', 'table', [0, 0, 0]);
  put('bell', 'bell', [0.45, 0.8, 0.1], 0, { size: 0.35 }); put('book', 'ledger', [-0.3, 0.83, 0], 0.1, { size: 0.8 });
  put('stamp', 'officeStamp', [0.1, 0.798, 0.12]); put('lamp', 'lamp', [-0.52, 0.8, -0.2], 0.4);
  f.light('life/wait/glow', f.at(DESK, -0.4, 1.5, 0), 380, 6, 0xffe2b8, 60);
  // The numbers he has not called yet. The pile has never been smaller.
  for (let i = 0; i < 9; i++) put('slip' + i, 'leaf', over ? [odd(i) * 1.9, 0.02, 0.8 + odd(i + 3) * 1.2] : [0.3, 0.806 + i * 0.008, -0.18], odd(i) * (over ? 3 : 0.25), { size: 0.7 });
  for (let k = 0; k < 5; k++) f.put('life/wait/chair' + k, 'chair', f.at(chair(k)), { yaw: 0.06 * odd(k) + (over ? odd(k) : 0), roll: over && k % 2 ? Math.PI / 2 : 0, far: 50 });
  // The number on the last chair is for whoever comes next.
  f.put('life/wait/yours', 'leaf', f.at(chair(4), 0, 0.5, -0.02), { yaw: 0.4, size: 0.7, far: 30 });
  const call = f.age('life/wait/call'), up = over ? f.age('life/wait/over') : done ? f.age('life/wait') : -1;
  for (const [k, role] of PEOPLE.entries()) {
    const key = 'life/wait/' + role, seat = chair(k);
    if (up >= 0) {
      // Under the chairs first, if there was a shot. Then home, and nobody runs out of that street a second time.
      const lies = over ? 1.4 + k * 0.4 : 0.9 + k * 0.7, go = along([seat, ...HOMEWARD], (up - lies) * (over ? 5 : 4.2));
      if (up < lies) f.actor(key, role, seat, over ? 'cower' : 'stand', 0, { ground: true });
      else if (!go.end) f.actor(key, role, go.at, over ? 'flee' : 'run', go.yaw, { ground: true });
      continue;
    }
    // One of them thinks it was his. He goes and shows it. It was not.
    const mine = f.recent('life/wait/call/' + k, 17) && call < 17, desk = f.at(DESK, -0.5 + 0.3 * k, 0, 1.15), a = f.age('life/wait/call/' + k), there = f.at(chair(k), 0, 0, -0.7);
    if (!mine || a < 1 || a > 14) f.actor(key, role, seat, k === 1 ? 'read' : 'sit', 0, { ground: true });
    else if (a < 3.4) f.route(key, role, there, desk, (a - 1) / 2.4);
    else if (a < 9.5) f.actor(key, role, desk, a < 6 ? 'talk' : 'glance', 0, { ground: true });
    else if (a < 12.4) f.route(key, role, desk, there, (a - 9.5) / 2.9);
    else f.actor(key, role, there, 'stand', 0, { ground: true });
  }
}

// ---- 6. Days without an accident
function hats(f: Frame) {
  const down = f.has('life/hats/over'), put = from(f, 'hats', HATS, 0, 40), falls = since(f, 'life/hats/over', 0.5);
  for (const s of [-1, 1]) put('post' + s, 'hatPost', [s * 0.6, 0, 0]);
  put('board', 'dayBoard', [0, 1.6, -0.12]);
  // Six strokes, and somebody's sleeve across them.
  for (let i = 0; i < 6; i++) put('day' + i, 'stripe', [-0.3 + i * 0.12, 1.6, -0.108], 0, { roll: Math.PI / 2 + 0.1 * odd(i), size: 0.12 });
  put('shelf', 'plank', [0, 1.02 - 0.96 * falls, 0], Math.PI / 2, { size: 0.86, roll: 0.3 * falls * (1 - falls) });
  // Seven hats. An eighth nail without one, and one is gone when you have taken it.
  for (let i = 0; i < 7; i++) if (!(i === 3 && f.has('life/hats'))) put('hat' + i, 'hardHat', [-0.84 + i * 0.28 + odd(i) * 0.7 * falls, 1.025 * (1 - falls) + 0.02, 0.5 * Math.abs(odd(i + 2)) * falls], Math.PI + odd(i) * (0.3 + 0.7 * falls), { roll: down ? odd(i + 5) * falls : 0 });
  // What it was wiped for lies under a sheet beside it, with the hat on top and a candle at the head.
  put('under', 'underSheet', [2.1, -0.055, 0.2], 0, { roll: -0.03 });
  put('hisHat', 'hardHatWhite', [2.4, 0.18, 0.2], 1.4);
  put('candle', 'candle', [3.15, -0.09, 0.3], 0, { size: 1.3 });
  f.light('life/hats/flame', f.at(HATS, 3.15, 0.28, 0.3), 60, 4, 0xffb25e, 60);
}

// ---- 7. Three floors down
function plane(f: Frame, key: string, at: Vec3, yaw: number, pitch: number, size = 1) {
  // In the air it leans into its circle. On the floor it has fallen on one wing.
  f.put(`life/planes/${key}-1`, 'formPlane', at, { yaw, pitch, roll: pitch ? 0.3 : -0.35, size, far: 60 });
}
/** Round and round, and always a little lower. */
function glide(start: Vec3, end: Vec3, s: number, turns: number, wide: number): { at: Vec3; yaw: number } {
  const at = (q: number): Vec3 => { const a = q * turns * 2 * Math.PI, r = wide * Math.sin(Math.PI * q); return [start[0] + (end[0] - start[0]) * q + r * Math.sin(a), start[1] + (end[1] - start[1]) * (q * 0.85 + 0.15 * q * q) + 0.25 * Math.sin(a * 2) * (1 - q), start[2] + (end[2] - start[2]) * q + r * (1 - Math.cos(a)) * 0.6]; };
  const a = at(s), b = at(Math.min(1, s + 0.01));
  return { at: a, yaw: s < 0.99 ? face(a, b) : 0.7 };
}
function planes(f: Frame) {
  const over = f.has('life/planes/over'), hand: Vec3 = [FOLDER[0] - 0.6, FOLDER[1] + 1.5, FOLDER[2]], lies: Vec3 = [LANDS[0], LANDS[1] + 0.06, LANDS[2]], age = f.age('life/planes/fly');
  // The forms. The heap goes down a sheet at a time, and up again by a parcel every morning.
  f.put('life/planes/forms', 'parcel', f.at(FORMS), { yaw: 0.4, far: 30 });
  for (let i = 0; i < 5; i++) f.put('life/planes/form' + i, 'leaf', f.at(FORMS, 0.05, 0.19 + i * 0.006, 0.02), { yaw: odd(i) * 0.3, far: 30 });
  // His. The clerk has picked it up nine seconds after it has landed.
  if (age >= 0 && age < 14 && !over) { const g = glide(hand, lies, clamp(age / 9), 2.25, 2.6); plane(f, 'his', g.at, g.yaw, age < 9 ? -0.12 : 0); }
  // Yours goes the whole length of the lobby.
  if (f.has('life/planes')) { const a = f.age('life/planes'), g = glide(hand, [FAR_END[0], FAR_END[1] + 0.05, FAR_END[2]], clamp(a / 8), 1.25, 3.4); plane(f, 'mine', g.at, g.yaw, a < 8 ? -0.12 : 0, 1.3); }
  // Those of this morning lie where nobody files.
  for (const [i, at] of ([[-625.6, 217.2], [-631.2, 213.1], [-624.4, 211.8]] as const).entries()) plane(f, 'old' + i, [at[0], FILES[1] + 0.05, at[1]], odd(i) * 3, 0);
  const put = from(f, 'planes', FILES, 0);
  put('table', 'table', [0, 0, 0]); put('lamp', 'lamp', [-0.5, 0.8, 0]); put('ink', 'cup', [0.45, 0.8, 0.1]);
  // Each of them is a document, and has been given a number.
  for (let i = 0; i < 12; i++) put('filed' + i, 'leaf', [0.12, 0.806 + i * 0.009, -0.08], odd(i) * 0.12);
  // A shot, and everything he has not folded yet comes down at once.
  const snow = over ? f.age('life/planes/over') : -1;
  if (snow >= 0) for (let i = 0; i < 22; i++) {
    const q = clamp(snow / (5 + 2.5 * Math.abs(odd(i)))), drift = Math.sin(q * 9 + i) * 0.8 * (1 - q);
    f.put('life/planes/snow' + i, 'leaf', [hand[0] - 1 - 5.5 * Math.abs(odd(i + 9)) * Math.min(1, q * 2) + drift, hand[1] + (FILES[1] + 0.02 - hand[1]) * q, hand[2] + 4 * odd(i + 4) * Math.min(1, q * 2)], { yaw: i + q * 5, roll: q < 1 ? odd(i) * 0.8 : 0, far: 60 });
  }
}

// ---- 8. Office hours
function hours(f: Frame) {
  const over = f.has('life/hours/over'), five = f.age('life/hours'), guests: Vec3 = [-650.6, 0.03, 212];
  const yaw = face(PROF, guests), t = f.t % 40;
  f.put('life/hours/chair', 'chair', f.at(PROF), { yaw, far: 26 });
  f.actor('life/hours/professor', 'elder', PROF, over ? 'cower' : five > 3 ? 'write' : five >= 0 ? 'wave' : t < 9 ? 'sit' : t < 19 ? 'talk' : t < 27 ? 'write' : 'read', yaw, { ground: true });
  const put = from(f, 'hours', PROF, yaw, 26);
  put('desk', 'crate', [0, 0, -0.85], 0); put('book', 'ledger', [-0.2, 0.5, -0.85], 0.2, { size: 0.8 }); put('cup', 'cup', [0.32, 0.485, -0.8]); put('lamp', 'lamp', [-0.35, 0.48, -0.95]);
  f.light('life/hours/glow', f.at(PROF, 0, 1.6, -0.6, yaw), 420, 5, 0xffe2b8, 40);
  // What they have come about: which way round does it go in?
  put('part', 'partMotor', [0.05, 0.482, -1], 0.5);
  // The clock. It has said twenty to four since the power went, and it is always office hours.
  const hour = five >= 0 ? 5 : 3.67, minute = five >= 0 ? 0 : 40;
  // On the wall behind the place where one reaches for it, a metre further on. The wall runs aslant.
  const wall = 2.297, at: Vec3 = [CLOCK[0] + 1.065, CLOCK[1] + 1.85, CLOCK[2] - 0.1];
  f.put('life/hours/clock', 'wallClock', at, { yaw: wall, far: 26 });
  f.put('life/hours/hour', 'clockHour', at, { yaw: wall, roll: (hour / 12) * 2 * Math.PI, far: 26 });
  f.put('life/hours/minute', 'clockMinute', at, { yaw: wall, roll: (minute / 60) * 2 * Math.PI, far: 26 });
  // A line on the floor at the door, and a sheet above it: what has to stay outside.
  f.put('life/hours/sign', 'noBowSign', f.at(BOWS, -0.062, 1.15, 0.35), { yaw: Math.PI / 2, far: 26 });
  f.put('life/hours/signFoot', 'post', f.at(BOWS, 0, 0, 0.35), { yaw: Math.PI / 2, far: 26 });
  f.put('life/hours/line', 'stripe', f.at(BOWS, -0.5, 0.005, 0), { yaw: Math.PI / 2, size: 0.6, far: 26 });
}

// ---- 9. One bucket after another
function fish(f: Frame) {
  const over = f.has('life/fish/over'), helped = f.has('life/fish'), gone = f.has('store/gone');
  for (let k = 0; k < BUCKETS; k++) {
    // Three stood there before anybody came. The one he has carried himself stands at once. When the men from inside have helped, all of them do.
    const down = f.has('life/fish/down/' + k) || k < 3 || (helped && (k === 4 || f.age('life/fish') > 14 + k));
    if (!down) continue;
    const at = bucket(k), tips = over && k === 6;
    f.put('life/fish/bucket' + k, tips ? 'fishBucketEmpty' : 'fishBucket', f.at(at, 0, tips ? 0.16 : 0), { yaw: odd(k), roll: tips ? 1.5 : 0, far: 60 });
    // Round and round, one in each, and two in the third. Nobody has died of this war yet in this row.
    for (let n = 0; n < (k === 2 ? 2 : 1); n++) { const a = f.t * (1.1 + 0.2 * odd(k)) + n * Math.PI + k, wet = !tips; f.put(`life/fish/fish${k}${n}`, 'smallCarp', wet ? f.at(at, 0.06 * Math.sin(a), 0.238, 0.06 * Math.cos(a)) : f.at(at, -0.55, 0.012, 0.1), { yaw: wet ? a - Math.PI / 2 : 0.4, roll: wet ? 0 : 1.45 + 0.12 * Math.sin(f.t * 9) * Math.max(0, Math.sin(f.t * 1.3)), far: 20 }); }
  }
  f.put('life/fish/tray', 'tray', f.at(bucket(0), 1.1, 0, 0.1), { yaw: 0.4, far: 30 });
  // Their names, on a sheet of paper. Every one of them has been ticked, once they are out.
  f.put('life/fish/names', 'lastPage', f.at(bucket(0), 1.1, 0.05, 0.1), { yaw: 0.5, size: 0.8, far: 20 });
  f.lamp('life/fish/lamp', f.at(bucket(3), 0, 0, 0.8), !gone || f.age('store/gone') > 5, 60);
}

// ---- 10. Eyes shut
function aim(f: Frame) {
  const over = f.has('life/aim/over'), away = face(shooter(1), MARK), shot = f.age('life/aim/shot');
  f.put('life/aim/mark', 'crate', f.at(MARK), { yaw: away, size: 1.4, far: 60 });
  f.put('life/aim/paper', 'targetSheet', f.at(MARK, 0, 1.0, 0), { yaw: away + Math.PI, far: 60 });
  // All that has been hit so far is what stands beside it, and what stands behind it, and a boot.
  for (const [i, m] of (['junkBottle', 'bucket', 'boot'] as Model[]).entries()) f.put('life/aim/hit' + i, m, f.at(MARK, 0.5 + 0.7 * i, 0.12, -1.5 + 0.8 * odd(i)), { yaw: i, roll: 1.4, size: m === 'bucket' ? 0.9 : 1.2, far: 40 });
  // The key says what is in it, and only in one act: so it has the look of the plain chest, whatever becomes of the three.
  f.put('life/aim/box', 'ammo', f.at(CARTRIDGES), { yaw: 0.3, far: 40 });
  // One rifle for three. Afterwards it lies in the grass.
  f.put('life/aim/rifle', 'rifle', f.at(shooter(1), -0.5, over ? 0.05 : 0.02, -0.9), { yaw: 0.6, far: 40 });
  if (shot >= 0 && shot < 2.4 && !over && !f.has('life/aim')) {
    const at = f.at(shooter(1), -1.1, 1.5, 0);
    if (shot < 0.12) f.light('life/aim/flash', at, 26000, 9, 0xffd08a, 120);
    for (let i = 0; i < 3; i++) f.put('life/aim/smoke' + i, 'steam', f.at(at, -0.5 * i * shot, 0.35 * shot, 0.2 * odd(i)), { size: 0.5 + shot * 0.5, far: 60 });
  }
}
