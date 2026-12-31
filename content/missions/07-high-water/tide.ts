import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { toLocal, toWorld, type Pose } from '../../../src/shared/course.ts';
import { hurt } from '../../../src/sim/combat.ts';
import { watched } from '../../../src/sim/entrance.ts';
import { gesture } from '../../../src/sim/gesture.ts';
import { knock } from '../../../src/sim/pressure.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { behind, branch, car, CAR, GRIP, HALF, HANDS, HOLDS_ON, LOW, PLANKS, SCREENS, SEATS, STEPS_OUT, tilt, TREE, WINDS } from './hands.ts';
import { crew, door, SWIMMERS } from './lakeside.ts';
import { EDGE } from './shallows.ts';
import { LAKE } from './basin.ts';
import { keep, put, slot } from './lake.ts';

/**
 * The ride on the door. The others cannot swim either, and they wear twenty kilos of iron. Whoever gets there holds on, and it leans
 * to his side, with everybody on it. One can pull him up, and then he sits there and is afraid. One can kick him off, or push the
 * plank over to him. Or do nothing: after ten seconds his arms give out.
 *
 * On the roof of the river centre somebody still believes in the war. He stops when two of his own sit on the door, when he has shot all he
 * has, or when somebody shoots back.
 *
 * Nobody dies of it who looks where he stands. Without anybody on it nothing of all this happens.
 */
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const N = HANDS.length;
/** Each of them: coming, holding on, sitting on it, on his own again. */
const COMES = 1, HOLDS = 2, SITS = 3, SWIMS = 4;
const first = crew.length - EDGE - SWIMMERS.length - N;
export const hand = (c: C, k: number) => slot(c, first + k);
export const isAt = (c: C, k: number) => c.counters['raft/is/' + k] ?? 0;
const count = (c: C, is: number) => HANDS.reduce((n, _, k) => n + (isAt(c, k) === is ? 1 : 0), 0);
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** How far it leans now, with whoever hangs from it. */
export const leans = (c: C) => tilt((k) => since(c, 'raft/holds/' + k), (k) => since(c, 'raft/off/' + k));
function go(c: C, k: number, is: number) {
  const m = c.counters;
  m['raft/is/' + k] = is;
  if (is === HOLDS) { m['raft/holds/' + k] = c.tick; c.act(cue('raft/holds/' + k)); }
  else if (is !== COMES && m['raft/holds/' + k] !== undefined && m['raft/off/' + k] === undefined) { m['raft/off/' + k] = c.tick; c.act(cue('raft/off/' + k)); }
}

export function tide(c: C, age: number, on: PlayerState[]) {
  const g = host(c), m = c.counters, { course } = g.world;
  if (!course || since(c, 'lake/men') < -1) return;
  const at = course.pose(course.piece('door')), rides = m['lake/ride'] !== undefined && c.id === 'tide';
  men(c, age, at, rides);
  believer(c, age, rides, on);
  props(c, at, on);
  if (!rides) return;
  // It does not run over whoever falls off: the water in front of it takes them aside.
  for (const p of g.s.players) {
    const [u, h, w] = toLocal(at, p.position), side = HALF[0] + 0.32 - Math.abs(u), end = HALF[1] + 0.32 - Math.abs(w);
    if (p.health <= 0 || side <= 0 || end <= 0 || !((p.swimming && h < -0.5) || (p.stance === 'air' && p.velocity[1] < 0 && h < -0.01))) continue;
    const [x, , z] = toWorld(at, side < end ? [u + Math.sign(u || 1) * Math.min(0.15, side), h, w] : [u, h, w + Math.sign(w || 1) * Math.min(0.15, end)]);
    p.position[0] = x; p.position[2] = z;
  }
  // Whoever falls here does not wait for the water a second time.
  if (mark(c, 'raft/saved')) c.act({ checkpoint: true });
  slide(c, at, on);
  tree(c, age, at, on);
  drives(c, age, on);
}

// ---- Those who hold on
function men(c: C, age: number, at: Pose, rides: boolean) {
  const g = host(c), a = g.s.army, v = a.view, m = c.counters, taken = new Set<number>();
  HANDS.forEach((h, k) => {
    const i = hand(c, k), is = isAt(c, k);
    if (i < 0 || a.hp[i] <= 0) { if (is && is !== SWIMS) go(c, k, SWIMS); return; }
    // A kick or a blow, and he has other things to think of.
    const hit = a.thrown[i] > 0 || a.stun[i] > 0 || a.hp[i] < (m['raft/hp/' + k] ?? a.hp[i]);
    m['raft/hp/' + k] = a.hp[i];
    if (is === HOLDS && hit) { go(c, k, SWIMS); m['raft/away/' + k] = c.tick; c.act(cue('raft/kicked/' + k)); }
    if (a.thrown[i]) { a.thrown[i] = a.stun[i] = 0; a.vx[i] = a.vy[i] = a.vz[i] = 0; }
    keep(c, i);
    // In iron nobody keeps his head up for more than three seconds, water.ts. These have something under them: a plank, a bladder, fear.
    a.air[i] = 0;
    const edge = toWorld(at, [h.side * GRIP, -LOW, h.along]), low = h.side * GRIP * leans(c);
    if (is === HOLDS) {
      gesture(g, i, null);
      put(c, i, [edge[0], edge[1] - low + 0.03 * Math.sin(c.tick * 0.11 + k), edge[2]], Math.atan2(edge[0] - at.p[0], edge[2] - at.p[2]), 'climb');
      if (since(c, 'raft/holds/' + k) > HOLDS_ON || age > 67 || !rides) { go(c, k, SWIMS); c.act(cue('raft/tires/' + k)); }
      return;
    }
    if (is === SITS) {
      const n = m['raft/seat/' + k], [x, z] = SEATS[n], q = toWorld(at, [x, 0.08, z]);
      taken.add(n);
      put(c, i, [q[0], q[1] - x * leans(c), q[2]], Math.atan2(q[0] - at.p[0], q[2] - at.p[2]), 'cower');
      // It lies beside the boat now, and he has seen the steps.
      if (age > 78 + 1.5 * n || c.id !== 'tide') go(c, k, SWIMS);
      return;
    }
    const water = LAKE - 0.4 + (Math.min(0, at.p[1] - (LAKE + 0.06)));
    if (is === COMES || is === SWIMS) {
      // Too late for him, and he lets it go.
      if (is === COMES && (!rides || age > Math.min(66, h.at + 9))) { go(c, k, SWIMS); return; }
      const here = toLocal(at, [v.x[i], at.p[1], v.z[i]]), to = is === COMES ? round(at, h, here, age) : [h.to[0], 0, h.to[1]], dx = to[0] - v.x[i], dz = to[2] - v.z[i], d = Math.hypot(dx, dz) || 1;
      const ground = g.world.groundHeight(v.x[i], v.z[i], LAKE + 0.3), wade = ground > water - 0.75 && Math.abs(here[0]) > GRIP;
      if (is === COMES && Math.abs(here[0] - h.side * GRIP) < 0.25 && Math.abs(here[2] - h.along) < 0.3) { go(c, k, HOLDS); return; }
      if (d < 0.3 && is === SWIMS) { gesture(g, i, null); put(c, i, [v.x[i], ground, v.z[i]], v.yaw[i], 'kneel'); return; }
      // Away from the door he drifts with what he has. Towards it he swims for his life: he has seen where it goes by.
      const adrift = is === SWIMS && since(c, 'raft/off/' + k) >= 0 && since(c, 'raft/off/' + k) < 5, pace = is === COMES ? Math.max(1, Math.min(2.4, d / Math.max(0.5, h.at - age))) : adrift ? 0.4 : wade ? 1.1 : 0.7, step = Math.min(d, pace / 30);
      let x = v.x[i] + (dx / d) * step, z = v.z[i] + (dz / d) * step;
      // Beside it the water goes along with it, and so does he.
      if (is === COMES && Math.hypot(here[0], here[2]) < 5) { const p = door(age), q = door(age + 1 / 30); x += q[0] - p[0]; z += q[2] - p[2]; }
      // Nobody swims through the door: it pushes him along.
      const [u, , w] = toLocal(at, [x, at.p[1], z]), deepU = GRIP - Math.abs(u), deepW = HALF[1] + 0.35 - Math.abs(w);
      if (deepU > 0.02 && deepW > 0) { const out = toWorld(at, deepU < deepW ? [u + Math.sign(u) * Math.min(0.12, deepU), 0, w] : [u, 0, w + Math.sign(w) * Math.min(0.12, deepW)]); x = out[0]; z = out[2]; }
      // Two who swim the same way swim beside each other.
      HANDS.forEach((_, j) => {
        const o = j === k ? -1 : hand(c, j), other = isAt(c, j);
        if (o < 0 || a.hp[o] <= 0 || (other !== COMES && other !== SWIMS)) return;
        const ex = x - v.x[o], ez = z - v.z[o], far = Math.hypot(ex, ez);
        if (far < 0.7 && far > 0.01) { const out = Math.min(0.02, (0.7 - far) * 0.3) / far; x += ex * out; z += ez * out; }
      });
      put(c, i, [x, Math.max(ground < at.p[1] - 0.3 ? ground : -99, water - LOW), z], Math.atan2(-dx, -dz), 'walk');
      gesture(g, i, wade ? null : adrift ? 'float' : 'swim', { yaw: v.yaw[i] });
      v.water[i] = 1;
      return;
    }
    // He stands in it up to his belt and looks for something to hold on to.
    if (rides && c.players.length >= h.least && age > h.at - 14 && age < h.at + 4) { go(c, k, COMES); return; }
    if (age > h.at + 4 || c.id !== 'tide') { go(c, k, SWIMS); return; }
    // Nobody but this moves him, or he would go for a walk.
    const [x, z] = h.from, ground = g.world.groundHeight(x, z, LAKE + 0.3), deep = water - LOW > ground;
    put(c, i, [x, Math.max(ground, water - LOW), z], Math.atan2(x - at.p[0], z - at.p[2]), 'cower');
    gesture(g, i, deep ? 'swim' : null, { yaw: v.yaw[i] });
  });
}
/** Where to next for somebody who wants to get to his side of the door: first to where it will go by, then round the corner of it. */
function round(at: Pose, h: (typeof HANDS)[number], [u, , w]: Vec3, age: number): Vec3 {
  if (age < h.at - 2.5) { const p = door(h.at), q = toWorld({ r: at.r, p }, [h.side * 3.2, 0, h.along]); return q; }
  if (u * h.side > GRIP - 0.2) return toWorld(at, [h.side * GRIP, 0, h.along]);
  if (Math.abs(w) > HALF[1] + 0.35) return toWorld(at, [h.side * (GRIP + 0.4), 0, Math.sign(w) * (HALF[1] + 0.6)]);
  return toWorld(at, [Math.sign(u) * (GRIP + 0.4), 0, Math.sign(w || 1) * (HALF[1] + 0.8)]);
}
/** Two things one can take hold of: the nearest man, and the plank. */
function props(c: C, at: Pose, on: PlayerState[]) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view, holding = HANDS.flatMap((_, k) => (isAt(c, k) === HOLDS ? [k] : [])), room = SEATS.findIndex((_, n) => !HANDS.some((_, k) => isAt(c, k) === SITS && m['raft/seat/' + k] === n));
  const near = (p: Vec3) => holding.sort((j, k) => flat([v.x[hand(c, j)], 0, v.z[hand(c, j)]], p) - flat([v.x[hand(c, k)], 0, v.z[hand(c, k)]], p))[0];
  const pull = g.s.props.find((p) => p.id === 'raft/hand');
  if (pull) {
    // Whom he has by the wrist stays the one, whoever else comes meanwhile.
    const busy = m['work/raft/hand'] ?? 0, k = busy > 0 && isAt(c, m['raft/whom'] ?? -1) === HOLDS ? m['raft/whom'] : on.length && room >= 0 ? near(on.map((p) => p.position).sort((p, q) => Math.min(...holding.map((j) => flat([v.x[hand(c, j)], 0, v.z[hand(c, j)]], p))) - Math.min(...holding.map((j) => flat([v.x[hand(c, j)], 0, v.z[hand(c, j)]], q))))[0]) : undefined;
    const active = k !== undefined;
    if (active) { m['raft/whom'] = k; pull.position = toWorld(at, [HANDS[k].side * 1.7, 0.7, HANDS[k].along]); }
    if (active && g.events.some((e) => e.type === 'mission' && e.phase === 'raft/hand')) {
      m['raft/seat/' + k] = room;
      go(c, k, SITS);
      c.act(cue('raft/up/' + k));
      c.act({ setProp: 'raft/hand', active: false });
    } else if (!!pull.active !== active) c.act({ setProp: 'raft/hand', active });
  }
  PLANKS.forEach((q, n) => {
    const id = 'raft/plank' + n, prop = g.s.props.find((p) => p.id === id);
    if (!prop || m[id] !== undefined) return;
    prop.position = toWorld(at, [q[0], 0.6, q[2]]);
    const active = holding.length > 0 && on.length > 0 && (n === 0 || c.players.length > 2);
    if (c.used(id) && active) {
      const k = near(prop.position as Vec3);
      m[id] = k;
      go(c, k, SWIMS);
      // With his number, so that the picture can put it under his arms.
      c.act(cue(`raft/gives/${n}/${hand(c, k)}`));
      c.act({ setProp: id, active: false });
    } else if (!!prop.active !== active) c.act({ setProp: id, active });
  });
}
/** Whoever stands on it goes where it goes down. He can walk against it, crouch, or have hold of somebody. */
function slide(c: C, at: Pose, on: PlayerState[]) {
  const lean = leans(c), pull = host(c).s.props.find((p) => p.id === 'raft/hand'), pulls = (c.counters['work/raft/hand'] ?? 0) > 0;
  if (Math.abs(lean) < 0.03) return;
  for (const p of on) {
    // Whoever has somebody by the wrist holds on to him as well.
    if (p.stance === 'downed' || (pulls && pull && flat(p.position, pull.position) < 2.1)) continue;
    const [u] = toLocal(at, p.position), low = Math.sign(lean), braced = p.stance === 'crouch';
    // On hands and knees he can still slip a little. Leave a hand's breadth
    // at the edge even when two men hang on the same side for ten seconds.
    const push = Math.min(0.95, Math.abs(lean) * 8) * (braced ? 0.08 : 1);
    if (u * low > (!braced && Math.abs(lean) > 0.1 ? HALF[0] + 0.4 : HALF[0] - 0.3)) continue;
    const [x, , z] = toWorld({ r: at.r, p: [0, 0, 0] }, [(low * push) / 30, 0, 0]);
    p.position[0] += x;
    p.position[2] += z;
  }
}

// ---- What the river carries
function tree(c: C, age: number, at: Pose, on: PlayerState[]) {
  if (age < TREE.at || age > TREE.over) return;
  if (mark(c, 'raft/tree')) c.act(cue('raft/tree'));
  for (const p of on) {
    const [x, , z] = p.position;
    // Down, or over on the other side, or it has him. Once.
    if (branch(x, z) > 0.4 || p.stance === 'crouch' || p.stance === 'dive' || !mark(c, 'raft/hit/' + p.id)) continue;
    const a = door(age), b = door(age + 0.2), way: Vec3 = [a[0] - b[0], 0, a[2] - b[2]];
    hurt(host(c), p, 18, [x - way[0] * 4, at.p[1] + TREE.height, z - way[2] * 4], false, true);
    // It holds him where he is, and the door goes on.
    knock(p, way[0], way[2], 4);
    c.act(cue('raft/struck'));
  }
}
function drives(c: C, age: number, on: PlayerState[]) {
  if (age < CAR.at) return;
  if (mark(c, 'raft/car')) c.act(cue('raft/car'));
  if (since(c, 'raft/car') < CAR.comes || !mark(c, 'raft/bump')) return;
  c.act(cue('raft/bump'));
  // Everybody takes a step back, and who hangs on that side has lost his hold.
  const [x, z] = car(CAR.comes).at;
  for (const p of on) if (p.stance === 'stand') knock(p, p.position[0] - x, p.position[2] - z, 3.2);
  HANDS.forEach((h, k) => { if (isAt(c, k) === HOLDS && h.side > 0) { go(c, k, SWIMS); c.act(cue('raft/tires/' + k)); } });
}

// ---- The one on the roof
/** Flat roof of the river centre. From here he sees all of the lawn. He winds behind a shield and steps out to shoot. */
export const ROOF: Vec3[] = SCREENS.map((at) => behind(at, WINDS));
/** Seconds behind it after each bolt. */
const DUCKS = 1.7;
const BOLTS = 9;
/** From here on the door is out from under the branch. Any later, and the bank is between him and them before a single bolt of his has counted. */
const PAST = TREE.over - 2.6;
/** While this is so his bolts count, lake.ts. */
export const believes = (c: C) => since(c, 'raft/shoots') >= 0 && since(c, 'raft/enough') < 0;
/**
 * A bolt is on its way for a second and more, and the door goes on. Whoever only aims at where somebody stands never hits anybody on it. So
 * he aims ahead. The first one goes into the wood, and then every second one, so that one sees where they come from. The others
 * find whoever still stands where he stood, as long as he can take it and has not just had the branch to think of. Two steps are enough.
 */
function aims(c: C, e: { id: number; origin: Vec3; velocity: Vec3 }, k: number, age: number, on: PlayerState[]) {
  const g = host(c), missile = g.s.missiles.find((o) => o.id === e.id), p = on.length ? [...on].sort((q, r) => flat(q.position, e.origin) - flat(r.position, e.origin))[k % on.length] : undefined;
  if (!missile) return;
  // Nobody on it: he shoots at the door and not at heads in the water. Whoever has fallen in has enough to do.
  const at = p?.position ?? door(age), speed = Math.hypot(...e.velocity), t = flat(at, e.origin) / speed, a = door(age), b = door(age + t), wide = !p || k % 3 === 1 || p.health < 45 || (age + t > TREE.at + 2.5 && age + t < PAST) ? 1 : 0;
  // He gives whoever walks half the lead they need. Whoever turns round is missed.
  const own = !wide && p ? p.velocity : [0, 0, 0];
  const to: Vec3 = [at[0] + b[0] - a[0] + wide + own[0] * t * 0.5, at[1] + (wide ? 0.05 : p?.stance === 'crouch' ? 0.75 : 1.15), at[2] + b[2] - a[2] + 0.6 * wide + own[2] * t * 0.5];
  const aim: Vec3 = [(to[0] - e.origin[0]) / t, (to[1] - e.origin[1]) / t + 0.5 * missile.gravity * t, (to[2] - e.origin[2]) / t];
  e.velocity = aim;
  missile.velocity = [...aim];
}
function believer(c: C, age: number, rides: boolean, on: PlayerState[]) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view, n = c.players.length > 2 ? 2 : 1;
  // He is up there before anybody looks that way. In the first second of the act he stood there out of nothing.
  if (c.id === 'tide' && c.elapsed > 0.8 && !ROOF.slice(0, n).some((at) => watched(g, ...at) || c.looks(at, 160)) && mark(c, 'raft/roof')) for (const at of ROOF.slice(0, n)) c.act({ spawn: { unit: 'crossbowman', at, pose: 'guard', wakes: 'hurt', fixed: true, group: 'believer', contingent: 'redBoar' } });
  const group = a.groups.indexOf('believer');
  if (group < 0) return;
  const them: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.group[i] === group && a.hp[i] > 0) them.push(i);
  if (!them.length) { if (mark(c, 'raft/enough')) c.act(cue('raft/enough')); return; }
  // One hears him before one sees him, and two and a half seconds later the first one flies.
  if (rides && on.length && age > 36 && mark(c, 'raft/believes')) c.act(cue('raft/believes'));
  if (since(c, 'raft/believes') > 1.6 && mark(c, 'raft/shoots')) c.act({ group: 'believer', pose: 'join' });
  if (believes(c)) {
    for (const e of g.events) if (e.type === 'projectile' && e.kind === 'bolt' && them.some((i, n) => { const his = Math.hypot(e.origin[0] - v.x[i], e.origin[2] - v.z[i]) < 1.2; if (his) m['raft/loosed/' + n] = c.tick; return his; })) { const k = (m['raft/bolts'] = (m['raft/bolts'] ?? 0) + 1); aims(c, e, k, age, on); }
    if ((m['raft/bolts'] ?? 0) >= BOLTS * n || count(c, SITS) >= 2 || age > 66 || !rides) { mark(c, 'raft/enough'); c.act(cue('raft/enough')); }
  }
  them.forEach((i, k) => {
    // Three steps to do it in, and nowhere else to go.
    const out = believes(c) && since(c, 'raft/loosed/' + k) < 0 || since(c, 'raft/loosed/' + k) > DUCKS, [x, y, z] = behind(SCREENS[k % SCREENS.length], out && believes(c) ? STEPS_OUT : WINDS), dx = x - v.x[i], dz = z - v.z[i], far = Math.hypot(dx, dz);
    if (far > 0.12) { const step = Math.min(1, 0.08 / far); v.x[i] += dx * step; v.z[i] += dz * step; }
    v.y[i] = y;
    if (v.anim[i] === ANIMS.indexOf('run') || v.anim[i] === ANIMS.indexOf('walk')) v.anim[i] = ANIMS.indexOf('brace');
    if (since(c, 'raft/enough') >= 0) { keep(c, i); put(c, i, [v.x[i], v.y[i], v.z[i]], v.yaw[i], 'kneel'); }
    else if (!believes(c) && !v.pose[i]) pose(g, i, 'guard');
  });
}
