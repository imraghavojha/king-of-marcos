import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Flood } from '../../../src/shared/height.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { wound } from '../../../src/sim/combat.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { settle } from '../06-home-court/solid.ts';
import { pose } from '../../../src/sim/roles.ts';
import { gesture } from '../../../src/sim/gesture.ts';
import { fit, stretch } from '../../../src/shared/stride.ts';
import { LANE, left, MEN, PACE } from './bed.ts';
import { along, bays, CROSSING, crownY, DAM, damZ, down, FULL, wedges } from './places.ts';
import { advance, things } from './lanes.ts';
import { RIDE } from './course.ts';
import { lines } from './lines.ts';
import { driven } from './bands.ts';

/**
 * Three hold it that one can see, pins.ts, and a pin in the mud that one cannot. The first one out is a leak. The second one
 * wakes everybody. After the third the river leans on the pin, and it stands: nothing big begins while nobody is there to see
 * it. drum.ts and moment.ts take it from there.
 * Order and times from docs/references/war-films.md, 5.
 */
type C = MissionContext;
/** A crest as high as the one the stage draws, flood.ts there: what floats and falls in it lies in the water and not above it. */
export const closed: Flood = { startZ: 42, endZ: 265, frontZ: 32, drawdown: 3, crest: 1.7 };
const cue = (signal: string): Action => ({ signal });
const stagger = ANIMS.indexOf('stagger'), knocked = ANIMS.indexOf('knockdown'), walks = ANIMS.indexOf('walk'), HORSE = UNITS.indexOf('cavalry');

export const out = (c: C, k: number) => c.used('wedge' + k) && !c.prop('wedge' + k)?.active;
export const loose = (c: C) => wedges.every((_, k) => out(c, k)) || since(c, 'dam/loose') >= 0;
export const gone = (c: C) => since(c, 'dam/goes') >= 0;
export const broken = (c: C) => since(c, 'dam/breaks') >= 0;
/** The front has left the park. */
export const over = (c: C) => since(c, 'wave/over') >= 0;
export const count = (c: C) => wedges.filter((_, k) => out(c, k)).length;

export function pull(c: C, id: string) {
  const g = host(c);
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === id));
}
/** An explosion at the dam does the work of a hammer. A bullet does not. */
function blasts(c: C) {
  const w = host(c).world, base = w.panelBase(DAM), bangs = host(c).events.filter((e) => e.type === 'explosion');
  if (base === undefined || broken(c)) return;
  bays.forEach((at, k) => {
    const key = 'bay/' + k, was = c.counters[key] ?? FULL, now = w.hp[base + k];
    if (now < was && bangs.some((e) => e.type === 'explosion' && Math.hypot(e.position[0] - at[0], e.position[2] - at[2]) < e.radius) && since(c, 'blasted') < 0) {
      const near = wedges.map((p, n) => [Math.abs(p[0] - at[0]), n]).filter(([, n]) => !out(c, n)).sort((a, b) => a[0] - b[0])[0];
      c.counters.blasted = c.tick;
      if (near) pull(c, 'wedge' + near[1]);
      else if (c.prop('pin')?.active) pull(c, 'pin');
    }
    // It cracks and it stands. Only the pin decides when it goes.
    if (now < was) w.hp[base + k] = FULL;
    c.counters[key] = FULL;
  });
  // One stick, one hole.
  if (since(c, 'blasted') > 4) delete c.counters.blasted;
}
/** It is in again. What was a hole is work once more, but less of it: the wood round it is splinters. */
function again(c: C, k: number) {
  delete c.counters.mend;
  c.counters['mended/' + k] = (c.counters['mended/' + k] ?? 0) + 1;
  c.counters['work/wedge' + k] = 6 * 30;
  c.act({ setProp: 'wedge' + k, active: true });
  c.act(cue('dam/mended' + k));
  c.act(lines.back);
}
/** What a hammer can put back. The oak in the east lies somewhere on the lawn. */
export const holes = (c: C) => [0, 2].filter((k) => out(c, k));
/** A repair crew has hammered long enough. Or nobody is there, and one of the crew is alive: they take their time and drive it back in. */
function mend(c: C) {
  // Twice at most. After that the wood round the hole is splinters, and nobody plays this for an hour.
  const hole = holes(c)[0] ?? -1, k = driven(c);
  // One that was only half out goes back in more quickly, and is as firm as it was.
  if (k >= 0 && !out(c, k) && c.work('wedge' + k) > 0) { c.counters['work/wedge' + k] = 0; c.act(cue('dam/mended' + k)); c.act(lines.back); return; }
  if (k >= 0 && out(c, k) && (c.counters['dam/again'] ?? 0) < 2) { c.counters['dam/again'] = (c.counters['dam/again'] ?? 0) + 1; again(c, k); return; }
  if (hole < 0 || c.near('crown', 26) || c.near('foot', 26)) { delete c.counters.mend; return; }
  c.counters.mend ??= c.tick;
  if (since(c, 'mend') >= 40 && c.alive('crew')) again(c, hole);
}

/** How far the river stands below its usual height in front of the dam. Each hole lets some of it by, and the mud shines. */
const LEVELS = [3, 2.05, 1.95, 1.85, 1.75], LAST = 4;
/** The rain fills the pool, a hand a minute, and not above what it has when the pin goes. There is one level for all of the bed: with 15 cm more the player wades, and the front has him. In steps, because every change goes to every screen. */
const rain = (c: C) => Math.max(LEVELS[LAST], 2.05 - 0.02 * Math.floor(c.tick / 360));
export function dam(c: C) {
  const g = host(c);
  settle(g.world, g.mission.structures, g.s.props);
  oneByOne(c);
  if (over(c)) return;
  rail(c);
  tired(c);
  blasts(c);
  const n = count(c);
  wedges.forEach((_, k) => { if (out(c, k) && mark(c, 'jet/' + k + '/' + (c.counters['mended/' + k] ?? 0))) {
    c.act(cue('dam/jet' + k));
    // Whoever has pulled one does not pull it twice.
    c.act({ checkpoint: true });
  } });
  if (n >= 1) mark(c, 'dam/leaks');
  if (n >= 2 && mark(c, 'dam/alarm')) {
    for (const a of [cue('drum/stops'), cue('horn'), { group: 'crew', pose: 'join' }] as Action[]) c.act(a);
    // They have seen it. The whole body turns round and comes for its dam.
    mark(c, 'bed/turned');
  }
  // Whoever fell in behind the dam is wearing twenty kilos of iron.
  if (c.tick % 30 === 0) {
    const a = g.s.army, v = a.view;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.z[i] < 43.4 && v.z[i] > 0 && v.x[i] > 452 && v.x[i] < 476 && v.y[i] < -42.35) wound(g, i, 45, [0, -1, 0], 'fall');
  }
  // A horse that goes over the edge on the river side leaps clear of the wall. Straight down it sank through the planks up to its belly.
  {
    const a = g.s.army, v = a.view;
    for (let i = 0; i < v.count; i++) if (v.unit[i] === HORSE && a.hp[i] > 0 && v.x[i] > 454.6 && v.x[i] < 473.8 && v.z[i] < damZ - 0.6 && v.z[i] > damZ - 1.7 && v.y[i] < crownY + 0.05 && g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4) < crownY - 0.8) v.z[i] -= 0.14;
  }
  if (n >= wedges.length && mark(c, 'dam/loose')) c.act(cue('dam/groan'));
  if (!loose(c)) mend(c);
  if (!broken(c)) {
    const want = Math.min(rain(c), LEVELS[gone(c) ? LAST : loose(c) ? 3 : n]), was = c.counters['bed/level'] ?? LEVELS[0];
    if (was !== want) { const now = (c.counters['bed/level'] = Math.abs(was - want) < 0.004 ? want : was + Math.sign(want - was) * 0.004); c.act({ flood: { ...closed, drawdown: now } }); }
    return;
  }
  // It is solid while the prop of the same name is active, here and on every screen. The stage draws how it goes.
  const age = since(c, 'dam/breaks');
  if (age > 0.3 && c.prop('dam')?.active) c.act({ setProp: 'dam', active: false });
  release(c);
}

/** Metres of bed that the front stays behind the last one who runs, and the speed it always has at least. */
const BEHIND = 13, LEAST = 5.4, FULL_SPEED = 11.5;
/**
 * It closes up to this in its first seconds: at thirteen metres it is a noise, at nine it is a wall. And once it has everybody it rolls
 * over them within a second and stays so far ahead of the first of them that he sees it from outside, with all it carries, until the bridge.
 */
const CLOSE = 8, AHEAD = 14, RUSH = 19;
/** Seconds in which the hole becomes a front. Whoever has just let go of the pin has these to understand it and get going. */
const POURS = 4;
/** Metres down the bed at which the race is over, whoever leads it. */
export const FAIR = 74;
/** Height of the wave so many metres behind its front, as src/client/stage/flood.ts draws it. */
const skin = (b: number) => -43.8 + (b < 1.6 ? 3 * Math.max(0, b) / 1.6 : 3 - 1.56 * Math.min(1, (b - 1.6) / 9));
/** Where the front is, in metres down the bed. */
export const front = (c: C) => c.counters['wave/s'] ?? -8;
/**
 * It is as fast as the last one who runs from it, for as long as that is a good race, and then it is faster. Once it has
 * somebody it does not wait for anybody else. It strikes every man in the bed once, and takes some of them with it for a while.
 */
function release(c: C) {
  const g = host(c), a = g.s.army, v = a.view, { ground } = g.world, m = c.counters, was = front(c), z0 = m['wave/z'] ?? 40;
  const free = g.s.players.filter((p) => p.health > 0 && p.stunt?.kind !== 'swept').map((p) => along(p.position[0], p.position[2]).s), taken = g.s.players.some((p) => p.stunt?.kind === 'swept') || m['wave/took'] !== undefined;
  const last = free.length ? Math.min(...free) : Infinity;
  const age = since(c, 'dam/breaks'), least = LEAST * Math.min(1, 0.15 + age / POURS);
  const swept = g.s.players.filter((p) => p.health > 0 && p.stunt?.kind === 'swept').map((p) => along(p.position[0], p.position[2]).s), behind = BEHIND - (BEHIND - CLOSE) * Math.max(0, Math.min(1, (age - 1.5) / 3.5));
  // Whoever still runs from it is not overtaken by what it does with the others.
  const speed = swept.length && !free.length ? Math.max(RIDE, Math.min(RUSH, RIDE + (Math.max(...swept) + AHEAD - was) * 1.6)) : taken || was > FAIR || age > stretch(16) ? FULL_SPEED : Math.max(fit(least), Math.min(FULL_SPEED, fit(7) + (last - behind - was) * 0.8));
  const s = (m['wave/s'] = was + speed / 30);
  // The ground asks for its depth, not for its way. Where the bed runs across it the water is there a little early.
  // While it still comes through the gap it is behind the wood, and whoever stands before it stands in the mud: with the river round him at once he trod water there for two seconds.
  const z = (m['wave/z'] = s < 205 ? Math.max(z0, down(s).z - 1 + Math.min(0, s)) : z0 + 0.5);
  const settled = z >= closed.endZ + 4;
  // Where one sees it, flood.ts and 07.ts of the stage: it stands where the ground has its front, and its foot a step before that. Whoever is struck by s is thrown about in the air before it.
  const met = m['wave/face'] ?? -9;
  let face = Math.min(s, 204);
  for (let n = 0; n < 60 && face > 0 && down(face).z > z - 1; n++) face -= 0.2;
  face = m['wave/face'] = Math.max(met, Math.min(s, face + 1.2));
  c.act({ flood: settled ? { ...closed, frontZ: z, drawdown: 0, crest: 0 } : { ...closed, frontZ: z, drawdown: m['bed/level'] ?? LEVELS[LAST] } });
  if (!ground) return;
  if (settled) {
    if (mark(c, 'wave/over')) c.act(cue('wave/after'));
    // Whoever is still in it does not get out by himself. Except the one in the life jacket, life.ts.
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && i !== m['life/float'] && !v.engine[i] && v.y[i] < -42.3 && Math.abs(v.z[i] - 150) < 116 && ground.waterLevel(v.x[i], v.z[i]) - v.y[i] > 0.5) wound(g, i, 9999, [0, 1, 1], 'fall');
    return;
  }
  if (s > 14 && mark(c, 'wave/front')) c.act(cue('wave/front'));
  if (s > 30 && mark(c, 'wave/hits')) c.act(cue('wave/hits'));
  const list = things(g);
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || i === m['life/float'] || v.engine[i] || v.x[i] < 335 || v.x[i] > 490 || v.y[i] > -41.75 || v.z[i] < 40) continue;
    // One who has left his file knows where he is.
    const { s: at, off } = left(g, i) ? { s: a.fleeX[i], off: Math.abs(a.fleeZ[i]) } : along(v.x[i], v.z[i]);
    if (at > face || at < face - 60) continue;
    const way = down(at);
    if (off > way.half + 1.5) continue;
    // Of those nobody sees from near, fewer come up again. The rest would only be bytes on the wire.
    const seen = g.s.players.some((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 38);
    // Close to a player nobody dies on his feet, and nobody comes up through him or before the lens: the river has them on its bed until he is past.
    const under = g.s.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 5.5);
    if (!under && at > met - 0.6 && i % 5 < (seen ? 3 : 4)) { wound(g, i, 9999, [way.dx * 6, 1.5, way.dz * 6], 'fall'); continue; }
    // The others go with it: arms, a shield, gone, there again.
    if (v.pose[i] !== 8) pose(g, i, 'patrol');
    a.passive[i] = 1;
    // Each has his own pace and his own part of the width, as in bed.ts.
    const on = at + (RIDE - 1.3 + 2.6 * PACE(i)) / 30, to = down(on), now = -(v.x[i] - way.x) * way.dz + (v.z[i] - way.z) * way.dx;
    if (on > CROSSING + 60) { wound(g, i, 9999, [way.dx, 0, way.dz], 'fall'); continue; }
    // Under the banks the river is half a metre deep, and whoever is there stands in it. The current draws them into the middle.
    const lane = (2 * LANE(i) - 1) * (way.half - 0.4) * 0.55, side = -Math.max(-0.045, Math.min(0.045, (lane - now) * 0.03));
    // Round the bends as well: across the bed as it runs where he is now.
    const x = to.x - to.dz * (now - side), z = to.z + to.dx * (now - side), d = Math.hypot(x - v.x[i], z - v.z[i]), k = Math.min(1, 0.6 / Math.max(0.001, d));
    // Against the bus, the wagon or a wall it presses him along it, not through it.
    if (advance(g, i, list, v.x[i] + (x - v.x[i]) * k, v.z[i] + (z - v.z[i]) * k, 'swim')) { if (i < MEN) { a.fleeX[i] = on; a.fleeZ[i] = now - side; } }
    else if (i < MEN) { const s = Math.max(0.5, along(v.x[i], v.z[i]).s), p = down(s); a.fleeX[i] = s; a.fleeZ[i] = -(v.x[i] - p.x) * p.dz + (v.z[i] - p.z) * p.dx; }
    const level = ground.waterLevel(v.x[i], v.z[i]);
    // Washed up against the wall, where there is no water to carry him.
    if (!Number.isFinite(level)) { wound(g, i, 9999, [way.dx * 3, 1, way.dz * 3], 'fall'); continue; }
    // Head and shoulders are out of it, on the skin of the wave as the stage draws it: up its face, and down its long back into the river.
    const y0 = v.y[i], up = Math.max(-43.8, skin(face - at) - 1.75) + 0.12 * Math.sin(c.tick * 0.14 + i);
    v.y[i] = up;
    // Slow turns and long tumbles. Each change of mind of three hundred men has to go to every screen.
    // Far from everybody he only drifts.
    const t = (c.tick + i * 5) % 75;
    if (seen && t % 15 === 0) v.yaw[i] += 0.9 * Math.sin(i);
    // Whoever is near enough to be seen fights for air with his arms. Standing up in it to the belt they looked like men on a lawn.
    // In the shallows he lies in it, not on it, and is dragged along: his arms and legs give a little, or he is a plank.
    const floor = g.world.groundHeight(v.x[i], v.z[i], Math.min(-41.5, y0 + 0.42)), top = face - at < 3 ? skin(face - at) : Math.max(-42.36, skin(face - at));
    if (under) { v.y[i] = floor; v.anim[i] = knocked; v.phase[i] = 1; }
    else if (top - floor < 1.25) { v.y[i] = Math.max(floor, top - 0.42) + 0.05 * Math.sin(c.tick * 0.11 + i); v.anim[i] = knocked; v.phase[i] = seen ? 0.93 + 0.06 * Math.sin(c.tick * 0.09 + i * 1.7) : 1; }
    else if (seen) { if (c.tick % 5 === i % 5) gesture(g, i, i % 3 ? 'swim' : 'float', { yaw: v.yaw[i] }); v.anim[i] = walks; v.phase[i] = ((c.tick + i * 5) % 40) / 40; }
    else { v.anim[i] = t < 45 ? stagger : knocked; v.phase[i] = t < 45 ? ((c.tick + i * 5) % 30) / 30 : (t - 45) / 30; }
    // Down and up again takes him a moment.
    v.y[i] = y0 + Math.max(-0.16, Math.min(0.09, v.y[i] - y0));
    // There is no room for two in one place, and whoever is under the other does not come up again.
    if (seen && !under && (c.tick + i) % 12 === 0) for (let j = 0; j < i; j++) if (a.hp[j] > 0 && !v.engine[j] && Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i]) < 0.6 && v.y[j] < -41.75) { wound(g, i, 9999, [way.dx * 4, 0, way.dz * 4], 'fall'); break; }
    if ((c.tick + i * 7) % 311 === 0) wound(g, i, 9999, [way.dx * 5, 2, way.dz * 5], 'fall');
  }
}
/** Whoever runs from it on the banks ends up at the same few corners. Nobody stands inside somebody else there. */
export function unstack(c: C) {
  const g = host(c), a = g.s.army, v = a.view, men: number[] = [];
  for (let i = MEN; i < v.count; i++) if (a.hp[i] > 0 && v.pose[i] && !v.engine[i] && v.x[i] > 335 && v.x[i] < 520 && v.z[i] < 260) men.push(i);
  for (const i of men) for (const j of men) {
    if (j <= i || Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) > 0.4 || Math.abs(v.y[i] - v.y[j]) > 0.8) continue;
    for (let k = 0; k < 8; k++) {
      const turn = i * 2.4 + k * 0.785, x = v.x[j] + 0.55 * Math.sin(turn), z = v.z[j] + 0.55 * Math.cos(turn), y = g.world.groundHeight(x, z, v.y[j] + 0.5);
      if (Math.abs(y - v.y[j]) > 0.5 || g.world.blocked(x, y, z, 0.3, 1.6)) continue;
      [v.x[j], v.y[j], v.z[j]] = [x, y, z];
      // He would only run back to the same corner. So he stays and looks at the river.
      pose(g, j, 'spectate');
      break;
    }
  }
}
/** Between the road and the crown there is a wall. Whoever has pushed against it for five seconds stands at it and looks down. */
function rail(c: C) {
  if (c.tick % 75) return;
  const g = host(c), a = g.s.army, v = a.view, m = c.counters;
  for (let i = MEN; i < v.count; i++) {
    const key = 'rail/' + i;
    if (a.hp[i] <= 0 || v.pose[i] || v.engine[i] || a.boss[i] || v.z[i] < 34 || v.z[i] > 40 || Math.abs(v.x[i] - 464) > 14) { delete m[key]; continue; }
    const at = Math.round(v.x[i] * 4) * 1000 + Math.round(v.z[i] * 4), near = Math.min(...g.s.players.map((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2])));
    if (Math.abs((m[key] ?? 0) % 1e7 - at) > 1.5) m[key] = at;
    else if (m[key] < 1e7) m[key] += 1e7;
    else { delete m[key]; if (near > 4) pose(g, i, 'spectate'); }
  }
}
/** Two who have lost him go back one by one, in the same second and on the same way. The second one ties his shoe first. The engine
 * sees to that only when somebody is near, and here one sees them from the bridge, and from the boat. */
function oneByOne(c: C) {
  if (c.tick % 15) return;
  const g = host(c), a = g.s.army, v = a.view;
  const round = g.s.acts.squads.filter((q) => !q.awake && q.going === 'walk' && q.pause <= g.s.time && a.hp[q.first] > 0 && v.pose[q.first] === 8);
  for (const q of round) if (round.some((o) => o.first < q.first && o.pause <= g.s.time && Math.hypot(v.x[o.first] - v.x[q.first], v.z[o.first] - v.z[q.first]) < 0.6)) {
    q.pause = g.s.time + 60;
    for (let i = q.first; i < q.first + q.count; i++) if (a.hp[i] > 0 && v.pose[i] === 8) v.anim[i] = ANIMS.indexOf('idle');
  }
}
/** Whoever runs away runs until something stops him, and then the next one stands in the same place. The second one sits down beside him. */
function tired(c: C) {
  const g = host(c), a = g.s.army, v = a.view, runs: number[] = [];
  if (c.tick % 45) return;
  for (let i = 300; i < v.count; i++) if (a.hp[i] > 0 && v.pose[i] === 7 && !v.engine[i]) runs.push(i);
  for (const i of runs) {
    if (!runs.some((j) => j < i && v.pose[j] === 7 && Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.25)) continue;
    for (let k = 0; k < 8; k++) {
      const x = v.x[i] + 0.6 * Math.cos(k * 0.785 + i), z = v.z[i] + 0.6 * Math.sin(k * 0.785 + i), y = g.world.groundHeight(x, z, v.y[i] + 0.4);
      if (Math.abs(y - v.y[i]) > 0.4 || g.world.blocked(x, y, z, 0.3, 1.6)) continue;
      [v.x[i], v.y[i], v.z[i]] = [x, y, z];
      pose(g, i, 'sit');
      break;
    }
  }
}
/** Nobody gives an order any more. Those further off sit down where they are, the others go. Asked again and again, because habit is strong. */
/** `but`: groups that have not had enough. `loud`: they still shoot. */
export function calm(c: C, but: number[] = [], loud = false) {
  const g = host(c), a = g.s.army, v = a.view;
  if (!loud) g.s.missiles.length = 0;
  if (c.tick % 8) return;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || v.engine[i] || a.boss[i] || but.includes(a.group[i]) || (!over(c) && v.y[i] < -42.5) || (v.pose[i] && since(c, 'calm/' + 0) >= 0)) continue;
    const far = Math.min(...c.players.map((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2])));
    // Nobody sits down on somebody else.
    let taken = false;
    for (let j = 0; j < i && !taken; j++) taken = a.hp[j] > 0 && Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.5;
    pose(g, i, far > 13 && i % 3 && !taken ? 'sit' : 'flee');
  }
  mark(c, 'calm/0');
}
