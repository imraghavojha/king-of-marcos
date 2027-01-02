import { LIES } from '../quills.ts';
import { ANIMS, UNITS } from '../../../shared/constants.ts';
import { Course, toLocal, toWorld, type Pose } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { CABLES, CLOCK, F, T } from '../../../../content/missions/06-home-court/board.ts';
import { course } from '../../../../content/missions/06-home-court/pieces.ts';
import { areas, court, fenceAt, HALL, held, inHall, LINE, row, seat, sides, table, WALK, type Side } from '../../../../content/missions/06-home-court/places.ts';
import { BARS, BELT, FIRE, FLIES, HOOP, LEASH, LINE as THROW, PAIR, PHONES, PLACE, ROLLS, SAINT, TUTOR, WALL } from '../../../../content/missions/06-home-court/life.ts';
import { DOOR, GATE, PASSAGE } from '../../../../content/missions/06-home-court/lead.ts';
import { OVERLOOK, POST2 } from '../../../../content/missions/06-home-court/horn.ts';
import { FOOT, HATCH, HORNS, LADDER, ways } from '../../../../content/missions/06-home-court/ladder.ts';
import { LOCKER, NOOK, ONE } from '../../../../content/missions/06-home-court/missing.ts';
import { SHUTS } from '../../../../content/missions/06-home-court/gates.ts';
import { BALLS, things } from '../../../../content/missions/06-home-court/ready.ts';
import { SWITCH } from '../levers.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';
import { along, approach, embrace, since } from '../meet.ts';
import { bars, figures } from '../figures.ts';
import { AISLE, FLOOR, FRONT } from './06-camp.ts';
import { dropped, roofLights, strikes, taut, torches, turned, whip } from './06-fall.ts';

// Grey daylight in shafts, dust, straw on maple, and maroon seats. Then no light at all but a clock and what they carry.
const DAY = 0xcfdcec, FLAME = 0xffa24e, CLOCKED = 0xff6a3c;
const LEVY = UNITS.indexOf('levy'), SERGEANT = UNITS.indexOf('sergeant'), DEAD = ANIMS.indexOf('death');
const steel = new Course(course), BOARD = steel.piece('board');
/** Where the daylight falls in, in hall metres on the floor. */
const SHAFTS = [[-7, -6], [3, 5], [9, -9], [-3, 12]];
/** While somebody still sits behind bars, and while it is night in the hall. */
const EARLY = ['yard', 'doors', 'keys', 'pens'] as const, NIGHT = ['dark', 'zero', 'roof'] as const;
/** A pen with somebody in it. Its lock can be used later than it can be seen. */
const shut = (f: Frame, s: Side) => f.is(...EARLY) && !f.has('pen/' + s.toLowerCase());
const dark = (f: Frame) => f.has('strahan/dark') && !f.has('strahan/power');

/** Railings where people would otherwise go down eight metres, and what lies in the stands round the four aisles. One mesh each, see 06-camp.ts. */
function inStands(f: Frame) {
  f.put('standRails', 'standRails', court(0, 0, 0), { yaw: HALL, far: 60 });
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const yaw = HALL + (s * Math.PI) / 2, foot: Vec3 = [s * FRONT, FLOOR, t * AISLE], right = s * t > 0, piece = s < 0 ? steel.piece(t > 0 ? 'rowsSouth' : 'rowsNorth') : -1;
    f.put(`camp${s}${t}`, right ? 'campRight' : 'campLeft', court(...foot), { yaw, far: 50 });
    // The row's origin is local to the carriage beneath it. Mount the bedding
    // in the row's resting frame so that it shudders and retracts with the wood.
    const rest = court(...foot), pose = piece >= 0 && steel.state.starts[piece] ? steel.poseAt(piece, f.s.tick) : null;
    const at = pose ? toWorld(pose, toLocal(steel.pose(piece, 0), rest)) : rest;
    f.put(`campRows${s}${t}`, pose && !right ? 'campSteps' : right ? 'campRowsRight' : 'campRowsLeft', at, { ...(pose ? turned(pose, yaw - HALL) : { yaw }), far: 50 });
  }
}
/** Two hundred men round their fires, and later the fires alone. */
function yard(f: Frame) {
  if (!f.is(...EARLY, 'roof', 'star')) return;
  const [x, y, z] = areas.camp.center;
  for (const [i, k] of [-2, 0, 2].entries()) {
    f.put('fire' + i, 'blaze', [x - 2.4, y, z + k * 9], { size: 0.9, ground: true, far: 150 });
    f.light('fireLight' + i, [x - 2.4, y + 1.1, z + k * 9], 420, 11, FLAME, 150);
  }
  const cart = f.at('dock', 2.4, 0, 2.3);
  f.put('breadCart', 'cart', cart, { yaw: HALL });
  for (const i of [0, 1, 2]) f.put('loaf' + i, 'meal', f.at(cart, -0.3 + i * 0.3, 1.42, i % 2 ? 0.2 : -0.2, HALL), { yaw: i, size: 1.3 });
}
/** They have the horn and take it west along the lane, to where it can be heard. */
function heads(f: Frame) {
  const goal = f.s.objective?.target;
  return !!(f.is('yard') && f.has('horn/have') && goal && Math.hypot(goal[0] - OVERLOOK[0], goal[2] - OVERLOOK[2]) < 1);
}
/** The way leads out of the hall. Then it is no longer the brightest place there is. */
const away = (f: Frame) => f.is('out') || (f.is('missing') && !f.has('one/breathes'));
function prison(f: Frame) {
  // The dust hangs in the light and nowhere else.
  const trodden = f.is('board') && !!steel.state.starts[BOARD];
  // Through the north doors the hall draws whoever carries the horn past it.
  const west = heads(f);
  if (!dark(f) && !f.from('star') && !trodden) SHAFTS.forEach(([x, z], i) => {
    f.light('shaft' + i, court(x + 1.5, 6.5, z), away(f) ? 1500 - 1440 * clamp(f.elapsed / 3) : west || (f.is('keys') && loose(f)) ? 260 : 1500, 9, DAY, 90);
    for (let k = 0; k < 4; k++) { const u = (f.t * 0.03 + k * 0.25 + i * 0.13) % 1; f.put(`mote${i}${k}`, 'dust', court(x + 2.6 * (1 - u) + Math.sin(k * 2 + u * 3) * 0.7, 0.4 + (1 - u) * 6.5, z + Math.cos(k * 1.7 + u * 2)), { size: 0.34 + 0.1 * k, yaw: k }); }
  });
  if (!trodden) for (let i = 0; i < 12; i++) { const k = gate(i % 4); f.put('straw' + i, 'straw', court(k[0] * (1 + 0.12 * (i % 3)), 0.01, k[2] * (1 + 0.1 * ((i * 2) % 3)) + Math.sin(i * 5) * 0.8), { yaw: i * 1.3, size: 1.1 }); }
  for (const s of sides) {
    const id = 'cell/' + s, p = f.at(`gate${s}`), west = s.endsWith('W') ? 1 : -1;
    const yaw = Math.PI / 2 + HALL + (west === 1 ? 0 : Math.PI), at = f.at(p, -1.08 * west, 1.13, 0.036 * west);
    if (shut(f, s)) {
      f.put(id, 'penLock', f.at(at, 0, 0, -0.03, yaw), { yaw: yaw + Math.PI });
      f.light(id + '-lamp', f.at(at, 0, 0.51, 0.43, yaw), 162, 3.2);
    } else if (f.has(`pen/${s.toLowerCase()}`)) {
      // The lock hangs open on its gate and goes along with it, and the chain falls down. Whoever comes in later finds it so.
      const slid = steel.piece('pen' + s), u = clamp(f.age(`pen/${s.toLowerCase()}`) / 0.45);
      if (!steel.state.gone.includes(slid)) f.put(id + '-open', 'penLock', toWorld(steel.poseAt(slid, f.s.tick), toLocal(steel.pose(slid, 0), f.at(at, 0, 0, -0.03, yaw))), { yaw: yaw + Math.PI });
      f.put(id + '-link', 'chainLink', f.at(p, -0.9 * west, 0.03 + 1.05 * (1 - u * u), 0.3), { yaw: west });
      if (f.recent(`pen/${s.toLowerCase()}`, 2.5)) f.put(id + '-dust', 'dust', f.at(p, 0, 0.8), { size: 0.7 + f.age(`pen/${s.toLowerCase()}`) * 0.4 });
    }
  }
  for (const s of sides) f.put('penFence' + s, 'penFence', fenceAt(s), { yaw: HALL + Math.PI / 2 });
  // Their bowls, for as long as they have a table.
  if (!steel.state.starts[BOARD] && f.is(...EARLY, 'board')) for (const s of [-1, 1]) for (const [i, x] of [-2.72, -1, 0.9, 2.78].entries()) if (!steel.state.gone.includes(steel.piece('bench' + Math.round((s * x) / 2.6)))) f.put('soup' + s + i, i === 2 ? 'soupBowlEmpty' : 'soupBowl', court(s * x, 0.91, s * 0.41), { yaw: x, far: 40 });
  scorer(f);
}
const gate = (k: number): Vec3 => [[-1, 0, -6.6], [-1, 0, 6.8], [1.2, 0, -8.8], [1.2, 0, 8.6]][k] as Vec3;
/** The box with the horn in it. In the book lie the names of everybody who sits here. */
function scorer(f: Frame) {
  const desk = f.at('scorer'), yaw = HALL;
  f.put('lectern', 'table', desk, { size: 1.14, yaw });
  if (!dark(f)) f.light('courtTable', f.at(desk, 0, 2.45), away(f) ? 30 : 260, 5, 0xffdebb);
  const paper = f.at(desk, 0.5, 0.923, 0.1, yaw), reads = f.is(...EARLY) && f.t % 9 < 2.4;
  if (!f.has('names/book')) f.put('list', 'ledger', paper, { yaw });
  f.put('quill', 'quill', f.at(paper, reads ? 0.08 : 0.16, reads ? 0.04 : 0.01), { roll: LIES, writes: reads });
  const box = f.at(desk, -0.35, 0.92, 0.05, yaw), pressed = f.recent('buzzer/on', 0.6) || (f.has('student/leans') && Math.hypot(...near(f, 'student', table)) < 1.3);
  f.put('scoringBox', 'scorerBox', box, { yaw });
  f.put('buzzerKnob', 'buzzerButton', f.at(box, 0, pressed ? 0.146 : 0.16, 0.03, yaw), { yaw });
  if (f.active('buzzer')) f.light('signal', f.at(box, 0, 0.7), pressed ? 420 : 90 + 50 * Math.cos(5 * f.t), pressed ? 7 : 3, 0xff5434);
}
const near = (f: Frame, id: string, to: Vec3): [number, number] => { const p = f.s.people?.find((q) => q.id === id)?.position; return p ? [p[0] - to[0], p[2] - to[2]] : [99, 99]; };

/** The loading door and what hits it. */
function door(f: Frame) {
  if (f.is('ready', 'board') && !f.has('dock/breaks')) {
    const jolt = f.recent('dock/ram', 1.2) ? 0.12 * Math.sin(f.age('dock/ram') * 25) * (1 - f.age('dock/ram') / 1.2) : 0;
    // Two roof beams from one side of the opening to the other, in the hooks of two posts.
    for (const y of [0.5, 1.25]) f.put('bar' + y, 'longBar', f.at('dock', 0.4 + jolt, 1.1 * y), { yaw: HALL - Math.PI / 2, size: 1.1 });
    for (const s of [-1, 1]) f.put('barPost' + s, 'barStand', f.at('dock', 0.31, 0, s * 2.1, HALL), { yaw: HALL - Math.PI / 2, size: 1.1 });
  }
  // The first of them do not wait for the rest of the door.
  if (f.has('siege/door') && f.is('board') && !f.has('dock/breaks')) f.put('split', 'plank', f.at('dock', 1.6, 0.06, -0.7), { yaw: 0.7, size: 0.8 });
  if (f.recent('siege/door', 2)) f.put('splitDust', 'dust', f.at('dock', 0.8, 1.2 - f.age('siege/door') * 0.5), { yaw: HALL });
  if (f.recent('dock/ram', 1.8) || f.recent('dock/breaks', 3)) f.put('lintel', 'dust', f.at('dock', 0.3, 2.4 - Math.max(0, f.has('dock/breaks') ? f.age('dock/breaks') : f.age('dock/ram')) * 0.9), { yaw: HALL });
  if (f.has('dock/breaks') && f.is('board', 'dark')) for (const s of [-1, 1]) f.put('shattered' + s, 'plank', f.at('dock', 1.4 + s * 0.5, 0.06, s * 1.1), { yaw: s * 0.5 + 0.8, size: 0.9 });
  if (f.has('front/locked')) { f.put('frontBar', 'doorChain', f.at('front', -0.7, 1.2, 0.05), { yaw: HALL + Math.PI / 2 }); }
  // A lamp at the head of both stairs. That is all there is to show the way.
  if (f.is('board')) for (const s of [-1, 1]) f.lamp('landing' + s, court(s * 24.9, WALK, LINE - 0.5), true, 260);
}
/** Four tons, and what is left of the ropes. The board itself is a piece of the course. */
function scoreboard(f: Frame) {
  const start = steel.state.starts[BOARD], age = start ? Math.max(0, (f.s.tick - start) / 30) : 0, pose = steel.poseAt(BOARD, f.s.tick), at = (p: Vec3) => toWorld(pose, p);
  roofLights(f, age, dark(f));
  if (!start) { seconds(f); if (!dark(f)) f.light('boardGlow', court(0, 7.6, 0), 520, 9, CLOCKED, 90); return; }
  if (f.is('board', 'dark')) { dropped(f, age); strikes(f, age - T.hits, pose, at); }
  if (f.is('board')) torches(f, age);
  // One after another they come loose and hang from the roof.
  ([[-2.3, 2.3, T.snaps], [-2.3, -2.3, T.tears], [2.3, 2.3, T.drops], [2.3, -2.3, T.hits]] as const).forEach(([x, z, t], i) => {
    if (age < t) {
      // On the truss it slides along with the board once that runs.
      const low = at([x, 1.95, z]), h = inHall(low), along = clamp((age - T.swings) / 0.4);
      taut(f, i, court(x + (h[0] - x) * along, 13.4, z + (h[2] - z) * along), low);
      return;
    }
    const u = age - t;
    whip(f, i, x, z, u);
    if (u < 0.5) f.light('snap' + i, court(x, 12.6, z), 1600 * (1 - u * 2), 9, 0xffe2b0);
  });
  // The one they can shoot now is worn through half way: it glows, and it spits.
  for (const cable of CABLES) if (f.active(cable.id)) {
    const p = court(...cable.at), beat = f.t % 0.9;
    f.light('worn', p, 2200 + 1200 * Math.abs(Math.sin(f.t * 9)), 8, 0xffb457, 90);
    if (beat < 0.45) f.put('wornSparks' + (Math.floor(f.t / 0.9) % 2), 'sparks', p, { size: 2.6, far: 90 });
    f.put('wornGlow', 'flame', f.at(p, 0, -0.2), { size: 1.3 + 0.1 * Math.sin(f.t * 17), far: 90 });
  }
  if (age < T.lies && !dark(f)) for (const i of [-1, 1]) f.light('faces' + i, at([i * 3.2, 0, 0]), 520 * (0.75 + 0.25 * Math.sin(f.t * 21) * clamp(age - T.snaps)), 7, CLOCKED, 90);
  if (age > T.snaps && age < T.snaps + 4) for (let i = 0; i < 4; i++) f.put('roofDust' + i, 'dust', court(-3 + i * 2, 12.6 - (age - T.snaps) * 1.6, 1 + Math.sin(i * 3)), { size: 1.2 });
  const hit = age - T.hits;
  // The court has come up under it. Until the hall is empty that is what they climb over.
  if (hit > 0) for (let i = 0; i < 9; i++) f.put('floorboard' + i, 'plank', court(-7.7 + 0.35 * (i % 3), 0.06 + 0.08 * (i % 3), -2.2 + i * 0.62), { yaw: HALL + 1.2 * Math.sin(i * 5), roll: 0.3 * Math.sin(i * 9), size: 0.8 });
  // What it goes over: a table that is in nobody's way any more.
  if (age > 0.2 && age < T.runs) for (let i = 0; i < 4; i++) f.put('splinter' + i, 'plank', court(-2 + i * 1.4, 0.05, Math.sin(i * 4) * 1.4), { yaw: i * 1.9, size: 0.7 });
  clock(f, at);
}
/** The clock on the broken board still runs. In the dark it is the only light in the hall, and it reads from the seats and from the court. */
function clock(f: Frame, at: (p: Vec3) => Vec3) {
  if (!f.has('clock/run') || !(dark(f) || f.recent('buzzer/zero', 8))) return seconds(f);
  // Whoever holds the buzzer long enough is there before the clock. Then it reads zero, as he hears.
  const zero = f.has('buzzer/zero'), left = zero || f.has('zero/nothing') ? 0 : Math.max(0, Math.ceil(CLOCK - f.age('clock/run')));
  if (zero && f.t % 1 > 0.6) return seconds(f);
  seconds(f, left);
  for (const side of [-1, 1] as const) {
    reads(f, at, left, side, steel.poseAt(BOARD, f.s.tick));
    f.light('clock' + side, at([side * 4, 0.6, 0]), left <= 10 ? 1500 + 900 * Math.cos(f.t * 6.28) : 1900, 15, CLOCKED, 90);
  }
}
/** Over each basket, to +z of the hall and to -z: the middle of the clock there. It covers the one painted on the building. */
const OVER = [-1, 1].map((s) => ({ s, at: court(0, 4.59, s * 13.59) }));
/** The seconds left, on three sides of both. The board lies askew with its faces to east and west, and whoever fought in the stands never saw it count. */
function seconds(f: Frame, left?: number) {
  for (const { s, at } of OVER) {
    const faces = s < 0 ? 0 : Math.PI;
    f.put('over' + s, 'shotClock', at, { yaw: HALL + faces, far: 90 });
    if (left === undefined) continue;
    for (const [i, [turn, out]] of ([[0, 0.47], [Math.PI / 2, 0.6], [-Math.PI / 2, 0.6]] as const).entries()) {
      const a = HALL + faces + turn;
      [Math.floor(left / 10), left % 10].forEach((n, k) => { const x = (k - 0.5) * 0.46; f.put(`over${s}${i}${k}`, `figure${n as 0}`, [at[0] + Math.sin(a) * out + Math.cos(a) * x, at[1], at[2] + Math.cos(a) * out - Math.sin(a) * x], { yaw: a, far: 90 }); });
    }
    f.light('overGlow' + s, [at[0], at[1] - 0.2, at[2] - s * 1.6], left <= 10 ? 800 + 500 * Math.cos(f.t * 6.28) : 1000, 12, CLOCKED, 90);
  }
}
/** Minutes and seconds on one face of the board: -1 west, 1 east, 0 south. `at` takes a point of the board into the world. */
export function reads(f: Frame, at: (p: Vec3) => Vec3, left: number, side: -1 | 0 | 1, pose?: Pose) {
  // Whoever reads the west side looks east and has the south on their right.
  const place = (x: number, down: number) => at(side ? [side * 2.62, 0.35 - down, -side * x] : [x, 0.35 - down, 2.62]), flat = HALL + (side ? Math.PI / 2 : 0), lies = (yaw: number, roll = 0) => (pose ? turned(pose, yaw - HALL, 0, roll) : { yaw, ...(roll && { roll }) });
  [Math.floor(left / 60), Math.floor((left % 60) / 10), left % 10].forEach((figure, n) => bars.forEach(([x, down, upright], k) => { if (figures[figure] & (1 << k)) f.put(`digit${side}${n}${k}`, upright ? 'segment' : 'segmentShort', place([-1.45, 0.2, 1.4][n] + x * 0.9, down * 0.68), upright ? { ...lies(flat - Math.PI / 2, Math.PI / 2), far: 90 } : { ...lies(flat), far: 90 }); }));
  for (const s of [-1, 1]) f.put(`colon${side}${s}`, 'segmentShort', place(-0.68, s * 0.3), { size: 0.24, ...lies(flat) });
}
function night(f: Frame) {
  // Both stay where they are, used or not. Only their lamps say when they do something.
  const turn = HALL - Math.PI / 2, [lights, rows] = [seat(-26.1, 9.4), seat(-19.4, 7.75)];
  f.put('breakerBox', 'lightSwitch', lights, { yaw: turn }); f.put('motorBox', 'motorSwitch', rows, { yaw: turn });
  f.handled('breakerLever', 'switchLever', { use: 'breaker', done: f.has('breaker/on') && f.age('breaker/on') < 5, ...SWITCH, pose: (k) => ({ position: f.at(lights, 0.01, 1.38, -0.147, turn), yaw: turn, pitch: 0.9 - 1.8 * k }) });
  if (!f.is(...NIGHT)) return;
  // Whoever comes in through a door brings his own light, and that is how one sees where.
  const a = f.s.soldiers;
  for (let i = 0, lit = 0; i < a.count && lit < 7; i++) {
    if ((a.unit[i] !== LEVY && a.unit[i] !== SERGEANT) || (a.pose?.[i] && f.is('dark')) || a.anim[i] === DEAD || (a.unit[i] === LEVY && a.id[i] % 2)) continue;
    const hand = f.at([a.x[i], a.y[i], a.z[i]], 0.34, 1.62, 0, a.yaw[i]);
    f.put('brand' + a.id[i], 'flame', hand, { size: 1.5 });
    f.light('brandLight' + a.id[i], f.at(hand, 0, 0.3), 260, 6.5, FLAME);
    lit++;
  }
  const flash = f.age('breaker/on');
  if (flash >= 0 && flash < 5) for (const [i, [x, z]] of SHAFTS.entries()) f.light('lamps' + i, court(x, 9, z), 5200 * (flash < 0.4 && f.t % 0.13 < 0.06 ? 0.2 : 1) * (1 - clamp((flash - 4.4) / 0.6)), 17, 0xf4f7ff, 100);
  // Used up they are dimmer, but not dark: he still stands there with his hand on it.
  const dims = (cue: string, full: number) => (f.has(cue) ? full * (1 - 0.6 * clamp(f.age(cue) - 0.5)) : 0.4 * full);
  f.light('breakerLamp', f.at(lights, 0.4, 1.7), f.active('breaker') ? 110 : dims('breaker/on', 110), 3, 0x9dff9a);
  f.light('motorLamp', f.at(rows, 0, 1.3), f.active('motor') ? 90 : dims('rows/out', 90), 2.6, 0xffd08a);
}
/** Eight people who were on the road or at work. They sit on the floor of a pen, then high up in the stand, and at the end nobody sits. */
const FACES = { father: 'elder', mascot: 'someone', coach: 'held0', NW0: 'held1', nurse: 'held5', SW0: 'held2', janitor: 'held4', NE0: 'held6', student: 'student', SE0: 'held7' } as const;
function eight(f: Frame) {
  for (const [id, role] of Object.entries(FACES)) {
    const note = f.notes.find((n) => n.key === 'person:' + id), p = f.s.people?.find((q) => q.id === id);
    if (!note || !p) continue;
    note.role = role;
    if (small(f, id, note, p.position) || note.pose !== 'wait') continue;
    // On the floor behind the lockers, until he has what he came for.
    if (id === ONE && f.is('missing') && !f.has('one/breathes')) { note.pose = 'breathless'; note.yaw = face(p.position, LOCKER); continue; }
    const penned = sides.some((s) => shut(f, s) && held[s].includes(id)), up = !penned && p.position[1] > -36.05 + 3;
    // The keys lie on the floor. From every pen one arm shows where.
    if (penned && f.is('keys') && id === held[sides.find((s) => held[s].includes(id))!][0] && loose(f)) { note.pose = 'point'; note.yaw = face(p.position, f.at('keys')); }
    else if (penned || up) { note.pose = up ? 'sit' : 'floor'; note.yaw = face(p.position, up ? court(0, 0, 3) : court(0, 0, 0)); }
    // She has the buzzer under both hands.
    else if (id === 'student' && f.is('dark') && Math.hypot(...near(f, id, table)) < 1.3) { note.pose = 'work'; note.yaw = face(p.position, areas.scorer.center); }
  }
}
/** In front of the open doors two pairs find each other. They are metres apart when the line says so, and walk the rest. tools/characters/people */
function embraces(f: Frame) {
  const who = (id: string) => f.notes.find((n) => n.key === 'person:' + id), father = who('father'), student = who('student'), [asks, says] = PAIR.map(who);
  if (f.has('father/meets') && father && student) embrace(f, 'father', father, student);
  if (!f.has('ring/asks') || !asks || !says) return;
  // One kneels an arm's length away. The other needs four seconds for one word.
  if (approach(f, 'ring', asks, says, 0.85, 1.9) < 0) return;
  asks.pose = f.has('ring/yes') ? 'hug' : 'tend';
  says.pose = f.has('ring/yes') ? 'hug' : 'mouth';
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
// ---- Small things, see life.ts. Whoever walks past sees them, and nobody has to.
type Note = Frame['notes'][number];
const close = (f: Frame, to: Vec3, far: number) => f.s.players.some((p) => Math.hypot(p.position[0] - to[0], p.position[2] - to[2]) < far);
const apart = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** What somebody does who has something of his own to do just now. True if that settles it. */
function small(f: Frame, id: string, note: Note, at: Vec3): boolean {
  const still = note.pose === 'wait', as = (pose: Note['pose'], to?: Vec3) => { note.pose = pose; if (to) note.yaw = face(at, to); return true; };
  if (id === 'father') {
    if (f.has('father/meets')) return true;
    if (!still) { if (note.pose === 'walk' && f.active('coat')) note.pose = 'bag'; return true; }
    if (f.recent('father/hides', 40)) return as('cower');
    if (f.recent('father/turned', 5)) return as(f.age('father/turned') < 2.5 ? 'talk' : 'despair', areas.passage.center);
    if (f.recent('father/writes', 7)) return as('write', areas.passage.center);
    if (f.recent('father/gives', 5)) return as('talk');
    return as(apart(at, WALL) < 2 ? 'cold' : 'wait', areas.passage.center);
  }
  if (id === 'mascot') {
    if (f.recent('saint/bolts', 30) || (f.has('saint/speaks') && !still)) return true;
    if (f.recent('saint/speaks', 3)) return as('breathless');
    return apart(at, SAINT) > 2 || as(f.has('saint/eats') && !(f.has('saint/still') && f.age('saint/still') < f.age('saint/eats')) ? 'eat' : 'sit', areas.weights.center);
  }
  if (!still) return false;
  // He shows it with both hands, and when the other has gone he makes another stroke on the floor.
  if (id === PAIR[0] && f.active('cell/NW') && f.recent('laces/up', 12)) return as('talk', BARS);
  if (id === PAIR[0] && f.active('cell/NW') && f.recent('laces/count', 5)) return as('work', TUTOR);
  return false;
}
function inHouse(f: Frame) {
  if (f.is(...EARLY) && close(f, TUTOR, 46)) {
    // Fourteen strokes and a gap, fourteen strokes and a gap.
    const n = Math.min(42, 14 + 14 * Math.floor(f.elapsed / 34));
    for (let i = 0; i < n; i++) f.put('stroke' + i, 'chalkTick', f.at(TUTOR, 0.5 + 0.055 * (i % 14), 0.001, 0.9 + 0.2 * Math.floor(i / 14)), { yaw: HALL + Math.PI / 2, size: 1.1 });
    if (f.recent('laces/up', 12)) f.put('lace', 'shoeLace', f.at(BARS, 0.45, 1.15, 0), { yaw: HALL + Math.PI / 2 + 0.2 * Math.sin(f.t * 4), size: 1.3 });
    if (f.recent('laces/falls', 14)) f.put('knot', 'shoeLace', f.at(BARS, 0.2, 0.02, 0.2), { yaw: HALL, pitch: Math.PI / 2, size: 1.3 });
  }
  // Half a court, a helmet in the net, and what it stood at.
  if (!f.is(...NIGHT) && close(f, HOOP, 50)) {
    const down = f.age('ball/helmet'), y = down < 0 ? HOOP[1] - 0.32 : Math.max(-35.9, HOOP[1] - 0.32 - 4.9 * down * down);
    f.put('stake', 'helmet', [HOOP[0] + (down < 0 ? 0 : Math.min(0.8, down)), y, HOOP[2] - (down < 0 ? 0 : Math.min(0.5, down * 0.6))], { pitch: down < 0 ? 2.8 : Math.min(3.1, 2.8 + down), yaw: 0.4 });
    if (!steel.state.starts[BOARD]) for (let i = 0; i < 20; i++) f.put('score' + i, 'chalkTick', court(2.2 + 0.09 * (i % 11), 0.001, i < 11 ? 9.4 : 9.8), { yaw: HALL + Math.PI / 2, size: 2 });
  }
  const goes = f.age('ball/goes'), misses = f.age('ball/misses'), hit = goes >= 0 && (misses < 0 || goes < misses), t = hit ? goes : misses;
  if (!f.is('yard', 'doors')) {
    if (t >= 0 && t < FLIES) { const u = t / FLIES, p = mix([THROW[0], THROW[1] + 1.7, THROW[2]], [HOOP[0] + (hit ? 0 : 0.27), HOOP[1], HOOP[2] - (hit ? 0 : 0.2)], u); f.put('ballFlies', 'basketball', [p[0], p[1] + 5.2 * u * (1 - u), p[2]], { pitch: -t * 9 }); }
    else if (t >= FLIES && t < ROLLS) { const u = clamp((t - FLIES) / (ROLLS - FLIES)), p = mix(HOOP, THROW, u), fall = t - FLIES; f.put('ballRolls', 'basketball', [p[0], Math.max(-35.93 + 0.9 * Math.abs(Math.sin(fall * 6)) * Math.exp(-fall * 2), HOOP[1] - 4.9 * fall * fall), p[2]], { pitch: t * 7 }); }
    else if (!(f.id === 'board' && !!steel.state.starts[BOARD])) f.put('ball', 'basketball', [THROW[0], -35.93, THROW[2]], { yaw: 0.6 });
  }
  // Two seats with coats on them. They have not been back since.
  if (!f.is('yard', 'doors', 'star')) {
    for (const s of [0, 1]) f.put('seatCoat' + s, 'looseCoat', f.at(seat(-23.9, -2.7 + s * 0.62), 0, 0.84), { yaw: HALL - Math.PI / 2 });
    f.put('banner', 'bannerRoll', f.at(seat(-23, -1.1), 0, 0.01), { yaw: HALL + Math.PI / 2 + 0.12 });
    f.put('seatCup', 'tinMug', f.at(seat(-23.2, -3.1), 0, 0.02));
    if (f.active('ringBox')) { f.put('ringCase', 'ringCase', f.at('ringBox', 0, -0.12), { yaw: 1.1 }); f.light('ringShine', f.at('ringBox', 0.1, 0.3), 26, 1.3, 0xfff0cf); }
  }
  // What they took back: each of them holds one up. That many small lights, high in the stand.
  if (f.has('phones/have') && f.is(...NIGHT)) Object.keys(FACES).slice(2).forEach((id, i) => {
    const p = f.s.people?.find((q) => q.id === id)?.position;
    if (!p) return;
    const note = f.notes.find((n) => n.key === 'person:' + id);
    if (!note) return;
    // In the right hand, at the height of the eyes, the screen to the face. It hung beside the shoulder.
    const at = f.at(p, 0.2, note.pose === 'sit' ? 1.12 : 1.42, -0.36, note.yaw);
    f.put('heldPhone' + i, 'takenPhoneLit', at, { pitch: 1.25, yaw: note.yaw });
    if (note.pose === 'sit' || note.pose === 'wait') note.rightHand = at;
    if (i % 2 === 0) f.light('heldLight' + i, f.at(p, 0.5, 1.2, 0.5), 60, 3.4, 0xcfe6ff);
  });
  if (f.recent('ring/asks', 60)) { const p = f.s.people?.find((q) => q.id === PAIR[1])?.position; if (p) f.light('ringLight', f.at(p, 0, 1.3), 30, 1.6, 0xfff0cf); }
}
/** South of the hall: a road that stands still, and a saint. */
function south(f: Frame) {
  if (f.is(...NIGHT, 'star') || !close(f, BELT, 45)) return;
  const stopped = f.has('mill/arrived') || f.has('mill/empty'), slow = f.recent('mill/slows', 6) ? 0.5 : 1, run = stopped ? 0.3 : (f.t * 0.9 * slow) % 0.36;
  // He looks towards +z. Its feet are let into the floor, so that he does not walk in the belt up to his ankles.
  const mill = f.at(BELT, 0, -0.1), figures = f.has('mill/arrived') ? 'treadFiguresDone' : 'treadFigures';
  f.put('belt', 'treadmill', mill, { yaw: Math.PI });
  f.put('beltMarks', 'treadMarks', f.at(mill, 0, 0, run, Math.PI), { yaw: Math.PI });
  f.put('beltBox', figures, mill, { yaw: Math.PI });
  f.light('beltLamp', f.at(BELT, 0, 1.6, 0.8), stopped ? 34 : 70, 2.2, stopped ? 0xff6a3c : 0x8dffa8);
  // One loaf for every visit, until he is alone.
  const him = f.s.people?.find((q) => q.id === 'mascot'), at = him?.position, bitten = f.has('saint/eats') && (!f.has('saint/bread') || f.age('saint/eats') < f.age('saint/bread'));
  for (const s of [-1, 1]) { f.put('candle' + s, 'lamp', f.at(SAINT, -1.1, 0, s * 0.75), { size: 0.7 }); f.put('candleFlame' + s, 'flame', f.at(SAINT, -1.1, 0.14, s * 0.75), { size: 0.7 }); }
  f.light('candles', f.at(SAINT, -1.2, 0.8), 90, 4, FLAME);
  if (f.has('saint/bread')) f.put('offering', bitten ? 'breadSlice' : 'loaf', f.at(SAINT, -1, 0.01, 0), { yaw: 0.3 });
  f.put('saintSeat', 'crate', f.at(SAINT, 0.1, 0), { yaw: Math.PI / 2, size: 0.92 });
  if (!at) return;
  const looks = f.notes.find((n) => n.key === 'person:mascot')?.yaw ?? Math.PI / 2, fled = f.age('saint/bolts'), sits = apart(at, SAINT) < 1.4 && !f.has('saint/speaks');
  // The head is a basketball, half a metre across. When he runs it stays behind.
  if (fled >= 0) f.put('saintHead', 'mascotHead', f.at(SAINT, -Math.min(2.6, fled * 1.5), 0.27), { roll: Math.min(5, fled * 3) });
  else f.put('saintHead', 'mascotHead', f.at(at, 0, (sits ? 1.3 : 1.72) + (bitten && !f.recent('saint/still', 9) && sits ? 0.2 : 0)), { yaw: sits ? Math.PI / 2 : looks + 0.2 * Math.sin(f.t * 5) });
}
function inFront(f: Frame) {
  if (f.active('coat')) f.put('coatParcel', 'parcel', f.at('coat', -0.25, 0.1, 0.1), { yaw: 0.4 });
  if (f.has('father/hides') && !f.has('father/gives') && !f.is('star')) f.put('coatNote', 'paper', f.at(WALL, 0.5, 0.01, -0.4), { yaw: 1 });
  if (f.is(...EARLY, 'out') && close(f, PHONES, 34)) {
    const box: Vec3 = [PHONES[0], -36.1, PHONES[2]], taken = f.has('phones/have');
    f.put('phoneBox', 'crate', box, { yaw: 0.2, size: 0.9 });
    const lit = [0, 1, 2, 3, 4, 5, 6, 7].find((i) => f.recent('phones/lights/' + i, 7)) ?? -1, covered = f.recent('phones/covers', 5);
    if (!taken) for (let i = 0; i < 8; i++) f.put('taken' + i, i === lit && !covered ? 'takenPhoneLit' : 'takenPhone', f.at(box, -0.27 + 0.18 * (i % 4), 0.45, i < 4 ? -0.11 : 0.11, 0.2), { yaw: 0.2 + 0.4 * Math.sin(i * 5) + (i === lit && !covered ? 0.05 * Math.sin(f.t * 60) : 0) });
    if (!taken && lit >= 0) f.light('taken', f.at(box, 0, 0.75), covered ? 14 : 80, covered ? 1 : 2.8, 0xcfe6ff);
    if (covered && !taken) f.put('overIt', 'helmet', f.at(box, -0.27 + 0.18 * (lit % 4), 0.47, lit < 4 ? -0.11 : 0.11, 0.2));
  }
  // From the yard the tunnel is straight ahead, but the basket is
  // around the corner. Leave the lanterns in place after the pickup.
  const finding = f.is('yard') && !f.has('horn/have');
  // From the middle of the bowl the stands and concourse hide the yard.
  // Keep the approach lit for anyone still outside, on the roof or near a door.
  const outside = f.s.players.some(({ position }) => {
    const [x, y, z] = inHall(position);
    return Math.abs(x) >= 23 || Math.abs(z) >= 15 || y >= 13;
  });
  if (outside && close(f, FIRE, 75)) {
    f.lamp('yardTurn', [630, -36.11, 146], true, finding ? 430 : 95);
    f.lamp('yardSide', [628, -36.11, 140], true, finding ? 460 : 95);
    // Beyond both gates, where rounding the corner brings the fire into view.
    f.lamp('yardEnd', [628, -36.11, 112], true, finding ? 510 : 95);
  }
  // “End of the lane.” The west end is hidden by the hall from the
  // empty post. Only light this way once both horns have been collected
  // and the party is heading west, never on the trip round to the north.
  if (outside && close(f, [600, -36.11, 111], 85)) {
    const west = heads(f);
    const coming = west && f.s.players.some(p => p.health > 0 && p.position[0] > 611);
    f.lamp('laneBend', [612, -36.11, 111], true, coming ? 570 : 55);
    f.lamp('laneHalf', [592, -36.11, 111.4], true, west ? 660 : 55);
    f.lamp('laneEnd', [573.75, -36.11, 111.75], true, west ? 760 : 55);
  }
  if (f.is(...EARLY) && close(f, FIRE, 50)) {
    f.put('drying', 'dryingBasket', FIRE, { ground: true, size: 0.8 });
    f.put('dryingFire', 'torchFire', f.at(FIRE, 0, 1), { size: 0.5 });
    f.light('dryingLight', f.at(FIRE, 0, 1.6), finding ? 720 : 260, 7, FLAME);
    // Both use the same ground sample. The strap stays on the peg while it dries and until somebody takes it.
    const foot = f.at('horn', 0, -0.9);
    f.put('hornPost', 'hornStake', foot, { ground: true });
    if (!f.has('horn/have')) f.put('hornItself', 'hungHorn', foot, { ground: true });
    if (f.recent('horn/hangs', 20)) for (let k = 0; k < 2; k++) { const u = (f.t * 0.4 + k * 0.5) % 1; f.put('hornSteam' + k, 'steam', f.at('horn', 0, 0.5 + u * 0.5), { size: 0.3 + u * 0.3 }); }
  }
  // The other one, on the wall of the north side. And whoever has one of them carries it, and holds it up when it is time.
  if (f.is(...EARLY) && close(f, POST2, 50) && f.s.players.length > 1) {
    const foot = f.at(POST2, 0, -0.9);
    f.put('hornPost2', 'hornStake', foot, { ground: true });
    if (!f.has('horn/have2')) {
      f.put('hornItself2', 'hungHorn', foot, { ground: true });
      f.light('hornLight2', f.at(POST2, -0.4, 0.9), 160, 5, FLAME);
    }
  }
  // Who has it on his back said the simulation last.
  for (const [n, id] of ['blow', 'blow2'].entries()) {
    let by = -1, age = Infinity; for (const p of f.s.players) { const a = f.age(`horn/on/${n * 10 + p.id}`); if (a >= 0 && a < age) { by = p.id; age = a; } }
    if (by >= 0 && f.is(...EARLY)) f.blown('carried' + n, 'oxHorn', id, { by, grip: [0.09, -0.385, 0], tip: [0.212, -0.193, -0.008] });
  }
  // He comes back every time, so they have tied him up. A bowl nobody has filled.
  if (close(f, LEASH, 46) && f.is(...EARLY, 'board')) {
    f.put('leashPost', 'post', LEASH, { size: 0.7 });
    f.put('leashBowl', 'dogBowl', f.at(LEASH, -0.2, 0.01, 0.9));
    if (!f.has('hound/free')) f.put('leashRope', 'dogLeash', f.at(LEASH, 0, 0.7, 0), { yaw: 1.25 });
    if (f.recent('hound/scratches', 2)) f.put('scratches', 'dust', f.at(LEASH, -1.6, 0.15, 0.7), { size: 0.18 });
  }
  if (f.has('hound/up') && !f.is('star')) f.put('houndRug', 'groundBlanket', f.at(PLACE, 0, 0.01), { size: 0.7 });
}
// ---- The long evening: the ring of keys, the way out by the pool, what one prepares, and the roof.
/** Thrown down, or he fell with them, or somebody has dropped them before the table: 15 cm above the court, and on his belt 90. */
const loose = (f: Frame) => f.active('keys') && !f.has('keys/have') && (f.has('keys/thrown') || f.at('keys')[1] < -35.6);
/** On his belt, and it swings when he gets up. */
function ring(f: Frame) {
  if (!f.is(...EARLY) || f.has('keys/have')) return;
  const lies = loose(f), swing = f.recent('keys/rattle', 40) && !lies ? 0.4 * Math.sin(f.t * 11) : 0;
  f.put('keyRing', 'gaolKeys', f.at('keys', 0.2, lies ? -0.13 : 0.05, 0.12), { pitch: lies ? 1.5 : 0, roll: swing });
  // Seventeen centimetres of iron on the floor of a hall, and four shafts of daylight that led past it: now the brightest one falls there.
  if (lies && f.is('keys')) {
    // From five metres up, or the pens hide it from half the court.
    f.light('keyShaft', f.at('keys', 0.2, 4.85, 0.12), 4200, 8, DAY, 90);
    for (let k = 0; k < 5; k++) { const u = (f.t * 0.04 + k / 5) % 1; f.put('keyMote' + k, 'dust', f.at('keys', 0.2 + Math.sin(k * 2 + u * 3) * 0.4, 4.4 * (1 - u), 0.12 + Math.cos(k * 1.7 + u * 2) * 0.4), { size: 0.3, yaw: k }); }
  }
  if (f.active('keys')) f.light('keyShine', f.at('keys', 0.2, 0.25, 0.2), 38, 1.5, 0xffe3a6);
}
/** What the button is wired to: a cable out of the table, over the floor, and up the wall to the west steps. */
function hornCable(f: Frame) {
  if (!f.is('zero', 'roof')) return;
  const a = f.at('scorer', 0, 0.1), b: Vec3 = [FOOT[0], f.at('scorer', 0, 0.1)[1], FOOT[2]];
  for (let i = 0; i < 4; i++) f.put('buttonWire' + i, 'wire', [a[0] + (b[0] - a[0]) * i * 0.05, a[1], a[2] + (b[2] - a[2]) * i * 0.05], { yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2, size: 0.8 });
}
/** Bread for the dog: on their table, in a hand, on the floor. And a lamp at the leaf one can take hold of. */
function forTheDog(f: Frame) {
  if (!f.is('out')) return;
  if (!f.has('bread/have')) { f.put('dogBread', 'loaf', f.at('bread', 0, -0.2), { yaw: 0.5 }); f.light('dogBreadLight', f.at('bread', 0, 0.5), 60, 2.2, 0xffe3a6); }
  else if (!f.has('bread/thrown')) { if (f.active('throw')) f.put('dogBread', 'loaf', f.at('throw', 0.25, 0.2), {}); }
  if (f.active('leaf')) f.light('leafLight', f.at('leaf', 0, 0.8), 80, 2.6, FLAME);
}
function pool(f: Frame) {
  forTheDog(f);
  if (!f.is('yard', 'doors', 'out', 'missing', 'ready')) return;
  // Daylight through the south gate, then at the two places where
  // the leader can wave them through. From inside,
  // the roof of the passage hides the far end of the pool completely.
  if (f.is('out') && !f.has('out/opens')) {
    const last = Math.min(...f.s.players.filter(p => p.health > 0).map(p => p.position[2]));
    const gate = clamp((104 - last) / 5), next = f.has('out/wave/0');
    f.light('southGate', f.at(GATE, -0.1, 4.15, -2.6), 2600 * gate * clamp(f.elapsed / 2), 10, DAY);
    const turn = next ? clamp(f.age('out/wave/0') / 1.5) : 0;
    // Low enough that the lintel of the gate does not hide it.
    f.light('poolCrossing', f.at(PASSAGE, 0, 1.9), 1600 * (1 - turn), 8, DAY);
    f.light('poolDoor', f.at(DOOR, 0, 2.8), 990 * turn, 8, DAY);
  }
  // The student: out of the dark hall through the gate, along the pool, and to the corner she sits in. Then to the locker.
  if (f.is('missing') && !f.has('one/breathes')) {
    const last = Math.min(...f.s.players.filter(p => p.health > 0).map(p => p.position[2])), on = clamp(f.elapsed / 2);
    f.light('southGate', f.at(GATE, -0.1, 4.15, -2.6), 2600 * on * clamp((104 - last) / 5), 10, DAY);
    f.light('poolCrossing', f.at(PASSAGE, 0, 1.9), 1600 * on * clamp((124 - last) / 5), 8, DAY);
    if (!f.has('one/found')) f.light('nookLight', f.at(NOOK, 0, 2.1), 900 * on, 6, DAY);
  }
  f.light('tunnelLight', f.at('passage', 0, 1.74), f.has('out/opens') ? 900 : f.is('yard') && !f.has('horn/have') ? 145 : 420, 8, f.has('out/opens') ? FLAME : DAY);
  if (f.is('ready')) return;
  // A bar across the last door, for as long as nobody has lifted it. It turns about its western post like the bar of a crossing: he pushes it up, and its short end draws it on to
  // where it stays, steeply over the post and a hand under the ceiling. It is as long as the way is wide: wherever else it lay, people would walk through it.
  f.handled('lastBar', 'longBar', {
    use: 'bar', done: f.has('out/opens'), hold: [[-1.6, -0.075, 0], [1.9, -0.075, 0]], rail: true, round: [1, 0, 0], under: true, part: 0.36, seconds: 1,
    pose: (k) => { const a = 0.98 * k; return { position: [598.21 - 1.95 * (1 - Math.cos(a)), -35.11 + 1.95 * Math.sin(a), 150.94], roll: a }; },
  }, { size: 0.96 });
  for (const s of [-1, 1]) f.put('lastPost' + s, 'barStand', [598.21 + s * 1.95, -36.11, 151], { size: 0.8 });
  // Her locker: one takes its door by the handle, and it opens with the hand.
  const box: Vec3 = [LOCKER[0], -36.11, LOCKER[2]], front = HALL + Math.PI / 2;
  f.put('locker', 'lowLockerBox', box, { yaw: front });
  f.handled('lockerDoor', 'lowLockerDoor', {
    use: 'locker', done: f.has('one/locker'), hold: [[0.314, 0.455, -0.035]], round: [0, 1, 0], part: 0.08, seconds: 0.55,
    pose: (k) => ({ position: f.at(box, -0.178, 0, -0.227, front), yaw: front + 1.9 * k }),
  });
  if (f.active('locker')) f.light('lockerLight', f.at(LOCKER, -0.6, 0.7), 260, 3.2, DAY);
  if (f.recent('one/locker', 6)) f.put('lockerDust', 'dust', f.at(LOCKER, -0.3, 0.1 + f.age('one/locker') * 0.1), { size: 0.5 });
}
/** What is ready stands where it does its work, and what is not stands beside it. */
function prepared(f: Frame) {
  if (!f.is('ready', 'board', ...NIGHT)) return;
  const [rack, chain, wax] = things.map((t) => t.at), done = (id: string) => f.has('ready/' + id);
  for (let i = 0; i < 5; i++) {
    // Against the leaves, and when those are forced they roll out of the way.
    const gone = f.has('rack/gives') ? clamp(f.age('rack/gives') / 0.7) : 0, x = (2 - i) * 0.5, side = -3.2 - i * 0.56;
    // One after the other he shoves them over once the leaves have met, the first one the furthest, so that none goes through another. They go along the floor, a little before the leaves.
    const over = done('rack') ? clamp((f.age('ready/rack') - SHUTS - 0.1 - i * 0.22) / 0.7) : 0, shoved = over * over * (3 - 2 * over), out = 0.95 - 0.12 * Math.sin(Math.PI * shoved);
    const at = gone ? f.at(rack, x * (1 + 1.5 * gone), -0.9, 0.95 - gone * (0.9 + 0.5 * Math.abs(Math.sin(i * 5))), HALL) : f.at(rack, side + (x - side) * shoved, -0.9, shoved ? out : 0.9, HALL);
    f.put('weight' + i, 'plateStack', at, { yaw: HALL + i * 1.7 });
    f.put('dumbbell' + i, 'dumbbell', f.at(at, 0, 0.415), { yaw: HALL + 0.3 * Math.sin(i * 7) });
  }
  // A lamp over each of them that can still be done: from the middle of the hall one sees all four. And the chain lies there before it hangs.
  // The one it is about now is so bright that one sees it through the gaps of the stands: all of them had the same small lamp.
  const goal = f.is('ready') ? f.s.objective?.target : undefined;
  for (const t of things) if (f.active(t.id)) {
    const now = !!goal && Math.hypot(goal[0] - t.at[0], goal[2] - t.at[2]) < 2.5;
    f.light('thing/' + t.id, f.at(t.at, 0, now ? 2.2 : 1.3), now ? 3000 : 420, now ? 10 : 5, FLAME, 90);
  }
  // And the gap by the lockers through which he comes back into the hall. From outside it was one grey opening of four.
  if (f.is('ready') && f.elapsed < 25) f.light('backIn', [605, -33.6, 103.4], 9000, 9, FLAME, 90);
  if (!done('chain') && f.is('ready')) f.put('chainHeap', 'doorChain', f.at(chain, 0.9, -0.96, -0.3, HALL), { yaw: 0.8, pitch: Math.PI / 2, size: 1.1 });
  // Round the two leaves once they have met. Torn it lies before them.
  const torn = f.has('chain/gives');
  if (done('chain') && f.age('ready/chain') > SHUTS) for (const s of [-1, 1]) f.put('gateChain' + s, 'doorChain', torn ? f.at(chain, s * 0.7, -0.96, 0.2 * s, HALL) : f.at(chain, 0, 0.1 + s * 0.25, -0.93, HALL), { yaw: HALL + Math.PI + (torn ? s : 0), ...(torn && { pitch: Math.PI / 2 }), size: 1.1 });
  f.put('waxBucket', 'bucket', f.at(wax, 0.6, -0.8, 0.4), { roll: done('wax') ? 1.5 : 0 });
  if (done('wax')) for (let i = 0; i < 14; i++) f.put('wet' + i, 'wetPrint', court(-10.4 + (i % 3) * 2.2, 0.008, -7.4 + i * 1.18), { yaw: i * 1.9, size: 2.4 });
  if (f.recent('wax/slips', 2)) f.put('slipDust', 'dust', court(-8, 0.3, 0), { size: 0.8 });
  rolling(f, done('cage'));
}
/** Sixty of them in a cage, and then on the stairs, on the floor, and everywhere. */
function rolling(f: Frame, pushed: boolean) {
  const t = f.age('balls/go') - 1.2, cage = f.at(BALLS, pushed ? 0.7 : 0, -0.9);
  f.put('ballCage', f.has('balls/go') ? 'ballCageOpen' : 'ballCage', f.at(cage, -0.02, 0, -0.2), { yaw: HALL });
  for (let i = 0; i < 24; i++) {
    const z = -5 + Math.sin(i * 7.3) * 0.8;
    if (!f.has('balls/go') || t < 0) { f.put('caged' + i, 'basketballPlain', f.at(cage, -0.5 + (i % 4) * 0.32, 0.16 + Math.floor(i / 8) * 0.3, -0.4 + ((i >> 2) % 2) * 0.4)); continue; }
    // Down over the rows, each its own way, and as far as it goes.
    const end = 6 + 10 * Math.abs(Math.sin(i * 3.1)), u = Math.min(1, t / (3 + (i % 5) * 0.35)), x = -20 + (end + 20) * (1 - (1 - u) ** 1.7), high = x < -11 ? row(-x) : 0;
    f.put('caged' + i, 'basketballPlain', court(x, high + 0.13 + (1 - u) * 1.1 * Math.abs(Math.sin(t * 6 + i)), z + Math.sin(i * 5.7) * 13 * u), { pitch: -x * 4, yaw: i });
  }
}
/** Through a square of evening over the west steps, and up there two horns and a cable that somebody has cut. */
function roof(f: Frame) {
  if (f.is(...EARLY, 'out', 'missing')) return;
  if (f.has('ladder/open')) { f.put('roofLadder', 'ladder', LADDER.foot, { yaw: HALL + Math.PI / 2, height: HATCH[1] - FOOT[1] + 0.2, rails: LADDER.rails }); f.light('hatchSky', f.at(HATCH, 0.8, -0.5), 520, 7, DAY, 90); }
  if (!f.is('roof', 'star')) return;
  const joined = f.has('splice') || f.has('buzzer/zero'), sounds = f.recent('buzzer/zero', 7);
  f.put('hornMast', 'post', HORNS, { size: 1.3 });
  for (const s of [-1, 1]) f.put('roofHorn' + s, 'roofHorn', f.at(HORNS, s * 0.41, 1.45 + (sounds ? 0.01 * Math.sin(f.t * 90) : 0), 0, HALL), { yaw: HALL - s * 1.57, pitch: -0.1 });
  f.put('hornBox', 'roofBox', f.at(HORNS, 0, 0.78, 0.2, HALL), { yaw: HALL });
  f.put('hornCable1', joined ? 'tapedCable' : 'cutCable', HORNS, { yaw: HALL });
  if (!joined && f.is('roof') && f.t % 0.9 < 0.12) f.light('spark', f.at(HORNS, 0, 0.5, 0.35), 500, 3, 0xbfe0ff);
  if (sounds) f.light('hornGlow', f.at(HORNS, 0, 1.6), 260, 5, 0xffd9ae);
  // The banner over the front, on a rope that holds more than a banner. A length hangs from its lower end up to the one before: laid the other way round there were gaps at every bend.
  const line = ways.find((w) => w.id === 'banner')!.points;
  for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k < 3; k++) { const a = mix(line[i], line[i + 1], k / 3), b = mix(line[i], line[i + 1], (k + 1) / 3), far = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); f.put(`bannerRope${i}${k}`, 'rope', b, { yaw: face(a, b), pitch: Math.atan2(Math.hypot(a[0] - b[0], a[2] - b[2]), a[1] - b[1]), size: far / 1.95, far: 120 }); }
}
/** The two trophy cases in the corridor between the pool and the hall, and two behind one of them. The door goes, and one takes the other by the
 * hand and pulls them past whoever stands in it, and round the corner in the west, where nobody sees them stop. Drawing only: they are never in anybody's way. tools/characters/people */
const CASES: Vec3[] = [[602.3, -36.11, 104.05], [596.6, -36.11, 104.05]];
const AWAY: Vec3[] = [[602.9, -36.11, 105.2], [601.2, -36.11, 105.5], [597, -36.11, 105.3], [591.5, -36.11, 106], [588.3, -36.11, 108.6], [588, -36.11, 113]];
function hidden(f: Frame) {
  if (!f.s.players.some((p) => Math.hypot(p.position[0] - 599.8, p.position[2] - 107) < 40)) return;
  CASES.forEach((at, i) => f.put('trophies' + i, 'trophyCase', at, { yaw: HALL + Math.PI, ground: true, far: 60 }));
  if (!f.is('yard', 'doors', 'keys')) return;
  const t = since(f, 'hidden', f.s.players.some((p) => Math.hypot(p.position[0] - 599.8, p.position[2] - 107.2) < 2.6)) - 0.5;
  if (t < 0) {
    f.actor('hidden/first', 'nurse', AWAY[0], 'hide', HALL + Math.PI / 2 + 0.3);
    f.actor('hidden/second', 'student', [603.5, -36.11, 105.0], 'cower', HALL + Math.PI / 2);
    return;
  }
  const { at, yaw, end } = along(AWAY, 2.9 * Math.max(0, t - 0.5));
  if (end) return;
  f.actor('hidden/first', 'nurse', at, 'lead', yaw);
  f.actor('hidden/second', 'student', f.at(at, 0.25, 0, 0.7, yaw), 'led', yaw);
}

export const homeCourt: Score = (f) => {
  if (f.s.course) steel.state = f.s.course;
  eight(f);
  embraces(f);
  inStands(f);
  yard(f);
  prison(f);
  door(f);
  scoreboard(f);
  night(f);
  stands(f);
  doorsOpen(f);
  inHouse(f);
  south(f);
  inFront(f);
  ring(f);
  hornCable(f);
  pool(f);
  prepared(f);
  roof(f);
  hidden(f);
};
