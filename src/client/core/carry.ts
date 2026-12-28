import type { Snapshot, Vec3 } from '../../shared/types.ts';
import type { WorldQuery } from './context.ts';

// A mission or a big moment puts somebody back among the others. A short cover hides a jump. But where it is only a step or two, up a
// ledge he has slipped from or back from an edge, black in the middle of the biggest moment looks like a fault. So over a short and open way he is seen
// making that step, up first and then across, no faster than a man runs, and the lens comes along and turns with him. Further than that nobody flies
// through the air (docs/CONTACT.md). Only the picture. In the simulation he is there at once.

/** Metres: further than that it is no step any more. */
const FAR = 3.5;
const smooth = (t: number) => t * t * (3 - 2 * t);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Whether he is fetched in the open picture, or it has to close. */
export const seen = (from: Vec3, to: Vec3, world: Pick<WorldQuery, 'raycast'> | null, breach = false) => (breach || Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) <= FAR) && free(from, to, world);

/** Total time including the fade. An open step never needs a cover. */
export const coverMs = (open: boolean, breach: boolean, elapsed = Infinity) => open || (breach && elapsed < 2000) ? 0 : breach ? 150 : 420;

/** A whole group stranded outside the rampart. The signal precedes the return by
 * twelve ticks. Stay closed until the new view and its first inputs agree. */
export function rampartFade(s: Pick<Snapshot, 'tick' | 'told'>, alpha: number) {
  const start = s.told?.find((cue) => cue.id === 'breach/return')?.at;
  if (start === undefined) return 0;
  const age = s.tick + alpha - start;
  // The first corrected view can be followed by one stale input under load.
  // Keep both 350 ms fades and wait two more ticks before opening.
  return smooth(Math.max(0, Math.min(1, age / 10.5, (29 - age) / 10.5)));
}

export class Carry {
  private readonly last: Vec3 = [0, 0, 0];
  private known = false;
  private asked: { yaw: number | null } | null = null;
  private way: { from: Vec3; t: number; secs: number; turn: number; done: number; pitch: number } | null = null;
  private readonly out: Vec3 = [0, 0, 0];
  /** He has been put somewhere and looks that way now, or where he looked before (null). What it looks like is decided in `show`, when it is known where he is. */
  ask(yaw: number | null) { if (yaw !== null || !this.asked) this.asked = { yaw }; }
  /** A checkpoint: everything is another moment, and nobody is fetched out of the old one. */
  forget() { this.known = false; this.way = null; }

  /**
   * Where he is seen, from `at`, where the picture would have him. `place` is where he really is by now, or null if he sits in something. `view` is turned with him. False in `open`: the way is too far or goes through something, so the picture has
   * to close over it; then he is there, and looks that way, at once.
   */
  show(dt: number, at: Vec3, place: Vec3 | null, view: { yaw: number; pitch: number }, world: Pick<WorldQuery, 'raycast'> | null, breach = false): { at: Vec3; open: boolean } {
    let open = true;
    if (this.asked) {
      const yaw = this.asked.yaw ?? view.yaw, turns = this.asked.yaw !== null, turn = wrap(yaw - view.yaw), far = place ? Math.hypot(place[0] - this.last[0], place[1] - this.last[1], place[2] - this.last[2]) : 0;
      this.asked = null;
      open = this.known && !!place && seen(this.last, place, world, breach);
      if (!open) {
        // A missing endpoint is not proof of an obstruction. Skip the move and its cover.
        if (breach && (!this.known || !place || !world)) open = true;
        this.way = null; if (turns) { view.yaw = yaw; view.pitch = 0; }
      }
      // Some missions say it in every tick as long as they hold him. He is on his way already, and only the turn is new.
      else if (this.way && this.way.done < 0.95) { const left = 1 - this.way.done; this.way.turn = turn / left; this.way.pitch = turns ? view.pitch / left : 0; }
      else this.way = { from: [...this.last], t: 0, secs: Math.max(0.2 + far * 0.1, Math.min(0.5, Math.abs(turn) * 0.16)), turn, done: 0, pitch: turns ? view.pitch : 0 };
    }
    const { way, out } = this;
    out[0] = at[0]; out[1] = at[1]; out[2] = at[2];
    if (way) {
      way.t += dt / way.secs;
      const k = Math.min(1, way.t), s = smooth(k), up = at[1] > way.from[1], high = smooth(Math.min(1, up ? k / 0.65 : Math.max(0, (k - 0.35) / 0.65))), flat = smooth(up ? Math.max(0, (k - 0.2) / 0.8) : Math.min(1, k / 0.8));
      // Where he is goes on meanwhile: he walks, or what he stands on moves.
      out[0] = way.from[0] + (at[0] - way.from[0]) * flat;
      out[1] = way.from[1] + (at[1] - way.from[1]) * high;
      out[2] = way.from[2] + (at[2] - way.from[2]) * flat;
      // A share of the turn in each picture, so his own hand on the mouse still counts.
      view.yaw += way.turn * (s - way.done);
      view.pitch -= way.pitch * (s - way.done);
      way.done = s;
      if (k >= 1) this.way = null;
    }
    this.last[0] = out[0]; this.last[1] = out[1]; this.last[2] = out[2];
    this.known = true;
    return { at: out, open };
  }
}
/** Up, across, down: is there room for a body? From both ends, for a ray that begins inside of something does not see it. */
function free(a: Vec3, b: Vec3, world: Pick<WorldQuery, 'raycast'> | null) {
  if (!world) return false;
  const top = Math.max(a[1], b[1]), places: Vec3[] = [a, [a[0], top, a[2]], [b[0], top, b[2]], b];
  for (const h of [0.5, 1.5]) for (let i = 0; i < 3; i++) for (const [p, q] of [[places[i], places[i + 1]], [places[i + 1], places[i]]]) {
    const d: Vec3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d);
    if (l < 0.05) continue;
    if (world.raycast([p[0], p[1] + h, p[2]], [d[0] / l, d[1] / l, d[2] / l], l)) return false;
  }
  return true;
}
