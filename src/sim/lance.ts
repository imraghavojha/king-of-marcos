import { gait } from '../shared/gait.ts';
import type { PlayerState } from '../shared/types.ts';
import { fell, lastThrow } from './felled.ts';
import type { Game } from './index.ts';
import { jostle } from './jostle.ts';

// A rider who strikes in passing. His arm used to come down when his half second was over, wherever the horse was by then: a tenth of a second and more after its tail
// had gone by, and the blow then pushed the man back the way the horse had come from. Now it lands while the horse is beside him, and what it does goes the way he rides.

/** Metres before the saddle at which it strikes: there the horse's nose and the point meet him, how far behind it it can still be, and from which speed it is a blow in passing. */
const POINT = 1.6, PAST = 0.9, RIDES = 3;
/** Ticks he may hold his arm longer than his warning, and by how many the warning may be shorter than it always was: by none. */
const HOLDS = 12;
/** From this speed on it takes him off his feet, metres a second. */
const FALLS = 6;
/** Outwards from the way he rides, radians: 34 degrees, so three parts along it and two aside. */
const OUT = 0.59;

/** He goes over, not up: 15 cm at most. */
const UP = 2.3;

const speedOf = (g: Game, i: number) => (g.s.time - g.s.army.goAt[i] <= 2 ? Math.sqrt(g.s.army.goX[i] ** 2 + g.s.army.goZ[i] ** 2) : 0);
/** How far before his saddle the man is, along the way he rides. */
const ahead = (g: Game, i: number, p: PlayerState, now: number) => { const a = g.s.army, b = a.view; return ((p.position[0] - b.x[i]) * a.goX[i] + (p.position[2] - b.z[i]) * a.goZ[i]) / now; };

/** From how far away he draws back his arm, so that he is there when it comes down. `r` is how far it reaches. */
export function draws(g: Game, i: number, p: PlayerState, r: number, ticks: number) {
  const now = gait.on ? speedOf(g, i) : 0; if (now < RIDES) return r; const a = g.s.army, b = a.view, dx = b.x[i] - p.position[0], dz = b.z[i] - p.position[2], d = Math.hypot(dx, dz) || 1, comes = -(a.goX[i] * dx + a.goZ[i] * dz) / d + (p.velocity[0] * dx + p.velocity[2] * dz) / d;
  return Math.max(r, Math.min(r + 4, POINT + (Math.max(0, comes) * ticks) / 30));
}
/** Once a tick while his arm is up: false as long as it has to stay there. */
export function lands(g: Game, i: number, p: PlayerState, prep: number) {
  const a = g.s.army, now = gait.on ? speedOf(g, i) : 0; if (now < RIDES || a.wind[i] > 1) return true;
  const on = ahead(g, i, p, now); if (on <= POINT || on > 5 || a.windup[i] >= prep + HOLDS) return true; a.windup[i]++; return false;
}
/** The horse is through and he has not struck: the point is not behind its tail. */
export function through(g: Game, i: number, p: PlayerState) { const now = gait.on ? speedOf(g, i) : 0; return now >= RIDES && ahead(g, i, p, now) < -PAST; }
/** What a blow from the saddle does to him. False if this was not one in passing. */
export function ridden(g: Game, i: number, p: PlayerState) {
  const now = gait.on ? speedOf(g, i) : 0; if (now < RIDES) return false;
  const a = g.s.army, b = a.view; carries(g, p, a.goX[i], a.goZ[i], now, b.x[i], b.z[i], b.id[i]); return true;
}
/** The same for whoever comes along `vx`, `vz` and is at `X`, `Z`: a commander's pass too (bosses/ride.ts). */
export function carries(g: Game, p: PlayerState, vx: number, vz: number, now: number, X: number, Z: number, by: number) {
  const l = Math.hypot(vx, vz) || 1, fx = vx / l, fz = vz / l, side = (p.position[0] - X) * fz - (p.position[2] - Z) * fx > 0 ? 1 : -1, c = Math.cos(OUT), s = Math.sin(OUT) * side, x = fx * c + fz * s, z = fz * c - fx * s;
  // Three metres from a gallop, two and a half from a canter.
  const v = Math.min(19, 3.6 + now * 1.75);
  if (now >= FALLS && p.health <= 0 && lastThrow(g, p, { x: x * v, z: z * v, up: UP, cause: 'body', by })) return;
  if (now >= FALLS && fell(g, p, { x: x * v, z: z * v, up: UP, cause: 'body', by, light: true }, 'horse')) return;
  // The point meets the shoulder on the side he rides by.
  jostle(g, p, { x: x * Math.min(v, 5.5), z: z * Math.min(v, 5.5), cause: 'body', by, at: [p.position[0] - fz * side * 0.25, p.position[1] + 1.35, p.position[2] + fx * side * 0.25] });
}
