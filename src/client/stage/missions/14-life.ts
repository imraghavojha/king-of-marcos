import type { Vec3 } from '../../../shared/types.ts';
import { areas, targets } from '../../../../content/missions/14-office-hours/places.ts';
import { FLAGMAN, PARTS, queue, SCREW, SPARE, STACK, SUMS, TABLE, WEDGE } from '../../../../content/missions/14-office-hours/life.ts';
import { clamp, type Frame, type Model } from '../score.ts';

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
  if (f.is('gun', 'store', 'learned')) {
    if (near(f, WEDGE, 60)) wedge(f);
    if (near(f, SPARE, 90)) flag(f);
    if (near(f, TABLE, 60)) stamp(f);
  }
}

// ---- 1. A printer in order of size, and three more to come
function printer(f: Frame) {
  const put = from(f, 'printer', PARTS, 0), gone = since(f, 'life/printer/over', 0.5), out = gone * (2 - gone), found = f.has('life/printer');
  // Six rows. What is big lies at the back, and in front there are only screws. When somebody runs through it, it flies.
  const fly = (n: number, [x, y, z]: Vec3): Vec3 => [x + odd(n) * 1.1 * out, y + Math.abs(odd(n + 7)) * 0.5 * Math.sin(Math.PI * gone), z + odd(n + 3) * 0.9 * out];
  const turn = (n: number) => out * odd(n + 5) * 3;
  put('sheet', 'sheet', [0, 0.012, 0.05], 0, { pitch: -Math.PI / 2, size: 1.75 });
  (['rail', 'rail', 'wheel', 'crate', 'crate'] as Model[]).forEach((m, i) => put('big' + i, m, fly(i, [-1.35 + i * 0.62, 0.05, -0.75]), turn(i), { size: m === 'wheel' ? 0.26 : m === 'rail' ? 0.2 : 0.34 - i * 0.03 }));
  for (let i = 0; i < 6; i++) put('spool' + i, 'spool', fly(10 + i, [-1.35 + i * 0.5, 0.21 * (0.5 - i * 0.05), -0.3]), turn(10 + i), { size: 0.5 - i * 0.05 });
  for (let i = 0; i < 9; i++) put('pin' + i, 'pin', fly(20 + i, [-1.4 + i * 0.35, 0.035, 0.1]), 0.2 + turn(20 + i), { size: 0.4 - i * 0.02, roll: Math.PI / 2 });
  for (let i = 0; i < 3; i++) put('row' + i, 'pinRow', fly(30 + i, [-1.05 + i * 1.02, 0.018, 0.42]), turn(30 + i), { size: 1.35 - i * 0.1 });
  // The last row is the screws, and at the end of it is a gap, with a cup beside it so that nobody sweeps it up.
  for (let i = 0; i < 16; i++) if (i < 15 || found) put('screw' + i, 'pin', fly(40 + i, [-1.45 + i * 0.185, 0.02, 0.72]), 1.3 + turn(40 + i), { size: 0.15 - i * 0.004, roll: Math.PI / 2 });
  put('cup', 'cup', fly(60, [1.62, 0.015, 0.72]), turn(60));
  put('list', 'ledger', [-1.9, 0.03, 0.6], 0.3, { size: 0.55 });
  if (!found) f.put('life/printer/screw', 'pin', f.at(SCREW, 0, 0.03), { yaw: 0.9, size: 0.2, roll: Math.PI / 2, far: 14 });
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
  put('ink', 'cup', [0.42, 0.8, -0.1]); put('book', 'ledger', [-0.36, 0.83, 0.02], 0.2, { size: 0.75 });
  // It goes up, it comes down, and it is the wrong date.
  const down = f.recent('life/stamp/down', 1.2) && !over ? Math.sin(Math.PI * clamp(f.age('life/stamp/down') / 0.5)) * 0.3 : 0;
  put('stamp', 'plunger', [0.08, 0.9 + down, 0.05], 0, { size: 0.32 });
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
  f.put('life/stamp/board', 'paper', f.at(queue(3), 0.75, 0.9 - 0.02, 0.6), { yaw: -0.9, size: 1.4, far: 40 });
  f.put('life/stamp/boardFoot', 'post', f.at(queue(3), 0.75, -0.05, 0.63), { yaw: -0.9, size: 0.55, far: 40 });
  // "Work on this gun has ended." It hangs where everybody can read it.
  if (used && !over) f.put('life/stamp/notice', 'lastPage', f.at(TABLE, 0.2, 1.05, -0.4), { yaw: -0.75, pitch: Math.PI / 2, size: 1.1, far: 40 });
}
