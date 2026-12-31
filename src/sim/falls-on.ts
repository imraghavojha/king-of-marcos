import { strike } from '../shared/movement.ts';
import { toLocal, toWorld, type Course } from '../shared/course.ts';
import type { PlayerState } from '../shared/types.ts';
import { fell, lastThrow, type Throw } from './felled.ts';
import type { Game } from './index.ts';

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
