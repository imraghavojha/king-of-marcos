import { LIES } from '../quills.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { BALES, DROPS, HIT, LANDS } from '../../../../content/missions/09-top-down/shaft.ts';
import { BEDS, FRAME, BEAM, CAPSTAN, COT, LYING, ROPES, windlass } from '../../../../content/missions/09-top-down/below.ts';
import { EDGES, TARGETS } from '../../../../content/missions/09-top-down/siege.ts';
import { CARTS } from '../../../../content/missions/09-top-down/drive.ts';
import { COLUMNS } from '../../../../content/missions/09-top-down/life.ts';
import { DOORWAY, FAR, RIDE, SHAFT, TO, areas, course, levels, nineLeaves, spot, storey } from '../../../../content/missions/09-top-down/places.ts';
import { Course, toWorld } from '../../../shared/course.ts';
import { clamp, face, type Frame, type Model } from '../score.ts';

// The long way down (above.ts, shaft.ts, below.ts, drive.ts in content/missions/09-top-down): the aerial, the door on nine, the lift, the
// lamp and the three beds, the ropes under the hospital, and the van among their own men. Who does it is in the simulation. This is what
// they do it with.

const hinges = new Course(course), WARM = 0xffc27a, FIRE = 0xff9a48, DAY = 0xdfe8f0;

export function ways(f: Frame) {
  const on = new Set(f.s.players.map((p) => storey(p.position[1]))), near = (...n: number[]) => n.some((k) => on.has(k));
  const from = f.notes.length;
  // A pool of warm light on the next landing, below the smoke.
  // The door on nine has its own lamp once they can reach it.
  const turn = f.s.objective?.target;
  if (f.is('knocking') && turn && turn[1] > levels[8] && turn[1] < levels[11])
    f.light('landing', f.at(turn, 0, 1.55), 510, 6, WARM);
  if (f.is('out')) {
    // The ground floor opens onto the lawn. On three the lit gap is
    // on the opposite side, leading across the bridge to the hill.
    if (near(1, 2)) {
      f.light('lobby/open', spot(1, -3.3, 19, 2.5), 1400, 12, WARM);
      f.light('lobby/steps', f.at(areas.steps.center, 0, 2), 2300, 14, WARM);
    }
    if (near(3, 4)) {
      f.light('hill/turn', spot(3, 8, -0.6, 2), 780, 8, WARM);
      f.light('hill/gap', spot(3, 13, -0.6, 1.8), 1200, 10, DAY);
    }
  }
  if (near(12, 13)) { aerial(f); edgeRopes(f); }
  if (near(10)) bar(f);
  if (near(9)) nine(f);
  if (near(9, 10)) taken(f);
  if (near(8, 9, 10)) crate(f);
  if (near(3, 4, 5)) lift(f);
  if (near(3) && !f.has('kellam/fall/6')) ward(f);
  if (near(1, 2) && !f.has('kellam/fall/6')) archive(f);
  if (f.is('last', 'drive', 'out', 'look')) lane(f);
  // Nothing here has the name of something on the floors themselves.
  for (const q of f.notes.slice(from)) q.key = 'ways/' + q.key;
}

/** Something as long as `long` metres when it is as big as in its file, from a to b. Poles stand on their foot, ropes hang from their top. */
function between(f: Frame, key: string, model: Model, a: Vec3, b: Vec3, long: number, hangs = false, far = 30) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, up = (b[1] - a[1]) / d;
  f.put(key, model, a, { yaw: face(a, b), pitch: hangs ? Math.acos(-up) : -Math.acos(up), size: d / long, far });
}
const rope = (f: Frame, key: string, a: Vec3, b: Vec3, far?: number) => between(f, key, 'wireRope', a, b, 6, true, far);
/** Whoever has it in his hands since `cue`/n, until one of these. */
function carried(f: Frame, cue: string, ...until: string[]) {
  const over = Math.min(...until.map((u) => (f.has(u) ? f.age(u) : Infinity)));
  return f.s.players.find((p) => p.health > 0 && f.has(cue + p.id) && !(over < f.age(cue + p.id)));
}

/** Its lean in radians on the wire, off it and on his shoulder, and as far up as he can push it. The last bit is mast/up, when the wire holds again. */
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const DOWN = 1.32, SHOULDER = 0.62, PUSHED = 0.14;
/** The shadow of the stone that is on its way. Ropes over the coping where they come up, for as long as a party needs, with the iron that holds them. siege.ts */
function edgeRopes(f: Frame) {
  for (const [k, [x, y]] of TARGETS.entries()) if (f.recent('roof/aim/' + k, 2.36)) f.put('stoneShade' + k, 'stoneShade', spot(12, x, y, 0.015), { size: 0.7 + 2.1 * (f.age('roof/aim/' + k) / 2.4) ** 2, far: 60 });
  for (const [k, e] of EDGES.entries()) if (f.recent('edge/rope/' + k, 26)) {
    const out = (m: number, y: number) => spot(12, e.x - e.in[0] * m, e.y - e.in[1] * m, y), t = clamp(f.age('edge/rope/' + k) / 0.5);
    rope(f, 'edgeRope' + k, out(0.2, 1.02 * t), out(0.42, -9), 90);
    rope(f, 'edgeHook' + k, out(0.2, 1.02 * t), out(-0.35, 0.86 * t), 40);
  }
}
// ---- Roof. A lattice mast on the plant room, as tall as a man and a half.
function aerial(f: Frame) {
  if (f.has('kellam/fall/1')) return;
  const foot = f.at('mast', 0, -0.87), down = f.has('mast/down') ? f.age('mast/down') : -1;
  // Struck it goes over at once, and stays on the edge. Held it stands. Left alone it goes again, slowly.
  const age = (key: string) => (f.has(key) ? f.age(key) : -1), shoulder = age('mast/shoulder'), lets = age('mast/lets'), carries = shoulder >= 0 && !(lets >= 0 && lets < shoulder);
  // How much of it he has on him, and how far he has pushed it: tenth by tenth, and between them it goes on.
  const carried = carries ? smooth(shoulder / 0.8) : lets >= 0 ? 1 - clamp(lets / 0.8) ** 2 : 0;
  let pushed = 0; for (let n = 1; n < 10; n++) pushed += clamp(Math.max(0, age('mast/push/' + n)) / 0.5) / 9;
  const fallen = DOWN * clamp(down / 0.5) ** 2, on = SHOULDER + (PUSHED - SHOULDER) * pushed;
  // When the last push is short, the player may still be lifting it back
  // onto his shoulder. Finish from that angle instead of snapping upright.
  const caught = age('mast/up');
  const grip = caught >= 0 && shoulder >= caught ? smooth((shoulder - caught) / 0.8) : carried;
  const up = caught >= 0 ? (fallen + (PUSHED - fallen) * grip) * (1 - clamp(caught / 0.5)) :
    fallen + (Math.min(fallen, on) - fallen) * carried;
  const slips = f.has('mast/slips') ? 0.72 * clamp(f.age('mast/slips') / 1.1) ** 2 + 0.05 * Math.sin(f.t * 3) : 0, held = f.has('mast/held') ? 1 - clamp(f.age('mast/held') / 0.4) : 1;
  const lean = Math.max(0, up) + slips * held * (1 - 0.82 * carried) + 0.012 * Math.sin(f.t * 4.3);
  f.put('mast', 'latticeMast', foot, { yaw: TO.ponds, pitch: -lean, far: 120 });
  f.put('mastFoot', 'mastFoot', foot, { yaw: TO.ponds });
  const top = (k: number): Vec3 => f.at(foot, 0, 2.55 * Math.cos(lean) * k, -2.55 * Math.sin(lean) * k, TO.ponds);
  // One wire has torn. The other two are what it is held by.
  for (const s of [-1, 1]) rope(f, 'stay' + s, top(0.9), f.at(foot, 1.9 * s, 0.05, 0.9, TO.ponds), 60);
  if (down < 0) rope(f, 'stay0', top(0.9), f.at(foot, 0, 0.05, -2, TO.ponds), 60);
  // The warning light used to be faintest both times someone had
  // to come and fix it. It steadies when the wire holds again.
  const fix = f.is('roof') && (f.active('mast') || f.active('stay'));
  // The flashing tip can be seen over the stair head from the wrong
  // side. The ladder is on the far wall. Two work lamps light its
  // corners, one visible from the radio, one from the side of the hut.
  f.lamp('aerialNear', spot(12, 4.5, -8.75, 0.02), true, fix ? 470 : 65);
  f.lamp('aerialFar', spot(12, -2, -9, 0.02), true, fix ? 470 : 65);
  // From the radio and everything south and east of it the stair head hides all of these: 250 of 834 places on the
  // roof, and there he starts again after a fall. One at the open corner between the two.
  f.lamp('aerialTurn', [141.5, 8.17, 66], fix, 520);
  const cd = fix ? 220 + 150 * Math.cos(f.t * 5) : f.has('mast/up') && !(slips * held > 0.3) ? 90 : 20;
  // The stair head hides the top from the far parapet. Catch both
  // ends of the ladder in the red pulse, brightest at the first rung.
  if (fix) {
    f.light('aerialRungs', spot(12, 1.1, -8.35, 3.2), 3 * cd, 4, 0xff4030, 40);
    f.light('aerialFoot', spot(12, 1.1, -9, 0.65), 470 + 2 * cd, 4, 0xff6840, 40);
  }
  f.light('mastLight', top(1.02), cd, fix ? 5 : 3, 0xff4030, 90);
}

// ---- Ten. It leans against the desk between two of the sleepers.
function bar(f: Frame) {
  if (f.has('kellam/fall/3') || f.has('bar/taken')) return;
  const at = f.at('bar', 0, -0.48);
  if (f.active('bar')) f.light('barLamp', f.at(at, 0, 1.3), 360, 4.5, WARM);
  f.put('bar', 'wreckingBar', f.at(at, 0.1, 0.44, 0), { yaw: TO.hill - Math.PI / 2, pitch: 1.2 });
}

// ---- The pond stairs. A chest with a lamp on it, and the hammer one of them has forgotten at the top.
function crate(f: Frame) {
  if (!f.has('crate/steps') || f.has('eight/goes')) return;
  const at = f.at('crate'), by = carried(f, 'crate/lamp/', 'eight/goes');
  // Carried it hangs between them, and rocks a little with every step.
  const lies = f.has('crate/there') || f.has('crate/heard') || f.has('crate/free') || (f.has('crate/down') && !f.has('crate/up')), up = lies ? 0 : 0.42;
  const chest = f.at(at, 0, up), rocks = lies ? 0 : 0.03 * Math.sin(f.t * 5.2);
  f.put('crate', 'tollChest', chest, { yaw: TO.hill, roll: rocks });
  if (!by) f.lamp('crateLamp', f.at(chest, 0, 0.64), true, 260);
  else {
    const hand = f.at(by.position, 0.34, by.stance === 'crouch' ? 0.45 : 0.75, -0.3, by.yaw);
    f.lamp('crateLampHeld', hand, true, 260);
  }
  if (!f.has('crate/found')) f.put('hammer', 'mallet', spot(9, -8.7, -0.5, 0.17), { yaw: 0.7 });
}

/** From the moment he picks it up. It was only there again once he stood on nine. */
function taken(f: Frame) {
  const by = f.has('kellam/fall/3') ? undefined : carried(f, 'bar/on/', 'door/open');
  if (by && !prying(f)) f.put('barCarried', 'wreckingBar', by.position, { carrier: by.id, slung: true });
}

/** Somebody is at work on the door of nine, and then the bar is in his hands and not on his back. */
const prying = (f: Frame) => f.s.players.some((p) => p.on?.[0] === 'prop' && f.s.props?.[p.on[1]]?.id === 'door' && (p.done ?? 0) > 0.01);

// ---- Nine
function nine(f: Frame) {
  if (f.has('kellam/fall/3')) return;
  const open = f.has('door/open'), sill = spot(9, DOORWAY.x, DOORWAY.y, 0.02), gone = f.has('eight/goes');
  if (!gone) {
    // The frame has gone askew and shut on it. His torch is behind, and shows along the foot of the door.
    f.put('jamb', 'plank', spot(9, DOORWAY.x - 0.84, DOORWAY.y + 0.09, 1.3), { yaw: TO.engines, pitch: Math.PI / 2, roll: 0.05, size: 1 });
    f.put('lintel', 'plank', spot(9, DOORWAY.x, DOORWAY.y + 0.1, 2.52), { yaw: TO.hill, pitch: 0.07, size: 0.68 });
    // From the corner of the door up to the ceiling, on the wall itself. It was the glowing split of the lake in mission 5 and hung in the doorway like a bolt of lightning.
    f.put('doorCrack', 'wallCrack', spot(9, DOORWAY.x + 0.84, DOORWAY.y + 0.075, 2.42), { yaw: TO.back, roll: 0.92, size: 0.82 });
    if (f.s.course) hinges.state = f.s.course;
    for (const { id, blocks } of nineLeaves) { const i = hinges.piece(id), p = hinges.poseAt(i, f.s.tick); if (!hinges.state.gone.includes(i)) f.put(id, 'officeLeaf', toWorld(p, [blocks[0].at[0], -1.26, 0]), { yaw: Math.atan2(p.r[6], p.r[8]) + (blocks[0].at[0] > 0 ? Math.PI : 0) }); }
    // Its claw in the crack between the leaves, its neck over to the left with his weight behind it, and when they give it drops before the jamb.
    if (prying(f) || (open && f.has('bar/taken'))) f.handled('barPries', 'wreckingBar', { use: 'door', done: open, hold: [[0, 0, -0.3], [0, 0, -0.06]], round: [0, 0, 1], part: 0.5, seconds: 0.8, pose: (k) => {
      const a = -0.7 + 0.85 * clamp(k / 0.5), d = clamp((k - 0.5) / 0.5), [x, y, z] = [-0.455 * Math.sin(a), 1.06, 0.03 - 0.455 * Math.cos(a)];
      return { position: f.at(sill, x + (1.05 - x) * d, y + (0.02 - y) * d * d, z + (-0.3 - z) * d, TO.engines), yaw: TO.engines + a + 1.4 * d };
    } });
    if (!open) f.light('doorFoot', spot(9, DOORWAY.x, DOORWAY.y + 0.5, 0.15), 70, 2.4, WARM);
    // Where somebody has set the bar.
    else for (let i = 0; i < 5; i++) f.put('splinter' + i, 'plank', f.at(sill, -0.7 + 0.35 * i, 0.02, -0.5 - 0.22 * (i % 3), TO.engines), { yaw: i * 1.3, size: 0.16 + 0.05 * (i % 2) });
    if (open && f.age('door/open') < 2) f.put('doorDust', 'dust', f.at(sill, 0, 0.7), { yaw: TO.engines, size: 0.4 + 0.5 * f.age('door/open') });
  }
  // His desk, and the book that nobody has read for six nights.
  const desk = spot(9, 1.7, 5), page = f.has('guard/book');
  f.put('desk', 'table', desk, { yaw: TO.engines });
  f.put('book', 'ledger', f.at(desk, 0.02, 0.8, 0, TO.engines), { yaw: TO.engines + 0.1 });
  f.put('quill', 'quill', f.at(desk, page && f.age('guard/book') < 3 ? 0.2 : 0.36, page && f.age('guard/book') < 3 ? 0.84 : 0.8, 0, TO.engines), { yaw: TO.engines + 1.1, roll: LIES, writes: page && f.age('guard/book') < 3 });
  f.lamp('deskLamp', f.at(desk, -0.4, 0.78, 0, TO.engines), true, 130);
}

// ---- The lift
/** How far down it is, by the clock of its piece. */
function depth(f: Frame) {
  const s = f.s.course, i = course.pieces!.findIndex((p) => p.id === 'car');
  if (!s || !(s.starts[i] > 0)) return 0;
  const run = (tick: number) => {
    const t = (tick - s.starts[i]) / 30, k = RIDE.findIndex(([at]) => at > t);
    if (k < 0) return RIDE[RIDE.length - 1][1];
    const [b, to] = RIDE[k], [a, from] = k ? RIDE[k - 1] : [0, 0];
    return from + (to - from) * clamp((t - a) / (b - a));
  };
  const cut = s.thens?.[i];
  if (!cut) return run(f.s.tick);
  const from = run(cut);
  return from + (FAR - from) * clamp((f.s.tick - cut) / 51) ** 2;
}
function lift(f: Frame) {
  // Five comes down a good ten seconds after they have left it, and they ride for another fifty. The car, what lies on it and everything they
  // pass stay until six takes them out of the building (tower.ts). Without a ride it all goes with five.
  const five = f.has('kellam/fall/5');
  if (f.has('kellam/fall/6') || (five && !f.has('lift/go'))) return;
  const d = depth(f), roof = (x: number, y: number, up = 0) => spot(5, SHAFT.x + x, y, up - d), front = (SHAFT.front + SHAFT.middle) / 2, back = (SHAFT.middle + SHAFT.back) / 2;
  const moves = f.has('lift/go') && !f.has('lift/down'), sways = moves ? 0.02 * Math.sin(f.t * 2.3) : 0;
  // Two ropes over one beam: they on the one, the stones on the other.
  const beam = 3.35, basket = spot(2, SHAFT.x, back, 1.5 + d);
  // The beam and its ropes are needed until they are down.
  if (!five || !f.has('lift/down')) for (const s of [-1, 1]) {
    f.put('liftBeam' + s, 'propTimber', spot(5, SHAFT.x + s, (front + back) / 2, beam), { yaw: TO.engines, size: 1.9 });
    if (!f.has('lift/cut')) rope(f, 'liftRope' + s, spot(5, SHAFT.x + s, front, beam), roof(s + sways, front, 0.02));
    if (!f.has('lift/cut')) rope(f, 'stoneRope' + s, spot(5, SHAFT.x + s, back, beam), [basket[0], basket[1], basket[2]]);
  }
  for (let i = 0; i < 7; i++) f.put('stone' + i, 'rock', f.at(basket, -0.8 + 0.8 * (i % 3), 0.1 + 0.22 * Math.floor(i / 3), -0.45 + 0.42 * Math.floor(i / 2) - 0.3 * (i % 2), TO.engines), { size: 1.35 + 0.2 * Math.sin(i * 5), yaw: i * 1.7 });
  // The gate comes down inside the shaft before it goes. It used to grow out of the floor.
  if (moves) f.put('gate', 'cageDoor', roof(0, SHAFT.front - 0.12, 2.5 * (1 - clamp(f.age('lift/go') / 0.5) ** 2)), { yaw: TO.engines, size: 1.16 });
  // Its handle towards the doors: from there they come on board.
  f.handled('brakeLever', 'lever', { use: 'brake', done: f.has('lift/brake'), hold: [[0, 0, 0.32]], round: [1, 0, 0], part: 0.15, seconds: 0.35, pose: (k) => ({ position: f.at('brake', 0, -0.25), yaw: TO.engines + Math.PI, pitch: -0.6 + 1.3 * k }) }, { size: 1.6 });
  // Bales out of the store: where somebody has pulled them, or the house has let them slide. What has been carried on lies on the grating.
  for (const [k, [x, y]] of BALES.entries()) {
    const done = f.has('lift/load' + k), prop = f.s.props?.find((q) => q.id === 'load' + k), at = done ? roof(k ? 1.25 : -1.25, front - 1, 0.02) : prop ? prop.position : spot(5, x, y, 0.02);
    if (five && !done) continue;
    if (prop?.active) f.light('load' + k, f.at(at, 0, 1.5), 340, 4, WARM);
    f.put('bale' + k, 'hamper', at, { yaw: TO.engines + (done ? 0.1 * k : 0.3 - 0.5 * k), size: 1.15 });
    for (const s of [-1, 1]) f.put(`baleRoll${k}/${s}`, 'spool', f.at(at, 0.3 * s, 0.78, 0, TO.engines), { yaw: TO.engines, size: 1.35 });
  }
  if (f.has('five/stairs') && f.age('five/stairs') < 7) for (const [i, x] of [-7.1, 1.1].entries()) for (const k of [0, 1, 2]) f.put(`stairDust${i}${k}`, 'dust', spot(5, x, -2 - k, 0.3 + 0.35 * f.age('five/stairs') * (1 + 0.4 * k)), { yaw: i + k, size: 1 + 0.25 * f.age('five/stairs') });
  if (f.active('brake')) f.light('brake', f.at('brake', 0, 0.45), 320, 3.4, WARM);
  if (!f.has('lift/go')) return void f.lamp('liftLamp', roof(1.4, front + 1.1, 0.02), true, 150);
  // The chest they bring in stands right under the grating, with their lamp on it.
  const chest = f.has('lift/chest') ? roof(0.3, front, -SHAFT.tall + 0.1) : spot(4, SHAFT.x, 1, 0.02);
  if (!f.has('lift/heard') || f.has('lift/chest')) {
    f.put('chest', 'tollChest', chest, { yaw: TO.engines + 0.2 });
    f.lamp('chestLamp', f.at(chest, 0.25, 0.64), true, 190);
  }
  passes(f, roof);
  // He comes back to the edge with another one and holds it out into the shaft.
  if (f.has('lift/lamp') && f.age('lift/lamp') < 4.6) f.light('edgeLamp', spot(4, SHAFT.x - 0.4, SHAFT.front + 0.1, 1.2), 420, 7, FIRE);
  if (f.has('lift/jam') && f.age('lift/jam') < 1.2) f.put('sparks', 'flash', f.at('hook', 0.3, 0.6), { size: 0.25 + 0.2 * Math.sin(f.t * 60), yaw: f.t * 9 });
  if (f.active('hook')) f.light('hookLight', f.at('hook', 0, 0.8, 0.4), 90, 3, WARM);
  if ((f.has('lift/cut') && f.age('lift/cut') < 3.4) || (f.has('lift/jam') && f.age('lift/jam') < 2)) f.put('shaftDust', 'dust', roof(0, SHAFT.middle, 0.6), { yaw: f.t, size: 0.9 });
}

/** What one rides past: a stone from above, and at the bottom hands in the doors. */
function passes(f: Frame, roof: (x: number, y: number, up?: number) => Vec3) {
  const side = [0, 1].find((k) => f.has('lift/pebbles/' + k));
  if (side !== undefined && !f.has('lift/heard')) {
    const x = side ? HIT.x : -HIT.x, t = f.age('lift/pebbles/' + side), lands = LANDS - DROPS, down = f.has('lift/stone');
    // Grit first, on the place itself. For the last half second one sees it as well.
    if (!down) for (const k of [0, 1, 2]) f.put('grit' + k, 'plaster', roof(x + 0.35 * Math.sin(k * 2.4 + f.t), HIT.y + 0.3 * Math.cos(k * 1.9), 2.6 - ((t * 2.4 + k * 0.9) % 2.6)), { yaw: f.t * 3 + k, size: 0.08 + 0.03 * k });
    if (!down && t > lands - 0.55) f.put('drop', 'rock', roof(x, HIT.y, 0.25 + 9 * (lands - t)), { yaw: f.t * 5, pitch: f.t * 3, size: 0.8 });
    if (down) f.put('drop', 'rock', roof(x, HIT.y, 0.2), { yaw: 0.8, pitch: 0.4, size: 0.8 });
    if (down && f.age('lift/stone') < 1.4) f.put('dropDust', 'dust', roof(x, HIT.y, 0.3), { yaw: f.t, size: 0.4 + 0.5 * f.age('lift/stone') });
  }
  if (!f.has('lift/hands') || f.has('lift/down')) return;
  const t = f.age('lift/hands'), pull = clamp(t / 0.3) * (0.75 + 0.25 * Math.sin(t * 5.3) ** 2), gap = 0.11 * pull;
  f.light('gapLight', spot(3, SHAFT.x, SHAFT.front - 0.25, 1.4), 150 * pull, 3.5, WARM);
  for (let k = 0; k < 4; k++) f.put('gapHand' + k, 'glove', spot(3, SHAFT.x + (k % 2 ? gap : -gap), SHAFT.front - 0.1, 0.95 + 0.27 * k + 0.02 * Math.sin(t * 7 + k)), { yaw: TO.engines + (k % 2 ? 0.5 : -0.5), pitch: -0.5, size: 1.05 });
}

// ---- Three. His lamp, and three men under the front windows.
function ward(f: Frame) {
  if (f.has('ward/empty')) {
    // They have left in a hurry, and folded the blankets all the same.
    f.put('cot', 'litter', spot(3, COT[0], COT[1], 0.1), { yaw: TO.engines });
    if (!f.has('last/up')) f.put('cotBlanket', 'shawl', spot(3, COT[0], COT[1] - 0.3, 0.42), { yaw: TO.engines, pitch: -1.4, size: 1.3 });
  }
  if (f.active('lamp') || f.has('ward/light')) {
    const at = f.at('lamp', 0, -0.32), shakes = f.has('ward/hit') && f.age('ward/hit') < 1.6 ? 0.05 * Math.sin(f.t * 26) * (1 - f.age('ward/hit') / 1.6) : 0;
    f.put('instruments', 'table', spot(3, 3.5, 4.4), { yaw: TO.hill });
    f.put('kit', 'aid', spot(3, 3.5, 4.2, 0.79), { yaw: TO.hill + 0.4 });
    f.lamp('surgeonLamp', f.at(at, shakes, 0.02 * Math.sin(f.t * 1.1)), f.has('ward/light'), 340);
  }
  if (!f.has('ward/crack')) return;
  // It runs along under the ceiling over their heads, and every few seconds something comes out of it.
  const t = f.age('ward/crack');
  for (const [i, bed] of BEDS.entries()) {
    const patient = f.s.people?.find(p => p.id === 'bed' + i);
    if (!patient || f.has('ward/bed/' + i)) continue;
    // Follow the light from the trapped patient to the empty bed.
    const at = patient.mode === 'carry' ? spot(3, ...bed) : patient.position;
    f.light('rescue' + i, f.at(at, 0, 1.45), 300, 4, WARM);
  }
  for (const [i, x] of [-7, -1.6, 3.6].entries()) {
    f.put('wardCrack' + i, 'wallCrack', spot(3, x + 2.2, 10.7, 3.43), { yaw: TO.hill + 0.12 * (i - 1), pitch: Math.PI / 2, size: 2.2 * clamp(t / 0.8 - 0.4 * i) + 0.01, far: 40 });
    const k = (f.t * 0.45 + i * 0.4) % 1.7;
    if (k < 1) f.put('trickle' + i, 'dust', spot(3, x + 0.6, 10.5, 3 - 2.8 * k), { yaw: i + f.t * 0.2, size: 0.28 + 0.2 * k });
  }
  // One of the beds, on its end. Leant against the wall of boxes, then under the ceiling, and in the end it stands there by itself.
  const up = f.has('post/wedged') || (f.has('ward/post') && !(f.has('ward/slips') && f.age('ward/slips') < f.age('ward/post'))), rise = up ? clamp(f.age(f.has('ward/post') ? 'ward/post' : 'post/wedged') / 0.5) : f.has('ward/slips') ? 1 - clamp(f.age('ward/slips') / 0.35) : 0, foot = spot(3, FRAME[0], FRAME[1], 0);
  for (const s of [-1, 1]) f.put('frame' + s, 'propTimber', f.at(foot, 0.42 * s, 1.35 + 0.32 * rise, -0.5 * (1 - rise), TO.engines), { yaw: TO.engines, pitch: Math.PI / 2 - 0.42 * (1 - rise), size: 1.15 });
  f.put('frameBed', 'litter', f.at(foot, 0, 1.2 + 0.4 * rise, 0.06 - 0.42 * (1 - rise), TO.engines), { yaw: TO.engines, pitch: Math.PI / 2 - 0.42 * (1 - rise) });
  if (f.has('ward/plaster') && f.age('ward/plaster') < 1.4) for (let i = 0; i < 4; i++) {
    const a = f.age('ward/plaster'), k = clamp((a - 0.07 * i) / 0.75);
    f.put('lump' + i, 'dust', spot(3, FRAME[0] - 3.4 + 2.3 * i, 8.4 + 0.5 * (i % 2), 3.2 - 3.1 * k * k), { yaw: i * 2.1, size: 0.5 + 0.7 * k });
  }
  if (t > 0.6) f.light('crackDay', spot(3, -1, 10.6, 2.9), 120, 7, DAY);
  LYING.forEach(([x, y], k) => { if (!f.has('ward/bed/' + k) && f.notes.some((n) => n.key === 'person:bed' + k)) f.put('mat' + k, 'litter', spot(3, x, y, 0.05), { yaw: TO.engines + 1.571 + 0.2 * (k - 1) }); });
}

// ---- Two and the lawn. Three shores, three ropes out through the front, and one windlass.
function archive(f: Frame) {
  if (!f.has('two/saws') && !f.is('saws')) return;
  const winch = windlass(), out = spot(2, CAPSTAN[0], 12.3, 2.6);
  f.put('winch', 'tollWinch', winch, { yaw: TO.engines, size: 1.1, far: 90 });
  ROPES.forEach(([x, y], k) => {
    const head = spot(2, x, y > 0 ? y - 1.5 : y + 1.4, 2.7), foot = spot(2, x, y, 0.05), eye = f.at('rope' + k, 0, -0.25), cut = f.has('two/rope/' + k), gives = f.has('two/gives/' + k);
    // Pulled out it lies on the floor, cut it goes on standing.
    if (!gives) between(f, 'shoreAt' + k, 'pole', foot, head, 3.8);
    else f.put('shoreAt' + k, 'pole', foot, { yaw: TO.hill + k, pitch: -Math.PI / 2, size: 0.8 });
    if (cut) for (const i of [0, 1, 2]) rope(f, `end${k}/${i}`, spot(2, x + 0.1 * i, y + (y > 9 ? 0.5 : 0.8) * i + 0.1, 0.03), spot(2, x + 0.16 * i + 0.1, y + (y > 9 ? 0.5 : 0.8) * (i + 1), 0.02));
    else if (!gives) {
      // Taut, and it hums when they wind. Up to a block under the ceiling and from there to the window, over the shelves. The one at the back
      // goes round the stairs and the lift shaft.
      const hum = f.has('two/alarm') ? 0.02 * Math.sin(f.t * 40 + k) : 0, high = (x: number, y: number) => spot(2, x, y, 2.6);
      const way: Vec3[] = [eye, high(x, y), ...(y < 0 ? [high(4.5, -9.6), high(4.5, 5.6)] : []), [out[0], out[1] + hum, out[2]]];
      for (let i = 1; i < way.length; i++) rope(f, `tow${k}/${i}`, way[i - 1], way[i]);
      for (const [i, at] of way.slice(1, -1).entries()) f.put(`block${k}/${i}`, 'chainLink', at, { size: 1.6, yaw: 0.8 * i });
      if (f.active('rope' + k)) f.light('knotLight' + k, f.at(eye, 0, 0.55), 240, 3.4, FIRE);
      f.put('knot' + k, 'chainLink', eye, { size: 1.6, yaw: k });
    } else if (f.age('two/gives/' + k) < 3) f.put('giveDust' + k, 'dust', spot(2, x, y - 0.6, 1.2), { yaw: k, size: 0.8 + 0.4 * f.age('two/gives/' + k) });
  });
  if (ROPES.some((_, k) => !f.has('two/rope/' + k) && !f.has('two/gives/' + k))) rope(f, 'tow', out, f.at(winch, 0, 0.8), 90);
  // Of the middle column there is a hand's breadth left.
  const [x, y] = BEAM, column = COLUMNS[1], stands = f.has('two/stands'), press = f.has('two/presses') ? clamp(f.age('two/presses') / 3) : 0;
  const tips = f.has('two/leans') ? 0.75 * clamp(f.age('two/leans') / 0.9) * (stands ? 0 : 1 - 0.6 * press) : 0;
  between(f, 'middleShore', 'pole', spot(2, x - 0.2, y - 1.1, 0.05), spot(2, x - 0.2 - 1.6 * tips, y + 0.2 - 0.6 * tips, 2.9 - 1.5 * tips), 3.8);
  if (stands) f.put('wedge', 'plank', spot(2, x - 0.2, y - 1.2, 0.08), { yaw: TO.engines, pitch: 0.2, size: 0.3 });
  if (f.has('two/leans') && !stands) {
    f.put('columnDust', 'dust', spot(2, column[0], column[1], 2.7 - ((f.t * 1.4) % 1.6)), { yaw: f.t, size: 0.5 });
    f.put('columnCrack', 'wallCrack', spot(2, column[0] + 0.9, column[1] - 0.9, 3.08), { yaw: TO.hill, pitch: Math.PI / 2, size: 1.1 + 0.9 * clamp(f.age('two/leans') / 20) });
  }
}

// ---- The van among them, and their carts
/** Where the bulb of the van's own head lamp is, measured in its model: half in the glass, which is at -2.485. */
export const lampOf = (side: number): Vec3 => [0.7 * side, 0.97, -2.455];
function lane(f: Frame) {
  const van = f.s.vehicles.find((v) => v.kind === 'suburban');
  if (!van) return;
  if (f.is('drive') && !van.occupants.length) {
    const yaw = 2 * Math.atan2(van.rotation[1], van.rotation[3]);
    f.light('cab', f.at(van.position, -1.5, 1.65, 0, yaw), 540, 4.5, WARM);
  }
  if (f.is('last', 'drive')) {
    const [x, y, z, w] = van.rotation, yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x));
    for (const s of [-1, 1]) {
      // In its own two lamps, not two bulbs with their sockets hanging before the bumper.
      f.put('lamp' + s, 'ledWhite', f.at(van.position, ...lampOf(s), yaw), { size: 1.5, far: 260 });
      f.light('beam' + s, f.at(van.position, 0.72 * s, 0.9, -3.6, yaw), 1900, 16, 0xffe6b8, 240);
    }
    // The light is on inside, so that anybody can see who it is.
    if (f.has('drive/stood')) f.light('inside', f.at(van.position, 0, 0.5, 1, yaw), 130, 3.5, WARM, 60);
  }
  // Four men have leant on it. Straw, two casks, and wheels as high as a hip.
  const t = f.has('drive/pass') ? f.age('drive/pass') : f.has('drive/broken') ? f.age('drive/broken') : 0, k = clamp((t - 0.6) / 3.8), base = course.pieces!.find((p) => p.id === 'wagon')!, at = f.at(base.at as Vec3, 6.6 * k * k * (3 - 2 * k), 0, 0, base.yaw);
  for (const [i, [x, z]] of ([[-1.6, 0.86], [1.6, 0.86], [-1.6, -0.86], [1.6, -0.86]] as const).entries()) f.put('wagonWheel' + i, 'wheelRim', f.at(at, x, 0.48, z, base.yaw), { yaw: base.yaw, size: 1.6, roll: -7 * k * k * (3 - 2 * k), far: 120 });
  f.put('wagonStraw', 'straw', f.at(at, 0.4, 1.32, 0, base.yaw), { yaw: base.yaw, size: 1.5, far: 90 });
  for (const s of [-1, 1]) f.put('wagonCask' + s, 'cask', f.at(at, -1.5, 1.3, 0.35 * s, base.yaw), { yaw: s, far: 90 });
  // Theirs is a field hospital too: two carts, a fire, a row of litters.
  const home: Vec3 = [CARTS[0], levels[0] - 1.4, CARTS[1] + 5], put = (key: string, model: Model, x: number, z: number, yaw: number, size = 1) => f.put('' + key, model, f.at(home, x, 0, z), { yaw, size, ground: true, far: 170 });
  put('cartA', 'haywain', -7.5, 1, 1.2);
  put('cartB', 'housewain', 7.2, 2, 2);
  for (const [i, x] of [-4.4, 4.2].entries()) put('cot' + i, 'litter', x, -1.4, 0.15 - 0.3 * i);
  put('fire', 'fireBasket', 3.2, 4.2, 0.4);
  f.put('cartBlaze', 'blaze', f.at(home, 3.2, 1.2, 4.2), { size: 0.6, far: 170 });
  f.light('cartFire', f.at(home, 3.2, 1.7, 4.2), 800 + 120 * Math.sin(f.t * 11) + 70 * Math.sin(f.t * 27), 9, FIRE, 170);
}
