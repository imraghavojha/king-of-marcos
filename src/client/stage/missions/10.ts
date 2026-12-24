import { Course, toWorld } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { ANSWER, bars, DOCK, DOME, doorways, FLIGHT, gaps, JUDGE, middle, RETURN, SILL, STAY, toSnow, WINDOW } from '../../../../content/missions/10-epiphany/places.ts';
import { course, FOOT, LONG, POINTS } from '../../../../content/missions/10-epiphany/moment.ts';
import { DROP, HUNG, KNOT, RADIUS } from '../../../../content/missions/10-epiphany/ring.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';

// Blue snow and candle flame. Nothing electric burns in the Square until she turns one bulb, so every light here has a flame
// under it, or is one of hers.
const FLAME = 0xffa24e, BULB = 0xffdca6, SKY = 0x7f9fd8;
const BENCH = face(JUDGE, ANSWER);
const ROLES = ['student', 'owner', 'neighbour', 'prisoner', 'roommate', 'mechanic'];
/** Where torches fell when everybody ran: on the four ways out, thickest near the stage. */
const TORCHES: Vec3[] = gaps.flatMap((gap, k) => [0.16, 0.3, 0.47, 0.66].map((t, i): Vec3 => { const p = mix(DOCK, gap, t); return [p[0] + ((k * 7 + i * 5) % 5) - 2, p[1], p[2] + ((k * 3 + i * 4) % 5) - 2]; }));
const candles = Array.from({ length: 40 }, (_, i): Vec3 => [Math.cos((i / 40) * Math.PI * 2) * RADIUS, -DROP + 0.2, Math.sin((i / 40) * Math.PI * 2) * RADIUS]);
const hung = new Course(course), RING = hung.piece('ring'), BRIDGE = hung.piece('bridge'), MAST = hung.piece('mast'), STAR = hung.piece('star'), LAST = hung.piece('last'), STONE = hung.piece('stone');

/** Seconds since something happened that stays so. Whoever was not there to see it is told by the mission a moment later. */
const since = (f: Frame, cue: string, now: string) => (f.has(cue) ? f.age(cue) : f.has('now/' + now) ? 99 : -1);

/** A hanging thing between two points, link by link. */
function chain(f: Frame, key: string, from: Vec3, to: Vec3) {
  const far = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), n = Math.max(1, Math.ceil(far / 1.9)), flat = Math.hypot(to[0] - from[0], to[2] - from[2]);
  for (let i = 0; i < n; i++) f.put(key + i, 'chain', mix(from, to, i / n), { yaw: face(from, to), pitch: Math.atan2(flat, from[1] - to[1]), size: far / n / 1.95 });
}
/** The bridge of planks, the ring under it and its forty candles, wherever they are at this moment. */
function ring(f: Frame) {
  if (f.s.course) hung.state = f.s.course;
  const pose = hung.poseAt(RING, f.s.tick), planks = hung.poseAt(BRIDGE, f.s.tick), down = since(f, 'ring/lands', 'ring') >= 0, yaw = Math.atan2(pose.r[6], pose.r[8]);
  const at = (p: Vec3) => toWorld(pose, p), on = (p: Vec3) => toWorld(planks, p);
  const roll = Math.asin(Math.max(-1, Math.min(1, planks.r[1]))), tilt = Math.atan2(planks.r[7], planks.r[4]);
  for (let n = -1; n <= 1; n++) for (let k = -4; k <= 4; k++) f.put(`bridge${n}${k}`, 'plank', on([n * 2.2, 0, k * 0.245]), { yaw: Math.atan2(planks.r[6], planks.r[8]) + Math.PI / 2, pitch: -roll, roll: tilt });
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; f.put('iron' + i, 'propTimber', at([Math.cos(a) * RADIUS, -DROP, Math.sin(a) * RADIUS]), { yaw: yaw - a, size: 0.86 }); }
  // They hold it for as long as it hangs.
  if (!down) for (const [i, a] of [0.4, 2.5, 4.6].entries()) chain(f, 'hang' + i, on([Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4]), at([Math.cos(a) * RADIUS, -DROP, Math.sin(a) * RADIUS]));
  if (!f.has('ring/falls') && !hung.state.starts[RING]) {
    chain(f, 'tied', KNOT, on([0, 0, -0.5]));
    f.put('knot', 'pin', KNOT, { size: 1.3 });
    // It is only worth a look when there is somebody to look at it.
    f.light('knotLight', f.at(KNOT, 0, 0.3), f.active('knot') ? 160 + 60 * Math.sin(f.t * 5) : 40, 3, FLAME);
  }
  // Most of them go out on the way down. Those that do not are enough to see him get up.
  candles.forEach((c, i) => { if (!down || i % 4 === 0) f.put('candle' + i, 'flame', at(c), { size: 0.42 + 0.05 * Math.sin(f.t * 9 + i * 1.7) }); });
  f.light('ringLight', at([0, -DROP + 0.5, 0]), (down ? 520 : 2300) + 130 * Math.sin(f.t * 7.3), 15, FLAME);
  if (f.recent('ring/lands', 3)) {
    const t = f.age('ring/lands');
    for (let i = 0; i < 6; i++) { const a = i * 1.05; f.put('crash' + i, 'dust', f.at(DOME, Math.cos(a) * (2.2 + t * 1.6), 0.5, Math.sin(a) * (2.2 + t * 1.6)), { size: 1.6 + t }); }
  }
  // A hole in the dome, evening in it, and snow that has never been in here before.
  const t = since(f, 'dome/hit', 'dome');
  if (t >= 0) {
    f.light('hole', [-179.3, -7.6, 723.4], 2600, 22, SKY);
    if (t < 4) for (let i = 0; i < 5; i++) f.put('plasterDust' + i, 'dust', f.at(HUNG, 1.4 * Math.cos(i * 2) - 0.6, 4.4 - t * (2.4 + i * 0.5), 1.4 * Math.sin(i * 2) - 3.2 + t), { size: 1.8 + t * 0.6 });
    for (let i = 0; i < 22; i++) { const u = (f.t * (0.09 + (i % 5) * 0.012) + i * 0.137) % 1; f.put('flake' + i, 'paper', f.at(HUNG, 1.9 * Math.sin(i * 2.4 + u * 3), 4.4 - u * 17.2, -2.6 + 1.9 * Math.cos(i * 1.9 + u * 2) + 1.6 * u), { size: 0.09, yaw: i + u * 5, roll: u * 9 }); }
  }
}

/** Every bulb on five bars. */
const BULBS: Vec3[] = POINTS.flatMap((p, i) => [0, 0.27, 0.73].map((u) => mix(p, POINTS[(i + 2) % 5], u)));
const RED = 0xff3a22;
/** The mast on the saloon and the star on top of it, from the first minute on. It is dark until she lights it, and it never quite goes out again. */
function star(f: Frame) {
  if (f.s.course) hung.state = f.s.course;
  const pose = hung.poseAt(hung.state.gone.includes(STAR) ? LAST : STAR, f.s.tick), lit = since(f, 'bulb/hers', 'hers'), over = since(f, 'mast/struck', 'mast'), broken = over >= 0 ? since(f, 'dome/hit', 'dome') : -1, up = f.age('star/on');
  // It warms up one point after another, on a transformer that is older than she is.
  const from = up >= 0 ? up - 1.2 : lit - 2.2, n = lit < 0 ? 0 : Math.min(BULBS.length, Math.floor(from * 5));
  let on = 0;
  BULBS.forEach((p, i) => {
    // Every third one does not live through the wall.
    const dead = broken >= 0 && (i % 3 === 1 || (Math.sin(f.t * 13 + i * 5) > 0.93)), burns = i < n && !dead;
    if (burns) on++;
    f.put('starBulb' + i, burns ? 'headlamp' : 'coldBulb', toWorld(pose, p), { far: 420, size: 1.5 });
  });
  const flicker = broken >= 0 ? 0.55 + 0.35 * Math.sin(f.t * 11) * Math.sin(f.t * 3.7) : 1;
  f.light('starLight', toWorld(pose, [0, 0, 0]), on * 260 * flicker, broken >= 0 ? 17 : 34, BULB, 420);
  // An aircraft lamp, halfway. Someone is still paying for it.
  const foot = hung.poseAt(MAST, f.s.tick);
  if (n > 0 && over < 14) f.light('mastRed', toWorld(foot, [0, LONG * 0.5, -0.7]), f.t % 1.6 < 0.8 ? 420 : 30, 9, RED, 300);
  // The stone. It was told to look for light.
  const start = hung.state.starts[STONE];
  if (start && !hung.state.gone.includes(STONE)) {
    const fire = hung.poseAt(STONE, f.s.tick).p;
    f.put('fireball', 'blaze', fire, { size: 1.5, far: 400 });
    for (let i = 1; i < 9; i++) { const q = hung.poseAt(STONE, Math.max(start, f.s.tick - i * 1.6)).p; f.put('trail' + i, i < 4 ? 'flame' : 'dust', q, { size: i < 4 ? 1.5 - i * 0.25 : 0.5 + i * 0.12, far: 400 }); }
    f.light('fireLight', fire, 5200, 34, 0xff7a2a, 400);
  }
  if (over >= 0 && over < 2.6) for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.6 + over * (1.6 + 0.4 * (i % 3)); f.put('footDust' + i, 'dust', f.at(FOOT, Math.cos(a) * r, 0.5 + over * (0.3 + (i % 4) * 0.35), Math.sin(a) * r), { size: 1.4 + over }); }
  // Embers under its foot for the rest of the evening.
  if (over >= 0) { f.put('footFire', 'blaze', f.at(FOOT, 1.9, over > 12 ? -3.6 : 0.1, 1.2), { size: 1, far: 200 }); f.light('footLight', f.at(FOOT, 1.9, 1, 1.2), 900 + 200 * Math.sin(f.t * 9), 12, FLAME); }
  // Snow off sixty metres of roof edge and pipe, when it comes to rest.
  const lies = f.age('dome/hit');
  if (over >= 0 && lies >= 0 && lies < 3) for (let i = 0; i < 12; i++) f.put('shaken' + i, 'dust', toWorld(foot, [0.9 * Math.sin(i * 3), 6 + i * 4.6, 0.5 + lies * (1.6 + (i % 3))]), { size: 0.9 + lies * 0.7, far: 200 });
  // The roof goes in behind them.
  const fell = f.age('roof/falls');
  if (fell >= 0 && fell < 3) for (let i = 0; i < 8; i++) f.put('roofDust' + i, 'dust', f.at(FOOT, Math.sin(i * 2.4) * (1.4 + fell), 0.3 + fell * 0.8, -2 + Math.cos(i * 1.7) * (1.6 + fell)), { size: 1.6 + fell, far: 200 });
}

/** The stage before the north door. */
function trial(f: Frame) {
  const over = since(f, 'trial/ends', 'over') >= 0, table = f.at(JUDGE, 0, 0, -0.95, BENCH), set = f.shown('courthouse', 'trial');
  if (!set) return;
  f.put('table', 'table', table, { yaw: BENCH });
  f.put('record', 'register', f.at(table, 0, 0.805), { yaw: BENCH });
  if (!f.has('judge/chair')) f.put('seat', 'chair', JUDGE, { yaw: BENCH });
  // He has pulled it aside to make room.
  else f.put('seat', 'chair', f.at(JUDGE, -0.9 * clamp(f.age('judge/chair') * 1.4), 0, 0.1, BENCH), { yaw: BENCH + 0.5 });
  f.lamp('bench', f.at(table, -0.62, 0.82, 0, BENCH), true, 340);
  if (!over) {
    // What she did. It lies beside the book, and it is off.
    f.put('exhibit', 'coldBulb', f.at(table, 0.55, 0.92, 0.05, BENCH), { roll: 1.4 });
    // The one thing up here that is brighter than it needs to be.
    if (f.active('awning')) {
      f.put('stayPin', 'pin', STAY, { yaw: BENCH, size: 1.3 });
      f.put('stayRope', 'rope', f.at(STAY, 0, -0.1), { yaw: BENCH, size: 0.6 });
      f.light('stayLight', f.at(STAY, 0, 0.35, -0.4), 620 + 70 * Math.sin(f.t * 8), 4, FLAME);
    }
  }
  if (f.recent('awning/fall', 3.2)) {
    const t = clamp(f.age('awning/fall') / 0.95), q: Vec3 = [-185.8, -21.6, 700.1];
    f.put('canvas', 'tent', f.at(q, 0, -2.7 * t * t), { yaw: BENCH, roll: t * 0.42 });
    for (let i = 0; i < 5; i++) f.put('powder' + i, 'dust', f.at(q, i * 1.3 - 2.6, -2.9 * t * t, 0.6 * Math.sin(i * 3)), { size: 1.2 + f.age('awning/fall') });
  } else if (since(f, 'awning/fall', 'canvas') >= 0) f.put('canvas', 'tent', [-185.8, -24.3, 700.1], { yaw: BENCH, roll: 0.42 });
}

/** The first roof: the same rope, and two men under it who are not looking. */
function lesson(f: Frame) {
  const at: Vec3 = [-211, -13.15, 653];
  if (f.active('stay')) {
    f.put('small', 'tent', at, { size: 0.62, yaw: 0.14 });
    f.put('smallPin', 'pin', 'stay', { size: 0.8 });
    f.light('smallLight', f.at('stay', 0, 0.3), 210, 3, FLAME);
  } else if (f.has('stay/fall')) {
    const t = clamp(f.age('stay/fall') / 0.7);
    f.put('small', 'tent', f.at(at, 0, -1.75 * t * t), { size: 0.62, yaw: 0.14, roll: 0.3 * t });
    if (f.recent('stay/fall', 2)) f.put('smallPowder', 'dust', f.at(at, 0, -1.6 * t), { size: 1.4 + t });
  }
}

/** Walls that go, on both sides' account. */
function walls(f: Frame) {
  if (since(f, 'wall/through', 'gap') < 0) {
    f.put('charge', 'charge', 'charge', { yaw: 1.54 });
    const lit = f.age('wall/fuse');
    if (lit >= 0) f.put('spark', 'flame', f.at('charge', 0.12, 0.41 - lit * 0.092), { size: 0.5 });
    f.light('fuseLight', f.at('charge', 0.24, 0.42), lit >= 0 ? 190 + 60 * Math.sin(f.t * 31) : 60, 3, 0xff8429);
  }
  const burst = (key: string, at: Vec3, side: number, t: number, n: number) => {
    for (const s of [-1, 0, 1]) f.put(key + 'Dust' + s, 'dust', f.at(at, side * (0.6 + 1.6 * clamp(t)), 0.2, 0.8 * s), { size: 1.5 + t });
    for (let i = 0; i < n; i++) { const u = clamp(t * 1.3 - 0.02 * i); f.put(key + i, i % 2 ? 'brick' : 'plaster', f.at(at, side * 3.2 * u * (0.5 + 0.06 * i), 0.8 - 2 * u * u + 0.4 * Math.sin(i * 5), 0.28 * (i - n / 2) * (0.4 + u)), { yaw: i, roll: 6 * u + i, size: 1.2 }); }
  };
  if (f.recent('wall/through', 2.4)) burst('gap', f.at('charge', 0.8), 1, f.age('wall/through'), 10);
  // Their ram: every blow jumps the wall and throws plaster into the room.
  const spot = [0, 1, 2, 3, 4, 5, 6, 7].find((k) => f.has('ram/at' + k));
  if (spot === undefined) return;
  const at = doorways[spot >> 1][spot & 1], me = f.s.players[0]?.position ?? DOCK, side = me[0] < at[0] ? -1 : 1;
  for (const n of [1, 2, 3]) {
    const t = f.age('ram/blow' + n);
    if (t < 0 || t > 1.6 || f.has('ram/through')) continue;
    for (let i = 0; i < 2 + 2 * n; i++) { const u = clamp(t * 1.6 - 0.04 * i); f.put('chip' + n + i, i % 3 === 2 ? 'bottle' : 'plaster', f.at(at, side * (0.3 + u * (1 + 0.24 * (i % 4))), 0.6 + 0.4 * Math.sin(i * 7) - 1.8 * u * u, 0.36 * (i - n)), { yaw: i, roll: 5 * u + i }); }
    f.put('ramDust' + n, 'dust', f.at(at, side * 0.4, 0.2), { size: 0.7 + 0.35 * n + t });
    f.light('ramCrack' + n, f.at(at, side * 0.3, 0.1), 190 * n * (1 - t / 1.6), 3.2, FLAME);
  }
  if (f.recent('ram/through', 2.4)) burst('burst', at, side, f.age('ram/through'), 12);
}

/** Every house its own light, and hers over all of them. */
function row(f: Frame) {
  for (const [k, id] of bars.entries()) {
    const age = since(f, 'bulb/' + id, id), at = middle[id];
    if (age < 0) { f.light('candleIn' + k, f.at(at, 0.6, 1.1, 2), 90 + 14 * Math.sin(f.t * 6 + k * 2), 5, FLAME); continue; }
    // It takes two tries. It is an old bulb in a cold house.
    const on = age > 0.5 || (age > 0.12 && age < 0.22);
    f.put('bulb' + k, on ? 'headlamp' : 'coldBulb', f.at(at, 0, 2.1), { yaw: k });
    f.light('bulbIn' + k, f.at(at, 0, 1.9), on ? 900 : 0, 8, BULB);
    f.light('bulbOut' + k, f.at(at, -1.6, 1.6, 12.4), on ? 1100 : 0, 9, BULB, 130);
  }
  const lit = since(f, 'bulb/hers', 'hers'), on = lit > 0;
  f.put('hers', on ? 'headlamp' : 'coldBulb', f.at(WINDOW, -0.3, 0.55, -1), { far: 160 });
  f.light('hersIn', f.at(WINDOW, -0.3, 0.3, -1.1), on ? 1900 : 0, 9, BULB, 170);
  f.light('hersOut', f.at(WINDOW, 0.1, 0.1, 1.3), on ? 2100 : 0, 12, BULB, 170);
  // Over the little stage at Harvers. Nobody has got round to these.
  for (let i = 0; i < 9; i++) f.put('dead' + i, 'coldBulb', f.at(middle.harvers, i * 0.8 - 3.2, 2.5 - 0.35 * Math.sin((i / 8) * Math.PI), -6), { roll: 0.08 * Math.sin(f.t + i) });
  const plays = f.recent('saloon/plays', 40);
  f.put('music', 'juke', f.at('jukebox', 0, -0.65), { yaw: 0.14 });
  f.light('musicLight', f.at('jukebox', 0, 0.3, 0.56), plays ? 260 + 60 * Math.sin(f.t * 5) : 24, 4, 0xf75948);
  // Two hundred telephones in crates, and one of them has somebody on it.
  const rings = f.recent('root/ring', 2.4) && !f.has('root/up');
  f.put('phone', 'phone', 'phone', { yaw: 0.6 + (rings ? 0.05 * Math.sin(f.t * 70) : 0) });
  f.light('phoneLight', f.at('phone', 0, 0.25), rings ? 150 : f.has('root/up') ? 40 : 6, 2.6, 0xa8c8ff);
  for (let i = 0; i < 12; i++) f.put('taken' + i, 'phone', f.at('phone', 0.3 + (i % 4) * 0.2, -0.04, 0.3 + Math.floor(i / 4) * 0.26), { yaw: i * 1.3 });
}

/** Those behind the door, and what they look like once they stand in the snow. */
function forty(f: Frame) {
  const t = since(f, 'court/door', 'door');
  if (t < 0) {
    f.light('waitingGlow', f.at(SILL, 2.6, 1.4, 1.2), 420 + 40 * Math.sin(f.t * 5), 6, FLAME);
    if (f.active('waiting')) f.put('latch', 'latch', 'waiting', { yaw: 1.57 });
    if (f.recent('court/knock', 1.2)) f.put('knockDust', 'dust', f.at(SILL, 0.8, 1.5), { size: 0.3 + 0.3 * f.age('court/knock') });
    return;
  }
  // The mission moves the first ten. These are the other thirty, and they come out behind them.
  for (let i = 0; i < 30; i++) {
    const way = toSnow['held' + (i % 10)], late = 8.4 + i * 0.42, end: Vec3 = [-196 + (i % 10) * 2 + 0.5 * Math.sin(i * 5), -25.1, 689.6 - Math.floor(i / 10) * 1.5 - 0.4 * Math.cos(i * 3)];
    const list = [...way.slice(0, -1), end];
    let d = (t - late) * 1.75, k = 1, long = 0;
    if (d < 0) continue;
    for (; k < list.length; k++) { long = Math.hypot(list[k][0] - list[k - 1][0], list[k][2] - list[k - 1][2]); if (d <= long) break; d -= long; }
    if (k === list.length) f.actor('forty' + i, ROLES[(i * 5 + 1) % 6], end, i % 11 === 4 && f.has('names/read') ? 'hide' : 'wait', face(end, RETURN[RETURN.length - 1]) + 0.3 * Math.sin(i * 7), { ground: true });
    else f.actor('forty' + i, ROLES[(i * 5 + 1) % 6], mix(list[k - 1], list[k], d / Math.max(0.01, long)), 'walk', face(list[k - 1], list[k]), { ground: true });
  }
}

/** She has a page, then a bulb, and then it is light. */
function hers(f: Frame) {
  const note = f.notes.find((n) => n.key === 'person:okafor');
  if (!note) return;
  const p = note.position, back = f.is('names', 'complete');
  // Lines find their speaker by this name.
  note.key = 'okafor';
  const reads = f.has('names/read') || f.has('names/page'), reach = clamp((f.age('names/bulb')) / 1.1), on = f.has('freed/square');
  if (back) for (let i = 0; i < 6; i++) f.put('string' + i, on ? 'headlamp' : 'coldBulb', f.at(p, 0.2 - 0.08 * i, 1.42 - 0.13 * i, 0.12, note.yaw), { size: 0.8 });
  if (!reads) return;
  const snow: Vec3 = [-186.5, -25.1, 692];
  note.yaw = face(p, snow);
  if (f.has('names/bulb')) {
    const socket = f.at(p, 0.28, 2.02, -0.24, note.yaw);
    note.pose = 'wait';
    note.rightHand = f.at(p, 0.28, 1.1 + 0.86 * reach, -0.24, note.yaw);
    f.put('last', on ? 'headlamp' : 'coldBulb', f.at(socket, 0, -0.1 * (1 - reach)), { yaw: reach * 4 });
    f.light('lastLight', socket, on ? 1500 : 0, 9, BULB);
  } else {
    note.pose = 'read';
    f.put('list', 'paper', f.at(p, 0, 1.18, -0.36, note.yaw), { yaw: note.yaw, pitch: 0.9 });
  }
}

export const epiphany: Score = (f) => {
  trial(f);
  lesson(f);
  walls(f);
  row(f);
  ring(f);
  star(f);
  forty(f);
  hers(f);
  // Whoever answers for a name is the one who says so.
  const called = f.notes.find((n) => n.key === 'person:called') ?? f.notes.find((n) => n.key === 'person:held3');
  if (called) called.key = 'held';
  if (f.active('page')) f.put('page', 'paper', f.at(JUDGE, 0, 0.83, -0.95, BENCH), { yaw: BENCH + 0.1 });
  // Torches lie where they were dropped, and go on burning.
  const ran = since(f, 'trial/ends', 'over');
  if (ran >= 0) TORCHES.forEach((at, i) => {
    if (ran < 1 + Math.hypot(at[0] - DOCK[0], at[2] - DOCK[2]) / 9) return;
    f.put('dropped' + i, 'torchPole', f.at(at, 0, 0.09), { ground: true, yaw: i * 2.1, pitch: 1.5 });
    if (i % 4 < 2) f.light('droppedLight' + i, f.at(at, 0, 0.5), 420 + 90 * Math.sin(f.t * 9 + i * 2), 6, FLAME);
  });
  // A sword that nobody holds any more.
  if (f.has('captain/yields')) f.light('peace', f.at(DOME, 0, 1.2), 300, 7, FLAME);
  // The evening over the roofs, so that the row is a shape and not a hole.
  f.light('evening', f.at(FLIGHT[3], -6, 14, -6), 1500, 46, SKY, 150);
};
