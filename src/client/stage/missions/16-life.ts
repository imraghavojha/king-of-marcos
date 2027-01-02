import { LIES } from '../quills.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { BENCH, BOARD, BREAD, CORNER, COUNTER, DESK, EMBERS, FOUND, FREE, GAME, goesOn, HINT, LINE, LOOKOUT, MOVES, PHONES, PUPILS, ROUND, SIDES, SLATE, STOOL, SWORDS, TABLE, turn, type Id } from '../../../../content/missions/16-first-day/life.ts';
import { clamp, face, mix, type Frame } from '../score.ts';

// What the ten small situations of the last mission look like (content/missions/16-first-day/life.ts). Soldiers are drawn by the army,
// this adds the people of the town, what everybody holds, and what is left when they have gone. All clocks are the tick and the signals.
type Row = readonly [x: number, y: number, z: number];
const has = (f: Frame, id: Id, what: string) => f.has(`life/${id}/${what}`);
const age = (f: Frame, id: Id, what: string) => f.age(`life/${id}/${what}`);
const lately = (f: Frame, id: Id, what: string, seconds: number) => f.recent(`life/${id}/${what}`, seconds);
const now = (f: Frame, id: Id) => turn(id, f.s.tick / 30);
const flicker = (t: number, k = 0) => 0.86 + 0.09 * Math.sin(t * 11 + k * 3) + 0.05 * Math.sin(t * 27 + k * 5);
const near = (f: Frame, at: Vec3, metres: number) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < metres);
/** From one place to another and where he is after so many seconds. */
const step = (a: Vec3, b: Vec3, t: number, pace = 1.4): [at: Vec3, there: boolean] => { const k = clamp((t * pace) / Math.hypot(a[0] - b[0], a[2] - b[2])); return [mix(a, b, k), k === 1]; };
/** Where each of them was in the last picture, for one run of the mission. */
const spots = new WeakMap<object, Map<string, { tick: number; at: Vec3 }>>();
/** He is wanted somewhere else all at once: a noise, a hand that helps. He goes there and is not suddenly there. Returns where he is by now, and from where he comes while he is on his way. */
function goes(f: Frame, key: string, to: Vec3, pace = 3): [at: Vec3, from?: Vec3] {
  let all = spots.get(f.cues); if (!all) spots.set(f.cues, (all = new Map()));
  const last = all.get(key), ticks = last ? f.s.tick - last.tick : 0;
  // Nobody has looked for a while: he is there by now.
  if (!last || ticks < 0 || ticks > 90) { all.set(key, { tick: f.s.tick, at: to }); return [to]; }
  const far = Math.hypot(to[0] - last.at[0], to[2] - last.at[2]), most = (pace / 30) * ticks, at = far <= Math.max(most, 0.001) ? to : mix(last.at, to, most / far);
  all.set(key, { tick: f.s.tick, at });
  return far > most + 0.05 ? [at, last.at] : [at];
}
/** What came over the wall sends everybody down, as it does the friends at the steps. */
const low = (f: Frame) => f.recent('quad/rise', 14) && !f.recent('quad/rise', 4);

// ---- 1
function shirts(f: Frame) {
  const [t, n] = now(f, 'shirts'), burnt = has(f, 'shirts', 'spoiled'), shock = lately(f, 'shirts', 'spoiled', 9), help = lately(f, 'shirts', 'used', 9), used = has(f, 'shirts', 'used');
  const yaw = 0.5, stand = f.at(BOARD, 0, 0, 0.72, yaw), fire = f.at(EMBERS, -0.9, 0, -0.7), hangs = f.at(LINE, 0.4, 0, 0.8, yaw);
  let at = stand, pose: 'work' | 'walk' | 'wait' | 'hide' | 'tend' | 'head' = 'work', to = yaw, irons = false, holds = false;
  if (shock) pose = age(f, 'shirts', 'spoiled') < 5 ? 'hide' : 'head';
  else if (low(f)) pose = 'hide';
  else if (help) irons = true;
  else if (t < 9) { const [p, there] = step(stand, fire, t); at = p; pose = there ? 'tend' : 'walk'; to = there ? face(fire, EMBERS) : face(stand, fire); }
  else if (t < 14) { const [p, there] = step(fire, stand, t - 9); at = p; pose = there ? 'work' : 'walk'; to = there ? yaw : face(fire, stand); }
  else if (t < 28) irons = true;
  // And back to the board before the next round begins.
  else if (t > ROUND.shirts - 2.6) { [at] = step(hangs, stand, t - ROUND.shirts + 2.6); pose = 'walk'; to = face(hangs, stand); }
  else { const [p, there] = step(stand, hangs, t - 28); at = p; pose = there ? 'work' : 'walk'; to = there ? face(hangs, LINE) : face(stand, hangs); holds = true; }
  const [really, from] = goes(f, 'she', at); at = really;
  if (from) { pose = 'walk'; to = face(from, at); irons = false; }
  f.put('life/shirts/table', 'ironBoard', f.at(BOARD, 0, 0.011), { yaw });
  // The iron is as old as she is. It gets its heat from the soup.
  const iron = t < 14 && !help && !shock ? f.at(at, 0.3, pose === 'tend' ? 0.3 : 0.8, -0.3, to) : f.at(BOARD, irons ? 0.02 + 0.26 * Math.sin(f.t * 1.7) : shock ? 0 : 0.55, irons || shock ? 0.838 : 0.829, 0, yaw);
  f.put('life/shirts/iron', 'soleIron', iron, { yaw: yaw + 1.57 });
  // By its handle, wherever it goes: to the embers, back, and over the cloth.
  f.actor('life/shirts/she', 'janitor', at, pose, to, { ground: true, ...((irons || (t < 14 && !help && !shock && pose !== 'hide')) && { rightHand: [iron[0], iron[1] + 0.12, iron[2]] as Vec3 }) });
  if (!holds) f.put('life/shirts/on', 'whiteShirtLaid', f.at(BOARD, -0.05, 0.826, 0, yaw), { yaw });
  else f.put('life/shirts/on', 'whiteShirt', f.at(at, 0, 1.36, -0.42, to), { yaw: to + Math.PI });
  if (irons || shock) f.put('life/shirts/steam', shock ? 'fume' : 'steam', f.at(iron, 0, 0.25), { size: shock ? 1.1 : 0.5 });
  // The line. One more every round, until all six hang there. The one with the hole hangs there too.
  for (const s of [-1, 1]) f.put('life/shirts/post' + s, 'post', f.at(LINE, 2.27 * s, 0.011, 0, yaw), { yaw, size: 1.35 });
  f.put('life/shirts/line', 'washLine', f.at(LINE, 0, 1.72, 0, yaw), { yaw, size: 1.75 });
  const ready = Math.min(6, 1 + n + (used ? 1 : 0));
  for (let i = 0; i < ready; i++) {
    const x = -1.75 + 0.7 * i, p = f.at(LINE, x, 1.72 - 0.0875 * (1 - (x / 2.275) ** 2), 0, yaw);
    f.put('life/shirts/hung' + i, burnt && i === ready - 1 ? 'whiteShirtBurnt' : 'whiteShirtHung', p, { yaw: yaw + 0.03 * Math.sin(f.t * 0.9 + i), pitch: 0.05 + 0.05 * Math.sin(f.t * 1.3 + i) });
  }
  f.put('life/shirts/lampFoot', 'crate', f.at(BOARD, 1.15, 0.011, -0.1, yaw), { yaw });
  f.lamp('life/shirts/lamp', f.at(BOARD, 1.15, 0.491, -0.1, yaw), true, 70);
}

// ---- 2
function laces(f: Frame) {
  const [t] = now(f, 'laces'), fell = lately(f, 'laces', 'spoiled', 14), used = has(f, 'laces', 'used'), done = age(f, 'laces', 'used');
  const seat = f.at(BENCH, 0, 0, 0.1), way = f.at(BENCH, 1, 0, -0.4), turnAt = CORNER, knee = f.at(BENCH, 0.1, 0, -0.85);
  let at = seat, yaw = 0, pose: 'sit' | 'walk' | 'run' | 'limp' | 'floor' | 'wait' | 'help' = 'sit', kneels = t >= 20 && t < 31, open = false;
  if (fell) { pose = 'floor'; at = f.at(BENCH, 1.3, 0, -1.2); kneels = true; }
  else if (low(f)) { pose = 'sit'; kneels = false; }
  else if (used) {
    // It holds. He runs to the corner and back, and to the corner, and cannot stop.
    const lap = Math.hypot(turnAt[0] - way[0], turnAt[2] - way[2]) / 3.1, k = Math.floor(done / lap), u = (done % lap) / lap;
    if (done < 6 * lap) { [at, yaw] = k % 2 ? [mix(turnAt, way, u), face(turnAt, way)] : [mix(way, turnAt, u), face(way, turnAt)]; pose = 'run'; }
    else { at = way; pose = done < 6 * lap + 5 ? 'help' : 'wait'; }
    kneels = false;
  } else if (t < 9) { [at] = step(way, turnAt, t, 1.25); yaw = face(way, turnAt); pose = 'walk'; open = t > 6; }
  else if (t < 11) { at = step(way, turnAt, 9, 1.25)[0]; yaw = face(way, turnAt); pose = 'wait'; open = true; }
  else if (t < 20) { at = step(step(way, turnAt, 9, 1.25)[0], way, t - 11, 1.3)[0]; yaw = face(turnAt, way); pose = 'limp'; open = true; }
  // The alarm can sound at the far end of a lap. Come back to the
  // bench on foot, and only sit or fall once there.
  const [boy, back] = goes(f, 'laces/boy', at, 3.5);
  at = boy;
  if (back) { pose = 'run'; yaw = face(back, at); }
  f.actor('life/laces/boy', 'courier', at, pose, yaw, { ground: true });
  // `neighbour` is who says the line, and lines.ts looks for the voice under that name.
  const [master, walking] = goes(f, 'laces/master', kneels ? (fell ? f.at(BENCH, 1.3, 0, -2) : knee) : f.at(BENCH, -1.3, 0, -0.95), 1.8);
  f.actor('neighbour', 'neighbour', master, walking ? 'walk' : kneels ? 'tend' : used && done < 12 ? 'wave' : low(f) ? 'hide' : pose === 'walk' && t > 6 ? 'point' : 'wait', walking ? face(walking, master) : kneels ? Math.PI : face(master, at), { ground: true });
  if (open || kneels) f.put('life/laces/lace', 'looseLace', f.at(at, 0.1, 0.02, fell ? 0.5 : -0.1, yaw), { yaw: yaw + 0.5 });
  f.put('life/laces/bench', 'slatBench', f.at(BENCH, 0, 0.011, 0.1), {});
  // What they came in, side by side. Nobody has asked for it back.
  for (const i of [0, 1]) f.put('life/laces/helmet' + i, 'helmet', f.at(BENCH, -1.1 - 0.4 * i, 0, 0.3), { yaw: i });
  f.lamp('life/laces/lamp', f.at(BENCH, 0.95, 0, -0.2), true, 60);
}

// ---- 3
function english(f: Frame) {
  const gone = has(f, 'english', 'used'), [t] = now(f, 'english');
  f.put('life/english/book', 'cover', f.at(DESK, 0, 0.77, -0.45), { yaw: 0.2 });
  f.put('life/english/cup', 'cup', f.at(DESK, 0.3, 0.76, -0.4), {});
  f.lamp('life/english/lamp', f.at(DESK, -0.35, 0.76, -0.3), true, 90);
  // A page for every phrase he can say.
  const pages = Math.min(9, 3 + Math.floor(f.s.tick / 30 / 34) + (gone ? 1 : 0));
  for (let i = 0; i < pages; i++) f.put('life/english/page' + i, 'leaf', f.at(DESK, 0.2 * ((i % 3) - 1), 0.765 + 0.002 * i, -0.1 + 0.14 * Math.floor(i / 3)), { yaw: i * 1.3 });
  if (t > 9 && t < 15 && !gone && !has(f, 'english', 'spoiled')) f.put('life/english/reads', 'leaf', f.at(DESK, 0, 1.12, -0.75), { pitch: 1.1 });
  // Outside the south door stands a lamp, and what one leaves there before one goes in. By now that is known here.
  const door: Vec3 = [-303.3, -7.3, 2.9];
  f.lamp('life/english/door', f.at(door, 0, -0.055), true, 120);
  for (let i = 0; i < 3; i++) f.put('life/english/left' + i, i === 1 ? 'shield' : 'helmet', f.at(door, 0.5 + 0.42 * i, i === 1 ? 0.01 : 0.02, -0.1), { yaw: i * 1.7, pitch: i === 1 ? 1.2 : 0, ground: i !== 1 });
  if (gone) f.put('life/english/helmet', 'helmet', f.at(DESK, 0.05, 0.77, 0.45), { yaw: 0.6 });
}

// ---- 4
function relief(f: Frame) {
  const told = has(f, 'relief', 'used');
  // One candle for every place where some of them still stand. He puts one out whenever he comes past it.
  const fires: Row[] = [[-2.6, 0, -0.8], [-1.4, 0, 0.9], [0, 0, -0.4], [1.2, 0, 1.1], [2.4, 0, -0.9], [3.2, 0, 0.3]], out = Math.min(4, Math.floor(f.s.tick / 30 / 44));
  for (const [i, [x, , z]] of fires.entries()) {
    const at = f.at(TABLE, x, 0.02, z, 0.139);
    f.put('life/relief/candle' + i, 'candle', at, {});
    if (i >= out) f.put('life/relief/flame' + i, 'flame', f.at(at, 0, 0.12), { size: 0.12 * flicker(f.t, i) });
    else if (i === out - 1) f.put('life/relief/smoke', 'steam', f.at(at, 0, 0.2), { size: 0.18 });
  }
  f.light('life/reliefLight', f.at(TABLE, 0.6, 0.7), 210 * flicker(f.t), 7, 0xffa860);
  f.lamp('life/relief/door', [-290.9, -3.59, -18.6], true, 120);
  // The dam, from memory. It stands where the river comes in.
  f.put('life/relief/dam', 'toyDam', f.at(TABLE, -3.4, 0.03, 1.6, 0.139), { yaw: 0.6, size: 0.7 });
  f.put('life/relief/satchel', 'parcel', f.at(HINT, -0.5, 0, 0.9), { yaw: 0.4 });
  // Their own wall, eight pegs. Where he has taken two away, two are missing.
  for (let i = 0; i < 9; i++) if (!told || (i !== 3 && i !== 4)) f.put('life/relief/peg' + i, 'toyPeg', f.at(TABLE, 1.9, 0.05, -1.1 + i * 0.16, 0.139), { yaw: 0.139, size: 1.6 });
  if (told) for (const i of [0, 1]) f.put('life/relief/taken' + i, 'toyPeg', f.at(TABLE, 1.5 - 0.14 * i, 0.03, -0.45), { roll: 1.5, yaw: i, size: 1.6 });
}

// ---- 5
/** Strokes of chalk on a door: along it, up, how long, how steep. Three signs in a row. Nothing one could read. */
const SIGNS: [number, number, number, number][] = [[0.14, 1.72, 0.26, 0.28], [0.27, 1.72, 0.26, -0.28], [0.2, 1.68, 0.12, 1.57], [0.42, 1.72, 0.26, 0], [0.5, 1.82, 0.14, 1.57], [0.5, 1.62, 0.14, 1.57], [0.68, 1.72, 0.26, 0.45], [0.8, 1.72, 0.26, -0.45], [0.74, 1.72, 0.2, 0]];
function chalk(f: Frame, key: string, count: number, down: number) {
  for (const [i, [u, h, long, slant]] of SIGNS.entries()) if (i < count) f.put(key + i, 'stripe', f.at(SLATE, 0.062, h - down + 0.115, -0.48 + u), { roll: Math.PI / 2, pitch: slant, yaw: 0, size: long / 1.91 });
}
function lesson(f: Frame) {
  const [t, n] = now(f, 'lesson'), over = has(f, 'lesson', 'spoiled'), end = has(f, 'lesson', 'ends');
  // A door out of Comal for a blackboard, chairs out of Flowers, and sandbags where one would expect them.
  f.put('life/lesson/slate', 'doorSlate', f.at(SLATE, 0.09, 0.115, -0.48), { yaw: -Math.PI / 2 });
  f.put('life/lesson/prop', 'plank', f.at(SLATE, 0.5, 0.98), { yaw: Math.PI / 2, pitch: 0.9, size: 0.6 });
  // Broken off, half a sign stays there for good. A lesson that ended leaves all of it.
  chalk(f, 'life/lesson/hers', end ? 9 : over ? 4 : Math.floor(clamp(t / 13) * 9), 0);
  if (end || (!over && t > 20)) chalk(f, 'life/lesson/his', end ? 9 : Math.floor(clamp((t - 21) / 11) * (6 + (n % 4))), 0.55);
  if (end) chalk(f, 'life/lesson/yours', 9, 1.1);
  for (const [i, at] of [...PUPILS, ...FREE].entries()) {
    const thrown = over && i < 4;
    f.put('life/lesson/chair' + i, 'chair', f.at(at, thrown ? 0.3 : 0.06, thrown ? 0.22 : 0), { yaw: -Math.PI / 2 + (thrown ? i * 1.1 : 0.06 * Math.sin(i * 4)), pitch: thrown ? 1.5 : 0, ground: !thrown });
    if (end && i < 4) f.put('life/lesson/sword' + i, 'laid', f.at(at, -0.1, 0, 0.1), { yaw: 1.4 + 0.2 * i, ground: true });
  }
  for (let i = 0; i < 9; i++) f.put('life/lesson/bag' + i, 'bag', f.at(SLATE, 0.35 + 0.1 * (i % 2), 0, -2.6 + (i % 5) * 1.25 + (i > 4 ? 0.6 : 0)), { yaw: 1.5 + 0.2 * Math.sin(i * 5), ground: true });
  f.lamp('life/lesson/lamp', f.at(SLATE, -0.2, 0, 0.9), !over && !f.is('hill'), 110);
}

// ---- 6
/** Where eight pieces stand after so many moves: along, across. */
const MEN = ['paleBishop', 'paleRook', 'palePawn', 'paleKing', 'darkRook', 'darkQueen', 'darkRook', 'darkKing'] as const;
const PIECES: Row[] = [[-3, 0, -2], [-1, 0, -3], [1, 0, -2], [2, 0, -3], [-3, 0, 2], [0, 0, 3], [1, 0, 1], [3, 0, 3]];
const YOURS: [number, number, number][] = [[6, 1, -1], [4, -3, 0], [5, 2, -2]], HIS: [number, number, number][] = [[2, 1, 0], [0, -2, -1]];
function chess(f: Frame) {
  const over = has(f, 'chess', 'spoiled'), mate = has(f, 'chess', 'mate'), [t] = now(f, 'chess'), size = 0.055;
  f.put('life/chess/crate', 'crate', f.at(GAME, 0, 0), { size: 1.05, ground: true });
  f.put('life/chess/board', 'chessBoard', f.at(GAME, size / 2, 0.497, size / 2), {});
  for (const [i, at] of [f.at(GAME, -0.95), STOOL].entries()) f.put('life/chess/stool' + i, 'crate', at, { size: 0.62, yaw: 1.57 + i * 0.2, roll: over && i ? 1.57 : 0, ground: true });
  const where = PIECES.map(([x, , z]) => [x, z] as [number, number]);
  for (let k = 0; k < MOVES; k++) { if (has(f, 'chess', 'move/' + k)) where[YOURS[k][0]] = [YOURS[k][1], YOURS[k][2]]; if (HIS[k] && has(f, 'chess', 'answer/' + k)) where[HIS[k][0]] = [HIS[k][1], HIS[k][2]]; }
  for (const [i, [x, z]] of where.entries()) {
    const at = over ? f.at(GAME, 0.5 + 0.3 * Math.sin(i * 7), 0.02, 0.9 * Math.cos(i * 5)) : f.at(GAME, x * size, 0.5157, z * size), falls = over || (mate && i === 3);
    f.put('life/chess/piece' + i, MEN[i], falls ? f.at(at, 0, 0.018) : at, { yaw: i, roll: falls ? 1.5 : 0, ground: over });
  }
  for (const s of [-1, 1]) f.put('life/chess/cup' + s, 'cup', f.at(GAME, 0.36 * s, 0.496, 0.18), { yaw: s });
  if (!over) f.put('life/chess/steam', 'steam', f.at(GAME, 0.36, 0.66, 0.18), { size: 0.16 });
  // His half of the lamp's light. He has turned it up since yesterday.
  f.lamp('life/chess/lamp', f.at(GAME, -0.33, 0.496, -0.12), !over, t > 18 && t < 44 ? 130 : 95);
  // The moves of eight nights came over like this.
  f.put('life/chess/post', 'post', f.at(GAME, -0.6, 0, -1.1), { ground: true });
  for (let i = 0; i < 7; i++) { const at = f.at(GAME, -0.545, 0.45 + i * 0.12, -1.1 + 0.03 * Math.sin(i * 4)); f.put('life/chess/bolt' + i, 'arrow', at, { yaw: -Math.PI / 2 + 0.1 * Math.sin(i * 3), pitch: 1.66, size: 0.6 }); f.put('life/chess/note' + i, 'leaf', f.at(at, 0.18, 0.02), { pitch: 1.4, yaw: 1.4, size: 0.35 }); }
}

// ---- 7
function receipts(f: Frame) {
  const opens = age(f, 'receipts', 'opens'), ends = has(f, 'receipts', 'ends'), [r] = now(f, 'receipts'), t = r % 12, shock = lately(f, 'receipts', 'spoiled', 14), used = has(f, 'receipts', 'used');
  f.put('life/receipts/table', 'table', COUNTER, {});
  f.put('life/receipts/book', 'ledger', f.at(COUNTER, 0, 0.8, 0.12), { yaw: Math.PI, pitch: -0.15, size: 0.8 });
  f.put('life/receipts/quill', 'quill', f.at(COUNTER, 0.12, 0.81, 0.1), { size: 0.8, roll: LIES, writes: opens >= 0 && !ends });
  f.lamp('life/receipts/lamp', f.at(COUNTER, -0.5, 0.8, 0), true, 130);
  // Everybody who came before, and one more every twelve seconds. In an uproar each takes his own out again.
  const all = Math.min(16, 5 + Math.floor(Math.max(0, opens) / 12) + (used ? 1 : 0)), s = shock ? Math.max(0, all - 3) : all;
  for (let i = 0; i < s; i++) { const at = f.at(SWORDS, 0.13 * (i % 6) - 0.3, 0.012 * Math.floor(i / 6), 0.1 * Math.sin(i * 5)); f.put('life/receipts/sword' + i, 'laid', at, { yaw: 0.15 * Math.sin(i * 3) }); f.put('life/receipts/slip' + i, 'swordSlip', f.at(at, 0, 0, 0.3), { yaw: 0.3 * Math.sin(i * 2) }); }
  // Queue on the porch side of the desk. One signs, steps back along
  // the desk and lets the others move up behind him, clear of the arch.
  const places: Vec3[] = [[-21.53, 0.02, -7.49], [-22.38, 0.02, -5.95], [-23.35, 0.02, -6.88]];
  const u = clamp((t - 10.1) / 1.6), shift = u * u * (3 - 2 * u);
  const turnTo = (a: number, b: number, amount: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * clamp(amount);
  const waiting = (k: number) => face(places[k], k ? places[k - 1] : COUNTER);
  for (let k = 0; k < places.length; k++) {
    const next = (k + 2) % 3, from = places[k], to = places[next], at = mix(from, to, shift);
    const who = 'life/receipts/man' + ((k + Math.floor(r / 12)) % 3);
    const moving = shift > 0 && shift < 1;
    const forward = turnTo(waiting(k), face(from, to), (t - 9.55) / 0.65);
    const yaw = turnTo(forward, waiting(next), (t - 11.5) / 0.5);
    f.actor(who, 'prisoner', at, moving ? 'walk' : shock ? (k ? 'hide' : 'yield') : ends ? 'head' : k === 0 && t > 6 && t < 9.55 ? 'write' : 'wait', yaw, { ground: true });
    if (shock) f.put('life/receipts/held' + k, 'laid', f.at(at, 0.1, 0.9, -0.3, Math.PI), { pitch: 0.9 });
  }
  if (lately(f, 'receipts', 'used', 7)) f.put('life/receipts/yours', 'leaf', f.at(COUNTER, 0.1, 0.84, -0.34 + 0.1 * clamp(age(f, 'receipts', 'used') / 6)), { size: 0.9 });
}

// ---- 8
function birds(f: Frame) {
  const [t] = now(f, 'birds'), gone = age(f, 'birds', 'spoiled'), used = age(f, 'birds', 'used');
  // Whoever has the bread has the birds. The simulation says who that is.
  const friend = f.s.players.find((p) => has(f, 'birds', 'with/' + p.id)), centre = used >= 0 && friend ? friend.position : LOOKOUT;
  if (used < 0 && gone < 0) f.put('life/birds/bread', 'bread', f.at(BREAD, 0, 0.12), {});
  if (gone > 9) return;
  // Up when he throws his hands up, once round, and back on the same stones.
  const fly = gone >= 0 ? 1 : used >= 0 ? (used < 1.5 ? used / 1.5 : 1) : t > 11 && t < 20 ? Math.min(1, (t - 11) / 1.4, (20 - t) / 1.6) : 0;
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 0.4, sill: Vec3 = f.at(LOOKOUT, 0.5 + 0.42 * Math.sin(a * 2), 0.03, 0.5 + 0.5 * Math.cos(a)), w = f.t * 1.05 + a, wide = used >= 0 ? 2.3 + 0.3 * (i % 3) : 3.6 + 0.5 * (i % 3);
    const circle: Vec3 = [centre[0] + wide * Math.cos(w), centre[1] + (used >= 0 ? 2.9 : 3.2) + 0.5 * Math.sin(w * 1.7 + i), centre[2] + wide * Math.sin(w)], up = Math.max(0, gone);
    const at = mix(mix(sill, circle, fly), [circle[0] + Math.cos(a) * up * 5, circle[1] + up * 1.7, circle[2] + Math.sin(a) * up * 5], gone >= 0 ? 1 : 0);
    f.put('far/life/bird' + i, fly && Math.floor(f.t * 6 + i) % 2 ? 'glide' : 'gull', at, { yaw: gone >= 0 ? Math.atan2(-Math.cos(a), -Math.sin(a)) : fly ? -w + Math.PI : a + 0.4 * Math.sin(f.t * 0.7 + i), size: 0.66, far: 140 });
  }
}

// ---- 9
function dog(f: Frame) {
  f.put('life/dog/bowl', 'waterBowl', [-18.3, 4.971, -9.35], {});
  f.put('life/dog/leash', 'leashDown', [-18.75, 4.971, -9.1], { yaw: 1.1 });
}

// ---- 10
function phones(f: Frame) {
  if (!has(f, 'phones', 'opens') && !f.is('complete')) return;
  let gone = 0, last = -1;
  for (let i = 0; i < PHONES; i++) if (has(f, 'phones', 'given/' + i)) { gone = i + 1; last = age(f, 'phones', 'given/' + i); }
  const [t] = now(f, 'phones'), fell = lately(f, 'phones', 'spoiled', 9), rings = !fell && gone < PHONES && t > 4 && t < 12;
  f.put('life/phones/table', 'table', FOUND, {});
  for (let i = gone; i < PHONES; i++) {
    const shake = rings && i === gone ? 0.03 * Math.sin(f.t * 55) : 0, at = fell ? f.at(FOUND, -0.9 + 0.26 * i, 0.01, -0.75 - 0.2 * Math.abs(Math.sin(i * 3))) : f.at(FOUND, -0.52 + 0.15 * i, 0.798, -0.1 + 0.04 * (i % 2));
    f.put('life/phones/one' + i, rings && i === gone ? 'foundPhoneRings' : 'foundPhone', at, { yaw: 0.15 * Math.sin(i * 5) + shake + (fell ? i : 0) });
    if (rings && i === gone) f.light('life/phonesLight', f.at(at, 0, 0.22), 60, 2.4, 0xbfdcff);
  }
  // He has written on each where it was found. The rest of the tray came with them.
  f.put('life/phones/helmet', 'helmet', f.at(FOUND, 0.5, 0.8, 0.2), { yaw: 2.4 });
  f.put('life/phones/glove', 'glove', f.at(FOUND, 0.28, 0.82, 0.22), { yaw: 0.5 });
  const keeper = fell ? f.at(FOUND, -0.2, 0, -1.25) : f.at(FOUND, 0.1, 0, 0.72);
  f.actor('life/phones/he', 'mechanic', keeper, fell ? 'tend' : rings ? 'point' : 'wait', fell ? Math.PI : 0, { ground: true });
  if (!gone || last > 16) return;
  // Somebody knows that sound. Three seconds to the table, a hand over the mouth, and then a voice.
  const k = gone - 1, from: Vec3 = [FOUND[0] + 9.5, FOUND[1], FOUND[2] - 3.6], corner = f.at(FOUND, 0.5, 0, -2.1), at = f.at(FOUND, 0.3, 0, -0.95), u = clamp(last / 2.4), leaves = clamp((last - 9) / 7);
  // Down the middle of the corridor and round the corner of the wall, not through it.
  const way = leaves ? 1 - leaves : u, turns = 0.89, along = way < turns, p = along ? mix(from, corner, way / turns) : mix(corner, at, (way - turns) / (1 - turns)), a = along ? from : corner, b = along ? corner : at, pose = u < 1 ? 'run' : leaves ? 'walk' : last < 4.5 ? 'mouth' : 'call';
  if (leaves < 1) f.actor('life/phones/owner' + k, ['student', 'roommate', 'neighbour', 'owner'][k % 4], p, pose, u < 1 ? face(a, b) : leaves ? face(b, a) : Math.PI, { ground: true });
}

const parts: Record<Id, (f: Frame) => void> = { shirts, laces, english, relief, lesson, chess, receipts, birds, dog, phones };
const CENTRE: Record<Id, Vec3> = { shirts: BOARD, laces: BENCH, english: DESK, relief: SIDES[1], lesson: SLATE, chess: GAME, receipts: COUNTER, birds: LOOKOUT, dog: [-14, 5, -9], phones: FOUND };
/** What stays when they have gone stays for the rest of the mission, for as long as somebody could see it. */
const STAYS: Partial<Record<Id, string[]>> = { lesson: ['hill'], phones: ['complete'] };
export function life(f: Frame) {
  for (const id of Object.keys(parts) as Id[])
    if ((goesOn(id, f.id) || STAYS[id]?.includes(f.id)) && (id === 'birds' || near(f, CENTRE[id], 74))) parts[id](f);
}
