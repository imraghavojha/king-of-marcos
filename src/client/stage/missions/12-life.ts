import { LIES } from '../quills.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { BOOKS, CARRY, CHESS, CHESTS, EXAM, GAP, MIC, OUTSIDE, PHONES, SHOES, SLEEPER, SLOT, SPEAKER, TALLY, VOLUME, pushed, waits } from '../../../../content/missions/12-quiet-floor/life.ts';
import { along } from '../../../../content/missions/12-quiet-floor/ears.ts';
import { clamp, face, mix, type Frame, type Model } from '../score.ts';

// What the small situations of this library are done with (content/missions/12-quiet-floor/life.ts). The people in them are soldiers and
// persons of the simulation. Here is only what they have in their hands, and what stays behind. Nothing here is brighter than a candle.
type Put = (key: string, model: Model, at: Vec3, turn?: number, size?: number, more?: { pitch?: number; roll?: number; ground?: boolean; writes?: boolean }) => void;
const TURN = 0.139, WARM = 0xffa54a;
const off = ([x, y, z]: Vec3, east: number, up: number, south: number): Vec3 => [x + east * Math.cos(TURN) + south * Math.sin(TURN), y + up, z - east * Math.sin(TURN) + south * Math.cos(TURN)];
/** Seconds since the newest of these, and which one it was. */
const newest = (f: Frame, ...cues: string[]) => cues.reduce<[string, number]>((best, c) => (f.has(c) && f.age(c) < best[1] ? [c, f.age(c)] : best), ['', Infinity]);
const flicker = (t: number, k: number) => 0.86 + 0.09 * Math.sin(t * 9 + k * 4) + 0.05 * Math.sin(t * 23 + k);

export function life(f: Frame, dark: boolean) {
  const near = (y: number) => f.s.players.some((p) => Math.abs(p.position[1] - y) < 3.4);
  const put: Put = (key, model, at, turn = 0, size = 1, more) => f.put('life/' + key, model, at, { yaw: TURN + turn, size, far: 40, ...more });
  if (near(EXAM.at[1])) { exam(f, put, dark); chests(f, put); chess(f, put, dark); }
  if (near(SLEEPER[1])) sleeper(f, put);
  if (near(GAP[1]) || near(3.18)) volume(f, put);
  if (near(3.18)) { slot(f, put); shoes(f, put); }
  if (near(TALLY[1])) strokes(f, put);
  if (near(PHONES.at[1])) phones(f, put);
  voice(f, put);
  people(f);
}

function exam(f: Frame, put: Put, dark: boolean) {
  const taken = f.has('life/exam/taken'), [last, t] = newest(f, 'life/exam/writes', 'life/exam/doubts', 'life/exam/looks-up', 'life/exam/corrects');
  put('examBook', 'ledger', off(EXAM.page, 0.28, 0, 0), Math.PI, 0.7);
  put('examQuill', 'quill', off(EXAM.page, last === 'life/exam/writes' ? 0.24 : -0.3, 0.02, 0.02), 0, 0.8, { roll: LIES, writes: last === 'life/exam/writes' });
  // Printed on a machine, eleven questions, and in the corner a coffee ring. When he has found it he holds it up to the flame.
  if (!taken) {
    const up = last === 'life/exam/corrects' ? clamp((t - 5) * 2) * clamp((9.4 - t) * 2) : 0;
    put('exam', 'leaf', mix(EXAM.page, off(EXAM.page, 0, 0.5, -0.35), up), Math.PI, 1.05, { pitch: 1.3 * up });
  }
  put('dictionary', 'ledger', EXAM.book, 0, 1);
  if (dark) return;
  put('examLamp', 'lamp', off(EXAM.page, -0.5, 0, 0.1));
  put('examWick', 'flame', off(EXAM.page, -0.5, 0.18, 0.1));
  f.light('life/examFire', off(EXAM.page, -0.5, 0.42, 0.1), 30 * flicker(f.t, 3), 5.5, WARM);
}

/** The long side of a chest goes along the way that it is carried. */
const heading = (at: Vec3) => {
  let best = Infinity, yaw = 0;
  for (let k = 1; k < CARRY.length; k++) {
    const a = CARRY[k - 1], dx = CARRY[k][0] - a[0], dz = CARRY[k][2] - a[2], n = Math.hypot(dx, dz), t = Math.max(0, Math.min(n, ((at[0] - a[0]) * dx + (at[2] - a[2]) * dz) / n)), d = Math.hypot(at[0] - a[0] - (dx * t) / n, at[2] - a[2] - (dz * t) / n);
    if (d < best) { best = d; yaw = Math.atan2(-dz, dx); }
  }
  return yaw - TURN;
};
function chests(f: Frame, put: Put) {
  let done = 0;
  while (done < CHESTS && f.has(`life/chest/stacked/${done + 1}`)) done++;
  const cut = f.has('life/chest/cut'), crash = f.has('life/chest/crash') ? f.age('life/chest/crash') : Infinity, open = crash < 30 && !f.has('life/chest/gathered');
  for (let k = 0; k < CHESTS; k++) {
    const hand = k === done, at = k < done ? pushed(k) : hand ? f.at('strap', 0, -0.3) : along(CARRY, waits(k)).at, turn = heading(at);
    if (!Number.isFinite(at[0])) continue;
    put('chest' + k, hand && open ? 'bookChestOpen' : 'bookChest', at, turn, 1, hand && open ? { roll: 0.5 * clamp(crash * 4) } : undefined);
    // The strap across the lid. Cut, it lies on it as before. One has to look.
    if (!hand || !cut) put('chestStrap' + k, 'chestStrap', at, turn);
    else if (!open) put('chestStrapCut', 'chestStrapCut', at, turn);
  }
  if (!open) return;
  // Forty psalters. They come to rest one after another, and are picked up again in the same order.
  const from = f.at('strap', 0, 0.1);
  for (let i = 0; i < 18; i++) {
    const t = clamp(crash * 2 - i * 0.05), up = crash > 3 + i * 1.45, a = i * 2.4, r = 0.5 + 0.09 * i;
    if (t > 0 && !up) put('psalter' + i, i % 3 ? 'cover' : 'ledger', mix(from, [from[0] + Math.sin(a) * r, from[1] - 0.38, from[2] + Math.cos(a) * r], t), a, 0.5 + 0.06 * (i % 3), { roll: (1 - t) * 3 });
  }
}

function sleeper(f: Frame, put: Put) {
  const [last, t] = newest(f, 'life/sleeper/covered', 'life/sleeper/father', 'life/sleeper/slips', 'life/sleeper/wakes'), on = (last === 'life/sleeper/covered' || last === 'life/sleeper/father') && t < 90;
  put('sleeperPillow', 'ledger', off(SLEEPER, 0.42, 0.02, 0.1), 0.3, 0.9);
  put('sleeperBoots1', 'turnShoe', off(SLEEPER, 0.3, 0, -0.75), 0.4);
  put('sleeperBoots2', 'turnShoe', off(SLEEPER, 0.46, 0, -0.78), 0.2);
  if (on) put('sleeperBlanket', 'lapBlanket', SLEEPER, Math.PI / 2);
  else put('sleeperBlanket', 'blanketHeap', off(SLEEPER, -0.6, 0, 0.35), 1.1, 0.85);
}

function volume(f: Frame, put: Put) {
  // On two: what has come back and is to go up again. On three: the row in which one is missing.
  const cart = off(VOLUME, 0, -0.92, 0);
  put('cart', 'trolley', cart, 0, 1);
  // Five from before. Then one more for each that the novice has brought.
  let more = 0;
  while (more < BOOKS && f.has(`life/slot/laid/${more + 1}`)) more++;
  for (let i = 0; i < 5 + more; i++) put('returned' + i, 'cover', off(cart, -0.3 + 0.09 * (i % 7), 0.5 + 0.315 * Math.floor(i / 7) - (i > 13 ? 0.63 : 0), 0.02 * (i % 2)), Math.PI / 2, 0.6, { roll: Math.PI / 2 });
  if (f.active('volume')) put('volume', 'cover', VOLUME, 0.35, 1);
  const back = f.has('life/priest/back'), found = f.has('life/priest/finds');
  if (back && !found) put('volumeBack', 'cover', GAP, Math.PI / 2, 1, { roll: Math.PI / 2 });
}

// ---- Two
const PAIRS = 11;
function slot(f: Frame, put: Put) {
  // A flap of tin on both sides of the wall, and what somebody has laid down there because his hands were full.
  for (const s of [-1, 1]) {
    const swings = f.recent('life/slot/falls', 0.8) ? 0.7 * Math.sin(f.age('life/slot/falls') * 14) * (0.8 - f.age('life/slot/falls')) : 0;
    put('slot' + s, 'slotFrame', off(SLOT, 0, 0, 0.03 * s - 0.045), s > 0 ? Math.PI : 0);
    put('flap' + s, 'slotFlap', off(SLOT, 0, 0.062, 0.042 * s - 0.045), s > 0 ? Math.PI : 0, 1, { pitch: Math.max(0.03, Math.abs(swings)) });
  }
  let pushed = 0;
  while (pushed < 3 && f.has(`life/slot/pushed/${pushed + 1}`)) pushed++;
  for (let i = 0; i < 3 - pushed; i++) put('overdue' + i, 'cover', off(OUTSIDE, 0.75, 0.03 + 0.06 * i, -0.8), 0.2 * i, 0.7);
  // It lies on the stone until he has thanked for it.
  if (f.has('life/slot/falls') && f.age('life/slot/falls') < (f.has('life/slot/carries') && f.age('life/slot/carries') < f.age('life/slot/falls') ? 0 : 8)) {
    const t = clamp(f.age('life/slot/falls') / 0.45);
    put('gift', 'cover', mix(off(SLOT, 0, 0, -0.2), off(SLOT, 0, -0.89, -0.45), t * t), 0.5, 0.7, { roll: (1 - t) * 2 });
  }
}
function shoes(f: Frame, put: Put) {
  const pair = (key: string, k: number, size: number) => { for (const s of [-1, 1]) put(key + s, key.startsWith('own') ? 'runShoe' : 'turnShoe', off(SHOES, -0.3 * (k % 6) - 0.07 * s, 0, 0.42 * Math.floor(k / 6) + 0.015 * Math.sin(k * 5 + s)), Math.PI + 0.12 * Math.sin(k * 7), size); };
  // As straight as in a barrack room, and one pair is so small that it must be somebody's little brother.
  for (let k = 0; k < PAIRS; k++) pair('shoes' + k, k, k === 7 ? 0.68 : 0.9 + 0.03 * (k % 4));
  let own = PAIRS;
  for (const p of f.s.players) if (newest(f, `life/shoes/off/${p.id}`, `life/shoes/on/${p.id}`)[0].startsWith('life/shoes/off')) pair('own' + p.id, own++, 1);
}
function voice(f: Frame, put: Put) {
  const [last, t] = newest(f, 'life/voice/1', 'life/voice/2', 'life/voice/3', 'life/voice/4'), dead = f.has('life/voice/dead'), on = !dead && !!last && t < 11;
  // On the counter, and the counter ends a hand's breadth west of MIC.
  const mic = off(MIC, -0.26, 0, 0);
  put('mic', 'deskMic', mic, 1.2, 1, { roll: dead ? 1.3 : 0 });
  // The only lamp in the house that is red. It has been on for a week.
  if (!dead) put('micLed', 'led', f.at(mic, 0.035, 0.047, -0.04, TURN + 1.2), 1.2, on ? 0.5 : 0.25, { pitch: -Math.PI / 2 });
  // They hang on pipes under the ceiling. On two it is a metre higher than above.
  for (const [k, y] of [1.02, 5.42, 9.82].entries()) {
    const at = off(SPEAKER, 0, y, 0);
    put('speaker' + k, 'ceilingSpeaker', at, Math.PI);
    if (on) put('speakerLed' + k, 'led', off(at, 0.118, -0.118, 0.07), 0, 0.5);
  }
}

// ---- Four
/** A lamp in a window three hundred feet away. It asks, it waits, it answers. */
const BOARD = 0.052;
function chess(f: Frame, put: Put, dark: boolean) {
  const [last, t] = newest(f, 'life/chess/sends', 'life/chess/answers', 'life/chess/moves', 'life/chess/wax', 'life/chess/stares', 'life/chess/mate'), moved = f.has('life/chess/moved');
  const at = (x: number, y: number, up = 0): Vec3 => off(CHESS.board, 0.055 * (x - 3.5), up, 0.055 * (y - 3.5));
  put('chessStand', 'crate', off(CHESS.board, 0, -0.76, 0), Math.PI / 2, 0.9);
  put('chessStand2', 'crate', off(CHESS.board, 0, -0.34, 0), Math.PI / 2, 0.8);
  // White to move: queen takes the long diagonal to h7, covered by the knight, and it is mate.
  put('chessGame', 'chessGame', off(CHESS.board, 0, BOARD, 0));
  const queen = moved ? [7, 1] : [3, 5];
  put('whiteQueen', 'chessQueen', at(queen[0], queen[1], BOARD + 0.019));
  if (!dark && (last === 'life/chess/sends' || last === 'life/chess/mate') && t < 4 && Math.sin(t * 7) > -0.2) f.light('life/chessLamp', off(CHESS.at, 0.5, 1.5, 0), 70, 5, WARM);
  const mate = last === 'life/chess/mate' ? t : -1, answers = (last === 'life/chess/answers' && t < 4.4 && Math.sin(t * 6.1) > 0) || (mate > 4 && mate < 5.5), asks = dark && f.t % 14 < 3 && Math.sin(f.t * 6.1) > 0;
  if (answers || asks) {
    f.put('life/farLamp', 'flame', CHESS.far, { size: 3, far: 200 });
    f.light('life/farLight', CHESS.far, 500, 9, WARM, 200);
  }
}

// ---- Between four and five
function strokes(f: Frame, put: Put) {
  // On the plaster behind him: one for each time that he up there has gone by. Nobody else in this house has slept so little.
  for (let i = 0; i < 48; i++) {
    const five = Math.floor(i / 5), k = i % 5, along = -0.7 + 0.24 * (five % 5) + (k < 4 ? 0.035 * k : 0.052), up = 1.5 - 0.17 * Math.floor(five / 5);
    put('tally' + i, 'stripe', [TALLY[0] + 0.62, TALLY[1] + up, TALLY[2] + along], Math.PI / 2, k < 4 ? 0.06 : 0.085, { roll: k < 4 ? Math.PI / 2 : 0.5 });
  }
}
function people(f: Frame) {
  const person = (id: string) => f.notes.find((n) => n.key === 'person:' + id);
  const her = person('returns'), him = person('tally');
  if (her) {
    const [last] = newest(f, 'life/slot/hides', 'life/slot/comes', 'life/slot/pushes', 'life/slot/back', 'life/slot/runs', 'life/slot/home');
    her.role = 'elder';
    if (last === 'life/slot/pushes') { her.pose = 'work'; her.yaw = TURN; }
    else if (last === 'life/slot/comes') her.pose = 'bag';
    else if (last === '' || last === 'life/slot/hides' || last === 'life/slot/runs') { her.pose = 'hide'; her.yaw = TURN; }
  }
  // On the way out he runs with the others. Keep his stride and heading
  // from common(), even when the last signal on the stair was a wave.
  if (him && him.pose !== 'run' && !f.is('door', 'names')) {
    const [last] = newest(f, 'life/tally/holds', 'life/tally/waves', 'life/tally/hides', 'life/tally/out');
    him.role = 'student';
    // Held up, the hand is flat. Waving, it is not in a hurry.
    if (last === 'life/tally/out') him.pose = 'kerb';
    else { him.yaw = last === 'life/tally/holds' ? -Math.PI / 2 + TURN : Math.PI / 2 + TURN; him.pose = last === 'life/tally/hides' ? 'cower' : last === 'life/tally/holds' ? 'listen' : 'beckon'; }
  }
}

// ---- Six
function phones(f: Frame, put: Put) {
  const loud = f.has('life/phones/loud') ? f.age('life/phones/loud') : -1, off_ = f.has('life/phones/off');
  // Everything here lies on the table, and that is 8 cm under the place where one takes hold. When it was too loud he has torn them off.
  const top = off(PHONES.plug, 0, -0.08, 0), him = face(PHONES.plug, PHONES.at) - TURN;
  put('player', 'phone', top, 0.4, 1.3);
  if (loud < 0 && !off_) put('cord', 'headphoneCord', off(top, 0.02, 0, 0.12), him);
  else { put('cord', 'headphoneCordOff', off(top, 0.02, 0, 0.12), him + 2.6); put('headphones', 'headphones', off(top, -0.36, 0, 0.14), 0.7); }
  put('playerLed', 'led', off(top, 0, 0.05, 0), 0, off_ ? 0 : 0.6 + (loud >= 0 ? 0.8 * Math.abs(Math.sin(f.t * 8)) : 0.2), { pitch: -Math.PI / 2 });
  // The breviary he is supposed to read is open at the page where it was open last night.
  put('breviary', 'ledger', off(top, 0.6, 0.02, 0.1), Math.PI, 0.8);
  if (!off_) f.light('life/playerLight', off(PHONES.plug, 0, 0.2, 0), 5, 1.6, 0x9fd0ff);
}
