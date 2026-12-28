import type { InputFrame, PlayerState, Vec3 } from '../shared/types.ts';
import { Button } from '../shared/types.ts';
import type { Game } from './index.ts';

// Nobody stays in a hole he cannot get out of. Between the cheek of a stair and its flight, or under a slab that has come down, there are gaps that
// take a man's feet and not his shoulders: he hung on their rims, was in the air for good, and could neither walk nor jump (Mission 16, behind the
// stockade: seventeen minutes, until the time was up). Whoever is held like that for a second and wants to go somewhere climbs out, the way he wants to go first.

/** Ticks without getting anywhere: in the air, and with his feet on the ground and his shoulders against something on every side. */
const HANGS = 27, STANDS = 45,
  /** Metres over the ground and up or down that count as getting somewhere, how far he reaches, and how high. */
  STIRS = 0.3, BOBS = 0.6, REACH = [0.5, 0.75, 1, 1.3, 1.6], HIGH = 1.45, DEEP = 0.9,
  TURNS = [0, 0.785, -0.785, 1.571, -1.571, 2.356, -2.356, Math.PI];

const free = (p: PlayerState) =>
  p.health > 0 && p.vehicle === null && p.deck === undefined && !p.swimming && !p.stunt && !p.floored && p.draggedBy === undefined && p.dragging === undefined && p.hooked === undefined &&
  !p.motion?.ticks && !p.motion?.action && (p.stance === 'air' || p.stance === 'stand' || p.stance === 'crouch');

/** Is there a step he could take from here? In the air his foot finds none that is higher. */
function wayOn(g: Game, [x, y, z]: Vec3, step: number) {
  return TURNS.some((t) => {
    const X = x + Math.cos(t) * 0.4, Z = z + Math.sin(t) * 0.4, h = g.world.groundHeight(X, Z, y + step);
    return !g.world.blocked(X, Math.max(h, y - 0.4), Z, 0.36, 1.29, true);
  });
}
/** The nearest place beside him on which he can stand upright, with nothing in between that he would have to go through. */
function lip(g: Game, [x, y, z]: Vec3, yaw: number): Vec3 | null {
  const w = g.world;
  // Where he wants to go first, however far: on the near side he would walk straight back into it.
  for (const turns of [TURNS.slice(0, 3), TURNS.slice(3)]) for (const r of REACH) for (const t of turns) {
    const X = x - Math.sin(yaw + t) * r, Z = z - Math.cos(yaw + t) * r, h = w.groundHeight(X, Z, y + HIGH);
    if (h > y + HIGH || h < y - DEEP || w.blocked(X, h, Z, 0.36, 1.75, true)) continue;
    const top = Math.max(h, y) + 0.45;
    if ([0.35, 0.7].some((k) => w.blocked(x + (X - x) * k, top, z + (Z - z) * k, 0.12, 0.9, true))) continue;
    return [X, h, Z];
  }
  return null;
}
/** After his own step of this tick. */
export function climbOut(g: Game, p: PlayerState, input: Pick<InputFrame, 'moveX' | 'moveY' | 'yaw' | 'buttons'>) {
  const n = g.s.counters, k = 'wedged/' + p.id, q = p.position, hangs = p.stance === 'air';
  const wants = Math.hypot(input.moveX, input.moveY) > 0.25 || !!(input.buttons & Button.jump);
  if (!free(p) || (!hangs && !wants)) { if (n[k] !== undefined) forget(n, k); return; }
  if (n[k] === undefined || Math.hypot(q[0] - n[k + '/x'], q[2] - n[k + '/z']) > STIRS || Math.abs(q[1] - n[k + '/y']) > BOBS) {
    n[k] = 0; [n[k + '/x'], n[k + '/y'], n[k + '/z']] = q;
    return;
  }
  const t = ++n[k];
  if (!wants || t < (hangs ? HANGS : STANDS) || t % 9 || wayOn(g, q, hangs ? 0.2 : 0.39)) return;
  const to = lip(g, q, input.yaw - Math.atan2(input.moveX, input.moveY));
  if (!to) return;
  // A climb of movement.ts ends at once here: what holds him pushes him out of itself in every step. So he stands there, half a metre further on.
  for (let i = 0; i < 3; i++) { q[i] = to[i]; p.velocity[i] = 0; }
  p.stance = 'stand';
  forget(n, k);
}
function forget(n: Record<string, number>, k: string) { for (const e of ['', '/x', '/y', '/z']) delete n[k + e]; }
