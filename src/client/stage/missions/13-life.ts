import type { Vec3 } from '../../../shared/types.ts';
import { BAYS, BENCH, BURNS, BUTTON, CABIN, CARD, CASES, COUNTS, CREST, DOOR, FAR, FOOT, FREE, FUSE, GIFTS, HAND, HOURS, KETTLE, KERBSIDE, LAMPS, LAST, MAT, NEAR, PAN, POSTS, SEATS, SIGN, STOP, WHEEL } from '../../../../content/missions/13-bus-loop/life.ts';
import { edge } from '../../../../content/missions/13-bus-loop/bridge.ts';
import { CART } from '../../../../content/missions/13-bus-loop/places.ts';
import { STAND } from '../../../../content/missions/13-bus-loop/turn.ts';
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
  // What the looters in the shop have come for. Lines about it are only said to somebody who sees it.
  if (near(CART, 45)) { put('candles', 'candleCart', CART, 0.7); f.light('life/candleLight', [CART[0], CART[1] + 1.1, CART[2]], 160, 3, 0xffb870); }
  if (near(LAST, 45)) line(f, put);
  if (near(BENCH, 60) || f.is('out', 'counted', 'complete')) number(f, put, bay, yaw);
  if (near(POSTS[0], 75) && f.is('rain', 'queue', 'tower')) lookout(f, put);
  if (near(NEAR, 70)) crossing(f, put);
  if (near(FOOT, 60) || near(CREST, 60)) soup(f, put);
  if (near(BAYS, 40)) camp(f, put);
  if (near(LAMPS[1], 60)) lamps(f, put);
  if (near(CABIN, 45)) drill(f, put);
  if (near(CASES[5], 45)) luggage(f, put);
  if (near(STOP, 80)) hours(f, put);
  standing(f, put);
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
  if (up && !home) { put('card', 'lineCard', bay(0.55, 1.45, -5.95), yaw); f.light('life/cardLight', bay(0.55, 1.5, -6.3), 60, 2, 0xffe2b0); }
  else if (!up) { put('card', 'lineCard', by(CARD, 0, 0.15, 0), 1.05); f.light('life/cardLight', by(CARD, 0.4, 0.5, 0.2), 90, 2.4, 0xffe2b0); }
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
  // Upside down on top of the wall.
  put('pan', 'alarmPan', edge(-5.2, -0.02, 22.182), 2.352, 1, { roll: pan ? 0.06 * Math.sin(f.t * 40) : 0, far: 60 });
  // One stroke on the wall for each time.
  const n = 11;
  // Four upright on the inside of the wall, the fifth across them.
  for (let i = 0; i < n; i++) {
    if (i % 5 === 4) put('tally' + i, 'chalkStroke', edge(-3.1 + 0.09 * (i - 2.5), -0.146, 22.05), 2.352, 0.36, { pitch: -Math.PI / 2, far: 16 });
    else put('tally' + i, 'chalkStroke', edge(-3.1 + 0.09 * i, -0.144, 22.05), 2.352 - Math.PI / 2, 0.15, { roll: Math.PI / 2, far: 16 });
  }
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
  // Where the pavement is: 0.63 below the button, 2.58 below the other sign.
  for (const [k, at] of [by(BUTTON, 0, -0.627, 0), by(SIGN, 0, -2.584, 0)].entries()) {
    const broken = dark && k === 1, head = by(at, 0, 2.5, 0), turn = face(head, k ? NEAR : FAR);
    // The button looks at whoever waits on this side, the sign at the other one.
    put('pole' + k, 'crossingPost', at, face(at, k ? FAR : NEAR), 1, { far: 70 });
    put('signBox' + k, 'crossingSign', f.at(at, 0, 2.45, -0.17, turn), turn, 1, { roll: broken ? 0.5 : 0, far: 70 });
    if (dark) continue;
    // Red stands. White blinks for the last three seconds, and that is the only thing they hurry for.
    const on = !white || f.age('cross/white') < 7 || f.t % 0.7 < 0.4;
    if (on) f.light('life/sign' + k, f.at(head, 0, 0, -0.4, turn), white ? 420 : 300, 6, white ? WHITE : RED, 90);
    if (on) put('signLed' + k, white ? 'crossingMan' : 'crossingHand', f.at(at, 0, 2.45, -0.236, turn), turn, 1, { far: 70 });
    else put('signLed' + k, 'led', f.at(at, 0, 2.45, -0.236, turn), turn + Math.PI, 0.5, { far: 70 });
  }
  if (dark) for (let i = 0; i < 4; i++) put('signGlass' + i, 'plaster', by(SIGN, 0.4 * Math.sin(i * 2.3), -2.47, 0.4 * Math.cos(i * 1.7)), i, 0.12, { pitch: 1.5 });
  put('buttonLed', 'led', f.at(by(BUTTON, 0, -0.627, 0), 0.045, 1.05, -0.09, face(BUTTON, NEAR)), face(BUTTON, NEAR) + Math.PI, f.recent('cross/pressed', 2) ? 2.4 : 1.2);
}

// ---- The soup cart. It is the one from mission 3, and there is a ladle in it, and nothing else.
function soup(f: Frame, put: Put) {
  const hand = f.at('soup'), at = by(hand, 0, -HAND, 0), up = face(FOOT, CREST), rolls = f.has('soup/rolls'), crash = f.has('soup/crash');
  // On the ramp it lies back as far as the ramp does.
  const climbs = Math.min(1, Math.max(0, (at[1] - FOOT[1]) / (CREST[1] - FOOT[1]))), pitch = climbs > 0.02 && climbs < 0.98 && !crash ? Math.atan2(CREST[1] - FOOT[1], flat(FOOT, CREST)) : 0;
  const shakes = rolls && !crash ? 0.05 * Math.sin(f.t * 31) : 0;
  // What is on it leans with it, and its wheels turn as far as it has come. On its side it lies 29 cm above its middle line.
  const roll = crash ? 1.55 : shakes, foot = by(at, 0, crash ? 0.29 : 0, 0), on = (y: number, z: number) => f.at(foot, -y * Math.sin(roll), y * Math.cos(roll) * Math.cos(pitch) - z * Math.sin(pitch), y * Math.cos(roll) * Math.sin(pitch) + z * Math.cos(pitch), up);
  put('soupCart', 'soupCart', foot, up, 1, { pitch, roll, far: 70 });
  for (const side of [-1, 1]) put('soupWheel' + side, 'cartAxle', on(0.12, 0.3 * side), up, 1, { pitch: pitch - (crash ? 0 : flat(at, FOOT) / 0.12), roll, far: 50 });
  const lid = f.recent('soup/empty', 4);
  put('soupPot', 'soupPotEmpty', crash ? f.at(at, 1.1, 0.2, -1.2, up) : on(0.421, 0), up, 1, { pitch, roll: crash ? 1.5 : shakes, far: 50 });
  put('soupLid', 'potLid', crash ? f.at(at, -1.3, 0.01, -1.7, up) : lid ? f.at(at, 0.5, 1.0, 0.1, up) : on(0.421 + 0.312, 0), up, 1, { pitch: crash || lid ? 0 : pitch, roll: crash ? 0 : lid ? 1.2 : shakes });
}

// ---- Four parking bays. The white lines are the walls.
function camp(f: Frame, put: Put) {
  const wide = face(BAYS, [BAYS[0] + 1, BAYS[1], BAYS[2] - 1]), shoes = !f.has('camp/shoes'), tea = f.has('camp/tea'), spilt = f.has('camp/spilt');
  for (let k = 0; k < 4; k++) {
    const room = edge(0 + 2.6 * k, -35, 21.29);
    put('bed' + k, k === 2 ? 'blanketHeap' : 'groundBlanket', by(room, 0, 0.002, 0), wide + 0.1 * Math.sin(k * 5));
    put('pillow' + k, k % 2 ? 'bag' : 'coatHeap', edge(0.2 + 2.6 * k, -36.2, 21.292), wide + k, 0.6);
    // In front of each room, beside each other, heels to the line.
    if (shoes) for (const side of [0, 1]) put(`shoe${k}${side}`, (['runShoe', 'riderBoot', 'turnShoe', 'runShoe'] as const)[k], edge(-1.3 + 0.55 * k + 0.17 * side, -30.6, 21.291), 2.35 + 0.08 * Math.sin(k * 3 + side), 0.9 + 0.08 * (k % 3), { far: 25 });
  }
  put('mat', f.has('camp/key') ? 'doorMatTurned' : 'doorMat', by(MAT, 0, 0.002, 0), 2.35);
  if (f.has('camp/key')) put('mats key', 'keys', by(KETTLE, 0.7, 0.03, 0.4), 1, 1);
  put('stove', 'campStove', KETTLE);
  put('kettle', 'campKettle', spilt ? by(KETTLE, 0.4, 0.096, 0.2) : by(KETTLE, 0, 0.15, 0), 0.7, 1, { roll: spilt ? 1.5 : 0 });
  for (let k = 0; k < 4; k++) put('cup' + k, 'tinMug', by(KETTLE, 0.45 * Math.cos(k * 1.3 + 1), spilt && k < 2 ? 0.045 : 0.002, 0.45 * Math.sin(k * 1.3 + 1)), k, 1, { roll: spilt && k < 2 ? 1.5 : 0 });
  // Somebody was here a short time ago. The longer one waits, the less it steams. The rounds begin in the first act already,
  // and nobody comes up here before the second.
  const warm = Math.max(0, 1 - f.age('life/begins') / 600);
  if (!tea && !spilt && warm > 0) put('kettleSteam', 'steam', by(KETTLE, 0.1, 0.42 + 0.08 * Math.sin(f.t * 1.3), 0), 0, 0.12 + 0.3 * warm);
  f.light('life/stoveLight', by(KETTLE, 0, 0.35, 0), spilt ? 0 : 70, 3.4, 0xffa050, 45);
}

// ---- The lamps that see somebody
function lamps(f: Frame, put: Put) {
  const off = f.has('lamp/off');
  for (const [k, at] of LAMPS.entries()) {
    const age = f.has('bay/' + k) ? f.age('bay/' + k) : 1e9, on = !off && age < BURNS, tube = by(at, 0, 2.55, 0);
    put('tube' + k, 'tube', tube, 2.35, 1, { far: 60 });
    // They flicker when they begin, as such lamps do.
    if (on && (age > 0.5 || Math.sin(age * 70) > 0)) f.light('life/bay' + k, by(tube, 0, -0.2, 0), 900 * Math.min(1, (BURNS - age) * 2), 9, 0xe4f1ff, 90);
    put('eye' + k, 'led', by(tube, 0.5, 0.05, 0.4), 0, off ? 0.4 : on ? 1.6 : 0.8, { far: 40 });
  }
  // What people bring to something that sees them.
  for (let i = 0; i < 5; i++) put('gift' + i, (['candle', 'bread', 'cup', 'candle', 'helmet'] as const)[i], by(GIFTS, 0.4 * Math.cos(i * 1.4), 0.02, 0.4 * Math.sin(i * 1.4)), i, 1);
  if (!off) for (const i of [0, 3]) put('giftFlame' + i, 'flame', by(GIFTS, 0.4 * Math.cos(i * 1.4), 0.12, 0.4 * Math.sin(i * 1.4)), 0, 0.08);
  // There is no wall here: it has a post of its own, and looks at the lamps.
  const fuse = by(FUSE, 0, -1.23, 0), looks = 2.352 + Math.PI;
  put('fuseBox', 'fuseBox', fuse, looks);
  put('fuseLever', 'fuseHandle', f.at(fuse, 0, 1.23, -0.06, looks), looks, 1, { roll: off ? 2.4 : 0 });
}

// ---- A bus of chairs
function drill(f: Frame, put: Put) {
  const east = face(CABIN, by(CABIN, 5, 0, 0)), t = f.has('life/begins') ? f.age('life/begins') % 52 : 0, stop = f.has('drill/stop');
  for (const [k, at] of SEATS.entries()) {
    // Whoever leaves in a hurry, even in the right order, knocks one over.
    const over = stop && f.age('drill/stop') > 6 && k === 2;
    put('seat' + k, 'chair', over ? by(at, 0.2, 0.25, 0.3) : at, east, 1, { roll: over ? 1.5 : 0 });
  }
  put('wheelChair', 'chair', by(WHEEL, -0.1, 0, 0), east);
  // The wheel is a pot lid on a broomstick, and it goes round in the curves.
  const curve = stop ? 0 : t > 21 && t < 24 ? 0.7 : t > 28 && t < 31 ? -0.7 : 0;
  put('column', 'lidColumn', by(WHEEL, 0.65, 0, 0), east);
  put('steering', 'lidWheel', by(WHEEL, 0.65, 0.93, 0), east, 1, { pitch: -0.9, roll: curve });
  for (let i = 0; i < 6; i++) put('chalk' + i, 'chalkStroke', by(CABIN, 2.6 - i * 1.2, 0.006, i % 2 ? 1.25 : -1.25), 0.02 * Math.sin(i * 4), 1.1);
  put('fare', 'helmet', by(WHEEL, 0.2, 0.02, 0.75), 0, 1, { roll: Math.PI });
  if (f.has('drill/guest')) put('ticket', 'paper', by(FREE, 0, 0.5, 0), east + 0.3, 0.45);
}

// ---- The bags that keep a place
function luggage(f: Frame, put: Put) {
  const fall = f.has('cases/fall') ? f.age('cases/fall') : -1, taken = f.has('cases/taken');
  const along = face(CASES[0], CASES[10]);
  for (const [k, at] of CASES.entries()) {
    if (taken && k !== 4 && k !== 10) continue;
    // One pushes the next one, from the middle to both ends.
    const tips = fall < 0 ? 0 : Math.min(1, Math.max(0, (fall - 0.16 * Math.abs(k - 5)) / 0.35)), side = k < 5 ? 1 : -1, open = k === 10 && f.has('cases/open');
    const model = open ? 'caseTrolleyOpen' : (['caseTrolley', 'backpack', 'caseLeather', 'caseDuffel', 'caseViolin'] as const)[k % 5], thick = [0.11, 0.1, 0.09, 0.15, 0.055][k % 5], lies = 1.52 * tips;
    // They fall along the line, over their lower edge.
    put('case' + k, model, by(at, 0, 0.002 + thick * Math.sin(lies), 0), along + 0.12 * Math.sin(k * 7), 1, { pitch: open ? 0 : side * lies, far: 45 });
  }
  if (!taken) for (const k of [2, 7]) put('slip' + k, 'paper', by(CASES[k], 0, 0.5, 0), along, 0.35);
}

// ---- The book of hours
function hours(f: Frame, put: Put) {
  const torn = f.has('hours/torn'), turn = face(HOURS, STOP), post = by(HOURS, 0, 0.413, 0);
  // The verge is forty centimetres higher than the mark.
  put('stopPost', torn ? 'busStopTorn' : 'busStop', post, turn, 1, { far: 80 });
  if (torn) f.put('life/stopLeft', 'hoursPage', by(post, 0.5, 0, -0.4), { ground: true, yaw: 1.1 });
  const lit = f.recent('hours/comes', 12) && !f.recent('hours/went', 12) ? 520 : 260;
  f.light('life/stopLight', by(post, 0, 2.2, 0), lit, 6, 0xffe2b0, 90);
  for (let i = 0; i < 6; i++) { const at = by(post, 0.35 * Math.cos(i * 1.05), 0, 0.35 * Math.sin(i * 1.05)); put('vow' + i, i % 3 === 2 ? 'bread' : 'candle', at, i, 1); if (i % 3 !== 2) put('vowFlame' + i, 'flame', by(at, 0, 0.1, 0), 0, 0.07); }
}

// ---- The other line. A stop sign on a foot, light enough to be carried, wherever the simulation has it (content/missions/13-bus-loop/turn.ts).
function standing(f: Frame, put: Put) {
  const [x, y, z] = f.at('stopsign');
  if (!Number.isFinite(x)) return;
  // The prop is at the height of a hand. In somebody's hands the post is held upright before the chest, and sways with the steps.
  const up = f.age('other/up'), down = f.age('other/down'), carried = up >= 0 && (down < 0 || up < down) && !f.has('other/over');
  const who = carried ? [...f.s.players].sort((a, b) => flat(a.position, [x, y, z]) - flat(b.position, [x, y, z]))[0] : undefined;
  const turn = who ? who.yaw : face(STAND, [-576, 13.8, -50]), sway = who ? 0.05 * Math.sin(f.t * 5) * Math.min(1, Math.hypot(who.velocity[0], who.velocity[2]) / 2) : 0;
  const foot: Vec3 = who ? [who.position[0] - 0.42 * Math.sin(who.yaw), who.position[1] + 0.35, who.position[2] - 0.42 * Math.cos(who.yaw)] : [x, y - 0.9, z];
  put('otherPost', 'pole', foot, turn, 0.75, { roll: sway, far: 90 });
  put('otherSign', 'shield', by(foot, -2.45 * sway, 2.45, 0), turn, 0.8, { roll: sway, far: 90 });
  put('otherCard', 'playbill', by(foot, -1.55 * sway, 1.55, 0), turn, 0.8, { roll: sway, far: 60 });
  if (f.has('other/stands') && !f.has('other/over')) f.light('life/otherLight', by(foot, 0, 2.2, 0), 420, 7, 0xffe2b0, 90);
}
