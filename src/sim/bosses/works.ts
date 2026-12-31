import type { CompiledBuilding, Panel } from '../../shared/city.ts';
import type { PlayerState, Vec3 } from '../../shared/types.ts';
import type { Game } from '../index.ts';
import { anim } from '../state.ts';
import { flat, type Body } from './basis.ts';

// What stands round somebody at the head of the army, instead of more health. All of it can be seen, and all of it can be taken away.
//   pens     timber walls round a rack of lances, on an open field. They stop lead for a while, they burn, and whoever walks in at the side sees everything.
//   beside   riders who stay at the captain's side. When nothing else is going on they put themselves between the captain and the nearest gun.

/** Timber walls round a rack of lances, and one more before the opening at the back. `yaw`: where the front looks. `id`: of its structure. */
export interface Pen { at: Vec3; yaw: number; id: number }
const HALF = 2.6, SCREEN = 5.4, HIGH = 2.4, PATROL = 8;
/** Health of one plank wall, 2.6 m wide. Five rifle bullets, or a good fire for a quarter of a minute. */
const TIMBER = 620;

// ---- Pens
/** A place seen from a pen: metres to the right, metres to the back. */
const from = ({ at, yaw }: Pick<Pen, 'at' | 'yaw'>, right: number, back: number): Vec3 => [at[0] + Math.cos(yaw) * right + Math.sin(yaw) * back, at[1], at[2] - Math.sin(yaw) * right + Math.cos(yaw) * back];
/** Its walls, for `structures` of the mission. `at` is on the ground. They are ordinary wood: they stop lead until they break, they burn, and a blast opens them. */
export function planks(pen: Pen): CompiledBuilding {
  const panels = [[-1.3, -HALF, 0], [1.3, -HALF, 0], [-HALF, -1.3, 1], [-HALF, 1.3, 1], [HALF, -1.3, 1], [HALF, 1.3, 1], [-1.2, SCREEN, 0], [1.2, SCREEN, 0]].map(([right, back, turn]): Panel => {
    const [x, y, z] = from(pen, right, back);
    // Half a metre into the ground: a field is not a floor.
    return { kind: 'wall', surface: 'wood', build: 'woodPost', furnishing: true, storey: 1, center: [x, y + HIGH / 2 - 0.25, z], half: [1.3, HIGH / 2 + 0.25, 0.12], yaw: pen.yaw + (turn * Math.PI) / 2, pitch: 0, health: TIMBER, mass: 180, need: 0, supports: [], outline: null, opening: null };
  });
  const [x, y, z] = pen.at;
  return { id: pen.id, name: 'Lances', hero: false, enterable: false, min: [x - 7, y - 1, z - 7], max: [x + 7, y + HIGH, z + 7], panels };
}
/** The two ways in, left and right between the walls and the screen. */
export const mouths = (p: Pen): [Vec3, Vec3] => [from(p, -4.4, 4), from(p, 4.4, 4)];
/** Do enough of its eight walls still stand to hide anybody? */
export function stands(b: Body, pen: Pen): boolean {
  const { world: w } = b.g, base = w.panelBase(pen.id);
  let n = 0;
  if (base !== undefined) for (let k = 0; k < 8; k++) if (w.hp[base + k] > 0) n++;
  return n > 5;
}
/** The pen that is worth riding to: still standing, not far, and a good way from everybody. If none stands, the nearest rack. */
export function refuge(b: Body, pens: readonly Pen[], not = -1): number {
  let best = 0, least = Infinity;
  pens.forEach((w, n) => {
    let cost = flat(w.at, b.at) + (stands(b, w) ? 0 : 500) + (n === not ? 1000 : 0);
    for (const p of b.standing()) cost += (Math.max(0, 34 - flat(p.position, w.at)) * 2.4) / b.standing().length;
    if (cost < least) [best, least] = [n, cost];
  });
  return best;
}
/** Out of it on the side where fewer people are near, and past its front: from there no timber is in the way of a ride. */
export function door(b: Body, pen: Pen): Vec3 {
  const near = (at: Vec3) => Math.min(40, ...b.standing().map((p) => flat(p.position, at)));
  const [l, r] = [from(pen, -9, -4), from(pen, 9, -4)];
  return near(l) > near(r) ? l : r;
}

// ---- Riders at the captain's side
const code = (b: Body, name: string) => b.g.s.army.groups.indexOf(b.def.name + '/' + name);
function men(b: Body, name: string): number[] {
  const a = b.g.s.army, k = code(b, name), out: number[] = [];
  if (k > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k && a.hp[i] > 0) out.push(i);
  return out;
}
export const COMPANY = [1, 2, 3, 4];
/** Brings them, once. */
export function company(b: Body, count = COMPANY[Math.min(3, Math.max(0, b.c.players.length - 1))]) {
  if (!b.once('company')) return;
  for (let k = 0; k < count; k++) {
    const at = place(b, k, 0);
    b.c.act({ spawn: { unit: 'cavalry', at: [at[0], b.g.world.groundHeight(at[0], at[2], at[1] + 1.5), at[2]], yaw: b.yaw, fixed: true, group: b.def.name + '/beside', contingent: 'orsola' } });
  }
}
/** One at each shoulder, the next ones at her back, `apart` metres further out than usual. */
function place(b: Body, k: number, apart: number): Vec3 {
  const at = b.at, side = k % 2 ? 1 : -1, back = k < 2 ? 0.5 : 3.2, out = (k < 2 ? 1.8 : 0.9) + apart, s = Math.sin(b.yaw), c = Math.cos(b.yaw);
  return [at[0] + s * back + c * side * out, at[1], at[2] + c * back - s * side * out];
}
/** Metres from saddle to saddle in a house: a horse is 2.4 m long. */
const FILE = 3.2;
/**
 * In a house they ride one behind the other. At his shoulder there was none of them any room in a doorway: horses push each other aside, and the captain was held against the wall beside the door.
 * Whoever is in front of the one he follows goes round behind him, the others only keep their distance.
 */
function behind(x: number, z: number, yaw: number, at: Vec3): Vec3 {
  const s = Math.sin(yaw), c = Math.cos(yaw), dx = at[0] - x, dz = at[2] - z, d = Math.hypot(dx, dz), ahead = d < 0.1 || dx * s + dz * c < 0;
  return ahead ? [x + s * FILE, at[1], z + c * FILE] : [x + (dx / d) * FILE, at[1], z + (dz / d) * FILE];
}
/** One tick for all of them. `shy`: their horses have been frightened as well, and they are nowhere near. */
export function beside(b: Body, rides: boolean, shy: boolean, house = false) {
  b.set('sent', 0);
  const { g } = b, a = g.s.army, v = a.view, row = men(b, 'beside'), at = b.at;
  // Against everybody who has a gun and could use it, the nearest first.
  const guns: PlayerState[] = b.standing().filter((p) => flat(p.position, at) < 60).sort((p, q) => flat(p.position, at) - flat(q.position, at));
  row.forEach((i, k) => {
    v.pose[i] = PATROL;
    a.passive[i] = a.calm[i] = 1;
    a.steady[i] = 4e9;
    a.startle[i] = a.flinch[i] = a.stun[i] = a.wind[i] = a.press[i] = a.special[i] = 0;
    a.vx[i] = a.vy[i] = a.vz[i] = 0;
    const gun = guns.length ? guns[k % guns.length] : undefined, of = Math.ceil((row.length - (guns.length ? k % guns.length : 0)) / Math.max(1, guns.length)), nth = Math.floor(k / Math.max(1, guns.length));
    let to = place(b, k, shy ? 9 : 0);
    if (house) {
      const j = k ? row[k - 1] : b.i;
      to = behind(v.x[j], v.z[j], v.yaw[j], [v.x[i], v.y[i], v.z[i]]);
    } else if (!rides && !shy && gun) {
      const d = Math.max(1, flat(gun.position, at)), x = (gun.position[0] - at[0]) / d, z = (gun.position[2] - at[2]) / d, off = (nth - (of - 1) / 2) * 1.3;
      if (d > 4) to = [at[0] + x * 2.2 - z * off, at[1], at[2] + z * 2.2 + x * off];
    }
    // Never through anybody: they do not strike, so they give way.
    for (const p of b.c.players) {
      const dx = to[0] - p.position[0], dz = to[2] - p.position[2], d = Math.hypot(dx, dz);
      if (d < 2.4) to = [to[0] + (dx / Math.max(d, 0.1)) * (2.4 - d), to[1], to[2] + (dz / Math.max(d, 0.1)) * (2.4 - d)];
    }
    trot(g, i, to, rides ? 14 : 9.5, gun && !rides ? gun.position : undefined);
  });
  return row.length;
}
/** So many ride on for the captain while the wound is bound, those who are still there included. Not against somebody who is alone. */
const CALLED = [0, 3, 4, 5];
/** The captain is hurt and out of the way: now they come at you, like any riders of the army. Whoever is missing comes over the field from `edge`. `beside` calls the living back. */
export function loose(b: Body, edge: Vec3) {
  const { g, c } = b, { army: a } = g.s;
  if (b.get('sent')) return rush(b);
  b.set('sent', 1);
  const row = men(b, 'beside'), want = CALLED[Math.min(3, Math.max(0, c.players.length - 1))];
  b.say('sends');
  // One line of them, in the open and from far away.
  for (let k = row.length; k < want; k++) {
    const yaw = Math.atan2(edge[0] - b.at[0], edge[2] - b.at[2]), off = (k - want / 2) * 2.4, x = edge[0] + Math.cos(yaw) * off, z = edge[2] - Math.sin(yaw) * off, y = g.world.groundHeight(x, z, edge[1] + 2);
    if (!g.world.blocked(x, y, z, 0.5, 2.4)) c.act({ spawn: { unit: 'cavalry', at: [x, y, z], yaw, fixed: true, group: b.def.name + '/beside', contingent: 'orsola' } });
  }
  for (const i of men(b, 'beside')) {
    a.view.pose[i] = a.passive[i] = a.calm[i] = 0;
    a.steady[i] = 0;
    a.delay[i] = Math.max(a.delay[i], 40);
  }
}
/** Metres from a player at which each of them fights like any other rider of the army. */
const MEETS = 22;
/** They have been told to ride. Over the field they gallop, and before him they do not wait their turn like the mass: the captain has bound his wound before one of them is there otherwise. */
function rush(b: Body) {
  const { g } = b, a = g.s.army, v = a.view, guns = b.standing();
  men(b, 'beside').forEach((i, k) => {
    if (!guns.length || a.panic[i] || a.stun[i] || v.pose[i]) { a.passive[i] = 0; return; }
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]], gun = guns.reduce((p, q) => (flat(q.position, at) < flat(p.position, at) ? q : p)), d = flat(gun.position, at);
    if (a.delay[i] > 0) return void a.delay[i]--;
    // Something stands in his way that he does not get round like this: from then on he looks for it as the army does.
    const rode = `rush/${v.id[i]}`, was = b.get(rode);
    if (was >= 0 && (g.s.time + k) % 45 === 0) b.set(rode, was && d > was - 4 ? -1 : d);
    const rides = d > MEETS && b.get(rode) >= 0;
    a.passive[i] = rides ? 1 : 0;
    if (!rides) { a.cast[i] ||= gun.id + 1; return; }
    // Side by side, and not all of them for the same spot.
    const off = ((k % 5) - 2) * 2.4;
    trot(g, i, [gun.position[0] + ((at[2] - gun.position[2]) / d) * off, gun.position[1], gun.position[2] - ((at[0] - gun.position[0]) / d) * off], 9.5);
  });
}
/** How many of them are still out there. */
export const riders = (b: Body) => men(b, 'beside').length;
/** The captain is beaten, and there is nobody left to ride for. */
export function leave(b: Body) {
  if (code(b, 'beside') > 0 && b.once('left') && men(b, 'beside').length) {
    b.c.act({ group: b.def.name + '/beside', pose: 'flee' });
    b.say('left');
  }
}
/** Radians off the straight way that he tries, one after the other. */
const ROUND = [0, 0.6, -0.6, 1.2, -1.2];
function trot(g: Game, i: number, to: Vec3, pace: number, look?: Vec3) {
  const v = g.s.army.view, dx = to[0] - v.x[i], dz = to[2] - v.z[i], d = Math.hypot(dx, dz);
  const aim = d > 0.8 ? Math.atan2(-dx, -dz) : look ? Math.atan2(v.x[i] - look[0], v.z[i] - look[2]) : v.yaw[i];
  const left = Math.atan2(Math.sin(aim - v.yaw[i]), Math.cos(aim - v.yaw[i]));
  v.yaw[i] += Math.max(-0.2, Math.min(0.2, left));
  const go = Math.min(1, (pace * Math.min(1, 0.25 + d / 4)) / 30 / Math.max(d, 0.01));
  if (d > 0.15) {
    // Straight there, or past whatever stands in the way: they used to stay behind a goalpost for the whole fight.
    for (const turn of ROUND) {
      const c = Math.cos(turn), n = Math.sin(turn), x = v.x[i] + (dx * c + dz * n) * go, z = v.z[i] + (dz * c - dx * n) * go, y = g.world.groundHeight(x, z, v.y[i] + 0.7);
      if (Math.abs(y - v.y[i]) >= 0.9 || g.world.blocked(x, y, z, 0.42, 2.4)) continue;
      [v.x[i], v.y[i], v.z[i]] = [x, y, z];
      break;
    }
  }
  v.anim[i] = d > 3 ? anim.mountedCharge : anim.mounted;
  v.phase[i] = (v.phase[i] + Math.min(d, pace / 30) * 0.19) % 1;
}
