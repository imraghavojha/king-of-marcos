import type { Vec3 } from '../../../shared/types.ts';
import { Course, toWorld } from '../../../shared/course.ts';
import { BAGS, SEATS } from '../../../../content/missions/12-quiet-floor/fire.ts';
import { at, CLOTH, DESK, DRYING, fireCourse, FIVE, FOUR, HOLE, SEVEN, SHEET, SIX, STACK, TURN } from '../../../../content/missions/12-quiet-floor/well.ts';
import { clamp, mix, type Frame, type Model } from '../score.ts';

// How it looks when it burns. What falls is a piece of the course (well.ts), and the people are soldiers. Here are the flames, the pages,
// the banner, the cloth of the two carriers, and the bell. Real flames with smoke and embers are dear, so the nearest dozen are real and
// the others are pictures of flames.
const HOT = 0xff7426, moving = new Course(fireCourse);
const age = (f: Frame, cue: string) => (f.has('fire/' + cue) ? f.age('fire/' + cue) : -1);
const wild = (t: number, k: number) => 0.82 + 0.12 * Math.sin(t * 11 + k * 4) + 0.06 * Math.sin(t * 27 + k * 1.7);
const len = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const noise = (k: number) => { const n = Math.sin(k * 127.1 + 3.7) * 43758.5; return n - Math.floor(n); };

interface Flame { key: string; at: Vec3; size: number }
/** Metres of the way of the flame along the pages, and the point there. */
const LONG = DRYING.slice(1).reduce((n, p, i) => n + len(p, DRYING[i]), 0);
function onLine(d: number): Vec3 {
  for (let i = 1; i < DRYING.length; i++) { const n = len(DRYING[i], DRYING[i - 1]); if (d <= n) return mix(DRYING[i - 1], DRYING[i], d / n); d -= n; }
  return DRYING[DRYING.length - 1];
}
function piece(f: Frame, id: string, p: Vec3): Vec3 | null {
  const i = moving.piece(id);
  return moving.state.starts[i] && !moving.state.gone.includes(i) && f.s.tick >= moving.state.starts[i] ? toWorld(moving.pose(i, Math.floor(f.s.tick)), p) : null;
}
/** Something long between two points, out of short parts. */
function strip(f: Frame, key: string, model: Model, a: Vec3, b: Vec3, part: number, size: number) {
  const n = Math.max(1, Math.round(len(a, b) / part)), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), pitch = Math.atan2(Math.hypot(b[0] - a[0], b[2] - a[2]), b[1] - a[1]);
  for (let i = 0; i < n; i++) f.put(`${key}/${i}`, model, mix(a, b, (i + 0.5) / n), { yaw, pitch, size, far: 60 });
}

export function fire(f: Frame) {
  if (f.is('candles', 'quiet')) return;
  const nods = age(f, 'nods'), line = age(f, 'line'), out = age(f, 'out'), far = age(f, 'far'), over = f.is('door', 'names', 'complete');
  if (f.s.course) moving.state = f.s.course;
  const near = (y: number) => f.s.players.some((p) => p.position[1] > y - 2.6 && p.position[1] < y + 5.6), flames: Flame[] = [];
  const burn = (key: string, p: Vec3, size: number) => { if (size > 0.12) flames.push({ key: 'fire/' + key, at: p, size }); };
  if (near(SEVEN) || near(SIX)) seven(f, burn, nods, line, out);
  if (line >= 0 && !f.is('names', 'complete') && f.s.players.some((p) => p.position[1] > 9)) { well(f, burn); if (near(FIVE) && !over) five(f, burn); }
  if (near(FOUR) || near(FIVE)) sheet(f);
  bell(f);
  if (far >= 0) pages(f);
  if (over) after(f);
  const eyes = f.s.players.filter((p) => p.health > 0), away = (p: Vec3) => Math.min(...eyes.map((e) => len(e.position, p)), 999);
  // Whoever plays sees his own fires as real ones. Three of every four people look at nearly the same ones.
  flames.map((o) => ({ ...o, d: away(o.at) })).filter((o) => o.d < 34).sort((a, b) => a.d - b.d).forEach((o, i) => {
    // A near fire already has its own tongues, smoke and embers. Keep the same footprint as it recedes.
    if (i < 11) f.put(o.key + '/real', 'blaze', o.at, { size: Math.min(2.4, o.size) });
    else f.put(o.key, 'torchFire', o.at, { size: Math.min(2.4, o.size), far: 70 });
    if (i % 3 === 0 && i < 18) f.light(o.key + '/light', f.at(o.at, 0, 0.7 * o.size), 210 * o.size * wild(f.t, i), 5 + 3 * o.size, HOT, 60);
  });
}
type Burn = (key: string, p: Vec3, size: number) => void;

function seven(f: Frame, burn: Burn, nods: number, line: number, out: number) {
  // They have hung here for a week, one next to the other, so that nobody leans on wet ink.
  const course = moving.state, k = moving.piece('spark'), seconds = (from: number) => (from ? Math.max(0, (f.s.tick - from) / 30) : 0);
  const keys = fireCourse.pieces![k], first = clamp(seconds(course.starts[k] ?? 0) / keys.keys.at(-1)!.t), second = clamp(seconds(course.thens[k] ?? 0) / keys.then!.keys.at(-1)!.t);
  const inside = DRYING.slice(1, keys.keys.length).reduce((n, p, i) => n + len(p, DRYING[i]), 0), burnt = second ? inside + (LONG - inside) * second : inside * first;
  if (out < 0 || second < 1) for (let i = 1; i < DRYING.length; i++) { const a = DRYING[i - 1], b = DRYING[i], before = DRYING.slice(1, i).reduce((n, p, j) => n + len(p, DRYING[j]), 0); if (before + len(a, b) > burnt) strip(f, 'fire/cord' + i, 'rope', burnt > before ? onLine(burnt) : a, b, 1.95, 1); }
  for (let i = 3; i < LONG / 0.42; i++) {
    const d = i * 0.42, since = line < 0 ? -1 : burnt - d, [x, y, z] = onLine(d), yaw = noise(i) * 0.5 + (i % 2 ? 0 : Math.PI);
    if (since < 0) f.put('fire/page' + i, 'leaf', [x, y - 0.14, z], { yaw, pitch: Math.PI / 2 + 0.05 * Math.sin(f.t * 1.7 + i), size: 1.05, far: 34 });
    else if (since < 3.4) {
      // It curls, lets go, and sinks with a glowing edge.
      const t = since / 3.4, p: Vec3 = [x + 0.5 * Math.sin(t * 5 + i), y - 0.14 - 2.2 * t * t, z + 0.4 * Math.cos(t * 4 + i)];
      f.put('fire/page' + i, 'leaf', p, { yaw: yaw + t * 3, pitch: 1.5 + 2 * t, roll: t * 2, size: 1.05 * (1 - 0.6 * t), far: 34 });
      if (i % 2 === 0) f.put('fire/lick' + i, 'torchFire', [p[0], p[1] - 0.05, p[2]], { size: 0.5 * (1 - t), far: 50 });
    }
  }
  if (nods >= 0 && line < 0) {
    // The elbow, the candle, the first page. Nobody has done anything.
    const roll = clamp((nods - 1.4) / 0.5), up = clamp((nods - 2.1) / 1.8);
    f.put('fire/candle', 'candle', [DESK[0] + 0.3 * roll, DESK[1] - 0.05, DESK[2]], { roll: 1.45 * roll, yaw: 0.4 });
    f.put('fire/wick', 'flame', f.at(DESK, 0.35 * roll, 0.17 - 0.1 * roll), { size: 0.8 });
    f.put('fire/open', 'leaf', f.at(DESK, 0.34, 0), { yaw: 0.6, size: 1.2 });
    if (up > 0) f.put('fire/first', 'torchFire', f.at(DESK, 0.34, 0.02), { size: 0.3 + 1.5 * up });
    f.light('fire/firstLight', f.at(DESK, 0.3, 0.6 + up), 60 + 420 * up * wild(f.t, 1), 7 + 4 * up, 0xff9a45, 60);
  }
  if (line < 0) return;
  const spark = onLine(burnt), grown = clamp(line / 1.2);
  if (f.has('fire/far') ? age(f, 'far') < 1 : true) { burn('spark', [spark[0], spark[1] - 0.7, spark[2]], 1.1 * grown + 0.3); f.light('fire/sparkLight', spark, 620 * wild(f.t, 2), 11, 0xff9440, 80); }
  // Behind it the room. First the desk, then what lies beside it, then everything.
  const room: [number, number, number, number][] = [[-9.7, -5.3, 0, 2.2], [-8.6, -2.6, 2.2, 2], [-11.4, -3.4, 3.4, 1.9], [-13.6, -2, 5, 2.2], [-9.2, 0.6, 5.4, 2.4], [-17.4, -1.6, 7, 2.2], [-20.6, -4.6, 8.4, 2.3], [-14.6, 1.6, 9, 2.4], [-23, -2.4, 10, 2.4]];
  room.forEach(([u, v, from, size], i) => burn('room' + i, at(u, v, SEVEN + (i < 2 ? 0.7 * (1 - clamp((line - from - 2) / 3)) : 0)), size * clamp((line - from) / 2.4)));
  for (const [i, x] of [-2, 0, 2].entries()) { const p = piece(f, 'beam', [0.1 * i, 0.3 + 0.5 * i, x]); if (p) burn('beam' + i, p, 1.7 + 0.3 * i); }
  const shut = piece(f, 'shut', [0, 0.7, 0]);
  if (shut) burn('shut', shut, 2.1);
  // Along the passage, always behind whoever runs.
  if (out >= 0) for (let i = 0; i < 6; i++) burn('passage' + i, at(-16.8 + 2.5 * i, -8.7 - 0.5 * (i % 2), SEVEN), 2.2 * clamp((out - 2.6 - 0.75 * i) / 1.8));
}

/** The hole in the middle of the house. In every library that has burnt it was this that burnt it. */
function well(f: Frame, burn: Burn) {
  const far = age(f, 'far'), near = age(f, 'near'), clear = age(f, 'clear');
  // On the stacks first. Forty thousand hours of work.
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const lit = clamp((age(f, 'out') - 1.8 - 0.4 * k) / 1.6), still = at(0.9, 3.38 + [-2.3, 0.1, 2.5][k], SEVEN), p = piece(f, 'stack' + k, [s * STACK.long * 0.55, STACK.high, 0]) ?? [still[0] + s * 1, still[1] + STACK.high, still[2]] as Vec3;
    if (far < 5) burn(`stack${k}${s}`, p, 1.5 * lit);
  }
  if (far < 0) return;
  // The edges, floor after floor, a little later each time, and what falls over them.
  for (const [n, y] of [SEVEN, SIX, FIVE].entries()) {
    const t = far - 1.9 - 0.8 * n;
    if (t < 0) continue;
    const rim: [number, number][] = [[HOLE.west - 0.4, 5.6], [HOLE.east + 0.4, 5], [HOLE.east + 0.4, 1.2], [HOLE.west - 0.6, -1.8], [HOLE.east + 0.4, -3.4], [1.8, HOLE.south + 0.5], [-0.4, HOLE.south + 0.7]];
    rim.forEach(([u, v], i) => { if ((n === 2 && (i === 0 || i === 6 || i === 3)) || (v < -0.2 && near < 1.6)) return; burn(`rim${n}${i}`, at(u, v, y - 0.1), (1.3 + 0.8 * noise(i + n * 7)) * clamp((t - 0.25 * i) / 1.6)); });
    for (let i = 0; i < 7; i++) {
      const every = 2.6 + 0.4 * i, own = (far + 0.7 * i + n) % every, d = 4.6 * own * own, u = i % 2 ? HOLE.east - 0.2 : HOLE.west + 0.2, v = -5 + 1.8 * i;
      if (own < 1.7 && y - d > FOUR - 2 && (v > -0.4 || near > 1.6)) f.put(`fire/falls${n}${i}`, i % 3 ? (i % 2 ? 'ledger' : 'cover') : 'plank', at(u + (i % 2 ? -0.6 : 0.6) * own, v, y - d), { yaw: i + own * 3, pitch: own * 4, roll: own * 2, size: i % 3 ? 1.1 : 0.8, far: 40 });
    }
  }
  if (far < 1.8) return;
  // From below it is a chimney with a light in it.
  f.light('fire/deep', at(0.9, 1, SIX), 1900 * clamp((far - 1.7) / 1.5) * wild(f.t, 5), 17, HOT, 120);
  f.light('fire/high', at(0.9, -1, SEVEN + 2), 900 * clamp((far - 1.7) / 1.5) * wild(f.t, 6), 13, HOT, 120);
  for (let i = 0; i < 9; i++) { const up = ((f.t * 0.34 + i / 9) % 1); f.put('fire/smoke' + i, 'steam', at(0.9 + 1.5 * Math.sin(i * 2.3), 0.5 + 4 * Math.sin(i * 1.7), FIVE + 13 * up), { size: (2 + 2.6 * up) * clamp(far - 1.7), far: 60 }); }
  if (near >= 0) banner(f, near, clear);
}
// The torn edges run ahead of the middle. Slow the fire as it reaches the folds piled up on five.
export const clothLength = CLOTH.slice(1).reduce((n, p, i) => n + len(p, CLOTH[i]), 0);
export const burnTime = 2.95;
export function burnFront(clear: number, u = 0) {
  if (clear <= 0) return 0;
  // Fire races down the hanging silk. Only the folds lying on the floor survive the first second.
  const slow = 1.35;
  const left = slow * Math.max(0, burnTime - clear) + (clothLength - slow * burnTime) * clamp(1 - clear) ** 1.65;
  const run = Math.min(clothLength - left, 0.64, left * 0.85);
  return clothLength - left + run * Math.abs(u) * (0.63 + 0.26 * Math.sin(17 * u) + 0.1 * Math.sin(41 * u));
}

// The last 2.6 m extend beyond the lip of FIVE. Slack travels downwards after the last release.
export function gather(clear: number, left: number) {
  return clamp((clear - 0.085 * (4 - left)) * 4) * clamp((4 - left) / 1.4);
}
export function bunch(d: number, u: number, slack: number) {
  return slack * (0.08 * Math.sin(5 * d) - u * (0.1 + 0.055 * Math.sin(12 * d + 5 * u)));
}
export function settled(y: number, fold: number, slack: number) {
  const height = Math.max(FIVE + 0.014, y - 0.42) + fold;
  return y + slack * (height - y);
}

function banner(f: Frame, near: number, clear: number) {
  if (clear >= burnTime + 1) return;
  const down = clamp(near - 0.9) ** 1.6, step = clothLength / 15;
  const spot = (d: number, u: number) => {
    const p = along3(CLOTH, d), q = along3(CLOTH, d - 0.01);
    const dx = p[0] - q[0], dz = p[2] - q[2], slack = gather(clear, clothLength - d);
    const span = (u * 0.994 + bunch(d, u, slack)) / Math.hypot(dx, dz);
    p[0] += dz * span; p[2] -= dx * span;
    p[1] = settled(p[1] - 0.08, 0.025, slack);
    return p;
  };
  // Use the shelf material, compressed and bent by the draught across the cloth.
  const lick = (key: string, d: number, u: number, width: number) => {
    const phase = f.t * 12 + d * 0.4 + u * 5;
    f.put(key, 'torchFire', spot(d, u), {
      size: width, height: width * (0.41 + 0.1 * Math.sin(phase)),
      roll: 0.36 + 0.14 * Math.sin(phase * 0.6), pitch: -0.28, far: 60,
    });
  };
  if (down > 0.9) for (let i = 1; i < 15; i += 3) {
    const side = i % 2 ? 1 : -1, d = step * (i + 0.5);
    if (burnFront(clear, side) > d) continue;
    lick('fire/hem' + i, d, side, 0.82);
  }
  if (clear <= 0) return;
  const left = burnTime - clear, p = spot(burnFront(clear), 0);
  const coal = clamp(1 + left) * clamp(1 - left * 3);
  if (coal > 0) f.put('fire/coal', 'torchFire', spot(clothLength, 0), { size: 0.58 * coal, height: 0.095 * coal, far: 60 });
  if (left > 0) {
    const glow = clamp(left * 2.6);
    lick('fire/tail', burnFront(clear), 0, glow * 1.22);
    for (const u of [-0.59, 0.64]) lick('fire/tail/' + u, burnFront(clear, u), u, glow * 0.97);
  }
  f.light('fire/tail/light', f.at(p, 0, 0.23), (62 * clamp(left * 2.6) + 11 * coal ** 2) * wild(f.t, 2), 3.4, HOT, 60);
}
function along3(line: Vec3[], d: number): Vec3 {
  for (let i = 1; i < line.length; i++) { const n = len(line[i], line[i - 1]); if (d <= n) return mix(line[i - 1], line[i], d / n); d -= n; }
  return [...line[line.length - 1]];
}

function five(f: Frame, burn: Burn) {
  const smoke = age(f, 'smoke'), rows = age(f, 'rows');
  if (smoke < 0) return;
  // So thick that one sees three steps, and a hand on a shoulder.
  for (let i = 0; i < 16; i++) { const u = -9.5 + 9 * noise(i), v = i < 9 ? 11.6 + 5 * noise(i + 40) : -1 + 12 * noise(i + 40), x = i < 9 ? u : -7.6 + 3 * (noise(i) - 0.5); f.put('fire/thick' + i, 'steam', at(x + 0.6 * Math.sin(f.t * 0.4 + i), v, FIVE + 1.9 + 0.9 * noise(i + 9)), { size: (2.2 + 1.4 * noise(i + 3)) * clamp(smoke / 1.5 + 0.4), far: 40 }); }
  for (let i = 0; i < 5; i++) burn('south' + i, at(-9 + 2.6 * i, 21 - Math.max(0, 0.9 * Math.min(4, rows)) + 0.6 * (i % 2), FIVE), 2.3 * clamp((smoke - 0.5 * i) / 2));
  if (rows >= 0) for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const p = piece(f, 'row' + k, [s * 2.2, 2.1, 0]); if (p) burn(`row${k}${s}`, p, 1.7); }
  // The end of the way for whoever would stay.
  const cane = age(f, 'cane'), gap = piece(f, 'gap5', [0, 0.7, 0]);
  if (cane > 5) for (let i = 0; i < 3; i++) burn('after' + i, at(-7.6 + (i - 1) * 0.8, 13.6 - 0.5 * Math.min(12, cane - 5), FIVE), 1.7 * clamp((cane - 5) / 2));
  if (gap) burn('gap', gap, 2);
  // The one light that goes on ahead: a novice's lantern, on the arm of somebody who needs none.
  const at5 = piece(f, 'cane', [0.35, 0.95, 0.5]);
  if (at5 && age(f, 'sheet') < 2) { f.put('fire/lantern', 'lamp', at5, { size: 0.9 }); f.light('fire/lanternLight', f.at(at5, 0, 0.3), 130 * wild(f.t, 9), 6.5, 0xffc27a, 60); }
}
/** The cloth from under the chests. They have carried everything up in it, and now they hold it by the corners. */
function sheet(f: Frame) {
  if (!f.has('fire/spread') || f.has('fire/drops') || age(f, 'pages') > 3 || f.is('names', 'complete')) return;
  const open = clamp(age(f, 'spread') * 2);
  const hit = Math.min(...f.s.players.map((p) => Math.hypot(p.position[0] - SHEET[0], p.position[2] - SHEET[2]) < 1.4 && p.position[1] < FOUR + 1.4 && p.stunt ? 0 : 1)), low = hit ? 0 : 0.35;
  for (const [i, s] of [-0.42, 0.42].entries()) f.put('fire/sheet' + i, 'sheet', f.at(SHEET, 0, -0.06 - low, 0), { yaw: TURN + 0.001 * s, pitch: Math.PI / 2 + s * (0.18 + low), size: 1.75 * open, far: 40 });
  f.light('fire/sheetLight', f.at(SHEET, 0, 1.2), 150 * open * wild(f.t, 3), 6, 0xffa050, 60);
}
/** All week it was what told the house to be quiet. It goes last, and it goes ringing. */
function bell(f: Frame) {
  const t = age(f, 'bell');
  if (t < 0) return;
  const falls = Math.max(0, t - 1.5), y = Math.max(-2.2, 14.75 - 4.9 * falls * falls), lies = y <= -2.2, creaks = t < 1.5 ? 0.35 * t * Math.sin(t * 9) : 0.5;
  f.put('fire/bell', 'bronze', [-396.6 + (lies ? 0.4 : 0), y, 16.1], { roll: lies ? 1.2 : creaks + 0.9 * falls, yaw: falls * 2, size: 1.94, far: 90 });
  if (t < 2.2) f.put('fire/bellRope', 'rope', [-396.6 + 0.2 * creaks, Math.max(0, y - 1), 16], { roll: creaks });
  if (t > 1.2 && t < 9) f.light('fire/bellLight', [-396.4, Math.max(2, y + 2), 16.5], 900 * clamp(9 - t) * wild(f.t, 4), 12, HOT, 90);
}
/** What is left of a week: it snows. */
function pages(f: Frame) {
  const quiet = age(f, 'pages'), low = Math.min(...f.s.players.map((p) => p.position[1]), 30), n = f.is('names', 'complete', 'door') ? 14 : 34;
  if (f.s.players.every((p) => Math.hypot(p.position[0] + 396, p.position[2] - 17) > 40)) return;
  for (let i = 0; i < n; i++) {
    const pace = quiet > 0 ? 0.055 : 0.1, t = (f.t * pace * (0.8 + 0.4 * noise(i)) + noise(i + 70)) % 1, y = Math.max(low - 3, -3) + (1 - t) * 14, u = -1 + 4 * noise(i + 11) + 0.6 * Math.sin(f.t * 0.9 + i), v = -6 + 12 * noise(i + 23) + 0.5 * Math.cos(f.t * 0.7 + i);
    const p = at(u, v, y);
    f.put('fire/snow' + i, 'leaf', p, { yaw: i + f.t * 0.8, pitch: 0.7 * Math.sin(f.t * 1.3 + i), roll: 0.7 * Math.cos(f.t * 1.1 + i), size: 0.55 + 0.6 * noise(i + 5), far: 40 });
    if (i % 3 === 0) f.put('fire/ember' + i, 'torchFire', [p[0], p[1], p[2]], { size: 0.26 + 0.1 * Math.sin(f.t * 7 + i), far: 40 });
  }
}
/** From the Quad: three rows of windows that are the wrong colour, and those who have come out, with what they could carry. */
function after(f: Frame) {
  for (const [i, p] of ([[-389, 28.4, 6], [-388, 28.4, 18], [-386, 28.4, 32], [-390, 24, 10], [-388, 24, 24], [-391, 19.6, 16]] as Vec3[]).entries()) f.light('fire/window' + i, p, 1500 * wild(f.t, i), 15, HOT, 330);
  for (const [i, p] of ([[-392, 31.9, 8], [-396, 31.9, 17], [-393, 31.9, 26], [-402, 31.9, 14]] as Vec3[]).entries()) f.put('far/fire/roof' + i, 'torchFire', p, { size: 4.4 + 1.4 * Math.sin(i * 2 + f.t * 0.6), far: 330 });
  const ground = (p: Vec3): Vec3 => [p[0], p[1] + 0.06, p[2]];
  // Twelve books out of a slot in a wall, in a bag that is meant for ten.
  for (let i = 0; i < 12; i++) f.put('fire/book' + i, i % 3 ? 'cover' : 'ledger', ground([BAGS[0] + 0.42 * (i % 4) - 0.6, BAGS[1] + 0.07 * Math.floor(i / 4), BAGS[2] + 0.3 * Math.floor(i / 4) - 0.3]), { yaw: i * 0.7, size: 0.7, ground: true, far: 60 });
  f.put('fire/campLamp', 'lamp', ground([BAGS[0] + 0.9, BAGS[1], BAGS[2] + 0.9]), { ground: true });
  f.light('fire/campLight', f.at(BAGS, 0.9, 0.7, 0.9), 70 * wild(f.t, 8), 8, 0xffa54a, 160);
  if (!f.is('names', 'complete')) return;
  // The soldiers of the mission are gone by now. These are the same people, in the same grass.
  SEATS.forEach((p, k) => { if (f.has('fire/saved/' + k)) f.actor('fire/seat' + k, 'scribe', ground(p), 'write', Math.atan2(p[0] - BAGS[0], p[2] - BAGS[2]), { ground: true }); });
  if (f.has('fire/saved/blind')) f.actor('fire/blind', 'archivist', ground(SEATS[0]), 'wait', Math.atan2(SEATS[0][0] + 400, SEATS[0][2] - 30), { ground: true });
}
