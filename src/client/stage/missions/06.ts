import { ANIMS, UNITS } from '../../../shared/constants.ts';
import { Course, toWorld } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { CLOCK, course, F, FENCES, T } from '../../../../content/missions/06-home-court/board.ts';
import { areas, court, HALL, held, LINE, row, seat, sides, table, WALK } from '../../../../content/missions/06-home-court/places.ts';
import { clamp, face, type Frame, type Score } from '../score.ts';

// Grey daylight in shafts, dust, straw on maple, and maroon seats. Then no light at all but a clock and what they carry.
const DAY = 0xcfdcec, FLAME = 0xffa24e, CLOCKED = 0xff6a3c, SLOPE = Math.atan(0.523);
const LEVY = UNITS.indexOf('levy'), SERGEANT = UNITS.indexOf('sergeant'), DEAD = ANIMS.indexOf('death');
const steel = new Course(course), BOARD = steel.piece('board');
/** Where the daylight falls in, in hall metres on the floor. */
const SHAFTS = [[-7, -6], [3, 5], [9, -9], [-3, 12]];
/** Seven bars to a figure, in the usual order: top, two right, bottom, two left, middle. */
const figures = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
const bars: [x: number, down: number, upright: boolean][] = [[0, -1, false], [0.5, -0.5, true], [0.5, 0.5, true], [0, 1, false], [-0.5, 0.5, true], [-0.5, -0.5, true], [0, 0, false]];
const dark = (f: Frame) => f.has('strahan/dark') && !f.has('strahan/power');

/** Railings where people would otherwise go down eight metres. The simulation has walls in the same places. */
function railings(f: Frame) {
  for (const side of [-1, 1]) {
    FENCES.forEach(({ from, z }, k) => { for (let i = 0; from + 0.9 + i * 1.86 < 26; i++) { const x = side * (from + 0.93 + i * 1.86); f.put(`fence${side}${k}${i}`, 'rail', court(x, row(x), z), { yaw: HALL, roll: side * SLOPE, far: 46 }); } });
    for (let i = 0; i < 17; i++) { const z = -18.5 + i * 2.08; if (Math.abs(z - 0.4) > 1.4) f.put(`top${side}${i}`, 'rail', court(side * 26.3, 7.6, z), { yaw: HALL + Math.PI / 2, far: 46 }); }
  }
}
/** Two hundred men round their fires, and later the fires alone. */
function yard(f: Frame) {
  if (!f.is('doors', 'pens')) return;
  const [x, y, z] = areas.camp.center;
  for (const [i, k] of [-2, 0, 2].entries()) {
    f.put('fire' + i, 'blaze', [x - 2.4, y, z + k * 9], { size: 0.9, ground: true, far: 150 });
    f.light('fireLight' + i, [x - 2.4, y + 1.1, z + k * 9], 420, 11, FLAME, 150);
  }
  const cart = f.at('dock', 2.4, 0, 2.3);
  f.put('breadCart', 'cart', cart, { yaw: HALL });
  for (const i of [0, 1, 2]) f.put('loaf' + i, 'meal', f.at(cart, -0.3 + i * 0.3, 1.42, i % 2 ? 0.2 : -0.2, HALL), { yaw: i, size: 1.3 });
}
function prison(f: Frame) {
  // The dust hangs in the light and nowhere else.
  if (!dark(f) && !f.from('star')) SHAFTS.forEach(([x, z], i) => {
    f.light('shaft' + i, court(x + 1.5, 6.5, z), 1500, 9, DAY, 90);
    for (let k = 0; k < 4; k++) { const u = (f.t * 0.03 + k * 0.25 + i * 0.13) % 1; f.put(`mote${i}${k}`, 'dust', court(x + 2.6 * (1 - u) + Math.sin(k * 2 + u * 3) * 0.7, 0.4 + (1 - u) * 6.5, z + Math.cos(k * 1.7 + u * 2)), { size: 0.34 + 0.1 * k, yaw: k }); }
  });
  for (let i = 0; i < 12; i++) { const k = gate(i % 4); f.put('straw' + i, 'straw', court(k[0] * (1 + 0.12 * (i % 3)), 0.01, k[2] * (1 + 0.1 * ((i * 2) % 3)) + Math.sin(i * 5) * 0.8), { yaw: i * 1.3, size: 1.1 }); }
  for (const s of sides) {
    const id = 'cell/' + s, p = f.at(`gate${s}`), west = s.endsWith('W') ? 1 : -1;
    if (f.active(id)) {
      const yaw = Math.PI / 2 + HALL + (west === 1 ? 0 : Math.PI), at = f.at(p, -1.08 * west, 1.13, 0.036 * west);
      f.put(id, 'latch', at, { yaw, size: 1.28 });
      f.put(id + '-chain', 'chain', f.at(at, -1.02, -0.07, -0.031, yaw), { yaw, roll: 1.57 });
      f.light(id + '-lamp', f.at(at, 0, 0.51, 0.43, yaw), 162, 3.2);
    } else if (f.has(`pen/${s.toLowerCase()}`)) {
      f.put(id + '-link', 'chainLink', f.at(p, -0.9 * west, 0.03, 0.3), { yaw: west });
      if (f.recent(`pen/${s.toLowerCase()}`, 2.5)) f.put(id + '-dust', 'dust', f.at(p, 0, 0.8), { size: 0.7 + f.age(`pen/${s.toLowerCase()}`) * 0.4 });
    }
  }
  // Their bowls, for as long as they have a table.
  if (!(steel.state.starts[BOARD] > 0) && f.is('doors', 'pens', 'board')) for (const i of [0, 1]) f.put('soup' + i, 'mess', court(-0.1, 0, i ? 1.05 : -1.05), { yaw: HALL });
  scorer(f);
}
const gate = (k: number): Vec3 => [[-1, 0, -6.6], [-1, 0, 6.8], [1.2, 0, -8.8], [1.2, 0, 8.6]][k] as Vec3;
/** The box with the horn in it. In the book lie the names of everybody who sits here. */
function scorer(f: Frame) {
  const desk = f.at('scorer'), yaw = HALL;
  f.put('lectern', 'table', desk, { size: 1.14, yaw });
  if (!dark(f)) f.light('courtTable', f.at(desk, 0, 2.45), 260, 5, 0xffdebb);
  const paper = f.at(desk, 0.5, 0.923, 0.1, yaw), reads = f.is('doors', 'pens') && f.t % 9 < 2.4;
  f.put('list', 'ledger', paper, { yaw });
  f.put('quill', 'quill', f.at(paper, 0.14 + 0.063 * Math.sin(f.t * 3), 0.055), { roll: reads ? 0.46 : 1.35 });
  const box = f.at(desk, -0.35, 0.92, 0.05, yaw), pressed = f.recent('buzzer/on', 0.6) || (f.has('student/leans') && Math.hypot(...near(f, 'student', table)) < 1.3);
  f.put('scoringBox', 'control', box, { size: 0.56, yaw });
  f.put('buzzerKnob', 'plunger', f.at(box, 0, pressed ? 0.31 : 0.44), { yaw });
  if (f.active('buzzer')) f.light('signal', f.at(box, 0, 0.7), pressed ? 420 : 90 + 50 * Math.cos(5 * f.t), pressed ? 7 : 3, 0xff5434);
}
const near = (f: Frame, id: string, to: Vec3): [number, number] => { const p = f.s.people?.find((q) => q.id === id)?.position; return p ? [p[0] - to[0], p[2] - to[2]] : [99, 99]; };

/** The loading door and what hits it. */
function door(f: Frame) {
  if (f.is('board') && !f.has('dock/breaks')) {
    const jolt = f.recent('dock/ram', 1.2) ? 0.12 * Math.sin(f.age('dock/ram') * 25) * (1 - f.age('dock/ram') / 1.2) : 0;
    for (const y of [0.5, 1.25]) f.put('bar' + y, 'plank', f.at('dock', 0.4 + jolt, y), { yaw: HALL, size: 1.1 });
  }
  if (f.recent('dock/ram', 1.8) || f.recent('dock/breaks', 3)) f.put('lintel', 'dust', f.at('dock', 0.3, 2.4 - Math.max(0, f.has('dock/breaks') ? f.age('dock/breaks') : f.age('dock/ram')) * 0.9), { yaw: HALL });
  if (f.has('dock/breaks') && f.is('board', 'dark')) for (const s of [-1, 1]) f.put('shattered' + s, 'plank', f.at('dock', 1.4 + s * 0.5, 0.06, s * 1.1), { yaw: s * 0.5 + 0.8, size: 0.9 });
  if (f.has('front/locked')) { f.put('frontBar', 'chain', f.at('front', -0.7, 1.35, -0.6), { yaw: HALL + Math.PI / 2, roll: 1.4, size: 0.7 }); f.put('frontLatch', 'latch', f.at('front', -0.7, 1.3, 0.1), { yaw: HALL + Math.PI / 2 }); }
  // A lamp at the head of both stairs. That is all there is to show the way.
  if (f.is('board')) for (const s of [-1, 1]) f.lamp('landing' + s, court(s * 24.9, WALK, LINE - 0.5), true, 260);
}
/** Four tons, and what is left of the ropes. The board itself is a piece of the course. */
function scoreboard(f: Frame) {
  const start = steel.state.starts[BOARD], age = start ? Math.max(0, (f.s.tick - start) / 30) : 0, pose = steel.poseAt(BOARD, f.s.tick), at = (p: Vec3) => toWorld(pose, p);
  if (!start) { if (!dark(f)) f.light('boardGlow', court(0, 7.6, 0), 520, 9, CLOCKED, 90); return; }
  // One after another they come loose and hang from the roof.
  ([[2.3, 2.3, 0], [-2.3, 2.3, T.snaps], [2.3, -2.3, 11.6], [-2.3, -2.3, T.runs]] as const).forEach(([x, z, t], i) => {
    if (age < t) { f.put('hoist' + i, 'chain', at([x, 3.9, z]), { size: 0.95, yaw: i }); return; }
    const u = age - t;
    f.put('loose' + i, 'chain', court(x, 13.4, z), { size: 1.7, yaw: HALL + i, roll: 1.3 * Math.exp(-u * 0.45) * Math.sin(u * 2.6 + 1.2) });
    if (u < 0.5) f.light('snap' + i, court(x, 12.6, z), 1600 * (1 - u * 2), 9, 0xffe2b0);
  });
  if (age < T.lies && !dark(f)) for (const i of [-1, 1]) f.light('faces' + i, at([i * 3.2, 0, 0]), 520 * (0.75 + 0.25 * Math.sin(f.t * 21) * clamp(age - T.snaps)), 7, CLOCKED, 90);
  if (age > T.snaps && age < T.snaps + 4) for (let i = 0; i < 4; i++) f.put('roofDust' + i, 'dust', court(-3 + i * 2, 12.6 - (age - T.snaps) * 1.6, 1 + Math.sin(i * 3)), { size: 1.2 });
  const hit = age - T.hits;
  if (hit > 0 && hit < 5) for (let i = 0; i < 6; i++) f.put('crash' + i, 'dust', court(-12.6 + Math.sin(i * 2) * (1 + hit * 0.6), 0.5 + (i % 3) * 1.1 + hit * 0.25, -3.4 + i * 1.6), { size: 1.6 + hit * 0.5, yaw: i });
  // The court has come up under it. Until the hall is empty that is what they climb over.
  if (hit > 0) for (let i = 0; i < 9; i++) f.put('floorboard' + i, 'plank', court(-8.6 + 0.35 * (i % 3), 0.06 + 0.08 * (i % 3), -2.2 + i * 0.62), { yaw: HALL + 1.2 * Math.sin(i * 5), roll: 0.3 * Math.sin(i * 9), size: 0.8 });
  // What it goes over: a table that is in nobody's way any more.
  if (age > 0.2 && age < T.runs) for (let i = 0; i < 4; i++) f.put('splinter' + i, 'plank', court(-2 + i * 1.4, 0.05, Math.sin(i * 4) * 1.4), { yaw: i * 1.9, size: 0.7 });
  clock(f, at);
}
/** The clock on the broken board still runs. In the dark it is the only light in the hall, and it reads from the seats and from the court. */
function clock(f: Frame, at: (p: Vec3) => Vec3) {
  if (!f.has('clock/run') || !(dark(f) || f.recent('buzzer/zero', 8))) return;
  const zero = f.has('buzzer/zero'), left = zero ? 0 : Math.max(0, Math.ceil(CLOCK - f.age('clock/run')));
  if (zero && f.t % 1 > 0.6) return;
  for (const side of [-1, 1] as const) {
    reads(f, at, left, side);
    f.light('clock' + side, at([side * 4, 0.6, 0]), left <= 10 ? 1500 + 900 * Math.cos(f.t * 6.28) : 1900, 15, CLOCKED, 90);
  }
}
/** Minutes and seconds on one face of the board: -1 west, 1 east, 0 south. `at` takes a point of the board into the world. */
export function reads(f: Frame, at: (p: Vec3) => Vec3, left: number, side: -1 | 0 | 1) {
  // Whoever reads the west side looks east and has the south on their right.
  const place = (x: number, down: number) => at(side ? [side * 2.62, 0.35 - down, -side * x] : [x, 0.35 - down, 2.62]), flat = HALL + (side ? Math.PI / 2 : 0);
  [Math.floor(left / 60), Math.floor((left % 60) / 10), left % 10].forEach((figure, n) => bars.forEach(([x, down, upright], k) => { if (figures[figure] & (1 << k)) f.put(`digit${side}${n}${k}`, upright ? 'segment' : 'segmentShort', place([-1.45, 0.2, 1.4][n] + x * 0.9, down * 0.68), upright ? { yaw: flat - Math.PI / 2, roll: Math.PI / 2, far: 90 } : { yaw: flat, far: 90 }); }));
  for (const s of [-1, 1]) f.put(`colon${side}${s}`, 'segmentShort', place(-0.68, s * 0.3), { size: 0.24, yaw: flat });
}
function night(f: Frame) {
  if (!f.is('dark')) return;
  // Whoever comes in through a door brings his own light, and that is how one sees where.
  const a = f.s.soldiers;
  for (let i = 0, lit = 0; i < a.count && lit < 7; i++) {
    if ((a.unit[i] !== LEVY && a.unit[i] !== SERGEANT) || a.pose?.[i] || a.anim[i] === DEAD || (a.unit[i] === LEVY && a.id[i] % 2)) continue;
    const hand = f.at([a.x[i], a.y[i], a.z[i]], 0.34, 1.62, 0, a.yaw[i]);
    f.put('brand' + a.id[i], 'flame', hand, { size: 1.5 });
    f.light('brandLight' + a.id[i], f.at(hand, 0, 0.3), 260, 6.5, FLAME);
    lit++;
  }
  const flash = f.age('breaker/on');
  if (flash >= 0 && flash < 5) for (const [i, [x, z]] of SHAFTS.entries()) f.light('lamps' + i, court(x, 9, z), 5200 * (flash < 0.4 && f.t % 0.13 < 0.06 ? 0.2 : 1) * (1 - clamp((flash - 4.4) / 0.6)), 17, 0xf4f7ff, 100);
  if (f.active('breaker')) { const at = seat(-26.1, 9.4); f.put('breakerBox', 'control', f.at(at, 0, 1.15), { yaw: HALL + Math.PI / 2, size: 0.9 }); f.light('breakerLamp', f.at(at, 0.4, 1.7), 110, 3, 0x9dff9a); }
  if (f.active('motor')) { const at = seat(-19.4, 7.75); f.put('motorBox', 'control', f.at(at, 0, 0.75), { yaw: HALL + Math.PI, size: 0.7 }); f.light('motorLamp', f.at(at, 0, 1.3), 90, 2.6, 0xffd08a); }
}
/** Eight people who were on the road or at work. They sit on the floor of a pen, then high up in the stand, and at the end nobody sits. */
const FACES = { coach: 'held0', NW0: 'held1', nurse: 'held5', SW0: 'held2', janitor: 'held4', NE0: 'held6', student: 'student', SE0: 'held7' } as const;
function eight(f: Frame) {
  for (const [id, role] of Object.entries(FACES)) {
    const note = f.notes.find((n) => n.key === 'person:' + id), p = f.s.people?.find((q) => q.id === id);
    if (!note || !p) continue;
    note.role = role;
    if (note.pose !== 'wait') continue;
    const penned = f.is('doors', 'pens') && sides.some((s) => f.active('cell/' + s) && held[s].includes(id)), up = !penned && p.position[1] > -36.05 + 3;
    if (penned || up) { note.pose = 'sit'; note.yaw = face(p.position, up ? court(0, 0, 3) : court(0, 0, 0)); }
    // She has the buzzer under both hands.
    else if (id === 'student' && f.is('dark') && Math.hypot(...near(f, id, table)) < 1.3) { note.pose = 'work'; note.yaw = face(p.position, areas.scorer.center); }
  }
}
/** Dust in front of the lower rows, when they go in and when they come out. */
function stands(f: Frame) {
  const shut = f.age('seats/shut'), out = f.age('seats/out');
  if (shut > F.goes && shut < F.shut + 2.5) for (let i = 0; i < 6; i++) f.put('fold' + i, 'dust', court(-17.6 + (i % 2) * 0.8, 0.5 + (i % 3) * 0.9, i < 3 ? 2.2 + i * 2.2 : -5.8 + (i - 3) * 2.2), { size: 1.2 + 0.25 * (shut - F.goes) });
  if (out >= 0.4 && out < 3.5) for (let i = 0; i < 6; i++) f.put('push' + i, 'dust', court(-11 + out * 0.4, 0.4 + (i % 3) * 0.5, i < 3 ? 2.2 + i * 2.2 : -5.8 + (i - 3) * 2.2), { size: 1.2 + out * 0.4 });
}
function doorsOpen(f: Frame) {
  if (!f.has('front/open')) return;
  f.light('doorSun', f.at('front', -1, 1.9), 2300, 13, 0xffd9ae, 130);
  f.light('hallLight', court(16, 5, 0), 1500, 17, 0xfff1dc, 90);
  // Their coats. Nobody asked for them back.
  if (f.has('front/coats') || f.is('star', 'complete')) f.put('coats', 'coats', f.at('star', 0.6, 0, 1.6));
}
export const homeCourt: Score = (f) => {
  if (f.s.course) steel.state = f.s.course;
  eight(f);
  railings(f);
  yard(f);
  prison(f);
  door(f);
  scoreboard(f);
  night(f);
  stands(f);
  doorsOpen(f);
  // The tunnel from the pool: a light at its end, and iron along the walls.
  if (f.is('doors')) f.light('tunnelLight', f.at('passage', 0, 1.74), 420, 8, DAY);
};
