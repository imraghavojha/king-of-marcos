import { strike } from '../shared/movement.ts';
import { toLocal, toWorld, type Course } from '../shared/course.ts';
import { hurt, wound } from './combat.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { outline } from '../shared/vehicle.ts';
import { fell, lastThrow, type Throw } from './felled.ts';
import { buries } from './heed.ts';
import type { Game } from './index.ts';
import { counter } from './state.ts';
import { exit } from './vehicles.ts';

// A tower that goes over, a beam that comes down: nothing that heavy may pass through a player, and pressed against the ground there is no way out of it. So a
// moment before it is on him it throws him out from under it, to the nearest side where he has room.

/** So many ticks ahead one looks, and in such steps: in this time he flies about three metres. */
const AHEAD = 24, EACH = 4;
/** Metres a second at which it comes down on his head. Slower than this it is a ceiling that sinks, and that pushes. */
const COMES = 2;
const FAR = 4, UP = 2.4;
/** What `fell` makes of a speed: metres for each m/s. */
const SHARE = 0.045 + UP * 0.062;

/** `mine`: does this piece belong to what he stands on? That goes where he goes. `on`: the piece under him, or -1. It takes him along: on the bed of a truck he is
 * eight metres further on by the time a floor comes down where he is now. */
export function fallsOn(g: Game, p: PlayerState, c: Course, mine: (piece: number) => boolean, on = -1) {
  const [x, y, z] = p.position, [vx, , vz] = p.velocity, now = c.now;
  if (p.vehicle !== null || p.deck !== undefined || p.swimming || p.stunt || p.stance === 'dead') return;
  const place = on < 0 ? null : toLocal(c.pose(on, now), p.position);
  for (let k = 0; k <= AHEAD; k += EACH) {
    c.now = now + k;
    const rides = place && toWorld(c.pose(on, now + k), place);
    // Whoever runs out from under it by himself is left alone.
    const X = (rides ? rides[0] : x) + (vx * k) / 30, Y = rides ? rides[1] : y, Z = (rides ? rides[2] : z) + (vz * k) / 30, deep = c.overlap(X, Y, Z, 0.31, 1.29), i = c.found;
    if (deep < 0.12 || c.normal[1] > -0.5 || !c.moving(i) || mine(i) || c.speedAt(i, [X, Y + 1.3, Z])[1] > -COMES) continue;
    c.now = now;
    const way = out(g, p, c, now + k);
    if (!way) return;
    const [dx, dz, d] = way, speed = (d + 0.4) / SHARE, t: Throw = { x: (dx / d) * speed, z: (dz / d) * speed, up: UP, cause: 'body', at: [X, y + 1.3, Z], light: true };
    // He lies already, or has only just got up: then it is a push, and it gets him out as well.
    if (!fell(g, p, t, 'piece') && !lastThrow(g, p, t) && !p.floored) strike(p, (dx / d) * 7, (dz / d) * 7, 1.6);
    return;
  }
  c.now = now;
}
/** The nearest place beside it where he can lie once it is down, straight across the floor from here. */
function out(g: Game, p: PlayerState, c: Course, from: number): [number, number, number] | null {
  const [x, y, z] = p.position, w = g.world, was = c.now;
  for (let d = 0.6; d <= FAR; d += 0.4) for (let n = 0; n < 16; n++) {
    const a = (n * Math.PI) / 8, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d;
    let free = true;
    for (let k = 0; free && k <= 24; k += 4) { c.now = from + k; free = c.overlap(X, y, Z, 0.45, 1.29) < 0.02; }
    c.now = was;
    if (!free) continue;
    const Y = w.groundHeight(X, Z, y + 0.41);
    if (Math.abs(Y - y) > 0.5 || w.blocked(X, Y, Z, 0.31, 1.29)) continue;
    let open = true;
    for (let r = 0.4; open && r < d; r += 0.4) open = !w.blocked(x + Math.sin(a) * r, y + 0.3, z + Math.cos(a) * r, 0.25, 0.8);
    if (open) return [X - x, Z - z, d];
  }
  c.now = was;
  return null;
}
/** And through soldiers. It used to go through them: they stayed inside it, and once it lay they were put down beside it, up to eleven metres away in one tick (missions 2 and 6).
 * What comes down on somebody kills him. What only pushes, a gate or a tower on wheels, the engine moves them out of the way of, and whoever is pushed into a wall by it is not looked for here.
 * `root`: the piece that all of it hangs on. */
export function fallsOnArmy(g: Game, c: Course, root: (piece: number) => number) {
  const pieces = c.def.pieces ?? [], a = g.s.army, b = a.view;
  for (let k = 0; k < pieces.length; k++) {
    if (!c.here(k) || !c.age(k) || !c.moving(k)) continue;
    const [x, z, X, Z] = c.bounds(k);
    for (let i = 0; i < b.count; i++) {
      if (!(a.hp[i] > 0) || b.engine[i] || a.thrown[i] || b.x[i] < x || b.x[i] > X || b.z[i] < z || b.z[i] > Z) continue;
      const deep = c.overlap(b.x[i], b.y[i], b.z[i], 0.28, 1.6), by = c.found;
      if (deep < 0.12 || !c.moving(by)) continue;
      const v = c.speedAt(by, [b.x[i], b.y[i] + 1.3, b.z[i]]);
      if (v[1] > -COMES) continue;
      const on = c.under([b.x[i], b.y[i], b.z[i]], c.now);
      if (on >= 0 && root(on) === root(by)) continue;
      buries(g, i);
      wound(g, i, a.boss[i] ? 200 : a.hp[i], [v[0] * 0.3, -4, v[2] * 0.3], 'crush');
      counter(g.s, 'heave/crushed');
    }
  }
}
/** And through cars: a tower went over one with somebody at the wheel, both kept their health, and the car slid out from under it for five metres. It is crushed and stays where it is. Whoever
 * sits in it is out by the door half a second before, and from there it throws him clear like anybody on foot. A car with a name is one its mission still needs: that one the engine pushes clear, as before. */
export function fallsOnCars(g: Game, c: Course) {
  const now = c.now;
  for (const v of g.s.vehicles) {
    if (v.held !== undefined || v.tag || !v.health || v.kind === 'glassBoat' || v.position[1] < -800) continue;
    for (let k = 0; k <= (v.occupants.length ? SEES : 0); k += EACH) {
      c.now = now + k;
      const by = meets(c, v, k / 30);
      if (by < 0) continue;
      // His door is looked for as things stand now, and not as they will.
      c.now = now;
      for (const id of [...v.occupants]) { const p = g.s.players[g.playerIndex(id)]; if (!p) continue; exit(g, p); hurt(g, p, Math.min(p.health - 1, 25), [...v.position]); }
      if (k) break;
      v.health = 0; v.held = by; v.speed = 0; v.velocity = [0, 0, 0];
      counter(g.s, 'heave/car');
      break;
    }
    c.now = now;
  }
}
/** Ticks before it is there in which somebody gets out of a car. */
const SEES = 16;
/** The piece that comes down on this car, where it is in so many seconds, or -1. */
function meets(c: Course, v: Game['s']['vehicles'][number], t: number) {
  const o = outline[v.kind], x = -Math.sin(v.yaw), z = -Math.cos(v.yaw), tall = Math.max(0.8, o.top - 0.1);
  for (const f of [0, o.front * 0.7, -o.back * 0.7]) {
    const at: Vec3 = [v.position[0] + x * f + v.velocity[0] * t, v.position[1], v.position[2] + z * f + v.velocity[2] * t];
    if (c.overlap(...at, 0.3, tall) < 0.15) continue;
    const by = c.found;
    if (c.moving(by) && c.speedAt(by, [at[0], at[1] + tall, at[2]])[1] <= -COMES && c.under(at, c.now) !== by) return by;
  }
  return -1;
}
