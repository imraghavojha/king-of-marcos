// On his feet on a piece of the course that drives: the truck in the garage of mission 11, bed and load. He walks about there and has no seat. See Body.boards() and motion/deck.ts.
import { packWish, wished } from '../../../shared/gait.ts';
import { toLocal, type Course } from '../../../shared/course.ts';
import type { PlayerState, VehicleState } from '../../../shared/types.ts';
import type { Shown } from './animator.ts';
import { drawnAt, phaseOf } from '../../world/buildings/carry.ts';

export { drawnAt, phaseOf, toLocal, type Course };
/** The physical body lets go of him as if he had a seat: his floor is worked out here. */
export const STOOD: NonNullable<Shown['seat']> = { hands: [[0, 0, 0], [0, 0, 0]], feet: [[0, 0, 0], [0, 0, 0]], pose: 'stand', drives: false, gunner: true, window: 0, recline: 0 };
/** The piece that drives this one, if it has taken the place of a vehicle or rides on one that has. -1: none. */
export function drives(c: Course, i: number): number { for (let k = i; k >= 0; ) { const p = c.def.pieces![k]; if (p.vehicle !== undefined && c.state.starts[k] > 0) return k; k = p.on === undefined ? -1 : c.piece(p.on); } return -1; }
/** Any other piece under him that moves just now, a third of a second ago or in a quarter of a second: a board, a deck, a hall that slides. To the figure its speed looked like his own, and he ran on the spot with one leg out while he stood. Leaning by more than half a radian it is no floor to stand on: there he slides. -1: it lies still. */
export function moves(c: Course, i: number, at: readonly [number, number, number], tick: number): number { if (i < 0 || !(c.poseAt(i, tick).r[4] > 0.88)) return -1; for (const n of [0, -5, -10, 4, 8]) { const v = c.speedAt(i, at, tick + n); if (v[0] * v[0] + v[1] * v[1] + v[2] * v[2] > 0.16) return i; } return -1; }
/** What wished() of shared/gait.ts reads, turned with the floor he stands on: `c n` cosine and sine of the way that is turned. */
const WISH = { x: 0, z: 0 };
export const turnedWish = (wish: number | undefined, c: number, n: number) => { if (!wish) return wish; wished(wish, WISH); return packWish(WISH.x * c - WISH.z * n, WISH.x * n + WISH.z * c); };
const boxes = new WeakMap<Course['def'], Map<number, number[]>>();
/** The nearest walls round `at` on this piece and on what is fixed to it, in its frame: from and to on the right, from and to at the back. Side boards, tailgate, cab. */
export function walls(c: Course, i: number, at: { x: number; y: number; z: number }, out: number[]) {
  let of = boxes.get(c.def); if (!of) boxes.set(c.def, (of = new Map())); let b = of.get(i);
  if (!b) { b = []; const { pieces } = c.def, id = pieces![i].id; for (const p of pieces!) { const own = p.id === id; if (!own && (p.on !== id || p.keys.length || p.yaw)) continue; const [x, y, z] = own ? [0, 0, 0] : p.at; for (const { at: m, half: h, yaw, pitch } of p.blocks) if (!yaw && !pitch) b.push(x + m[0], y + m[1], z + m[2], ...h); } of.set(i, b); }
  out[0] = out[2] = -Infinity; out[1] = out[3] = Infinity;
  for (let k = 0; k < b.length; k += 6) {
    if (b[k + 1] + b[k + 4] < at.y + 0.2 || b[k + 1] - b[k + 4] > at.y + 0.9) continue; const dx = b[k] - at.x, dz = b[k + 2] - at.z, gx = Math.abs(dx) - b[k + 3], gz = Math.abs(dz) - b[k + 5]; if (gx < 0.1 === gz < 0.1) continue;
    if (gx > gz) { if (dx > 0) out[1] = Math.min(out[1], at.x + gx); else out[0] = Math.max(out[0], at.x - gx); } else if (dz > 0) out[3] = Math.min(out[3], at.z + gz); else out[2] = Math.max(out[2], at.z - gz);
  }
}
/** He holds on to what drives, and the hold leads nowhere (both hands on the truck, before it leaps): the piece that drives. Otherwise -1. */
export function clings(c: Course, p: PlayerState) { const s = p.stunt, l = s?.kind === 'climb' ? c.def.lines?.[s.on] : undefined; return l && l.on !== undefined && l.speed === 0 ? drives(c, c.piece(l.on)) : -1; }
/** Does Body.boards() draw him in the frame of what drives? On his feet or holding on, yes. Floored, down, climbing about on it or in other hands he is drawn at his place. */
export const boarded = (c: Course, p: PlayerState) => p.vehicle === null && !p.swimming && !p.floored && p.hooked === undefined && p.draggedBy === undefined
  && (clings(c, p) >= 0 || (!p.stunt && (p.stance === 'stand' || p.stance === 'crouch' || p.stance === 'air')));
/** That is no ladder: he goes low on the bed and stays there. */
export const low = (p: PlayerState): PlayerState => ({ ...p, stunt: undefined, stance: 'crouch', aiming: false, velocity: [0, 0, 0], motion: p.motion && { ...p.motion, wish: undefined } }) as PlayerState;
/** A car that has become a piece of the course (the belt of the car wash in mission 3) has nobody in it any more: whoever sat there is on a line that goes with it.
 * Until it lets him go he still sits. Without this he stood up through the roof. The car, and which of its seats: front or back, left or right. */
export function seated(c: Course | undefined, p: PlayerState, cars: readonly VehicleState[]): { id: number; index: number } | null {
  const s = p.stunt, l = s?.kind === 'squeeze' ? c?.def.lines?.[s.on] : undefined;
  if (!l || !c!.def.pieces?.some((q) => q.aboard === l.id && q.vehicle !== undefined)) return null;
  let id = -1, near = 2.5;
  for (const v of cars) { const d = v.kind === 'horse' ? 9 : Math.hypot(v.position[0] - p.position[0], v.position[2] - p.position[2]); if (d < near) { near = d; id = v.id; } }
  if (id < 0) return null;
  let on = 0, far = Infinity, u = 0;
  for (let i = 0; i < l.points.length; i++) { if (i) u += Math.hypot(l.points[i][0] - l.points[i - 1][0], l.points[i][1] - l.points[i - 1][1], l.points[i][2] - l.points[i - 1][2]); const d = Math.abs(u - (s!.u ?? 0)); if (d < far) { far = d; on = i; } }
  return { id, index: (l.points[on][2] > 0.2 ? 2 : 0) + (l.points[on][0] > 0 ? 1 : 0) };
}
