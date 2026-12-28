import type { Vec3 } from '../../../shared/types.ts';
import { BARREL, BLANKETS, COUCH, DESK, FALLS, HALL, HIDDEN, KENNEL, LINE, PARKED, PATIENTS, PEG, RACK, SCRAPS, SHIRT, TABLE, TROUGH, WALL, WENT } from '../../../../content/missions/04-new-year/life.ts';
import { bowl, local } from '../../../../content/missions/04-new-year/places.ts';
import { RING } from '../../../../content/missions/04-new-year/camp.ts';
import { face, type Frame, type Model } from '../score.ts';

// What the small situations of this evening are done with (content/missions/04-new-year/life.ts). The people in them are soldiers and
// persons of the simulation. Here is only what they hold, and what stays behind. Call it last: it changes what three of them wear and do.
type More = { pitch?: number; roll?: number; ground?: boolean };
type Put = (key: string, model: Model, at: Vec3, yaw?: number, size?: number, more?: More) => void;
const SOUTH = face(bowl(0, 0), bowl(0, 1)), WEST = face(bowl(0, 0), bowl(-1, 0)), WAX = 0xffb25e;
/** Lies along the row of columns. */
const ALONG = SOUTH + Math.PI / 2, LONG = 1.91;

export function life(f: Frame) {
  const near = (at: Vec3, far: number) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < far && Math.abs(p.position[1] - at[1]) < 6);
  const put: Put = (key, model, at, yaw = 0, size = 1, more) => f.put('life/' + key, model, at, { yaw, size, far: 30, ...more });
  if (near(bowl(LINE.x, 20), 60)) line(f, put);
  if (near(at(FALLS[1]), 26)) falls(f, put);
  if (near(WALL, 26)) walter(f, put);
  if (f.active('life/hidden') && near(at(HIDDEN), 60)) hidden(f, put);
  if (near(at(KENNEL[1]), 34)) dogs(f, put);
  if (near(at(BARREL), 40)) odds(f, put);
  if (near(at(RACK), 40)) girths(f, put);
  if (near(at(COUCH), 40)) ankles(f, put);
  if (near(at(HALL), 20)) waltz(f, put);
  if (near(at(DESK), 45)) clicker(f, put);
  if (near(at(PARKED), 50) || near(at(WENT[2]), 40)) cart(f, put);
}
const at = ([x, z]: readonly number[], y?: number): Vec3 => bowl(x, z, y);

// ---- The line
function line(f: Frame, put: Put) {
  const man = f.s.people?.find((p) => p.id === 'painter'), [x, , z] = local(man?.position ?? bowl(99, 0)), here = Math.abs(x - LINE.x) < 0.3, note = f.notes.find((n) => n.key === 'person:painter');
  // He is never in a hurry, and he does not sit down before it is done.
  const walks = note?.pose === 'run' || note?.pose === 'walk';
  if (note) [note.role, note.pose] = ['janitor', walks ? 'walk' : 'wait'];
  const nozzle = z + 1.85, paints = here && z > LINE.from - 1.85 && walks, end = local(f.at('life/end'))[2];
  // What is dry, and what is just coming out of the machine.
  const till = Math.min(LINE.to, f.has('line/done') ? LINE.to : paints && nozzle < end + 2.2 ? Math.max(end, nozzle) : end);
  for (let k = 0, from = LINE.from; from < till - 0.02; k++, from += LONG) if (till - from > 0.25) put('line' + k, 'stripe', bowl(LINE.x, Math.max(LINE.from + LONG / 2, Math.min(from + LONG / 2, till - LONG / 2))), ALONG, 1, { ground: true });
  // Two shoes, twice, and a place where the hand was not steady.
  if (f.has('line/step')) for (const k of [0, 1, 2, 3]) put('shoe' + k, 'stripe', f.at('life/step', 0.12 * (k % 2 ? 1 : -1) + 0.3 * k, 0.002, 0.1 * k, SOUTH), ALONG + 0.9, 0.12, { ground: true });
  if (f.has('line/blot')) for (const k of [0, 1, 2]) put('blot' + k, 'stripe', f.at('life/blot', 0.09 * Math.sin(k * 2.4), 0.002, 0.09 * Math.cos(k * 2.4), SOUTH), k * 1.1, 0.26, { ground: true });
  // The string he measures by. One end is on a nail at the far column, and the other is on the floor.
  if (!f.is('Out')) {
    const taut = f.has('line/string') && !f.active('life/string');
    put('peg', 'cordReel', PEG, WEST);
    for (let k = 0; k < 4; k++) put('string' + k, 'masonCord', bowl(LINE.x + (taut ? 0.16 : 0.2 + 0.25 * Math.sin(k * 1.9)), LINE.to + 0.8 - 1.9 * k, 0.6), SOUTH + (taut ? 0 : 0.3 * Math.cos(k * 2.3)), 1, { pitch: Math.PI / 2, ground: true });
  }
  if (!man || !note) return;
  const machine = (p: Vec3, yaw: number) => {
    put('machine', 'lineMarker', p, yaw, 1, { ground: true });
    if (Math.hypot(p[0] - man.position[0], p[2] - man.position[2]) > 1.6) return;
    note.leftHand = f.at(p, -0.2, 1.05, 1.02, yaw);
    note.rightHand = f.at(p, 0.2, 1.05, 1.02, yaw);
  };
  if (here && z < LINE.to + 0.5) {
    // At the end he goes down and looks along it with one eye.
    if (f.recent('line/done', 7.6)) note.pose = 'work';
    else if (man.mode === 'hide') note.pose = 'cower';
    else if (f.recent('line/string', 2.5)) note.pose = 'wave';
    if (note.pose !== 'cower' && note.pose !== 'work') note.yaw = SOUTH;
    if (note.pose === 'walk') machine(bowl(LINE.x, z + 1.24), SOUTH);
    else put('machine', 'lineMarker', bowl(LINE.x, z + 1.24), SOUTH, 1, { ground: true });
    return;
  }
  // The rest of the time it stands where he has left it.
  if (!f.is('Out')) put('machine', 'lineMarker', bowl(LINE.x + 1.1, LINE.from - 1), SOUTH + 0.4, 1, { ground: true });
  // At the fence, with a string in his hand that goes through it.
  if (x < 30 && f.active('striper')) {
    const to = f.at('striper'), hand: Vec3 = [man.position[0], man.position[1] + 1, man.position[2]], d = Math.hypot(to[0] - hand[0], to[2] - hand[2]), n = Math.min(8, Math.floor(d / 1.9)), yaw = face(hand, to);
    note.yaw = yaw;
    note.rightHand = f.at(hand, 0.1, 0, -0.35, yaw);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; put('pull' + k, 'masonCord', [hand[0] + (to[0] - hand[0]) * (k / n), hand[1] - 0.7 * t, hand[2] + (to[2] - hand[2]) * (k / n)], yaw, 1, { pitch: -Math.PI / 2 }); }
  } else if (f.recent('line/pull', 3)) note.pose = 'pull';
}

// ---- The fall. Somebody has brought straw, because the first forty times it hurt.
function falls(f: Frame, put: Put) {
  const [, B] = FALLS;
  put('straw0', 'straw', bowl(B[0] + 1.1, B[1] + 0.2, 0.25), WEST);
  put('straw1', 'straw', bowl(B[0] + 2.7, B[1] + 0.9, 0.27), WEST + 0.4);
  candle(f, put, 'falls', bowl(62.4, 1.9, 0.2), 16);
}
function candle(f: Frame, put: Put, key: string, p: Vec3, cd: number, lit = true) {
  // Once they are on the road nobody is left in there to light one, and a light behind you calls you back.
  if (f.is('The road')) return;
  put(key + 'Candle', 'candle', p);
  if (!lit) return;
  put(key + 'Flame', 'flame', f.at(p, 0, 0.12), 0, 0.3);
  f.light('life/' + key + 'Light', f.at(p, 0, 0.3), cd * (0.94 + 0.06 * Math.sin(f.t * 8.3 + cd)), 4, WAX, 26);
}

// ---- Behind the planks
const OUT: Vec3 = (([a, , b], [c, , d]) => [a - c, 0, b - d] as Vec3)(bowl(-1, 0), bowl(0, 0));
/** A stroke of chalk on the wall, from the middle of the picture: to the right, up, and turned by so much. One is 0.23 m long at 0.12. */
function stroke(put: Put, key: string, right: number, up: number, turn: number, size: number) {
  // Whoever reads it looks east. South is on the right.
  const [X, , Z] = OUT, u: Vec3 = [Z, 0, -X], c = Math.cos(turn), s = Math.sin(turn), side = local([WALL[0] + u[0], 0, WALL[2] + u[2]])[2] > local(WALL)[2] ? 1 : -1;
  const x: Vec3 = [u[0] * side * c, s, u[2] * side * c], y = OUT, z: Vec3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  // The same turn in the order in which the stage makes it: yaw, pitch, roll.
  const flat = Math.abs(z[1]) > 0.9999, pitch = Math.asin(Math.max(-1, Math.min(1, -z[1])));
  const yaw = flat ? Math.atan2(-x[2], x[0]) : Math.atan2(z[0], z[2]), roll = flat ? 0 : Math.atan2(x[1], y[1]);
  put('chalk/' + key, 'stripe', [WALL[0] + u[0] * side * right + X * 0.01, WALL[1] + up, WALL[2] + u[2] * side * right + Z * 0.01], yaw, size, { pitch, roll });
}
function walter(f: Frame, put: Put) {
  put('bed', 'straw', bowl(70.4, 21.4, 0.28), WEST + 1.5);
  put('blanket', 'blanketHeap', bowl(70.2, 20.9, 0.345), WEST, 0.9);
  candle(f, put, 'walter', bowl(70.9, 22.6, 0.28), 14, !f.has('wall/dark') && !f.has('wall/gone'));
  if (!f.has('wall/shirt')) put('shirt', 'shirtOnNail', SHIRT, WEST);
  if (f.has('wall/gone')) {
    for (const k of [0, 1, 2, 3, 4]) put('crumbs' + k, 'plaster', bowl(71.2 - 0.12 * (k % 3), 22.1 + 0.24 * k, 0.29), k * 1.7, 0.14 + 0.05 * (k % 2), { pitch: 1.5 });
    return;
  }
  // The ring as somebody sees it who has been led round it eleven times. East is up. There are four ways in.
  const m = 0.0225, low = -RING.rx * m, N = 24;
  for (let i = 0; i < N; i++) {
    if (i % 6 === 0) continue;
    const a = (i / N) * Math.PI * 2;
    stroke(put, 'edge' + i, RING.rz * m * Math.cos(a), RING.rx * m * Math.sin(a), Math.atan2(RING.rx * Math.cos(a), -RING.rz * Math.sin(a)) + 0.04 * Math.sin(i * 3), 0.068);
  }
  const X = (HIDDEN[1] - RING.z) * m, Y = (HIDDEN[0] - RING.x) * m;
  for (const s of [-1, 1]) stroke(put, 'cross' + s, X, Y, s * 0.8, 0.09);
  // Eleven nights.
  for (let i = 0; i < 11; i++) { const five = Math.floor(i / 5), k = i % 5; stroke(put, 'night' + i, -0.3 + 0.24 * five + (k < 4 ? 0.04 * k : 0.06), low - 0.17, k < 4 ? Math.PI / 2 + 0.05 * Math.sin(i * 2.7) : 0.5, k < 4 ? 0.055 : 0.09); }
}
/** Under the wagon. He has left a light on for the next one. */
function hidden(f: Frame, put: Put) {
  const side = bowl(HIDDEN[0] + 1.7, HIDDEN[1] + 0.5, 0.2);
  put('bundle', 'bag', side, WEST, 0.9);
  candle(f, put, 'hidden', bowl(HIDDEN[0] + 1.9, HIDDEN[1] + 0.1, 0.2), f.has('wall/read') ? 26 : 12);
}

// ---- The Guild's dogs
function dogs(f: Frame, put: Put) {
  for (const [k, p] of KENNEL.entries()) put('kennel' + k, 'straw', at(p, 0.14), WEST + k * 1.3, 0.9);
  put('butcher', 'crate', bowl(TABLE[0] + 1, TABLE[1] + 0.3, 0.15), SOUTH + 0.3);
  const top = bowl(TABLE[0] + 1, TABLE[1] + 0.3, 0.66), fed = f.has('dogs/fed');
  // His own bread. He cuts it in half, every time.
  put('bread', 'bread', top, SOUTH, f.recent('dogs/bread', 14) ? 0.6 : 1);
  if (fed) put('bucket', 'bucket', f.at(SCRAPS, 0, -0.52), 0.4, 1, { pitch: 1.5, ground: true });
  else put('bucket', 'bucket', f.at(SCRAPS, 0, -0.65), 0.4, 1, { ground: true });
  if (!f.is('Out')) candle(f, put, 'dogs', f.at(top, 0.25, 0, 0.1), 18);
}

/** Somebody of the simulation, in his own clothes, and not on the floor like those who are locked up. */
function person(f: Frame, id: string, role: string) {
  const note = f.notes.find((n) => n.key === 'person:' + id), man = f.s.people?.find((p) => p.id === id);
  if (!note || !man) return;
  const walks = note.pose === 'run' || note.pose === 'walk';
  [note.role, note.pose] = [role, walks ? 'walk' : man.mode === 'hide' ? 'cower' : 'wait'];
  note.ground = true;
  return { note, walks, at: man.position, hides: man.mode === 'hide' };
}

// ---- The odds
function odds(f: Frame, put: Put) {
  if (f.has('odds/spilt')) { put('slate', 'oddsSlate', bowl(BARREL[0] + 0.9, BARREL[1] + 0.8, 0.2), 0.7, 1, { pitch: 1.4, ground: true }); return; }
  const top = at(BARREL, 1.08);
  put('slate', 'oddsSlate', f.at(top, -0.1, 0, 0.02, WEST), WEST + 0.3);
  for (const k of [0, 1]) put('stake' + k, 'cup', f.at(top, 0.2, 0, 0.18 * k - 0.1, WEST), k, 1);
  // What somebody has put on himself.
  if (!f.active('life/bet') && f.recent('odds/bet', 400)) put('mine', 'bread', f.at(top, 0.05, 0.03, 0.28, WEST), 0.4, 0.8);
  candle(f, put, 'odds', f.at(top, 0.3, 0, -0.2, WEST), 14, !f.is('Out'));
}

// ---- The saddles
function girths(f: Frame, put: Put) {
  const loose = f.has('girth/loose');
  for (let k = 0; k < 4; k++) {
    // On pegs that stick out of the rack's upper rail, all to the side where he sits.
    const p = bowl(RACK[0] - 0.4 - 0.75 * k, RACK[1] + 0.1 - 0.187 * k, 1.435 - 0.019 * k), out = face(bowl(0, 0), bowl(0.246, -1));
    put('peg' + k, 'saddlePeg', p, out);
    put('saddle' + k, k % 3 === 1 ? 'workSaddleDark' : 'workSaddle', f.at(p, 0, 0.09, -0.38, out), out + 0.03 * Math.sin(k * 7));
    // The strap of the first one is on the ground, if somebody has been here.
    if (k || !loose) put('girth' + k, 'saddleGirth', f.at(p, 0.32, -0.1, -0.55, out), out + Math.PI / 2);
    else put('girth0', 'saddleGirth', bowl(RACK[0] + 0.3, RACK[1] - 0.5, 0.2), 1.1, 1, { pitch: Math.PI / 2, ground: true });
  }
  put('pail', 'bucket', bowl(TROUGH[0] + 1, TROUGH[1] - 0.6, 0.18), 0.3, 1, { ground: true });
  candle(f, put, 'girth', bowl(RACK[0] + 0.7, RACK[1] - 1.1, 0.2), 14, !f.is('Out'));
}

// ---- The ankles
function ankles(f: Frame, put: Put) {
  put('couch', 'tapingTable', at(COUCH, 0.18), SOUTH, 1, { ground: true });
  put('ice', 'cooler', bowl(COUCH[0] - 1.3, COUCH[1] - 1.4, 0.18), WEST, 1, { ground: true });
  for (const k of [0, 1, 2]) put('roll' + k, 'tapeRoll', bowl(COUCH[0] - 0.17 + 0.13 * k, COUCH[1] - 0.15 + 0.05 * (k % 2), 0.88), k);
  for (const [k, p] of PATIENTS.entries()) put('seat' + k, 'crate', bowl(p[0], p[1] + 0.25, 0.18), SOUTH, 0.9, { ground: true });
  if (!f.has('tape/over')) put('sock', 'droppedSock', bowl(PATIENTS[0][0] + 0.5, PATIENTS[0][1] - 0.2, 0.19), 1.9, 1, { ground: true });
  candle(f, put, 'tape', bowl(COUCH[0] + 0.45, COUCH[1] + 0.15, 0.88), 18, !f.has('tape/over'));
  const he = person(f, 'trainer', 'coach');
  if (!he || he.walks || he.hides) return;
  const [x, , z] = local(he.at), one = PATIENTS.find((p) => Math.abs(p[0] - x) < 0.3 && Math.abs(p[1] - z) < 1.2);
  if (one) [he.note.pose, he.note.yaw] = ['tend', SOUTH];
  // He has washed his hands, or he stands behind the lists and has nothing to do but look.
  else if (z < COUCH[1]) [he.note.pose, he.note.yaw] = ['work', WEST];
  else if (x < 40) {
    he.note.yaw = WEST;
    put('sponge', 'bucket', f.at(he.at, 0.5, 0, -0.3, WEST), 0, 1, { ground: true });
    if (f.recent('tape/bottle', 3)) he.note.pose = 'wave';
  }
}

// ---- The waltz. Two helmets on the floor, and they have promised to look the other way.
function waltz(f: Frame, put: Put) {
  if (f.has('waltz/salutes') || f.has('round/3')) return;
  for (const k of [0, 1]) {
    put('cap' + k, 'helmet', bowl(71.2, 9.9 + 0.5 * k, 0.24), WEST + 0.4 * k, 1, { ground: true });
    put('leans' + k, 'staff', bowl(71.45, 10.8 + 0.25 * k, 0.77), ALONG, 1, { roll: -1.69 });
  }
  candle(f, put, 'waltz', bowl(71.3, 18.2, 0.26), 18);
}

// ---- The clicker
function clicker(f: Frame, put: Put) {
  const he = person(f, 'usher', 'elder'), up = f.has('count/lamp');
  put('desk', 'crate', bowl(DESK[0] + 0.9, DESK[1] + 0.5, 0.2), WEST, 1.1, { ground: true });
  put('stool', 'chair', bowl(DESK[0] + 0.2, DESK[1] + 1.2, 0.2), WEST, 1, { ground: true });
  if (he && !he.walks && !he.hides) {
    // He looks at the thing in his hand. When it clicks he looks at whoever it was.
    he.note.pose = up && f.has('midnight') ? 'beckon' : f.recent('count/one', 2) ? 'point' : 'read';
    he.note.yaw = WEST + 0.25;
    const thing = f.at(he.at, -0.13, 1.18, -0.33, he.note.yaw);
    he.note.leftHand = f.at(thing, -0.02, -0.02, 0.02, he.note.yaw);
    put('counter', 'headCounter', thing, he.note.yaw + Math.PI, 1, { pitch: -0.6 });
  }
  const lamp = up && he && !he.hides ? f.at(he.at, 0.32, 1.95, -0.25, he.note.yaw) : bowl(DESK[0] + 0.9, DESK[1] + 0.5, 0.48);
  if (up && he && !he.hides) he.note.rightHand = f.at(lamp, 0, 0.1);
  f.lamp('life/usher', lamp, true, up ? 90 : 22);
}

// ---- The cart. He took one blanket with him.
function cart(f: Frame, put: Put) {
  put('box', 'crate', at(BLANKETS, 0.3), WEST, 1, { ground: true });
  const left = f.active('life/blanket') ? 3 : 2;
  for (let k = 0; k < left; k++) put('fold' + k, 'foldedBlanket', at(BLANKETS, 0.85 + 0.115 * k), WEST + 0.1 * k);
  // Where he went. There is still a light at the end of it.
  put('dropped', 'blanketHeap', at(WENT[2], 1.4), 1.2, 1, { ground: true });
  put('flask', 'bottle', at(WENT[1], 1), 0.4, 1, { roll: 1.5, ground: true });
  const gap = bowl(WENT[4][0] - 0.9, WENT[4][1] - 0.8, 5);
  put('gapCandle', 'candle', gap, 0, 1, { ground: true });
  f.light('life/gapLight', f.at(gap, 0, 0.5), 20, 5, WAX, 60);
  const car = f.s.vehicles.find((v) => Math.hypot(v.position[0] - at(PARKED)[0], v.position[2] - at(PARKED)[2]) < 1.5 && v.kind === 'golfCart');
  // A loose wire. The lamps come on when somebody has only looked at it.
  if (car && f.has('cart/lamps')) for (const s of [-1, 1]) f.light('life/cartLamp' + s, f.at(at(PARKED, 0.9), 0.45 * s, 0, -2.1, SOUTH), 40 * (Math.sin(f.t * 7.1) * Math.sin(f.t * 1.7) > 0.82 ? 0.1 : 1), 7, 0xffe2a8, 60);
}
