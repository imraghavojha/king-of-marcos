import { taproomSight } from './10-sight.ts';
import { Course, toWorld } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { ANSWER, bars, DOCK, DOME, doorways, FLIGHT, gaps, HERS, JUDGE, middle, RETURN, SILL, STAY, toSnow, VIEW, WINDOW } from '../../../../content/missions/10-epiphany/places.ts';
import { course, POINTS } from '../../../../content/missions/10-epiphany/moment.ts';
import { FOOT, GOES, LONG, lost, onMast, PARTS, SIDE, SINKS, SLAM } from '../../../../content/missions/10-epiphany/mast.ts';
import { BAG, BASKET, CAKE, DOORS, flame, LANDED, LIGHTS, LODGER, PANE, PLUG, POSTS, QUARTERS, ROPE, SHOP, SILL_OUT, SLEEPER, SLICE, SNOWMEN, TALLY, TREE, VIGIL } from '../../../../content/missions/10-epiphany/life.ts';
import { WEDGE } from '../../../../content/missions/10-epiphany/door.ts';
import { ENGINE, OUTSIDE, OVEN, PANEL, PHONES, TABLE } from '../../../../content/missions/10-epiphany/list.ts';
import { middleOf, TALKS } from '../../../../content/missions/10-epiphany/market.ts';
import { COUNTER, FIRE, KNOTS, PAIRS, RELICS, RUG, SALE, SEAT, swapped } from '../../../../content/missions/10-epiphany/stalls.ts';
import { DROP, HUNG, KNOT, RADIUS } from '../../../../content/missions/10-epiphany/ring.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';
import { blessing } from '../things/snow.ts';

// Blue snow and candle flame. Nothing electric burns in the Square until she turns one bulb, so every light here has a flame
// under it, or is one of hers.
const FLAME = 0xffa24e, BULB = 0xffdca6, SKY = 0x7f9fd8;
const BENCH = face(JUDGE, ANSWER);
const ROLES = ['student', 'owner', 'neighbour', 'prisoner', 'roommate', 'mechanic'];
/** Where torches fell when everybody ran: on the four ways out, thickest near the stage. */
const TORCHES: Vec3[] = gaps.flatMap((gap, k) => [0.16, 0.3, 0.47, 0.66].map((t, i): Vec3 => { const p = mix(DOCK, gap, t); return [p[0] + ((k * 7 + i * 5) % 5) - 2, p[1], p[2] + ((k * 3 + i * 4) % 5) - 2]; }));
// One of them would lie in the wall of the courthouse. It lies in front of it.
TORCHES[8] = [-190.2, TORCHES[8][1], 707.2];
const candles = Array.from({ length: 40 }, (_, i): Vec3 => [Math.cos((i / 40) * Math.PI * 2) * RADIUS, -DROP + 0.2, Math.sin((i / 40) * Math.PI * 2) * RADIUS]);
const hung = new Course(course), LEAF = hung.piece('waitingLeaf'), MAST = hung.piece('mast'), RING = hung.piece('ring'), BRIDGE = hung.piece('bridge'), STAR = hung.piece('star'), LAST = hung.piece('last'), STONE = hung.piece('stone');

/** Seconds since something happened that stays so. Whoever was not there to see it is told by the mission a moment later. */
const since = (f: Frame, cue: string, now: string) => (f.has(cue) ? f.age(cue) : f.has('now/' + now) ? 99 : -1);

/** A hanging thing between two points, link by link. */
function chain(f: Frame, key: string, from: Vec3, to: Vec3) {
  const far = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), n = Math.max(1, Math.ceil(far / 1.9)), flat = Math.hypot(to[0] - from[0], to[2] - from[2]);
  for (let i = 0; i < n; i++) f.put(key + i, 'chainLength', mix(from, to, i / n), { yaw: face(from, to), pitch: Math.atan2(flat, from[1] - to[1]), size: far / n / 1.95 });
}
/** The plate looks along the bridge. */
const ALONG_KNOT = face(KNOT, HUNG);
/** The bridge of planks, the ring under it and its forty candles, wherever they are at this moment. */
function ring(f: Frame) {
  if (f.s.course) hung.state = f.s.course;
  const pose = hung.poseAt(RING, f.s.tick), planks = hung.poseAt(BRIDGE, f.s.tick), down = since(f, 'ring/lands', 'ring') >= 0, yaw = Math.atan2(pose.r[6], pose.r[8]);
  const at = (p: Vec3) => toWorld(pose, p), on = (p: Vec3) => toWorld(planks, p);
  const roll = Math.asin(Math.max(-1, Math.min(1, planks.r[1]))), tilt = Math.atan2(planks.r[7], planks.r[4]);
  for (let n = -1; n <= 1; n++) for (let k = -4; k <= 4; k++) f.put(`bridge${n}${k}`, 'plank', on([n * 2.2, 0, k * 0.245]), { yaw: Math.atan2(planks.r[6], planks.r[8]) + Math.PI / 2, pitch: -roll, roll: tilt });
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; f.put('iron' + i, 'ringIron', at([Math.cos(a) * RADIUS, -DROP, Math.sin(a) * RADIUS]), { yaw: yaw - a, size: 0.86 }); }
  // They hold it for as long as it hangs.
  if (!down) for (const [i, a] of [0.4, 2.5, 4.6].entries()) chain(f, 'hang' + i, on([Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4]), at([Math.cos(a) * RADIUS, -DROP, Math.sin(a) * RADIUS]));
  if (!f.has('ring/falls') && !hung.state.starts[RING]) {
    chain(f, 'tied', f.at(KNOT, 0, 0.28), on([0, 0, -0.5]));
    f.put('knot', 'slipHook', f.at(KNOT, 0, -0.12), { yaw: ALONG_KNOT });
    // It is only worth a look when there is somebody to look at it.
    f.light('knotLight', f.at(KNOT, 0, 0.3), f.active('knot') ? 160 + 60 * Math.sin(f.t * 5) : 40, 3, FLAME);
  }
  // Most of them go out on the way down. Those that do not are enough to see him get up.
  candles.forEach((c, i) => { if (!down || i % 4 === 0) f.put('candle' + i, 'flame', at(c), { size: 0.42 + 0.05 * Math.sin(f.t * 9 + i * 1.7) }); });
  // Out in the night the open dome is a lantern and not a white hole: all of it burns up only for whoever comes in.
  const near = 0.16 + 0.84 * Math.max(...f.s.players.map((p) => clamp((p.position[2] - 714) / 9) || +(p.position[1] < -22)));
  f.light('ringLight', at([0, -DROP + 0.5, 0]), ((down ? 520 : 2300) + 130 * Math.sin(f.t * 7.3)) * near, 15, FLAME);
  if (f.recent('ring/lands', 3)) {
    const t = f.age('ring/lands');
    for (let i = 0; i < 6; i++) { const a = i * 1.05; f.put('crash' + i, 'dust', f.at(DOME, Math.cos(a) * (2.2 + t * 1.6), 0.5, Math.sin(a) * (2.2 + t * 1.6)), { size: 1.6 + t }); }
  }
  // A hole in the dome, evening in it, and snow that has never been in here before.
  const t = since(f, 'dome/hit', 'dome');
  if (t >= 0) {
    f.light('hole', [-179.3, -7.6, 723.4], 2600 * near, 22, SKY);
    if (t < 4) for (let i = 0; i < 5; i++) f.put('plasterDust' + i, 'dust', f.at(HUNG, 1.4 * Math.cos(i * 2) - 0.6, 4.4 - t * (2.4 + i * 0.5), 1.4 * Math.sin(i * 2) - 3.2 + t), { size: 1.8 + t * 0.6 });
    // From the street and the roofs nobody sees them.
    if (!f.s.players.every((p) => outside(p.position))) for (let i = 0; i < 22; i++) { const u = (f.t * (0.09 + (i % 5) * 0.012) + i * 0.137) % 1; f.put('flake' + i, 'paper', f.at(HUNG, 1.9 * Math.sin(i * 2.4 + u * 3), 4.4 - u * 17.2, -2.6 + 1.9 * Math.cos(i * 1.9 + u * 2) + 1.6 * u), { size: 0.09, yaw: i + u * 5, roll: u * 9 }); }
  }
}

/** Every bulb on five bars. */
const BULBS: Vec3[] = POINTS.flatMap((p, i) => [0, 0.27, 0.73].map((u) => mix(p, POINTS[(i + 2) % 5], u)));
const RED = 0xff3a22;
/** Lamps along the mast, metres from its foot and side, and the second in which each of them is torn off: the tip whips, the gable is struck, it gives three times. */
const LAMPS = Array.from({ length: 12 }, (_, i) => ({ u: 5 + i * 4.8, x: i % 2 ? 1.02 : -1.02, off: [4.9, SLAM + 0.02, SINKS[0] + 0.3, SLAM + 0.2, SINKS[1] + 0.3, 5.3, SINKS[2] + 0.3, SLAM + 0.05][(i * 3) % 8] + (i % 4) * 0.03 }));
/** Bricks and coping of the gable: where they lie, and how they leave when it is struck, and when it goes in. */
const COPING = Array.from({ length: 16 }, (_, i) => { const w = (k: number) => Math.sin(i * k + k) * 0.5 + 0.5; return { at: [-183.6 + 5.8 * w(2.4), -10.75 - 0.5 * w(5.1), 707.4 + (i % 3 ? 1.2 : 3.6) * w(3.7)] as Vec3, v: [(w(1.9) - 0.5) * 7, 2.2 + 4.4 * w(4.3), -2.4 - 5.2 * w(6.1)] as Vec3, off: i % 3 ? SLAM : SINKS[2] + 0.28, spin: 3 + 7 * w(2.9), size: 0.8 + 0.9 * w(7.7) }; });
const YARD = -25.1;
/** Thrown, and then it lies where it fell. */
const flies = (from: Vec3, v: Vec3, t: number, floor: number): { at: Vec3; t: number } => {
  const lands = (v[1] + Math.sqrt(Math.max(0, v[1] ** 2 + 19.6 * (from[1] - floor)))) / 9.8, u = Math.min(t, lands);
  return { at: [from[0] + v[0] * u, from[1] + v[1] * u - 4.9 * u * u, from[2] + v[2] * u], t: u };
};
/** Not under the dome yet: north of the drum. */
const outside = (p: readonly number[]) => p[2] < 716;
/** All of it is there from the first minute of the act, so nothing has to be made while it falls. */
function shed(f: Frame) {
  // Whoever is in the hall sees none of it.
  if (!f.is('star', 'court') || !f.s.players.some((p) => outside(p.position))) return;
  const start = hung.state.starts[MAST], t = start ? (f.s.tick - start) / 30 : -1, on = f.age('star/on');
  LAMPS.forEach(({ u, x, off }, i) => {
    const torn = t >= off, gone = t - off;
    if (torn && gone > 7) return;
    if (!torn) { f.put('mastLamp' + i, on > 4 + i * 0.12 && !(t >= 0 && Math.sin(f.t * 47 + i * 9) > 0.86) ? 'headlamp' : 'coldBulb', onMast(hung, f.s.tick, u, x, SIDE - 0.1), { far: 420, size: 1.15 }); return; }
    // With the speed the steel had, and a little of its own.
    const a = onMast(hung, start + off * 30 - 1, u, x, SIDE - 0.1), b = onMast(hung, start + off * 30, u, x, SIDE - 0.1), v = b.map((q, n) => (q - a[n]) * 30 * 0.8 + [Math.sign(x) * (1.5 + (i % 3)), 2 + (i % 4) * 0.7, Math.sin(i * 5) * 1.5][n]) as Vec3;
    const { at, t: flown } = flies(b, v, gone, YARD);
    f.put('mastLamp' + i, gone < 0.7 ? 'headlamp' : 'coldBulb', at, { far: 420, size: 1.15, pitch: flown * 6, roll: flown * 4 });
    if (gone < 0.35) f.put('mastLampOff' + i, 'sparks', b, { size: 1.1, far: 200 });
  });
  COPING.forEach(({ at, v, off, spin, size }, i) => {
    if (t > off + 9) return;
    const { at: now, t: flown } = t > off ? flies(at, v, t - off, YARD) : { at, t: 0 };
    f.put('coping' + i, i % 4 === 1 ? 'plaster' : 'brick', now, { far: 260, size, yaw: i * 1.3 + flown * spin, pitch: flown * spin * 0.7 });
  });
  if (t < GOES) return;
  // Where one length holds to the next, bolts go. More of them every time.
  SINKS.forEach((s, n) => { const d = t - s; if (d < 0 || d > 0.9) return; for (let k = 1; k < PARTS; k++) if (!lost(hung, k - 1) && (k + n) % 2 === 0) for (const x of [-1, 1]) f.put(`bolts${n}${k}${x}`, 'sparks', onMast(hung, f.s.tick, k * 10, x * 0.95, -0.2), { size: 1.6 + 0.5 * n - d, far: 200 }); });
  for (let k = 0; k < PARTS; k++) { const d = f.age('mast/tears/' + k); if (d >= 0 && d < 0.8 && k < PARTS - 1) for (const x of [-1, 1]) f.put(`torn${k}${x}`, 'sparks', onMast(hung, f.s.tick, k * 10 + 10.05, x * 0.9, 0), { size: 2.4 - 2 * d, far: 200 }); }
}
/** The mast on the saloon and the star on top of it, from the first minute on. It is dark until she lights it, and it never quite goes out again. */
function star(f: Frame) {
  if (f.s.course) hung.state = f.s.course;
  const pose = hung.poseAt(hung.state.gone.includes(STAR) ? LAST : STAR, f.s.tick), lit = since(f, 'bulb/hers', 'hers'), over = since(f, 'mast/struck', 'mast'), broken = over >= 0 ? since(f, 'dome/hit', 'dome') : -1, up = f.age('star/on');
  // It warms up one point after another, on a transformer that is older than she is.
  const whole = up >= 0 || over >= 0 || f.is('star', 'court', 'names', 'complete');
  // Before that there is one point for each of them who has come back, and none for a dark house.
  const n = whole ? (up >= 0 ? Math.max(0, Math.min(BULBS.length, Math.floor((up - 1.2) * 5))) : BULBS.length) : lit < 0 || f.is('wire') ? 0 : 3 * bars.filter((id) => since(f, 'free/' + id, 'free-' + id) >= 0).length;
  // A second of all of it, for every pull at the cord in the taproom.
  const cough = f.is('power') && f.recent('engine/coughs', 1.3);
  let on = 0;
  BULBS.forEach((p, i) => {
    // Every third one does not live through the wall.
    const dead = broken >= 0 && (i % 3 === 1 || (Math.sin(f.t * 13 + i * 5) > 0.93)), burns = (i < n || (cough && Math.sin(f.t * 31 + i) > -0.6)) && !dead;
    if (burns) on++;
    f.put('starBulb' + i, burns ? 'headlamp' : 'coldBulb', toWorld(pose, p), { far: 420, size: 1.2 });
  });
  const flicker = broken >= 0 ? 0.55 + 0.35 * Math.sin(f.t * 11) * Math.sin(f.t * 3.7) : 1;
  // Its cable tears as it goes over, and the light dies in jerks. In the dome all of it burns up at once: for a third of a second the hall is white.
  const tears = over >= 0 && broken < 0 ? clamp((f.age('mast/falls') - 0.4) / 2.6) : 0, burst = broken >= 0 && broken < 0.6 ? (1 - broken / 0.6) ** 2 : 0;
  const jerk = tears > 0 ? 1 - 0.75 * tears * (Math.sin(f.t * 41) * Math.sin(f.t * 17.3) > -0.1 ? 0 : 1) : 1;
  // For that one second it reaches the east end of the street, where somebody stands. While it falls, its light runs down the fronts of the street with it.
  f.light('starLight', toWorld(pose, [0, 0, 0]), burst > 0 ? 1400 + 26000 * burst : (broken >= 0 ? 0.35 + 0.65 * Math.max(...f.s.players.map((p) => clamp((p.position[2] - 714) / 9))) : 1) * on * (cough ? 560 : tears > 0 ? 520 : 260) * flicker * jerk, burst > 0 ? 40 : broken >= 0 ? 17 : cough || tears > 0 ? 62 : 34, burst > 0.4 ? 0xfff3dc : BULB, 420);
  if (tears > 0 || (broken >= 0 && broken < 2.4)) f.put('starSparks', 'sparks', toWorld(pose, [0, broken >= 0 ? 1.2 : -1.6, 0]), { size: broken >= 0 ? 3.2 - broken : 1.6, far: 200 });
  // An aircraft lamp, halfway. Someone is still paying for it.
  /** A place on it: metres along, to the side, and over its middle. */
  const foot = (u: number, x: number, up: number) => onMast(hung, f.s.tick, u, x, up);
  if (n > 0 && over < 14) f.light('mastRed', foot(LONG * 0.5, 0, 0.7), f.t % 1.6 < 0.8 ? 420 : 30, 9, RED, 300);
  // The stone. It was told to look for light.
  const start = hung.state.starts[STONE];
  if (start && !hung.state.gone.includes(STONE)) {
    const fire = hung.poseAt(STONE, f.s.tick).p;
    f.put('fireball', 'blaze', fire, { size: 1.5, far: 400 });
    for (let i = 1; i < 9; i++) { const q = hung.poseAt(STONE, Math.max(start, f.s.tick - i * 1.6)).p; f.put('trail' + i, i < 4 ? 'flame' : 'dust', q, { size: i < 4 ? 1.5 - i * 0.25 : 0.5 + i * 0.12, far: 400 }); }
    f.light('fireLight', fire, 5200, 34, 0xff7a2a, 400);
  }
  // It runs out over the snow, no higher than a knee. Above it the mast stands clear.
  if (over >= 0 && over < 1.8) for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, r = 0.8 + over * (2.4 + 0.6 * (i % 3)); f.put('footDust' + i, 'dust', f.at(FOOT, Math.cos(a) * r, 0.1, Math.sin(a) * r), { size: 0.4 + over * 0.15 }); }
  // What fed it hangs out of the foot and strikes against the steel until the roof takes it.
  if (over >= 0 && over < 12) f.put('footSparks', 'sparks', foot(0.8, -0.7, -0.4), { size: over < 1 ? 2.4 : 0.8, far: 200 });
  // Steel on the stone of the pediment, where it comes to lie.
  if (broken >= 0 && broken < 0.9) for (const y of [48, 50.5]) f.put('ridgeSparks' + y, 'sparks', foot(y, 0, -SIDE), { size: 2.4 - 2 * broken, far: 200 });
  // Embers under its foot for the rest of the evening.
  if (over >= 0) { f.put('footFire', 'blaze', f.at(FOOT, 1.9, over > 12 ? -3.6 : 0.1, 1.2), { size: 1, far: 200 }); f.light('footLight', f.at(FOOT, 1.9, 1, 1.2), 900 + 200 * Math.sin(f.t * 9), 12, FLAME); }
  // Snow off sixty metres of roof edge and pipe, when it comes to rest.
  const lies = f.age('mast/gable');
  if (over >= 0 && lies >= 0 && lies < 3) for (let i = 0; i < 12; i++) f.put('shaken' + i, 'dust', foot(6 + i * 4.6, 0.9 * Math.sin(i * 3), -0.5 - lies * (1.6 + (i % 3))), { size: 0.9 + lies * 0.7, far: 200 });
  // The gable goes: a wall of dust rolls down the front of the court house, and another climbs over the ridge. Again, smaller, when it gives a third time.
  const third = f.age('mast/sinks/2'), puffs = (key: string, t: number, much: number) => {
    if (t < 0 || t > 6) return;
    for (let i = 0; i < 11; i++) { const side = (i - 5) / 5, out = 1 - Math.exp(-t * 1.6), up = i % 3 === 0; f.put(key + i, 'dust', [FOOT[0] + side * (3.4 + 3.2 * out), up ? -9.6 + 3.4 * out * much : -11 - Math.min(13, 1.2 * t * t + (2 + (i % 4)) * t), 708.4 - (up ? -1.5 : 1.2 + 4.2 * out)], { size: much * (1.5 + 3.4 * out * (0.7 + 0.12 * (i % 4))) * Math.min(1, (6 - t) / 2), far: 420 }); }
  };
  puffs('gableDust', lies, 1);
  if (lies > 6) puffs('gableDust', third, 0.7);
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

/** How high the brass of a bulb ends. */
const SOCKET = 0.077;
/** From the bulb over each bar to the ceiling, and from hers. The flex of a lamp is 1.87 long. */
const CEILING = [1.61, 2.35, 2.01, 2.01, 2.01], HERS_CEILING = 2.1, FLEX = 1.87;
/** Every house its own light, and hers over all of them. */
function row(f: Frame) {
  for (const [k, id] of bars.entries()) {
    const age = since(f, 'bulb/' + id, id), at = middle[id];
    if (age < 0) { f.light('candleIn' + k, f.at(at, 0.6, 1.1, 2), 90 + 14 * Math.sin(f.t * 6 + k * 2), 5, FLAME); continue; }
    // It takes two tries. It is an old bulb in a cold house.
    const on = age > 0.5 || (age > 0.12 && age < 0.22);
    f.put('bulb' + k, on ? 'headlamp' : 'coldBulb', f.at(at, 0, 2.1), { yaw: k });
    f.put('flex' + k, 'pendant', f.at(at, 0, 2.1), { size: CEILING[k] / FLEX });
    f.light('bulbIn' + k, f.at(at, 0, 1.9), on ? 900 : 0, 8, BULB);
    f.light('bulbOut' + k, f.at(at, -1.6, 1.6, 12.4), on ? 1100 : 0, 9, BULB, 130);
  }
  // She needs the fuse for the star, so for a while her own window is dark.
  const lit = since(f, 'bulb/hers', 'hers'), on = lit > 0 && !f.is('wire');
  f.put('hers', on ? 'headlamp' : 'coldBulb', f.at(WINDOW, -0.3, 0.55, -1), { far: 160 });
  f.put('hersFlex', 'pendant', f.at(WINDOW, -0.3, 0.55, -1), { size: HERS_CEILING / FLEX });
  f.light('hersIn', f.at(WINDOW, -0.3, 0.3, -1.1), on ? 1900 : 0, 9, BULB, 170);
  f.light('hersOut', f.at(WINDOW, 0.1, 0.1, 1.3), on ? 2100 : 0, 12, BULB, 170);
  // Over the little stage at Harvers. Nobody has got round to these.
  // On a wire, from one hook in the ceiling to the other.
  const deads = Array.from({ length: 9 }, (_, i): Vec3 => f.at(middle.harvers, i * 0.8 - 3.2, 2.5 - 0.35 * Math.sin((i / 8) * Math.PI), -6)), wire = [f.at(deads[0], -0.4, 1.6), ...deads.map((p) => f.at(p, 0, SOCKET)), f.at(deads[8], 0.4, 1.6)];
  for (const [i, p] of deads.entries()) f.put('dead' + i, 'coldBulb', p, { roll: 0.08 * Math.sin(f.t + i) });
  for (let i = 1; i < wire.length; i++) { const [a, b] = [wire[i - 1], wire[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); f.put('deadWire' + i, 'wireRope', a, { yaw: face(a, b), pitch: Math.acos((a[1] - b[1]) / d), size: d / 6 }); }
  const plays = f.recent('saloon/plays', 40) && !(f.has('saloon/stops') && f.age('saloon/stops') <= f.age('saloon/plays'));
  f.put('music', 'juke', f.at('jukebox', 0, -0.65), { yaw: 0.14 });
  f.light('musicLight', f.at('jukebox', 0, 0.3, 0.56), plays ? 260 + 60 * Math.sin(f.t * 5) : 24, 4, 0xf75948);
  // Two hundred telephones in crates, and one of them has somebody on it.
  const rings = f.recent('root/ring', 2.4) && !f.has('root/up');
  f.put('phone', 'phone', 'phone', { yaw: 0.6 + (rings ? 0.05 * Math.sin(f.t * 70) : 0) });
  f.light('phoneLight', f.at('phone', 0, 0.25), rings ? 150 : f.has('root/up') ? 40 : 6, 2.6, 0xa8c8ff);
  for (let i = 0; i < 12; i++) f.put('taken' + i, 'phone', f.at('phone', 0.3 + (i % 4) * 0.2, -0.04, 0.3 + Math.floor(i / 4) * 0.26), { yaw: i * 1.3 });
}

/** What people stand round in the snow, for as long as there is a trial to stand at. */
function market(f: Frame) {
  if (!f.is('market', 'place', 'shot')) return;
  // The first brazier cannot be seen around the bend from the alley.
  // Put the near lantern just past the wall so the next one is
  // visible before someone reaches the flame.
  // Three doors in the back wall, and the middle one was the brightest. The way through the house to the two of them begins at the left one.
  if (f.is('market')) f.light('throughHouse', [-204.1, -21.9, 647.6], 3400, 10, FLAME, 120);
  f.lamp('alleyTurn', [-215.25, -23.44, 651], true, f.is('market') ? 370 : 85);
  f.lamp('alleyDoor', [-211.5, -23.44, 660.5], true, f.is('market') ? 415 : 85);
  // The feet of both ladders, and the gap in the parapet they lead to. In the dark a ladder is only another line on a wall.
  if (f.is('market', 'place')) {
    f.lamp('ladderAlley', [-190.9, -24.25, 661.2], true, f.is('place') ? 420 : 90);
    f.lamp('ladderRear', [-218.2, -23.59, 641.4], true, f.is('place') ? 420 : 90);
    if (f.is('place')) f.light('lookoutLight', [VIEW[0], VIEW[1] + 1.4, VIEW[2] - 1.2], 260, 6, FLAME, 120);
  }
  TALKS.forEach((talk, k) => {
    // The pair one is sent to is the brightest of them.
    const target = f.s.objective?.target;
    const next = f.is('market') && target && Math.hypot(target[0] - talk.near[0], target[2] - talk.near[2]) < 1;
    const heard = f.age('heard/' + talk.id);
    const bright = k % 2 === 0 ? 2.4 : 4.5;
    const strength = heard >= 0 ? 1 - 0.65 * clamp(heard / 2) : next ? bright : 1;
    // Between them and whoever listens, a little to the side, so that nobody has to walk through it.
    const mid = middleOf(talk), at = f.at(mix(mid, talk.near, 0.46), 0.55 * Math.cos(k * 2), 0, 0.55 * Math.sin(k * 2)), breath = 40 * Math.sin(f.t * 8 + k * 2);
    if (k % 2 === 0) {
      f.put('basketFire' + k, 'fireBasket', at, { ground: true });
      f.put('basketBlaze' + k, 'blaze', f.at(at, 0, 1.2), { size: 0.5 });
      f.light('basketLight' + k, f.at(at, 0, 1.75), (300 + breath) * strength, next ? 8 : 5.5, FLAME);
      return;
    }
    // One sells candles for a hanging. The other keeps the book of who has stood here.
    f.put('stand' + k, 'tray', f.at(at, 0, 0.62), { size: 1.5 });
    f.put('standKeg' + k, 'cask', at, { ground: true, size: 0.8 });
    if (k === 1) for (let i = 0; i < 9; i++) f.put('wax' + i, 'flame', f.at(at, 0.26 * Math.cos(i * 0.7), 0.76, 0.26 * Math.sin(i * 0.7)), { size: 0.3 + 0.04 * Math.sin(f.t * 9 + i) });
    else { f.put('dues', 'ledger', f.at(at, 0, 0.7), { yaw: 0.6 }); f.put('duesWax', 'flame', f.at(at, 0.3, 0.76, 0.1), { size: 0.34 }); }
    f.light('standLight' + k, f.at(at, 0, 1.75), (170 + breath * 0.3) * strength, next ? 8 : 5, FLAME);
  });
}
/** Four small things at the edge of it. What was on the rug, in the chair and at the fire is still there afterwards. */
function stands(f: Frame) {
  const near = (at: Vec3, r = 45) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < r), over = since(f, 'trial/ends', 'over') >= 0;
  if (near(RUG)) {
    const folds = f.age('relic/folds'), left = RELICS - Math.min(RELICS - 1, Math.floor((f.t + SALE - 25) / SALE));
    f.put('rug', 'shawl', f.at(RUG, 0, 0.03), { ground: true, size: 1.7 });
    // What a holy town throws away: keys, a flask, one glove, a disc nobody can play.
    const what = ['keys', 'flask', 'glove', 'battery', 'phone', 'ball', 'cup'] as const;
    for (let i = 0; i < left; i++) f.put('relic' + i, what[i], f.at(RUG, -0.75 + 0.25 * i, 0.06, 0.2 * (i % 2) - 0.1 + (folds >= 0 ? 0.5 * Math.sin(i * 3) : 0)), { yaw: i * 1.3, ground: true });
    if (!over && folds < 0) f.lamp('rugLamp', f.at(RUG, 1, 0.02, -0.3), true, 150);
  }
  if (near(FIRE)) {
    const t = f.t % 48, back = f.has('boots/back'), dry = !back && !over && swapped(t);
    f.put('bootBasket', 'fireBasket', FIRE, { ground: true });
    f.put('bootBlaze', 'blaze', f.at(FIRE, 0, 1.2), { size: 0.45 });
    f.light('bootLight', f.at(FIRE, 0, 1.55), 380 + 40 * Math.sin(f.t * 7), 5.5, FLAME);
    // Two pairs. While it is dark on that side the dry one stands over here.
    PAIRS.forEach((at, k) => { for (const s of [-1, 1]) f.put(`boot${k}${s}`, 'boot', f.at(dry ? PAIRS[1 - k] : at, 0.13 * s, 0.02), { yaw: 0.4 + k, ground: true }); });
    if (f.active('boots')) f.light('bootHint', f.at(PAIRS[1], 0, 0.3), 60 + 25 * Math.sin(f.t * 5), 2, FLAME);
  }
  const counter = f.notes.find((n) => n.key === 'person:counter');
  if (counter) {
    counter.role = 'elder';
    const given = f.has('knots/given');
    if (Math.hypot(counter.position[0] - COUNTER[0], counter.position[2] - COUNTER[2]) < 0.4) { counter.pose = 'wait'; counter.yaw = face(COUNTER, DOCK); counter.rightHand = f.at(COUNTER, 0.12, 1.02 + 0.03 * Math.sin(f.t * 3), -0.24, counter.yaw); }
    const long = given ? KNOTS : Math.min(KNOTS, Math.floor(f.t / 2));
    if (!given) f.put('string', 'rope', f.at(counter.position, 0.1, 0.62, -0.26, counter.yaw), { size: 0.14 + 0.012 * long });
    // It lies where she stood, for whoever can read it.
    else f.put('string', 'rope', f.at(COUNTER, 0.3, 0.04), { size: 0.42, pitch: Math.PI / 2, yaw: 0.8, ground: true });
  }
  if (near(SEAT)) {
    const t = f.t % 40, snow = over ? 1 : t < 26 ? t / 40 : t < 32 ? (0.65 * (32 - t)) / 6 : 0;
    f.put('keptChair', 'chair', SEAT, { yaw: face(SEAT, DOCK), ground: true });
    f.put('keptBlanket', 'shawl', f.at(SEAT, 0, 0.5), { size: 0.8, yaw: face(SEAT, DOCK) });
    if (snow > 0.06) f.put('keptSnow', 'coldBulb', f.at(SEAT, 0, 0.5), { size: 0.6 + 3 * snow });
    f.put('keptFlask', 'flask', f.at(SEAT, 0.42, 0.02), { ground: true, roll: f.has('seat/shared') ? 1.5 : 0 });
    if (!over) f.put('keptWax', 'flame', f.at(SEAT, -0.4, 0.08, -0.2), { size: 0.4 });
    f.light('keptLight', f.at(SEAT, -0.4, 0.4, -0.2), over ? 0 : 90 + 12 * Math.sin(f.t * 8), 2.6, FLAME);
  }
}
/** Five houses in which somebody is kept because they can do something. */
function kept(f: Frame) {
  if (f.is('market', 'place', 'shot')) return;
  const near = (at: Vec3, r = 26) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < r);
  const engine = f.s.props?.find((p) => p.id === 'generator')?.position ?? ENGINE, [x, y, z] = engine, moves = f.recent('engine/drags', 1.4), out = Math.hypot(x - OUTSIDE[0], z - OUTSIDE[2]) < 1.2, ran = f.age('engine/runs'), stops = f.age('engine/stops'), runs = f.is('star', 'court', 'names') ? Math.max(ran, 99) : stops >= 0 && (ran < 0 || stops < ran) ? -1 : ran, coughs = f.recent('engine/coughs', 1.3), waits = f.active('engine') || f.active('generator') || [0, 1, 2].some((k) => f.active('pull' + k));
  // Whoever drags it walks in front of it, at the handles.
  const turned = 0.3 - 1.87 * clamp((z - ENGINE[2]) / 1.5);
  if (near(engine)) {
    const shake = runs >= 0 || coughs ? 0.015 * Math.sin(f.t * 90) : moves ? 0.02 * Math.abs(Math.sin(f.t * 23)) : 0, from: Vec3 = [x, y + shake, z];
    f.put('engineBody', 'generator', from, { yaw: turned });
    f.put('engineWheel', 'coolingFan', f.at(from, -0.262, 0.29, 0, turned), { yaw: turned + Math.PI / 2, roll: runs >= 0 || coughs ? f.t * 14 : 0 });
    // The cord lies inside until somebody pulls it, and then it is an arm long.
    const pulled = coughs ? Math.sin(Math.PI * clamp(f.age('engine/coughs') / 0.7)) : 0;
    f.put('engineCord', 'pullCord', f.at(from, 0.31 - 0.55 * pulled, 0.29 + 0.1 * pulled, 0, turned), { yaw: turned + Math.PI / 2, pitch: 0.25 * pulled });
    f.light('engineLight', f.at(from, 0, 1.1, 0.6), runs >= 0 ? 760 : coughs ? 500 + 260 * Math.sin(f.t * 37) : waits ? 90 : 0, runs >= 0 || coughs ? 9 : 3, BULB);
    if (runs >= 0 || coughs) f.put('engineSmoke', 'fume', f.at(from, -0.5, 0.7), { size: 0.8 });
  }
  // Her cable: out of her window, along the fronts, and down in front of the taproom. Its end hangs there until something stands under it.
  // Under the front door of the taproom, from outside.
  if (f.active('wedge')) f.put('doorWedge', 'plank', f.at(WEDGE, 0, 0.1), { yaw: 0.146 + Math.PI / 2, pitch: 0.35, size: 0.3 });
  if (f.is('drag', 'power', 'star', 'court', 'names') && near(OUTSIDE, 60)) {
    const from: Vec3 = [-155, -20.2, 664.1], corner: Vec3 = [OUTSIDE[0], -22.4, OUTSIDE[2]], half: Vec3 = [-162, -21.7, 665.1], end: Vec3 = out ? f.at(engine, 0.16, 0.5, -0.59, turned) : [corner[0], corner[1] - 2 + 0.05 * Math.sin(f.t * 1.3), corner[2]];
    ([[from, half], [half, corner], [corner, end]] as const).forEach(([a, b], k) => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      f.put('cable' + k, 'wireRope', a, { yaw: face(a, b), pitch: Math.acos((a[1] - b[1]) / d), size: d / 6, far: 60 });
    });
    f.put('cablePlug', 'heavyPlug', out ? f.at(engine, 0.16, 0.385, -0.285, turned) : f.at(end, 0, -0.32), { yaw: turned, pitch: out ? -1.2 : 0 });
    if (!out) f.light('cableEnd', end, 480 + 95 * Math.sin(f.t * 5), 5, BULB);
  }
  if (near(TABLE)) {
    f.put('drillTable', 'table', TABLE, { yaw: 0.05, ground: true });
    f.put('drill', 'tools', f.at(TABLE, 0.2, 0.81), { yaw: 1.2, size: 0.8 });
    f.lamp('drillLamp', f.at(TABLE, -0.7, 0.81), true, 260);
  }
  if (near(OVEN)) {
    const speaks = f.recent('oven/speaks', 2.2), lit = speaks || f.has('oven/speaks');
    f.put('oven', 'crate', f.at(OVEN, 0, 0, -0.3), { size: 1.25, ground: true });
    f.light('ovenLight', f.at(OVEN, 0, 0.9, 0.5), lit ? 520 + (speaks ? 260 * Math.sin(f.t * 18) : 0) : 60, 5, 0xff7a3a);
    f.put('ovenPanel', 'control', PANEL, { yaw: Math.PI });
    f.light('panelLight', f.at(PANEL, 0, 0.3, 0.3), f.active('panel') || f.active('again') ? 130 + 40 * Math.sin(f.t * 5) : 12, 2.4, 0x9fe0ff);
  }
  PHONES.forEach((at, k) => {
    if (!near(at)) return;
    const rings = f.recent('calls/' + k, 2.6) && !f.has('calls/up' + k), jump = rings ? 0.04 * Math.sin(f.t * 70) : 0;
    f.put('callCrate' + k, 'crate', at, { yaw: k, ground: true });
    f.put('call' + k, 'phone', f.at(at, jump, 0.8), { yaw: 0.5 + k + jump });
    f.light('callLight' + k, f.at(at, 0, 1.1), rings ? 210 : f.has('calls/up' + k) ? 40 : 8, 3.2, 0xa8c8ff);
  });
}
/** Whoever comes up her stairs first carries a candle. Whoever is behind him has none, and it is dark. */
function stairs(f: Frame) {
  // The beam, lengthwise on the stairs, across on the landing, and at last on the floor.
  const beam = f.s.props?.find((p) => p.id === 'beam')?.position;
  if (beam && f.has('push/beam') && f.is('wire', 'drag', 'power')) {
    const turned = f.has('ram/blow') ? Math.min(1, f.age('ram/blow') + 0.4) : 0;
    f.put('beamCarried', 'doorBar', beam, { yaw: (1 - turned) * (Math.PI / 2), size: 1.35 });
  }
  if (!f.is('wire')) return;
  const hand = f.s.props?.find((p) => p.id === 'taper')?.position;
  if (hand && hand[1] > -40) {
    f.put('taper', 'flame', hand, { size: 0.5 });
    f.light('taperLight', hand, 260 + 30 * Math.sin(f.t * 9), 5, FLAME);
  }
  // Her torch, on the floor beside her, and the end of a wire.
  f.put('herWire', 'spool', f.at(HERS, 0.9, 0.1, -0.6), { yaw: 0.4 });
  f.light('herTorch', f.at(HERS, 0.4, 0.4, -0.4), 90, 3, 0xdfe8ff);
}

/** Where the bar lies in its hooks, over a door that stands a little askew. */
const BAR: Vec3 = [-169.91, -24.2, 718.3], BARRED = 1.71;
/** Those behind the door, and what they look like once they stand in the snow. */
function forty(f: Frame) {
  const t = since(f, 'court/door', 'door');
  // It jumps in its hooks when they knock. Lifted out it falls beside the way.
  const knocked = f.recent('court/knock', 1.2) ? 0.012 * Math.abs(Math.sin(f.t * 21)) : 0;
  // Out of its hooks towards whoever lifts it, and then to the foot of the wall beside the door, where nobody has to step over it.
  f.handled('bar', 'doorBar', { use: 'waiting', done: t >= 0, hold: [[-0.5, -0.075, -0.055], [0.5, -0.075, -0.055]], rail: true, round: [1, 0, 0], under: true, part: 0.25, seconds: 1.1,
    pose: (k) => { const lift = clamp(k / 0.25), out = clamp((k - 0.15) / 0.25), side = clamp((k - 0.3) / 0.5), down = clamp((k - 0.45) / 0.55); return { position: f.at(BAR, -1.5 * side, knocked * (1 - lift) + 0.13 * lift - 1.2 * down * down, -0.32 * out * (1 - side * side * 0.75), BARRED), yaw: BARRED + 0.05 * side }; } });
  // The door of pews behind it, on its hinges.
  if (f.s.course) hung.state = f.s.course;
  const leaf = hung.poseAt(LEAF, f.s.tick), yaw = Math.atan2(leaf.r[6], leaf.r[8]);
  f.put('waitingLeaf', 'pewDoor', toWorld(leaf, [0.6, -1.13, 0]), { yaw });
  // One hook is on the wall, the other on the door.
  f.put('barHook-1', 'barHook', f.at(BAR, -0.7, 0, 0, BARRED), { yaw: BARRED }); f.put('barHook1', 'barHook', toWorld(leaf, [0.2, 0, 0.055]), { yaw: yaw + Math.PI });
  // Their light does not go out in the picture in which the bar comes free.
  const lit = t < 0 ? 1 : 1 - clamp((t - 1.6) / 2.4);
  if (lit > 0) f.light('waitingGlow', f.at(SILL, 2.6, 1.4, 1.2), lit * (420 + 40 * Math.sin(f.t * 5)), 6, FLAME);
  if (t < 0) {
    if (f.recent('court/knock', 1.2)) f.put('knockDust', 'dust', f.at(SILL, 0.8, 1.5), { size: 0.3 + 0.3 * f.age('court/knock') });
    return;
  }
  // The mission moves the first ten. These are the other thirty, and they come out behind them: beside the mast that lies there, and round whoever stands in their way.
  const past = (at: Vec3): Vec3 => {
    let [x, y, z] = at;
    for (const p of f.s.players) { const dx = x - p.position[0], dz = z - p.position[2], d = Math.hypot(dx, dz); if (d < 0.75 && Math.abs(p.position[1] - y) < 1.5) { x += (d > 0.01 ? dx / d : 1) * (0.75 - d); z += (d > 0.01 ? dz / d : 0) * (0.75 - d); } }
    return [x, y, z];
  };
  for (let i = 0; i < 30; i++) {
    const way = toSnow['held' + (i % 10)], late = 8.4 + i * 0.42, end: Vec3 = [-203 + (i % 10) * 2 + 0.5 * Math.sin(i * 5), -25.1, 689.6 - Math.floor(i / 10) * 1.5 - 0.4 * Math.cos(i * 3)];
    const list = [...way.slice(0, -1), end];
    let d = (t - late) * 1.75, k = 1, long = 0;
    if (d < 0) continue;
    for (; k < list.length; k++) { long = Math.hypot(list[k][0] - list[k - 1][0], list[k][2] - list[k - 1][2]); if (d <= long) break; d -= long; }
    if (k === list.length) f.actor('forty' + i, ROLES[(i * 5 + 1) % 6], past(end), i % 11 === 4 && f.has('names/read') ? 'hide' : 'wait', face(end, RETURN[RETURN.length - 1]) + 0.3 * Math.sin(i * 7), { ground: true });
    else f.actor('forty' + i, ROLES[(i * 5 + 1) % 6], past(mix(list[k - 1], list[k], d / Math.max(0.01, long))), 'walk', face(list[k - 1], list[k]), { ground: true });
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
    // As high as her arm goes, and the bulb goes up in her hand.
    const socket = f.at(p, 0.24, 1.84, -0.24, note.yaw), up = 1.1 + 0.74 * reach;
    note.pose = 'wait';
    note.rightHand = f.at(p, 0.24, up - 0.05, -0.22, note.yaw);
    f.put('last', on ? 'headlamp' : 'coldBulb', f.at(p, 0.24, up, -0.24, note.yaw), { yaw: reach * 4 });
    f.light('lastLight', socket, on ? 1500 : 0, 9, BULB);
  } else {
    note.pose = 'read';
    f.put('list', 'paper', f.at(p, 0, 1.18, -0.36, note.yaw), { yaw: note.yaw, pitch: 0.9 });
  }
}

const WALL = 0.1417;
/** Chalk on a wall that looks at the street. */
function stroke(f: Frame, key: string, at: Vec3, [x, y, X, Y]: readonly number[]) {
  const long = Math.hypot(X - x, Y - y);
  f.put(key, 'chalkTick', f.at(at, (x + X) / 2 - 0.45, (y + Y) / 2, 0.03, WALL), { yaw: WALL + Math.PI / 2, roll: Math.PI / 2, pitch: Math.atan2(X - x, Y - y), size: long / 0.115 });
}
/** Ten small things that go on whether anybody comes or not. Each is drawn only for somebody who is near enough to see it. */
function life(f: Frame) {
  const near = (at: Vec3, r: number) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < r), when = (cue: string) => (f.has(cue) ? f.age(cue) : -1);
  const note = (id: string) => f.notes.find((n) => n.key === 'person:' + id);
  // The rope of coats is no ladder made of oak.
  const rope = f.m.ladders?.findIndex((l) => l.id === 'coats') ?? -1;
  for (const key of ['ladder' + rope, 'ladderLight' + rope]) { const k = f.notes.findIndex((n) => n.key === key); if (k >= 0) f.notes.splice(k, 1); }

  if (near(SNOWMEN[0], 55)) {
    const cues = ['snow/helmet', 'snow/second', 'snow/third'], t = f.t % 62, n = cues.filter((c) => f.has(c)).length, off = when('snow/knocked');
    SNOWMEN.forEach((at, k) => {
      // The next one grows for as long as he rolls it.
      const grown = f.has(cues[k]) ? 1 : k === n ? clamp(t / 13) : 0, tall = k ? 0.72 : 1;
      if (!grown) return;
      // Where somebody has gone through him he stays the way he lies.
      if (!k && f.has('snow/trodden') && f.age('snow/trodden') > 2.5) return f.put('snowman0', 'snowmanTrodden', at, { yaw: Math.PI });
      if (grown === 1) return f.put('snowman' + k, 'snowman', at, { yaw: Math.PI + 0.5 * (k === 1 ? 1 : k ? -1 : 0), size: tall });
      // Three balls, one after the other. A face he gets when he stands.
      [[0, 1, 0], [0.7, 0.71, 0.35], [1.21, 0.5, 0.72]].forEach(([up, size, from], i) => { const g = clamp((grown - from) / 0.28); if (g > 0) f.put(`snowball${k}${i}`, 'snowRolled', f.at(at, 0, up * tall), { size: size * tall * (0.4 + 0.6 * g), yaw: i + 4 * g }); });
    });
    const [x, y, z] = SNOWMEN[0], set = when('snow/straight'), crooked = set < 0 ? 1 : 1 - clamp(set / 0.5);
    if (off >= 0) f.put('snowHelmet', 'snowHelmet', f.at([x, y, z], 0.5 + 0.7 * clamp(off * 2), 1.5 - 1.36 * clamp(off * 2) ** 2, 0.4), { roll: 1.75 * clamp(off * 2) });
    else if (f.has('snow/helmet')) f.put('snowHelmet', 'snowHelmet', f.at([x, y, z], 0.05 * crooked, 1.5), { yaw: Math.PI, roll: 0.42 * crooked, pitch: -0.2 * crooked });
  }
  DOORS.forEach((at, k) => {
    const t = when('chalk/' + k), n = when('count/' + k), stop = when('chalk/stop');
    if (t < 0 || !near(at, 15)) return;
    // Whoever is chased off in the middle of a word leaves it there.
    const written = Math.ceil((t - (stop >= 0 && stop < t ? stop : 0)) * blessing.length / 2.4);
    if (written >= blessing.length) f.put('chalk' + k, 'chalkBlessing', f.at(at, 0.035, 0, 0.03, WALL), { yaw: WALL + Math.PI });
    else blessing.slice(0, written).forEach((s, i) => stroke(f, `chalk${k}/${i}`, at, s));
    if (n >= 0) for (let i = 0, all = QUARTERS[k][Math.min(3, f.s.players.length - 1)]; i < all; i++) stroke(f, `count${k}/${i}`, f.at(at, TALLY, -0.3, 0, WALL), i === 4 ? [0.2, 0, 0.68, 0.24] : [0.26 + i * 0.11, 0, 0.27 + i * 0.11, 0.24]);
  });
  if (near(CAKE, 22)) {
    const a = f.s.soldiers;
    f.put('cakeTray', 'tray', CAKE, { size: 1.5 });
    f.put('cakeMiddle', 'kingCakeMiddle', f.at(CAKE, 0, 0.055));
    // Six round the middle, their torn sides inwards.
    for (let i = 0; i < 6; i++) if (i < 2 || f.t < 9 - i) f.put('cake' + i, 'kingCakeRoll', f.at(CAKE, 0.142 * Math.cos(i * 1.047), 0.055, 0.142 * Math.sin(i * 1.047)), { yaw: -i * 1.047 - Math.PI / 2 });
    for (let i = 0; i < 3; i++) f.put('kingCup' + i, 'tinMug', f.at(CAKE, 0.62 * Math.cos(i * 2.1), 0, 0.62 * Math.sin(i * 2.1)), { size: 1.2 });
    f.lamp('kingLamp', f.at(CAKE, 0.05, 0.05, -0.55), true, 190);
    if (f.active('slice')) { f.put('sliceTray', 'tray', SLICE, { size: 0.55 }); f.put('slice', 'kingCakeRoll', f.at(SLICE, 0, 0.02), { yaw: 0.6 }); f.light('sliceLight', f.at(SLICE, 0, 0.35), f.has('king/share') ? 190 : 40, 2.6, FLAME); }
    // Out of the box the cake came in. It is a little too large for him.
    let head = -1, best = 0.75;
    if (f.has('king/bean') && f.age('king/bean') > 1.6) for (let i = 0; i < a.count; i++) { const d = Math.hypot(a.x[i] - CAKE[0], a.z[i] - CAKE[2] + 1.25); if (d < best && Math.abs(a.y[i] - CAKE[1]) < 1) [head, best] = [i, d]; }
    const low = head >= 0 && (a.pose?.[head] === 1 || a.pose?.[head] === 2);
    if (head >= 0) f.put('crown', 'paperCrown', [a.x[head], a.y[head] + (low ? 1.08 : 1.74), a.z[head]], { yaw: a.yaw[head], roll: 0.16 });
  }
  if (near(SLEEPER, 60)) {
    // From below it looks as if there were two of them.
    f.put('standIn', 'staff', f.at(POSTS[1], 2.2, 1.4, 1.2), { roll: Math.PI / 2, yaw: 0.2 });
    f.put('standInHelmet', 'helmet', f.at(POSTS[1], 2.2, 1.86, 1.2), { yaw: Math.PI - 0.2, roll: 0.1 });
    f.put('standInCloak', 'shawl', f.at(POSTS[1], 2.2, 1.72, 1.2), { size: 1.25 });
  }
  const grocer = note('grocer');
  if (grocer) {
    const p = grocer.position, out = p[2] > 675.6, kind = f.recent('shop/open', 24), t = f.t % 56;
    grocer.role = 'owner';
    if (out && !kind) { if (t < 13 || (t > 20 && t < 36)) grocer.pose = 'pull'; const w = t < 20 ? Math.PI / 2 : -Math.PI / 2; f.put('shopBroom', 'broom', f.at(p, 0, 0, -0.75, w), { yaw: w, ground: true, size: 1.1 }); }
    else { f.put('shopBroom', 'broom', f.at(SHOP[1], 0.9, 0, 0.6), { yaw: 2.6, pitch: -0.4 }); if (kind && p[2] > 672.6) grocer.pose = 'beckon'; }
    // What he has pushed together so far this evening.
    for (let i = 0; i < 3; i++) f.put('heap' + i, 'snowHeap', f.at(SHOP[3], -0.7 - 0.25 * i, 0, 0.5 * (i - 1)), { yaw: i * 2, size: 0.62 + 0.2 * (i % 2), ground: true });
  }
  const lodger = note('lodger'), dark = f.has('candle/out');
  if (lodger) {
    const covered = f.age('candle/covered') >= 0 && (f.age('candle/clear') < 0 || f.age('candle/covered') < f.age('candle/clear')), wick = f.at(PANE, 0.1, -0.42, 0.45), basket = f.age('candle/basket');
    lodger.role = 'elder';
    lodger.yaw = Math.PI;
    lodger.position = f.at(LODGER, 0, 0, 0);
    if (!dark) {
      f.put('sillCandle', 'flame', wick, { size: 0.75, far: 130 });
      f.light('sillLight', f.at(wick, 0, 0.12), covered ? 22 : 230 + 25 * Math.sin(f.t * 6.1), 6, FLAME, 130);
      if (covered) lodger.rightHand = f.at(wick, 0, 0.04, -0.12);
    }
    if (basket >= 0 && basket < 14) {
      const down = clamp(basket / 3.2) - clamp((basket - 9) / 3.4), y = PANE[1] - 0.5 + (BASKET[1] + 0.05 - PANE[1] + 0.5) * down;
      f.put('basket', 'breadBasket', [BASKET[0], y, BASKET[2]], { yaw: 0.4 * Math.sin(f.t * 1.7) * (1 - down) });
      chain(f, 'cord', [BASKET[0], PANE[1] - 0.45, BASKET[2] + 1.1], [BASKET[0], y + 0.34, BASKET[2]]);
    }
  }
  if (near(ROPE, 45)) {
    f.put('coats', 'coatRope', [ROPE[0], ROPE[1], ROPE[2] + 0.32], { yaw: Math.PI, roll: 0.012 * Math.sin(f.t * 0.7), pitch: -0.008 + 0.006 * Math.sin(f.t * 0.9) });
    f.put('fell', 'lakeShadow', LANDED, { yaw: 0.6, size: 0.9, ground: true });
    f.put('shoe', 'boot', f.at(LANDED, -0.9, 0.02, 0.5), { yaw: 2.2, ground: true });
    // One foot after the other, long steps, and none of them comes back.
    if (near(LANDED, 24)) for (let i = 0; i < 15; i++) f.put('print' + i, 'wetPrint', f.at(mix(LANDED, BAG, (i + 0.8) / 16), (i % 2 ? 0.14 : -0.14) + 0.5 * Math.sin(i * 0.4), 0.02), { yaw: face(LANDED, BAG), size: 1.35, ground: true });
    f.put('bag', 'bag', BAG, { yaw: 0.7, roll: f.active('bag') ? 0 : 1.4, ground: true });
    if (near(BAG, 9)) for (let i = 0; i < 13; i++) f.put('cell' + i, 'battery', f.at(BAG, -0.85 + 0.12 * i, 0.02, 0.75), { size: 0.17, ground: true });
  }
  if (near(TREE, 48)) {
    const on = when('tree/on');
    f.put('treeLadder', 'ladder', f.at(TREE, 0.75, 0, 0.6), { height: 3.1, yaw: 0.9, pitch: 0.2, ground: true });
    for (let i = 0; i < 14; i++) { const a = i * 1.35, up = 0.5 + i * 0.19; f.put('treeString' + i, 'festive', f.at(TREE, Math.cos(a) * 0.42, up, Math.sin(a) * 0.42), { yaw: -a, size: 0.95 }); if (on >= 0 && i < on * 6) f.put('lit' + i, 'headlamp', f.at(TREE, Math.cos(a) * 0.47, up - 0.02, Math.sin(a) * 0.47), { size: 0.75, far: 120 }); }
    // As far as she had got. The rest of it is still on the reel.
    f.put('reel', 'spool', f.at(TREE, 1.5, 0.22, 1.2), { yaw: 0.5, ground: false });
    f.put('treeTools', 'tools', f.at(TREE, 1.9, 0.02, 0.5), { yaw: 2, ground: true });
    f.put('treeCup', 'tinMug', f.at(TREE, 1.1, 0.04, 1.7), { roll: 1.5, ground: true });
    f.put('treePlug', 'wire', f.at(PLUG, 0, 0.03), { yaw: 0.9, size: 0.4, ground: true });
    f.light('treeLight', f.at(TREE, 0.3, 2, 0.9), on >= 0 ? 620 * clamp(on / 2.2) : 0, 11, BULB, 140);
    if (f.active('plug')) f.light('plugLight', f.at(PLUG, 0, 0.3), 70 + 30 * Math.sin(f.t * 5), 2.4, BULB);
  }
  if (f.recent('bread/given', 2.5)) f.put('supper', 'breadSlice', f.at(SILL_OUT, -0.85, 2.2 + 0.25 * clamp(f.age('bread/given')), -0.1), { yaw: 1.3 });
  if (near(VIGIL, 45)) {
    const t = when('vigil/round'), blown = f.has('vigil/wind') && f.age('vigil/wind') < t ? f.age('vigil/wind') : -1, all = f.has('vigil/all');
    let burn = 0;
    // The fortieth he has never lit. It is not for him to say.
    for (let k = 0; k < 40; k++) {
      if (!all && (k === 39 || k > (t / LIGHTS) * 39 || (blown > 0 && k % 7 && blown * 26 > k))) continue;
      burn++;
      f.put('vigil' + k, 'flame', f.at(flame(k), 0, 0.09), { size: 0.36 + 0.05 * Math.sin(f.t * 8 + k * 1.9) });
    }
    f.light('vigilLight', f.at(VIGIL, 0, 0.7), burn * 26 + 6 * Math.sin(f.t * 7), 9, FLAME);
  }
}

export const epiphany: Score = (f) => {
  taproomSight(f.eye);
  trial(f);
  market(f);
  stands(f);
  kept(f);
  stairs(f);
  life(f);
  lesson(f);
  walls(f);
  row(f);
  ring(f);
  star(f);
  shed(f);
  forty(f);
  hers(f);
  // Keep the answering prisoner's identity when a different man is called forward.
  const held = f.notes.find((n) => n.key === 'person:held3');
  if (held) held.key = 'held';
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
