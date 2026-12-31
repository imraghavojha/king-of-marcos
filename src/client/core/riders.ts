import { boarded, drives } from '../characters/players/aboard.ts';
import { toLocal, toWorld, type Course } from '../../shared/course.ts';
import { inOtherHands } from '../../shared/movement.ts';
import type { PlayerId, PlayerState, Snapshot, Vec3, VehicleState } from '../../shared/types.ts';

// Online two times are in one picture. He himself is ahead of the room by his own line, and so is everything he can stand on: the big pieces of the
// course are drawn at the clock of his own steps. Friends, soldiers and people of the scene come from the room and are a fifth of a second old. On a
// deck that falls at five metres a second they would stand a metre beside their places, or in the air over it. So whoever stands on such a piece is
// drawn where it is now. Where the others are on it stays as the room said it. Alone the two times are the same, and nobody asks here.

/** Metres above or below the deck at which somebody still belongs to it: a soldier's place comes over the line in steps of up to 30 cm. */
const REACH = 0.4;
const go = (course: Course, i: number, at: Vec3, from: number, to: number) => toWorld(course.poseAt(i, to), toLocal(course.poseAt(i, from), at));
/** The piece that carries this player at `at`, or -1: under his feet, or the one whose edge or line he holds. */
function bed(course: Course, p: PlayerState, at: Vec3, tick: number) {
  const { stunt } = p, { lines, edges } = course.def, held = stunt && (stunt.kind === 'climb' || stunt.kind === 'squeeze' ? lines : stunt.kind === 'hang' || stunt.kind === 'grip' || stunt.kind === 'held' || stunt.kind === 'lift' ? edges : undefined)?.[stunt.on]?.on;
  return held !== undefined ? course.piece(held) : course.top(at[0], at[2], at[1] + REACH, tick) > at[1] - REACH ? course.found : -1;
}
/** For the playout: a friend whose line was stuck goes along with what he stands on. */
export function carried(course: Course, p: PlayerState, at: Vec3, from: number, to: number): Vec3 | null {
  if (!course.def.pieces?.length) return null;
  const i = bed(course, p, at, from);
  if (i < 0 || (!course.moving(i, from) && !course.moving(i, to))) return null;
  return from === to ? [...at] : go(course, i, at, from, to);
}

/** Who stands on the deck of this boat, as places in both lists. */
export function onDeck(v: Pick<VehicleState, 'id' | 'kind' | 'position'>, players: readonly PlayerState[], soldiers: Snapshot['soldiers']) {
  const crew: number[] = [], men: number[] = [], [x, y, z] = v.position;
  if (v.kind !== 'glassBoat') return { crew, men };
  players.forEach((p, i) => { if (p.deck === v.id && p.vehicle === null) crew.push(i); });
  if (soldiers.water) for (let i = 0; i < soldiers.count; i++) if (soldiers.water[i] === 4 && Math.hypot(soldiers.x[i] - x, soldiers.z[i] - z) < 4.8 && Math.abs(soldiers.y[i] - y) < 1) men.push(i);
  return { crew, men };
}

/** Moves everybody in this snapshot who stands on a moving piece with it, from the snapshot's own tick to `lead` ticks later. */
export function carryRiders(course: Course, s: Snapshot, self: PlayerId, lead: number, previous?: Snapshot | null): void {
  const { pieces } = course.def;
  if (!pieces?.length || !(lead > 0.05)) return;
  const to = s.tick + lead, moving: number[] = [], boxes: [number, number, number, number][] = [];
  for (let i = 0; i < pieces.length; i++) if (!course.state.gone.includes(i) && (course.moving(i, s.tick) || course.moving(i, Math.ceil(to)))) { moving.push(i); boxes.push(course.bounds(i, s.tick)); }
  if (!moving.length) return;
  /** The moving piece under a point, or -1. */
  const under = ([x, y, z]: Vec3) => (boxes.some((b) => x > b[0] - 1 && z > b[1] - 1 && x < b[2] + 1 && z < b[3] + 1) && course.top(x, z, y + REACH, s.tick) > y - REACH && moving.includes(course.found) ? course.found : -1);
  const { soldiers: v } = s;
  for (let k = 0; k < v.count; k++) {
    const at: Vec3 = [v.x[k], v.y[k], v.z[k]], i = under(at);
    if (i >= 0) [v.x[k], v.y[k], v.z[k]] = go(course, i, at, s.tick, to);
  }
  s.players = s.players.map((p) => {
    // He himself is ahead already, unless somebody else moves him.
    if (p.vehicle !== null || (p.id === self && !inOtherHands(p))) return p;
    const tick = p.id === self ? s.tick : p.clock ?? s.tick, i = bed(course, p, p.position, tick);
    if (i < 0 || !moving.includes(i)) return p;
    if (drives(course, i) >= 0) {
      // On his feet on what drives he is put there as he is drawn, see Body.boards(). Falling down he leaves that, and his last place on his feet has to be there too.
      if (boarded(course, p)) return p;
      const k = previous ? previous.players.findIndex((q) => q.id === p.id) : -1, q = previous?.players[k];
      if (q && boarded(course, q)) { const from = q.clock ?? previous!.tick, j = bed(course, q, q.position, from); if (j >= 0) previous!.players = previous!.players.with(k, { ...q, position: go(course, j, q.position, from, previous!.tick + lead) }); }
    }
    return { ...p, position: go(course, i, p.position, tick, to) };
  });
  if (s.people?.length) s.people = s.people.map((p) => { const i = under(p.position); return i < 0 ? p : { ...p, position: go(course, i, p.position, s.tick, to) }; });
}
