import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Game } from '../../../src/sim/index.ts';
import type { UnitId } from '../../../src/shared/types.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { along, down } from './places.ts';
import { advance, apart, between, free, gather, looks, ours, part, past, settle, things, type Thing, yields } from './lanes.ts';
import { beaten, calls, CLEAR, enough, tame } from './drum.ts';

/**
 * The men in the bed. They stand in files of six like people on a platform, and they move as one body: in with the
 * film, and up the channel when their dam begins to go. Nobody fences down there. Whoever is among them is pushed the way
 * they go. Those next to a player fight him, a few at a time, and the rest have no room to.
 *
 * They are ten companies of thirty, each with one man who carries its cloth. What happens to one of them happens to those
 * around him: they start, they press away from it, some go down in the mud. Without its cloth a company is thirty men in a
 * ditch. They run down the bed to where it is narrow, climb over each other at the walls, and a few get out.
 *
 * None of these men is moved by the engine while he has a pose. All memory is in the saved army and the counters:
 * fleeX is how far down the bed a man is who has left his file (0: he is in it), fleeZ how far from its middle.
 */
type C = MissionContext;
export const FILES = 6, RANKS = 50, MEN = FILES * RANKS, STEP = 0.95, GAP = 0.92;
/** Ranks in a company. The cloth is in the middle of the third one. */
export const DEEP = 5, COMPANIES = RANKS / DEEP;
export const companyOf = (i: number) => Math.floor(i / (FILES * DEEP));
export const bearerOf = (k: number) => k * FILES * DEEP + 2 * FILES + 3;
/** Metres down the bed of the first rank while they wait. The last one stands 47 m nearer to the dam. */
export const WAIT = 112;
const LONG = (RANKS - 1) * STEP, TURNED = 1.15, HURRY = 2.4, NEARER = 3.4, FOOT = 4.5, PRESS = 1.1, DAWDLE = 0.45, FILE = 2.3, BACK = 6, YIELDS = 1.5, STARES = 1.2, FOREVER = 4e9;
/** The posture whose picture is exactly the animation given here. */
const OURS = 8;
const [walk, runs, idle, brace, stagger, fallen, rises, climbs, flees] = (['walk', 'run', 'idle', 'brace', 'stagger', 'knockdown', 'getUp', 'climb', 'flee'] as const).map((n) => ANIMS.indexOf(n)), prays = ANIMS.indexOf('pray');
const plain = UNITS.indexOf('manAtArms'), cloth = UNITS.indexOf('bearer');

/** Levies with the baggage among men-at-arms, and the drum in the middle. The first soldiers of the mission, in this order. */
export const unitOf = (i: number): UnitId => (i === bearerOf(companyOf(i)) ? 'bearer' : i === (RANKS / 2) * FILES + 2 ? 'drummer' : i % 5 === 1 || i % 7 === 3 ? 'spearman' : Math.floor(i / FILES) % 4 === 3 ? 'levy' : 'manAtArms');
export const torch = (i: number) => Math.floor(i / FILES) % 2 === 0 && (i % FILES === (Math.floor(i / FILES) % 4 ? 0 : 5));
export const column: Action[] = Array.from({ length: MEN }, (_, i) => {
  // Each in his own file from the first picture on. All six of a rank used to come on one point, and stood in each other until they had walked apart.
  const p = down(WAIT - 16 - Math.floor(i / FILES) * STEP), off = ((i % FILES) - 2.5) * GAP;
  return { spawn: { unit: unitOf(i), at: [p.x - p.dz * off, -44.2, p.z + p.dx * off], pose: 'guard', group: 'bed', fixed: true, contingent: i % FILES < 3 ? 'pilgrims' : 'guild' } };
});

/** Where the men of the front rank are, in metres down the bed. */
const at = (c: C) => c.counters['bed/at'] ?? WAIT - 16;
/** Coming up the channel. True from the first wedge on. */
export const turned = (c: C) => c.counters['bed/turned'] !== undefined;
/** The head of the body that comes for the dam, in metres from it. */
export const head = (c: C) => at(c) - LONG;
/** Everybody runs. Set by the big moment. */
export const routed = (c: C) => c.counters['bed/rout'] !== undefined;
export const broken = (c: C, k: number) => c.counters['bed/broke' + k] !== undefined;

/** The same number for the same man and occasion, 0 to 1, without spending the shared random ones. */
function chance(i: number, salt: number) {
  let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(salt + 11, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 12)) >>> 0) / 4294967296;
}
/** Two fractions, 0 to 1, spread so evenly that men who start near each other never share a lane. The second is the golden ratio: with another one, every seventh man had the same. */
export const PACE = (i: number) => (i * 0.7548777) % 1, LANE = (i: number) => (i * 0.618034) % 1;
/**
 * One in five is slow. They are the ones he overtakes, and the only ones between him and the wave: some thirty in all, a dozen at a time, and between them one sees it come.
 * All the others are as fast as whoever runs behind them.
 */
export const SLOW = (i: number) => chance(i, 77) < 0.2;
/** One in three of the others stays with whoever runs behind them, 9 to 23 metres ahead of him: near enough to run with, and behind the lens that looks back. */
const KEEPS = (i: number) => (chance(i, 78) < 0.46 ? 9 + 14 * chance(i, 79) : Infinity);
/** How near the water is behind a slow one, in metres, when he understands that it has him. */
const KNOWS = 7;
/** His place at the wall of the narrows. Side and row come from i % 6, so fifty of them share a line: one each 60 cm, in no order one could see. */
const SLOT = (i: number) => ((Math.floor(i / 6) * 19) % 50) / 50;
/** He has left his file and runs for himself. Only then are fleeX and fleeZ ours. While the engine has him they are a place on the map. */
export const left = (g: Game, i: number) => i < MEN && g.s.army.hp[i] > 0 && g.s.army.view.pose[i] === OURS && g.s.army.fleeX[i] > 0;
/** Takes a man out of the engine's hands, or keeps him there. */
function own(g: Game, i: number) {
  const a = g.s.army;
  // Back from the engine, which keeps the place he ran to in there: a point of the map, not metres of the bed.
  if (a.view.pose[i] !== OURS) { a.fleeX[i] = a.fleeZ[i] = 0; pose(g, i, 'patrol'); }
  a.steady[i] = FOREVER;
  a.calm[i] = 1;
  a.max[i] = a.hp[i];
}
function release(g: Game, i: number, how: 'join' | 'flee') {
  g.s.army.steady[i] = g.s.army.fleeX[i] = g.s.army.fleeZ[i] = 0;
  g.s.counters['bed/let'] = (g.s.counters['bed/let'] ?? 0) + 1;
  pose(g, i, how);
}

// ---- What frightens them
interface Shock { t: number; s: number; off: number; reach: number }
const SHOCKS = 5, LASTS = 5;
const side = (x: number, z: number, s: number) => { const p = down(s); return -(x - p.x) * p.dz + (z - p.z) * p.dx; };
/** The last few things that happened among them. A shot counts by where it comes from, a death by where he fell. */
function shocked(c: C): Shock[] {
  const g = host(c), m = c.counters;
  for (const e of g.events) {
    let at: ArrayLike<number> | null = null, reach = 0;
    if (e.type === 'soldierDeath') [at, reach] = [e.position, e.unit === 'bearer' ? 11 : 5];
    else if (e.type === 'explosion') [at, reach] = [e.position, 15];
    else if (e.type === 'shot' && c.tick - (m['bed/shot'] ?? -99) > 20) { [at, reach] = [e.origin, 9]; }
    if (!at || at[1] > -41.4 + (e.type === 'shot' ? 3 : 0)) continue;
    const { s, off } = along(at[0], at[2]);
    if (off > 14) continue;
    if (e.type === 'shot') m['bed/shot'] = c.tick;
    const n = (m['bed/shocks'] = (m['bed/shocks'] ?? 0) + 1) % SHOCKS;
    m[`bed/shock${n}/t`] = c.tick; m[`bed/shock${n}/s`] = s; m[`bed/shock${n}/off`] = side(at[0], at[2], s); m[`bed/shock${n}/reach`] = reach;
  }
  const list: Shock[] = [];
  for (let n = 0; n < SHOCKS; n++) { const t = m[`bed/shock${n}/t`]; if (t !== undefined && c.tick - t < LASTS * 30) list.push({ t, s: m[`bed/shock${n}/s`], off: m[`bed/shock${n}/off`], reach: m[`bed/shock${n}/reach`] }); }
  return list;
}
/** What the last frights do to one man: where they press him, and whether he is on his feet. */
function fright(list: Shock[], tick: number, i: number, s: number, off: number) {
  let ds = 0, side = 0, jerk = 0, slip = 0;
  for (const q of list) {
    const a = s - q.s, b = off - q.off, d = Math.hypot(a, b);
    if (d > q.reach) continue;
    // It runs through them like a shout, and he has his own moment before he understands.
    const age = (tick - q.t) / 30 - d / 13 - 0.12 - 0.14 * chance(i, q.t);
    if (age < 0) continue;
    const near = 1 - d / q.reach, away = near * 0.75 * Math.min(1, age * 5) * Math.max(0, 1 - age / 4.2);
    ds += (a / (d || 1)) * away;
    side += (b / (d || 1)) * away;
    if (age < 0.75 + 0.3 * near) jerk = Math.max(jerk, 1 - age);
    // It is mud, and somebody pushes.
    if (d < 4 && chance(i, q.t + 7) < 0.16 && age > 0.25 && age < 1.9) slip = age - 0.25;
  }
  return { ds: Math.max(-0.8, Math.min(0.8, ds)), side: Math.max(-0.8, Math.min(0.8, side)), jerk, slip };
}
/** One square metre of bed: who is on it. */
const CELLS = 260 * 32, room = new Uint8Array(CELLS);
/** Never the outermost column: whoever asks looks at the squares beside it too, and past the last one there is nothing to add up. */
const cell = (s: number, off: number) => Math.max(0, Math.min(259, Math.floor(s))) * 32 + Math.max(1, Math.min(30, Math.floor(off * 1.2) + 16));

/** Puts the head of them `far` metres from the dam, on their way to it. For whoever begins after all that. */
export function hurry(c: C, far: number) {
  const g = host(c), v = g.s.army.view;
  mark(c, 'bed/turned');
  c.counters['bed/at'] = far + LONG;
  const list = things(g);
  for (let i = 0; i < MEN; i++) {
    if (g.s.army.hp[i] <= 0) continue;
    const s = at(c) - Math.floor(i / FILES) * STEP, p = down(s), row = Array.from({ length: FILES }, (_, k) => (k - 2.5) * GAP);
    part(list, s, p.half, row);
    const off = row[i % FILES];
    v.x[i] = p.x - p.dz * off; v.z[i] = p.z + p.dx * off; v.y[i] = g.world.groundHeight(v.x[i], v.z[i], -42.6);
  }
}
/** Where they were at the start of this tick, and who has moved in it. Only within one tick. */
const before = new Float64Array(MEN * 2), walked = new Uint8Array(MEN);
export function bed(c: C) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view, gone = since(c, 'dam/goes') >= 0;
  for (let i = 0; i < MEN; i++) if (v.pose[i] === OURS) { ours(g, i); before[2 * i] = v.x[i]; before[2 * i + 1] = v.z[i]; }
  if (over(c)) return;
  const shocks = shocked(c);
  // Nor does one of them go and look what broke.
  for (let n = g.s.lures.length - 1; n >= 0; n--) if (g.s.lures[n].slot < MEN && v.pose[g.s.lures[n].slot]) g.s.lures.splice(n, 1);
  // ---- The body as a whole
  let going = 0;
  const both = since(c, 'dam/loose') >= 0, led = calls(c) || enough(c), foot = both && !beaten(c) ? PRESS : FOOT;
  if (gone) going = 0;
  // Three jets as thick as an arm: the body gives way, step by step and with its face to the water, and he is alone below the wall.
  // Whoever was quick with the drum had them sixty metres off when they turned, and ran the whole bed alone behind a crowd he never reached.
  else if (c.big === 'pin' || c.big === 'gives') going = head(c) > CLEAR ? -NEARER : c.big === 'pin' && head(c) < BACK ? YIELDS : 0;
  // Back to their files, past whoever beats the drum. Then they stand, and nobody has told them for what.
  else if (led) going = head(c) < CLEAR ? FILE : 0;
  // Half of it, and they no longer know what they came for. They stay where the drum has left them.
  else if (tame(c) || (c.id === 'drum' && c.work('bigDrum') > 0.5)) going = 0;
  else if (turned(c)) going = head(c) > foot && since(c, 'bed/turned') > 2.5 ? -(both ? (c.id === 'drum' && since(c, 'drum/begun') >= 0 ? DAWDLE : c.id === 'drum' ? TURNED : HURRY) : TURNED) : 0;
  else if (at(c) < WAIT) going = 1.1;
  m['bed/at'] = at(c) + going / 30;
  if (turned(c) && going === 0 && head(c) <= foot) mark(c, 'bed/here');
  if (head(c) > FOOT + 4) delete m['bed/here'];
  if (c.tick % 51 === 0 && !gone && !turned(c)) c.act({ signal: 'drum/beat' });
  for (let k = 0; k < COMPANIES; k++) if (a.hp[bearerOf(k)] <= 0 && !routed(c) && mark(c, 'bed/broke' + k)) c.act({ signal: 'bed/breaks' });

  // ---- Each of them
  const near = g.s.players.filter((p) => p.health > 0 && p.position[1] < -42.2).map((p) => { const { s } = along(p.position[0], p.position[2]); return { x: p.position[0], z: p.position[2], s, off: side(p.position[0], p.position[2], s), v: Math.hypot(p.velocity[0], p.velocity[2]) }; });
  const facing = (turned(c) || gone) && !led && !tame(c) ? -1 : 1, calm = c.big !== '' || tame(c);
  let awake = 0;
  for (let i = 0; i < MEN; i++) if (a.hp[i] > 0 && !v.pose[i]) awake++;
  // Men who move by themselves down here. The files give way to them too.
  const loose: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.y[i] < -42.2 && (i >= MEN || !v.pose[i])) loose.push(i);
  const most = led ? 0 : both ? 1 + g.s.players.length : c.id === 'dam' ? 1 + g.s.players.length : 1 + 2 * g.s.players.length, rout = routed(c) ? m['bed/rout'] : Infinity;
  // Everybody who is hit wakes, and in ten minutes that would be all of them. Those with nobody in front of them go back to their files.
  if (awake > most && c.tick % 6 === 0) for (let i = 0; i < MEN && awake > most; i++) {
    if (a.hp[i] <= 0 || v.pose[i] || v.engine[i] || a.stun[i] || a.vy[i] || a.climb[i] || v.y[i] > -41.9 || g.s.players.some((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < (both ? 2.4 : 5))) continue;
    own(g, i);
    awake--;
  }
  const list = things(g), row = new Array<number>(FILES);
  let rowOf = -1;
  gather(g);
  room.fill(0);
  for (let i = 0; i < MEN; i++) if (left(g, i)) room[cell(a.fleeX[i], a.fleeZ[i])]++;
  for (let i = 0; i < MEN; i++) {
    if (a.hp[i] <= 0 || !v.pose[i] || v.pose[i] === 7) continue;
    // The water has him. From here on dam.ts moves him, and nobody else.
    if (left(g, i) && a.fleeX[i] <= (m['wave/face'] ?? -9)) continue;
    own(g, i);
    // Hit, and on his way through the air.
    if (a.stun[i] || a.vy[i]) continue;
    // Somebody drives into them: out of its way first, and then whatever he was about.
    if (yields(g, i, list)) { settle(g, i); show(v, i, stagger, null, 1.6); continue; }
    const k = companyOf(i), rank = Math.floor(i / FILES), file = i % FILES;
    // ---- He has had enough
    const why = Math.min(broken(c, k) ? m['bed/broke' + k] : Infinity, rout);
    if (!a.fleeX[i] && why < Infinity) {
      const here = along(v.x[i], v.z[i]).s, from = why === rout ? Math.max(0, here) / 40 : Math.abs(rank - k * DEEP - 2) * STEP / 6;
      if (c.tick > why + 30 * ((why === rout ? STARES : 0.3) + from + 0.7 * chance(i, 5)) && (why === rout || chance(i, 6) < 0.85)) { a.fleeX[i] = Math.max(0.5, here); a.fleeZ[i] = side(v.x[i], v.z[i], here); if (v.unit[i] === cloth) v.unit[i] = plain; }
    }
    if (a.fleeX[i]) { flee(c, g, i, near, why === rout, list); continue; }
    // ---- He stands in his file
    const s = at(c) - rank * STEP, p = down(s), wide = Math.min(GAP, (p.half - 0.7) / 2.6);
    if (rowOf !== rank) { rowOf = rank; for (let k = 0; k < FILES; k++) row[k] = (k - 2.5) * wide; part(list, s, p.half, row); }
    // Out of line by as much as leaves every man 80 cm to the next one.
    const first = row[file] + 0.07 * Math.sin(i * 12.9);
    const f = fright(shocks, c.tick, i, s, first), lost = f.slip > 0;
    const off = Math.max(0.5 - p.half, Math.min(p.half - 0.5, first + f.side)), slip = 0.08 * Math.sin(i * 7.7) + f.ds;
    let x = p.x - p.dz * off + p.dx * slip, z = p.z + p.dx * off + p.dz * slip, close = Infinity, aside = 0;
    for (const q of near) {
      const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz);
      close = Math.min(close, d);
      // They make room for a body, not for a person. To the side only, or two of one file would end up in one place.
      if (d < 0.72) aside = Math.max(aside, Math.min(0.42, 0.72 - d)) * (-dx * p.dz + dz * p.dx < 0 ? -1 : 1);
    }
    for (const j of loose) {
      const dx = x - v.x[j], dz = z - v.z[j], d = Math.hypot(dx, dz);
      if (d < 0.5) aside = 0.7 * (0.5 - d) * (-dx * p.dz + dz * p.dx < 0 ? -1 : 1);
    }
    x -= p.dz * aside;
    z += p.dx * aside;
    if (close < 1.7 && awake < most && !calm && !lost && c.tick % 9 === i % 9 && rested(c)) { release(g, i, 'join'); awake++; continue; }
    const far = Math.hypot(x - v.x[i], z - v.z[i]), step = lost ? 0 : Math.min(1, (f.jerk ? 0.13 : 0.11) / Math.max(0.001, far)), moved = far > 0.02;
    // Somebody lies there, or is late. He goes round him, not over him.
    const [px, pz] = lost ? [0, 0] : apart(g, i), goes = (moved && !lost) || px !== 0 || pz !== 0, dx = (x - v.x[i]) * step, dz = (z - v.z[i]) * step;
    const clear = moved && free(g, i, v.x[i] + dx, v.z[i] + dz), on = clear ? [dx, dz] : moved && !lost && far > (going ? 1.2 : 0.6) ? between(g, i, dx, dz) : null, held = goes && (!advance(g, i, list, v.x[i] + (on?.[0] ?? 0) + px, v.z[i] + (on?.[1] ?? 0) + pz) || !on);
    if (goes || c.tick % 30 === i % 30 || v.y[i] > -42.5) settle(g, i);
    // One who has just seen a man die looks at him. The others look where they go, and at the end all of them look up.
    turn(v.yaw, i, Math.atan2(-p.dx * facing, -p.dz * facing) + 0.16 * Math.sin(i * 3.1) + f.jerk * (chance(i, 8) - 0.5) * 2.4, f.jerk ? 0.22 : 0.12);
    const front = m['bed/here'] !== undefined && rank > RANKS - (both ? 22 : 5);
    if (lost) show(v, i, f.slip < 0.95 ? fallen : rises, f.slip < 0.95 ? f.slip / 0.95 : (f.slip - 0.95) / 0.7);
    else show(v, i, f.jerk > 0 || close < 1.3 ? stagger : going && moved && !held ? walk : gone ? idle : (front && (!both || (c.tick + rank * 7) % 100 < 74)) || (unitOf(i) !== 'spearman' && i % 3 === 0) ? brace : idle, null, (going && moved ? (c.big === 'pin' ? -1.15 : both ? 1.35 : 0.75) : f.jerk ? 1.3 : 0.3) / 30);
  }
  for (let i = 0; i < MEN; i++) walked[i] = v.pose[i] === OURS && (a.fleeX[i] > 0 || Math.hypot(v.x[i] - before[2 * i], v.z[i] - before[2 * i + 1]) > 0.012) ? 1 : 0;
  looks(g, walked);
  if (!led) push(c, going, near.length);
  if (!tame(c)) answer(c, awake);
}
function turn(yaw: Float32Array, i: number, to: number, most: number) {
  const d = Math.atan2(Math.sin(to - yaw[i]), Math.cos(to - yaw[i]));
  yaw[i] += Math.max(-most, Math.min(most, d));
}
/** Shows an animation: at a point of it, or going on from where it was. */
function show(v: Game['s']['army']['view'], i: number, anim: number, phase: number | null, pace = 0) {
  if (phase !== null) { v.anim[i] = anim; v.phase[i] = Math.min(0.98, phase); return; }
  if (v.anim[i] !== anim) { v.anim[i] = anim; v.phase[i] = (i * 0.37) % 1; }
  else v.phase[i] = (v.phase[i] + pace + 1) % 1;
}

/** Between these metres the walls are close together. Whoever runs from a lost company ends up here, with everybody else who did. */
export const NARROWS: [number, number] = [134, 164];
/** Seconds of one try to get up the wall, and between two men who manage it. */
const TRY = 3.4, OUT = 5;
/**
 * A man in his own hands. He runs with the river's fall, slips, treads on those who have, and where the walls close in he
 * tries to get up one of them, over the backs of the others. In the rout nobody tries anything any more.
 */
function flee(c: C, g: Game, i: number, near: { x: number; z: number; s: number; off: number; v: number }[], rout: boolean, list: Thing[]) {
  const a = g.s.army, v = a.view, m = c.counters, t = c.tick / 30 + i * 0.77, turnOf = Math.floor(t / 2.6);
  let s = a.fleeX[i], off = a.fleeZ[i];
  const p = down(s), wall = p.half - (rout ? 0.6 : 0.35 + 0.8 * chance(i, 13)), aim = NARROWS[0] + (NARROWS[1] - NARROWS[0]) * SLOT(i), there = !rout && s > aim - 1;
  // Further off than this nobody sees more of him than that he runs, and a man who goes straight on costs nothing on the wire.
  const seen = !rout || g.s.players.some((q) => Math.hypot(q.position[0] - v.x[i], q.position[2] - v.z[i]) < 30);
  // The water is right behind him, and he is alone with it. What each of them does then one sees from in front, with the wave over him.
  const last = rout && SLOW(i) ? s - (m['wave/s'] ?? -99) : 99, ends = i % 4;
  if (last < KNOWS && near.some((q) => q.s > s + 0.8) && ends < 3) {
    // One turns round and puts his shield up, one is on his knees in the mud, and one tries to get up the wall. He gets no higher than his hands reach: a metre up he hung before it in the air.
    const up = ends === 2, to = up ? Math.sign(off || 1) * (p.half - 0.3) : off, d = to - off, at = Math.abs(d) > 0.3;
    off += Math.max(-0.14, Math.min(0.14, d));
    s += up && at ? 0.06 : 0;
    a.fleeX[i] = s; a.fleeZ[i] = off;
    if (up && !at) { place(g, i, list, s, off, 0.55 * Math.min(1, Math.max(0, (KNOWS - last) / KNOWS)), climbs, 1.6, off > 0 ? 1 : -1); return; }
    place(g, i, list, s, off, 0, up ? flees : ends ? prays : brace, up ? 1.4 : 0.4);
    if (!up) turn(v.yaw, i, Math.atan2(p.dx, p.dz), 0.45);
    return;
  }
  // Down in the mud, for a second and a half.
  const lies = t % 2.6;
  if (!there && seen && chance(i, turnOf) < (rout ? (SLOW(i) ? 0.1 : 0) : 0.14) && lies < 1.5) { show(v, i, lies < 0.9 ? fallen : rises, lies < 0.9 ? lies / 0.9 : (lies - 0.9) / 0.6); return; }
  if (there) {
    // The nearest wall, and somebody else's shoulders. With the uneven wall from above, two of one row stood in one place for the rest of the evening.
    const to = (i % 2 ? 1 : -1) * (p.half - 0.4 - 0.12 * chance(i, 13) - 0.55 * (i % 3)), k = (t % TRY) / TRY, up = i % 3 ? 0 : 1;
    off += Math.max(-0.05, Math.min(0.05, to - off));
    a.fleeZ[i] = off;
    if (Math.abs(to - off) > 0.3) { place(g, i, list, s, off, 0, walk, 1.2); return; }
    const high = up ? 1.15 * (k < 0.7 ? k / 0.7 : Math.max(0, 1 - (k - 0.7) / 0.14)) : 0;
    place(g, i, list, s, off, high, up ? (k < 0.7 ? climbs : k < 0.84 ? stagger : fallen) : k < 0.5 ? brace : stagger, 0.9, off > 0 ? 1 : -1);
    if (up && k > 0.66 && k < 0.7 && c.tick - (m['bed/out'] ?? -999) > OUT * 30) {
      // Over the top. From here on he is anybody's.
      const x = p.x - p.dz * Math.sign(off) * (p.half + 1.6), z = p.z + p.dx * Math.sign(off) * (p.half + 1.6), y = g.world.groundHeight(x, z, -39);
      if (y > -42.3 && !g.world.blocked(x, y, z, 0.3, 1.6) && g.land.near([x, y, z], 1.2) >= 0) { m['bed/out'] = c.tick; [v.x[i], v.y[i], v.z[i]] = [x, y, z]; release(g, i, 'flee'); }
    }
    return;
  }
  const usual = rout ? (SLOW(i) ? 2.9 + 0.8 * PACE(i) : 5.6 + 0.9 * PACE(i)) : 2.9 + 1.5 * PACE(i);
  let pace = usual;
  // Backs in front of him: the more of them, the slower. Counted over three metres, so that he does not stutter, and past the nearest one.
  let full = 0;
  if (!seen) pace /= 1.4;
  else for (let n = 1; n < 4; n++) { const at = cell(s + n, off); full += room[at] + room[at - 1] + room[at + 1]; }
  pace /= 1 + 0.28 * Math.round(full / 4);
  // Nobody but the slow ones lets him past: whoever is before him or beside him runs a little faster than he does.
  if (rout && !SLOW(i)) {
    let ahead = Infinity, v = 0;
    for (const q of near) if (s - q.s < ahead) { ahead = s - q.s; v = q.v; }
    const keeps = KEEPS(i);
    if (ahead > -2.5 && ahead < Math.min(14, keeps)) pace = Math.max(pace, Math.min(6.9, v + 0.8));
    // Those who stay with him: he runs in a crowd, and it is before him and not a street further on.
    else if (ahead > keeps) pace = Math.min(pace, ahead > keeps + 8 ? 2.8 : Math.max(2.8, v - 0.8));
  }
  if (full > 2 && !rout) off += (chance(i, turnOf + 40) < 0.5 ? -1 : 1) * 0.02;
  // In the rout each has his part of the width and keeps it, into the water as well.
  off += rout ? Math.max(-0.03, Math.min(0.03, ((LANE(i) * 2 - 1) * wall - off) * 0.02)) : ((LANE(i + turnOf * 7) * 2 - 1) * wall * 0.8 - off) * 0.012;
  let hit = 0;
  for (const q of near) {
    const ds = s - q.s, d = Math.hypot(ds, off - q.off);
    if (d < 0.85) { off += (off < q.off ? -1 : 1) * 0.07; pace *= 0.6; hit = 1; }
    // In the rout nobody runs right in front of him, where the lens is, unless there is no room beside.
    else if (rout && ds > 0 && ds < 5.4 && Math.abs(off - q.off) < 0.95) { const way = off < q.off ? -1 : 1; if (Math.abs(off + way * 0.5) < wall && room[cell(s, off + way * 0.8)] < 2) off += way * 0.05; else pace *= 1.15; }
  }
  // Round what stands in the bed, and round whoever lies there.
  const way = past(list, s, off, p.half, chance(i, 31)), [px, pz] = apart(g, i);
  off += way.side - px * p.dz + pz * p.dx;
  s += (way.waits ? 0 : pace / 30) + Math.max(-0.04, px * p.dx + pz * p.dz);
  off = Math.max(-wall, Math.min(wall, off));
  a.fleeX[i] = s;
  a.fleeZ[i] = off;
  // His legs keep their rhythm in a jam. A new one for every step of three hundred men has to go to every screen.
  if (!place(g, i, list, s, off, 0, hit ? stagger : (rout ? usual : pace) > 3.4 ? (i % 3 ? flees : runs) : walk, (rout ? usual : pace) * 0.32)) {
    // Something is there. He stays beside it and tries further in.
    const now = along(v.x[i], v.z[i]).s;
    a.fleeX[i] = Math.max(0.5, Math.min(s, now + 0.3));
    a.fleeZ[i] = side(v.x[i], v.z[i], now) * 0.97;
  }
}
/** Towards his place in the bed, seven metres a second at most. False: something stands in his way. */
function place(g: Game, i: number, list: Thing[], s: number, off: number, high: number, anim: number, pace: number, wall = 0) {
  const v = g.s.army.view, p = down(s), x = p.x - p.dz * off, z = p.z + p.dx * off, d = Math.hypot(x - v.x[i], z - v.z[i]), k = Math.min(1, 0.24 / Math.max(0.001, d));
  const went = advance(g, i, list, v.x[i] + (x - v.x[i]) * k, v.z[i] + (z - v.z[i]) * k);
  settle(g, i, high);
  turn(v.yaw, i, wall ? Math.atan2(p.dz * wall, -p.dx * wall) : Math.atan2(-p.dx, -p.dz), 0.2);
  show(v, i, anim, null, pace / 30);
  return went;
}
/** The water has them, and this file has not. */
const over = (c: C) => since(c, 'wave/over') >= 0;

/** Being in it. Up to 1.3 m/s with them and out of the thickest part, never through a wall. */
function push(c: C, going: number, dusual: number) {
  if (!dusual || c.big !== '') return;
  const g = host(c), v = g.s.army.view, { hp } = g.s.army;
  for (const p of g.s.players) {
    if (p.health <= 0 || p.position[1] > -42.2 || p.vehicle !== null || p.stunt) continue;
    let n = 0;
    for (let i = 0; i < MEN; i++) if (hp[i] > 0 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 1.35) n++;
    if (n < 4) continue;
    mark(c, 'crush');
    const { s } = along(p.position[0], p.position[2]), d = down(s), way = going || 0.35, k = Math.min(1, n / 7) / 30;
    const x = p.position[0] + d.dx * way * k, z = p.position[2] + d.dz * way * k, y = g.world.groundHeight(x, z, p.position[1] + 0.35);
    if (Math.abs(y - p.position[1]) < 0.3 && !g.world.blocked(x, y, z, 0.34, 1.6)) { p.position[0] = x; p.position[2] = z; }
  }
}
/** At the dam everybody has his hands full. One comes, and then there is time to do something before the next one does. */
const rested = (c: C) => {
  if (c.id === 'rain' || c.id === 'bed') return true;
  const k = 'bed/last', t = since(c, k);
  if (t >= 0 && t < 9 / host(c).s.players.length) return false;
  c.counters[k] = c.tick;
  return true;
};
/** Shot at from above, they look up, and a few at a time come out at the stairs. The others put their shields up and stay. */
function answer(c: C, awake: number) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view;
  // Only whoever is hit in his file counts. When those who had come out for it counted as well, each of them brought two more, and it never ended.
  let files = m['bed/let'] ?? 0, near = 0;
  for (let i = 0; i < MEN; i++) if (a.hp[i] > 0 && v.pose[i] === OURS) files++;
  const before = m['bed/files'] ?? files;
  m['bed/files'] = files;
  // At the drum there is enough to do. Nobody comes out of the files there who has not been hit.
  // And it is not without end: whoever has seen a dozen go up there and not come back stays with his file.
  if (c.big !== '' || c.id === 'drum' || (m['bed/sent'] ?? 0) >= 6 + 6 * g.s.players.length) return;
  if (before > files) m['bed/angry'] = Math.min(6, (m['bed/angry'] ?? 0) + (before - files));
  // While one of a crew lies there the others have enough to do, and a moment longer: five fell in thirty-four seconds because two more came every two and a half.
  if (g.s.players.length > 1 && g.s.players.some((p) => p.health <= 0)) m['bed/fell'] = c.tick;
  if (since(c, 'bed/fell') >= 0 && since(c, 'bed/fell') < 10) return;
  const wanted = since(c, 'dam/loose') >= 0 ? 1 : since(c, 'bed/here') >= 0 ? 3 : (m['bed/angry'] ?? 0) > 0 ? 3 : 0;
  if (c.tick % 75 || !wanted || awake >= wanted + 2 * (g.s.players.length - 1)) return;
  const p = g.s.players.find((q) => q.health > 0);
  if (!p) return;
  // There are enough up there already.
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 40) near++;
  if (near >= 3 + 2 * g.s.players.length) return;
  const men: number[] = [];
  // Not one who carries the cloth, and nobody who has just run away from it.
  for (let i = 0; i < MEN; i++) if (a.hp[i] > 0 && v.pose[i] === OURS && !a.fleeX[i] && i !== bearerOf(companyOf(i))) men.push(i);
  men.sort((i, j) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) - Math.hypot(v.x[j] - p.position[0], v.z[j] - p.position[2]));
  if (!rested(c)) return;
  const more = men.slice(0, c.id === 'bed' ? 2 : 1);
  for (const i of more) release(g, i, 'join');
  m['bed/sent'] = (m['bed/sent'] ?? 0) + more.length;
  if (m['bed/angry']) m['bed/angry']--;
}
