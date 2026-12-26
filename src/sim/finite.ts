import type { Quat, Vec3 } from '../shared/types.ts';
import type { Game } from './index.ts';

// The net under a number that is none. Whatever made it, it costs one step of one player or one car, and not the evening of all of them:
// they are put back where they stood at the start of the tick, at rest. Pieces of the course are put right before anybody asks, see
// mended() in course.ts. Nothing is remembered from one tick to the next, so a replay does the same.

interface Kept { id: number; position: Vec3; health: number; rotation?: Quat }
const good = (all: readonly number[]) => all.every(Number.isFinite);
/** The kept one, unless somebody outside the tick has spoilt that as well. */
const or = (was: number | undefined, else_: number) => (Number.isFinite(was) ? was! : else_), at = (was: Kept | undefined, start: Vec3): Vec3 => [...(was && good(was.position) ? was.position : start)];
/** Where everybody is at the start of the tick. The end of the tick before has seen to it that these are places. */
export const places = ({ s }: Game) => ({
  players: s.players.map((p): Kept => ({ id: p.id, position: [...p.position], health: p.health })),
  cars: s.vehicles.map((v): Kept => ({ id: v.id, position: [...v.position], health: v.health, rotation: [...v.rotation] })),
});
/** Told once for each of them. The lab counts it as a fault (tools/lab/rules.ts). */
function tell(g: Game, who: string, at: Vec3) {
  const key = 'broken/' + who;
  if (g.s.counters[key] !== undefined) return;
  g.s.counters[key] = g.s.time;
  g.events.push({ type: 'mission', id: g.mission.id, phase: key, at: [...at] });
}
export function finite(g: Game, before: ReturnType<typeof places>) {
  const { s } = g, start = g.mission.start;
  for (const id of g.world.course?.broken ?? []) tell(g, 'piece/' + id, start);
  for (const p of s.players) {
    const moves = good(p.position) && good(p.velocity);
    if (moves && Number.isFinite(p.health)) continue;
    const was = before.players.find((k) => k.id === p.id);
    if (!moves) {
      p.position = at(was, start);
      p.velocity = [0, 0, 0];
      // The line or the lip he was on may be what has no place.
      delete p.stunt;
    }
    if (!Number.isFinite(p.health)) p.health = or(was?.health, 100);
    tell(g, 'player/' + p.id, p.position);
  }
  for (const v of s.vehicles) {
    if (good(v.position) && good(v.velocity) && good(v.rotation) && Number.isFinite(v.speed) && Number.isFinite(v.yaw) && Number.isFinite(v.health)) continue;
    const was = before.cars.find((k) => k.id === v.id), [, y, , w] = (v.rotation = [...(was && good(was.rotation!) ? was.rotation! : ([0, 0, 0, 1] as Quat))]);
    v.position = at(was, start);
    v.velocity = [0, 0, 0];
    v.speed = v.driveSpeed = v.steer = v.wheelSpin = 0;
    delete v.slip;
    delete v.slide;
    if (!Number.isFinite(v.yaw)) v.yaw = 2 * Math.atan2(y, w);
    if (!Number.isFinite(v.health)) v.health = or(was?.health, 100);
    tell(g, 'car/' + v.id, v.position);
  }
}
