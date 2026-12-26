import type { Vec3 } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import all from './awnings.json' with { type: 'json' };

/**
 * Awnings, for the lens. The world does not know them: bullets, feet and rays go through cloth. A camera that does the same
 * stands in it, and the picture is red canvas. `awnings.json` has every awning of the city as a sloped roof with a hanging
 * edge (tools/city/awnings.ts writes it). Here the lens ducks: it stays under the cloth, and it sees the player from under the
 * edge. It begins to sink before it gets there, so nothing jumps.
 */
export interface Awning { x: number; y: number; z: number; /** Along the wall, and out to the street. */ ux: number; uz: number; ox: number; oz: number; half: number; deep: number; drop: number; /** The lowest cloth. */ low: number;
  /** The roof of a market stall: the middle of the counter under it. It is there as long as that is, and in a mission without the market it is not. */ over: Vec3 | null }
const CELL = 8, REACH = 5,
  /** Lens below the sloping cloth, and below its lower edge. */
  UNDER = 0.7, EDGE = 0.4,
  /** How much higher it may stand for each metre: under the cloth, and outside while it comes nearer. */
  RISE = 0.1, SINK = 1,
  /** So far beside it the player no longer counts as under it. */
  BESIDE = 2.4,
  /** It never goes further below the player's shoulder than this. A very low awning then stops it instead. */
  KNEEL = 0.45,
  /** Metres it sinks at most for each metre it is away from him. */
  STOOPS = 0.9,
  /** His feet below the point the lens turns about. */
  FEET = 1.5,
  /** The board of a stall below the upper edge of its roof (tools/city/heroes/square-kit/furnish.py, stall). */
  COUNTER = 1.7;

export class Awnings {
  private readonly cells = new Map<string, Awning[]>();
  constructor(rows: readonly (readonly number[])[] = all as number[][]) {
    for (const [x, y, z, yaw, half, deep, drop, hang, counter] of rows) {
      const ox = -Math.sin(yaw), oz = -Math.cos(yaw), a: Awning = { x, y, z, ux: -oz, uz: ox, ox, oz, half, deep, drop, low: y - drop - hang, over: counter === undefined ? null : [x + ox * counter, y - COUNTER, z + oz * counter] };
      const far = Math.hypot(half, deep) + REACH, cx = x + (ox * deep) / 2, cz = z + (oz * deep) / 2;
      for (let i = Math.floor((cx - far) / CELL); i <= Math.floor((cx + far) / CELL); i++) for (let k = Math.floor((cz - far) / CELL); k <= Math.floor((cz + far) / CELL); k++) {
        const key = i + ',' + k, list = this.cells.get(key);
        if (list) list.push(a); else this.cells.set(key, [a]);
      }
    }
  }
  near(x: number, z: number): readonly Awning[] { return this.cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) ?? []; }

  /** Is this place in the cloth or in its hanging edge? */
  at(p: Readonly<Vec3>, thick = 0.06, world: World | null = null): boolean {
    for (const a of this.near(p[0], p[2])) { const [u, o] = place(a, p); if (Math.abs(u) > a.half + thick || o < 0 || o > a.deep + thick || !hung(a, world)) continue; if (Math.abs(p[1] - cloth(a, o)) < thick || (o > a.deep - thick && p[1] > a.low && p[1] < cloth(a, o))) return true; } return false;
  }
  /**
   * Moves the lens out of the cloth. `from` is the point it turns about, beside the player's head, `lens` where it would stand.
   * Changes `lens` and returns whether it did. Call it last, when the place is known.
   */
  duck(from: Readonly<Vec3>, lens: Vec3, world: World | null = null): boolean {
    let most = Infinity;
    for (const a of this.near(lens[0], lens[2])) if (hung(a, world)) most = Math.min(most, ceiling(a, from, lens));
    // Right behind him it cannot sink: from there his arm would lie over the crosshair.
    most = Math.max(most, lens[1] - STOOPS * Math.hypot(lens[0] - from[0], lens[2] - from[2]));
    if (!(most < lens[1] - 1e-6)) return false;
    const least = from[1] - KNEEL;
    if (most < least) {
      // Not even kneeling is enough. As far towards the player as it takes to look past it.
      const t = Math.max(0.12, Math.min(1, (from[1] - most) > 0.01 ? KNEEL / (from[1] - most) : 1));
      lens[0] = from[0] + (lens[0] - from[0]) * t;
      lens[2] = from[2] + (lens[2] - from[2]) * t;
      most = least;
    }
    lens[1] = most;
    return true;
  }
}

/** A market can be cleared away, and a stall can be broken: then its roof is gone too. */
function hung({ over }: Awning, world: World | null): boolean {
  if (!over || !world?.boxes) return true;
  const i = world.ray(over[0], over[1] + 0.25, over[2], 0, -1, 0, 0.5); return i >= 0 && world.distance < 0.5;
}
/** Where a point is: along the wall, and out from it. */
const place = (a: Awning, p: Readonly<Vec3>): [number, number] => { const x = p[0] - a.x, z = p[2] - a.z; return [x * a.ux + z * a.uz, x * a.ox + z * a.oz]; };
const cloth = (a: Awning, out: number) => a.y - (a.drop * Math.max(0, Math.min(a.deep, out))) / a.deep;
/** Metres outside its outline, seen from above. 0 under it. Behind the wall it is soon over. */
const away = (a: Awning, u: number, o: number) => Math.hypot(Math.max(0, Math.abs(u) - a.half), Math.max(0, o - a.deep), Math.max(0, -o) * 3);
/** How high the lens may stand because of this one. Everything in it changes gradually, whoever moves. */
function ceiling(a: Awning, from: Readonly<Vec3>, lens: Readonly<Vec3>): number {
  const [u, o] = place(a, lens), [pu, po] = place(a, from), edge = a.low - EDGE;
  // His feet are up there: that is another floor. Who only jumps beside it or under it stays below, or the lens would go up through the cloth with him and down again.
  const above = (from[1] - FEET - cloth(a, po)) / 0.5; if (above >= 1) return Infinity;
  const low = under(a, u, o, pu, po, edge, lens); return above > 0 ? low + Math.max(0, lens[1] - low) * above : low;
}
function under(a: Awning, u: number, o: number, pu: number, po: number, edge: number, lens: Readonly<Vec3>): number {
  const outside = away(a, u, o);
  if (!outside) return Math.min(cloth(a, o) - UNDER, edge + Math.min(a.half - Math.abs(u), a.deep - o) * RISE);
  // As long as the player is under it the lens stays low, or the hanging edge is in the middle of the picture. Beside it he
  // has more and more air above him.
  const free = Math.min(lens[1], edge + outside * SINK), low = Math.min(lens[1], edge + outside * RISE), k = Math.max(0, 1 - away(a, pu, po) / BESIDE);
  return free + (low - free) * k * k * (3 - 2 * k);
}
let city: Awnings | undefined;
/** The awnings of the whole town. Built when somebody first asks. */
export const awnings = () => (city ??= new Awnings());
