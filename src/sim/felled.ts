import { gait } from '../shared/gait.ts';
import { strike } from '../shared/movement.ts';
import type { BodyEvent, PlayerState, Vec3 } from '../shared/types.ts';
import { contactPlayer } from './body.ts';
import { helpless, REST, resting, took } from './control.ts';
import type { Game } from './index.ts';
import { counter } from './state.ts';

// What takes a player off his feet by its weight alone: a car, a horse that meets him with its chest, a blast beside him. One rule for all three.
// It costs him no health beyond what the thing itself does. He lies, gets up, and until he has stood for 0.7 s nobody strikes him (resting() in
// control.ts). Within eight seconds he falls once at most: whatever comes meanwhile only pushes him.

/** Ticks he lies, and between two falls. */
export const LIES = 36, AGAIN = 240;
/** Metres from a blast in which it throws him, and to which he staggers. */
export const NEAR = 3, FAR = 6;
/** A drop deeper than this he is not thrown over, metres. */
const DROP = 1.2;

export const mayFall = (g: Game, p: PlayerState) =>
  gait.on && p.health > 0 && g.s.time - (g.s.counters[`fall/last/${p.id}`] ?? -AGAIN) >= AGAIN && !resting(g, p) && !helpless(g, p) && p.vehicle === null && p.deck === undefined && p.draggedBy === undefined &&
  p.dragging === undefined && !p.carrying && !p.swimming && !p.stunt && p.stance !== 'downed' && p.stance !== 'dead' && p.stance !== 'mantle';

/** How far the ground goes on that way. */
function ground(g: Game, p: PlayerState, x: number, z: number, far: number) {
  const w = g.world, [X, Y, Z] = p.position;
  if (!w.boxes.length && !w.ground && !w.lot && !w.course) return far;
  let y = Y;
  for (let r = 0.3; r <= far + 0.6; r += 0.3) {
    const next = w.groundHeight(X + x * r, Z + z * r, y + 0.4);
    if (next < y - DROP) return Math.max(0, r - 0.9);
    // Behind a wall there is nothing to fall from.
    if (w.blocked(X + x * r, Math.max(next, y) + 0.5, Z + z * r, 0.1, 0.6, true)) return far;
    y = Math.min(y, next);
  }
  return far;
}
/** Metres he comes with such a throw, measured: in the air he keeps his speed, on the ground he slides to a stand. */
const flies = (speed: number, up: number) => speed * (0.045 + up * 0.062);

export interface Throw { x: number; z: number; up: number; cause: NonNullable<BodyEvent['cause']>; by?: number; at?: Vec3 }
/** Throws him, if he may fall now. False: then a push has to do. */
export function fell(g: Game, p: PlayerState, t: Throw, what: 'car' | 'horse' | 'blast') {
  if (!mayFall(g, p)) return false;
  const s = g.s, speed = Math.hypot(t.x, t.z), far = flies(speed, t.up), free = speed > 0.1 ? ground(g, p, t.x / speed, t.z / speed, far) : far, k = free < far ? free / far : 1;
  strike(p, t.x * k, t.z * k, t.up);
  if (p.motion?.ticks) p.motion.ticks = 0;
  p.floored = LIES;
  p.reloading = false;
  const kit = s.kit[g.playerIndex(p.id)];
  kit.reload = kit.stage = 0;
  took(g, p);
  s.counters[`fall/last/${p.id}`] = s.time;
  s.counters[`fall/rest/${p.id}`] = s.time + LIES + REST;
  contactPlayer(g, p, { what: 'fall', part: 'torso', cause: t.cause, push: [t.x * k, t.up, t.z * k], ticks: LIES, metres: far * k, ...(t.by !== undefined && { by: t.by }), ...(t.at && { at: t.at }) });
  counter(s, `fall/${what}`);
  return true;
}
/** A blast in the open, `d` metres from him. True if it threw him. */
export function blown(g: Game, p: PlayerState, o: Vec3, d: number, r: number) {
  if (d > Math.min(NEAR, r)) return false;
  const dx = p.position[0] - o[0], dz = p.position[2] - o[2], l = Math.hypot(dx, dz), k = 12 - d * 1.2;
  // Right under him it takes him backwards.
  const x = l > 0.1 ? dx / l : Math.sin(p.yaw), z = l > 0.1 ? dz / l : Math.cos(p.yaw);
  return fell(g, p, { x: x * k, z: z * k, up: 4.4 - d * 0.5, cause: 'blast', at: o }, 'blast');
}
