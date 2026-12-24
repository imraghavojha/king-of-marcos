import type { Vec3 } from '../../../shared/types.ts';
import { CARRY, CHESTS, EXAM, GAP, SLEEPER, VOLUME, pushed, waits } from '../../../../content/missions/12-quiet-floor/life.ts';
import { along } from '../../../../content/missions/12-quiet-floor/ears.ts';
import { clamp, mix, type Frame, type Model } from '../score.ts';

// What the small situations of this library are done with (content/missions/12-quiet-floor/life.ts). The people in them are soldiers and
// persons of the simulation. Here is only what they have in their hands, and what stays behind. Nothing here is brighter than a candle.
type Put = (key: string, model: Model, at: Vec3, turn?: number, size?: number, more?: { pitch?: number; roll?: number; ground?: boolean }) => void;
const TURN = 0.139, WARM = 0xffa54a;
const off = ([x, y, z]: Vec3, east: number, up: number, south: number): Vec3 => [x + east * Math.cos(TURN) + south * Math.sin(TURN), y + up, z - east * Math.sin(TURN) + south * Math.cos(TURN)];
/** Seconds since the newest of these, and which one it was. */
const newest = (f: Frame, ...cues: string[]) => cues.reduce<[string, number]>((best, c) => (f.has(c) && f.age(c) < best[1] ? [c, f.age(c)] : best), ['', Infinity]);
const flicker = (t: number, k: number) => 0.86 + 0.09 * Math.sin(t * 9 + k * 4) + 0.05 * Math.sin(t * 23 + k);

export function life(f: Frame, dark: boolean) {
  const near = (y: number) => f.s.players.some((p) => Math.abs(p.position[1] - y) < 3.4);
  const put: Put = (key, model, at, turn = 0, size = 1, more) => f.put('life/' + key, model, at, { yaw: TURN + turn, size, far: 40, ...more });
  if (near(EXAM.at[1])) { exam(f, put, dark); chests(f, put); }
  if (near(SLEEPER[1])) sleeper(f, put);
  if (near(GAP[1]) || near(3.18)) volume(f, put);
}

function exam(f: Frame, put: Put, dark: boolean) {
  const taken = f.has('life/exam/taken'), [last, t] = newest(f, 'life/exam/writes', 'life/exam/doubts', 'life/exam/looks-up', 'life/exam/corrects');
  put('examBook', 'ledger', off(EXAM.page, 0.28, 0, 0), Math.PI, 0.7);
  put('examQuill', 'quill', off(EXAM.page, last === 'life/exam/writes' ? 0.24 : -0.3, 0.02, 0.02), 0, 0.8, { roll: 0.4 + (last === 'life/exam/writes' ? 0.14 * Math.sin(f.t * 5) : 0.8) });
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
    put('chest' + k, 'crate', at, turn, 1, hand && open ? { roll: 0.5 * clamp(crash * 4) } : undefined);
    // The strap across the lid. Cut, it lies on it as before. One has to look.
    if (!hand || !cut) put('chestStrap' + k, 'stripe', [at[0], at[1] + 0.49, at[2]], turn + Math.PI / 2, 0.32);
    else if (!open) for (const s of [-1, 1]) put('chestStrap' + s, 'stripe', [at[0] + 0.06 * s, at[1] + 0.49, at[2] + 0.16 * s], turn + Math.PI / 2 + 0.25 * s, 0.14);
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
  put('sleeperBoots1', 'boot', off(SLEEPER, 0.3, 0, -0.75), 0.4);
  put('sleeperBoots2', 'boot', off(SLEEPER, 0.46, 0, -0.78), 0.2);
  if (on) put('sleeperBlanket', 'shawl', off(SLEEPER, -0.12, 0.62, 0), Math.PI / 2, 1.25);
  else put('sleeperBlanket', 'shawl', off(SLEEPER, -0.5, 0.2, 0.35), 1.1, 1, { pitch: 1.35 });
}

function volume(f: Frame, put: Put) {
  // On two: what has come back and is to go up again. On three: the row in which one is missing.
  const cart = off(VOLUME, 0, -0.92, 0);
  put('cart', 'trolley', cart, 0, 1);
  for (let i = 0; i < 5; i++) put('returned' + i, 'cover', off(cart, -0.26 + 0.1 * i, 0.5, 0.02 * (i % 2)), Math.PI / 2, 0.6, { roll: Math.PI / 2 });
  if (f.active('volume')) put('volume', 'cover', VOLUME, 0.35, 1);
  const back = f.has('life/priest/back'), found = f.has('life/priest/finds');
  if (back && !found) put('volumeBack', 'cover', GAP, Math.PI / 2, 1, { roll: Math.PI / 2 });
}
