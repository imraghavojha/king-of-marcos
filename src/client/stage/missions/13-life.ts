import type { Vec3 } from '../../../shared/types.ts';
import { BENCH, BUTTON, CARD, COUNTS, DOOR, FAR, KERBSIDE, LAST, NEAR, PAN, POSTS, SIGN } from '../../../../content/missions/13-bus-loop/life.ts';
import { edge } from '../../../../content/missions/13-bus-loop/bridge.ts';
import { face, type Frame, type Model } from '../score.ts';

// What the ten small situations around the loop are done with (content/missions/13-bus-loop/life.ts). Soldiers are in the simulation.
// Here are the four who are none, at the place the simulation gives them, what everybody holds, and what stays behind.
type Bay = (dx: number, dy: number, dz: number) => Vec3;
type Put = (key: string, model: Model, at: Vec3, turn?: number, size?: number, more?: { pitch?: number; roll?: number; far?: number }) => void;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const RED = 0xff4a2a, WHITE = 0xf2f6ff;
const by = ([x, y, z]: Vec3, dx: number, dy: number, dz: number): Vec3 => [x + dx, y + dy, z + dz];

/** The driver, as long as he is away from his door. False: he is where the mission itself draws him. */
export function counts(f: Frame): boolean {
  const at = f.at('tally');
  if (!Number.isFinite(at[0]) || flat(at, DOOR) < 0.4) return false;
  const end = COUNTS[COUNTS.length - 1], out = f.has('count/again') && [f.age('count/more'), f.age('count/right')].every((t) => t < 0 || t > f.age('count/again'));
  const there = flat(at, end) < 0.3, low = f.recent('queue/down', 2.9), run = !f.is('queue');
  // Out, he points at one after the other. At the end he points twice at the same man, and then takes his head in both hands.
  const next = out ? (COUNTS.find((p) => p[0] > at[0] + 0.05) ?? end) : ([...COUNTS].reverse().find((p) => p[0] < at[0] - 0.05) ?? DOOR);
  const pose = low ? 'hide' : there ? (f.recent('count/more', 2.4) ? 'point' : f.recent('count/right', 6.5) ? 'wave' : 'head') : run ? 'run' : out ? 'point' : 'walk';
  f.actor('driver', 'mechanic', at, pose, face(at, there ? LAST : next), { ground: true });
  return true;
}

export function life(f: Frame, bay: Bay, yaw: number) {
  const near = (at: Vec3, far: number) => f.s.players.some((p) => flat(p.position, at) < far);
  const put: Put = (key, model, at, turn = 0, size = 1, more) => f.put('life/' + key, model, at, { yaw: turn, size, far: 40, ...more });
  if (near(LAST, 45)) line(f, put);
  if (near(BENCH, 60) || f.is('out', 'counted', 'complete')) number(f, put, bay, yaw);
  if (near(POSTS[0], 75) && f.is('rain', 'queue', 'tower')) lookout(f, put);
  if (near(NEAR, 70)) crossing(f, put);
}

// ---- The line. What the nineteenth has put down, or dropped.
function line(f: Frame, put: Put) {
  if (f.has('count/handed') || f.has('count/ran')) {
    put('hat', 'helmet', by(LAST, 0.45, 0.02, 0.5), 0.8, 1, f.has('count/ran') ? { roll: 2.4 } : {});
    put('hisBelt', 'arrow', by(LAST, 0.7, 0.03, 0.35), 1.1);
  }
}

// ---- The number
function number(f: Frame, put: Put, bay: Bay, yaw: number) {
  const up = f.has('number/up'), aboard = f.has('number/aboard'), home = f.is('complete');
  if (up && !home) { put('card', 'paper', bay(0.55, 1.45, -5.95), yaw, 1.25); f.light('life/cardLight', bay(0.55, 1.5, -6.3), 60, 2, 0xffe2b0); }
  else if (!up) { put('card', 'paper', by(CARD, 0, 0.15, 0), 1.05, 1.1); f.light('life/cardLight', by(CARD, 0.4, 0.5, 0.2), 90, 2.4, 0xffe2b0); }
  if (aboard) {
    // Behind the driver, with both hands on what she has with her.
    if (!home) f.actor('waiter', 'elder', bay(0.93, 0.63, f.is('queue', 'tower') ? -2.9 : 2.84), 'sit', yaw);
    else f.actor('waiter', 'elder', [-405.8, -6.86, 261.6], 'huddle', 1.2, { ground: true });
    return;
  }
  if (home) return;
  const at = f.at('waiter'), sits = flat(at, BENCH) < 0.12, road = by(BENCH, 2.4, 0, -1.3), left = f.has('number/gone');
  put('herBag', 'bag', up && !sits ? by(at, 0.35, 0, 0.1) : by(BENCH, -0.45, 0.46, 0.75), 2.1, 0.8);
  if (f.recent('number/ducks', 8)) { f.actor('waiter', 'elder', by(at, -0.5, 0, 0.3), 'cower', face(at, road), { ground: true }); return; }
  if (sits && !up) { f.actor('waiter', 'elder', by(BENCH, 0, 0.05, 0), f.is('out', 'counted') ? 'wave' : 'sit', face(BENCH, road)); return; }
  const goal = up ? DOOR : left ? ([-547, 13.8, -50] as Vec3) : f.has('life/begins') && f.age('life/begins') % 44 > 34 ? BENCH : KERBSIDE, still = flat(at, KERBSIDE) < 0.1 || (left && flat(at, goal) < 0.2);
  f.actor('waiter', 'elder', at, still ? 'wait' : 'walk', still ? face(at, left ? BENCH : DOOR) : face(at, goal), { ground: true });
}

// ---- The parapet
function lookout(f: Frame, put: Put) {
  const at = f.at('attendant'), out = edge(-6, 8, 21.29), warns = f.recent('look/warns', 4.6), pan = f.recent('look/pan', 1.6), hides = f.recent('look/hides', 40) && !f.has('look/leaves');
  put('pan', 'bucket', by(PAN, 0, 0, 0), 0.4, 0.62, { roll: pan ? Math.PI + 0.12 * Math.sin(f.t * 40) : Math.PI, far: 60 });
  // One stroke on the wall for each time.
  const n = 11;
  for (let i = 0; i < n; i++) put('tally' + i, 'stripe', edge(-3.1 + 0.09 * i, -0.62, 22.05), 2.352, 0.075, { roll: i % 5 === 4 ? 0.6 : Math.PI / 2, far: 16 });
  // His lamp hangs on the outside. Red is all it can say.
  const swing = warns ? 0.25 * Math.sin(f.t * 9) : 0;
  put('alarm', 'lamp', edge(-6 + swing, 0.25, 22.1), 0, 1, { far: 80 });
  f.light('life/alarmLight', edge(-6 + swing, 0.5, 22.4), warns ? 2600 : hides ? 0 : 160, warns ? 16 : 4, warns ? RED : 0xffc27a, 120);
  if (f.has('look/leaves') && flat(at, edge(-13.5, -24)) < 0.4) return;
  const still = POSTS.some((p) => flat(p, at) < 0.1);
  f.actor('attendant', 'janitor', at, hides ? 'cower' : warns ? 'help' : pan ? 'bang' : still ? 'wait' : f.has('look/leaves') ? 'run' : 'walk', f.has('look/leaves') ? face(at, edge(-13, -20)) : warns || still || hides ? face(at, out) : face(at, POSTS[f.age('life/begins') % 34 < 17 ? 0 : 1]), { ground: true, far: 110 });
}

// ---- The crossing
function crossing(f: Frame, put: Put) {
  const dark = f.has('cross/dark'), white = f.recent('cross/white', 10) && !dark;
  for (let i = 0; i < 7; i++) put('zebra' + i, 'stripe', [NEAR[0] + 1.4 + i * 1.85, NEAR[1] - 0.02 - i * 0.075, NEAR[2]], Math.PI / 2, 1.5, { far: 70 });
  for (const [k, at] of [by(BUTTON, 0, -1, 0), by(SIGN, 0, -2.5, 0)].entries()) {
    const broken = dark && k === 1, head = by(at, 0, 2.5, 0), turn = face(head, k ? NEAR : FAR);
    put('pole' + k, 'pole', at, 0, 0.78, { far: 70 });
    put('signBox' + k, 'crate', by(head, 0, -0.22, 0), turn, 0.42, { roll: broken ? 0.5 : 0, far: 70 });
    if (dark) continue;
    // Red stands. White blinks for the last three seconds, and that is the only thing they hurry for.
    const on = !white || f.age('cross/white') < 7 || f.t % 0.7 < 0.4;
    if (on) f.light('life/sign' + k, f.at(head, 0, 0, -0.4, turn), white ? 420 : 300, 6, white ? WHITE : RED, 90);
    put('signLed' + k, 'led', f.at(head, 0, 0, -0.26, turn), turn + Math.PI, on ? 3 : 0.5, { far: 70 });
  }
  if (dark) for (let i = 0; i < 4; i++) put('signGlass' + i, 'plaster', by(SIGN, 0.4 * Math.sin(i * 2.3), -2.47, 0.4 * Math.cos(i * 1.7)), i, 0.12, { pitch: 1.5 });
  put('buttonLed', 'led', by(BUTTON, 0.08, 0, -0.1), face(BUTTON, NEAR) + Math.PI, f.recent('cross/pressed', 2) ? 2.4 : 1.2);
}
