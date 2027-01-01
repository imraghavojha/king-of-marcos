// Something solid stands close to him. Where the game has him he is never inside of it, but what is drawn reaches further than that place: a man who goes down lies 65 cm
// before it with his head and as far behind it with his legs, and under a blow he steps and leans away from it. Recorded falls know no walls. One rule for everybody and every
// wall, locker, rack and car; the last word on a part that is in one all the same has physical/rests.ts.
import type { Vec3, VehicleState } from '../../../shared/types.ts';
import type { World } from '../../../sim/world.ts';
import { wallAt } from '../players/clear.ts';
import { clamp, wrap } from '../players/maths.ts';

/** Metres he takes on the ground, before and behind the place where the game has him, with the thickness of a head. */
const FORE = 0.82, REAR = 0.72;
/** Ways he may go down, radians from where he looks, the nearest first; what a radian costs against a metre that is missing. */
const WAYS = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.2, -2.2, 2.7, -2.7, Math.PI], COSTS = 0.12;
/** Radians a second he turns while he goes down, and seconds until he asks again: he crawls on, and a door opens. */
const TURNS = 3.4, AGAIN = 0.3;
/** Heights at which a wall is asked for: lying, on his knees, and as high as his head passes on its way down. */
const LOW = [0.3, 0.65, 1.05], HIGH = [0.9, 1.45];
const from: Vec3 = [0, 0, 0], way: Vec3 = [0, 0, 0], normal: Vec3 = [0, 0, 0];
type Cars = readonly VehicleState[] | undefined;
function free(world: World, cars: Cars, at: Readonly<Vec3>, yaw: number, limit: number, heights: readonly number[]) {
  let d = limit; way[0] = -Math.sin(yaw); way[1] = 0; way[2] = -Math.cos(yaw); for (const h of heights) { from[0] = at[0]; from[1] = at[1] + h; from[2] = at[2]; d = Math.min(d, wallAt(world, cars, from, way, d, normal)); } return d;
}

export class Room {
  /** Radians he lies turned away from where he looks. */ off = 0; private to = 0; private next = 0;
  forget() { this.off = this.to = this.next = 0; }
  /** Once for every picture. `lies`: he goes down or is down. `aims`: the gun has to point where he looks, so he lies that way and is moved instead. Returns by how much he turns in this one. */
  step(dt: number, lies: boolean, aims: boolean, yaw: number, at: Readonly<Vec3>, world: World | null, cars: Cars): number {
    if (!lies || aims || !world?.ray) { this.to = 0; this.next = 0; }
    else if ((this.next -= dt) <= 0) {
      this.next = AGAIN; const lacks = (o: number) => Math.max(0, FORE - free(world, cars, at, yaw + o, FORE, LOW)) + Math.max(0, REAR - free(world, cars, at, yaw + o + Math.PI, REAR, LOW));
      // What he lies in already has the advantage: he does not turn to and fro between two that are as good.
      let best = this.to, least = lacks(this.to) + COSTS * Math.abs(this.to) - 0.08; for (const o of WAYS) { if (COSTS * Math.abs(o) >= least) continue; const c = lacks(o) + COSTS * Math.abs(o); if (c < least) { least = c; best = o; } } this.to = best;
    }
    const was = this.off; this.off = wrap(was + clamp(wrap(this.to - was), -TURNS * dt, TURNS * dt)); if (!this.to && Math.abs(this.off) < 1e-4) this.off = 0; return wrap(this.off - was);
  }
}
/** Metres to the nearest solid thing at the height of his chest and his head, asked all round, at most `limit`. */
export function narrow(world: World | null, cars: Cars, at: Readonly<Vec3>, limit: number): number {
  let d = limit; if (world?.ray) for (let i = 0; i < 12; i++) d = Math.min(d, free(world, cars, at, (i / 12) * Math.PI * 2, d, HIGH)); return d;
}
