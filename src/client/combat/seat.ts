import type { Vec3 } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';

/** Where a fire of the simulation is drawn, and how large. `embers`: what fed it is gone, but whoever steps there still burns. */
export interface Seat { at: Vec3; size: number; embers: boolean; /** Half the width of the can it burns in. */ mouth?: number }

/** The wire rounds a position to a sixteenth of a metre. */
const SAME = 0.05;
/** So far down it has nothing to do with the fire any more, and nobody down there is burnt by it. */
const FAR = 6, BURST = 0.35;
/** Higher than this over the next thing below it a flame hangs. */
const HANGS = 1.2;
/** The one fire of a mission that burns for good on something only the stage knows: the signal tower of mission 16 (`SIGNAL` in its night.ts). */
export const DRAWN: readonly Vec3[] = [[-138.4, -4.2, 8]];

/** Cooking fires in cans, which only the stage knows, and how high their rim is. They stand on the ground there, and the flames come out over the rim. */
const cans: [x: number, y: number, z: number, rim: number][] = [], MOUTH = 0.27, TALL = 0.75;
export function inCans(list: readonly Vec3[], rim = 0.595): void { for (const [x, y, z] of list) if (!cans.some((c) => c[0] === x && c[2] === z)) cans.push([x, y, z, rim]); }

/**
 * The simulation lights every burning panel at its middle and with one and the same size, so a pole of five centimetres carried the
 * fire of a whole wall, and it burns on for seconds where the wood has long gone. It hurts and spreads from there, and that stays.
 * What one sees sits at the foot of what is left of the wood, is as large as what feeds it, and where nothing is left only embers lie.
 */
export class Seats {
  private world: World | null = null;
  /** The wooden panel at a place, -1 for a fire that somebody else lit. */
  private readonly panels = new Map<string, number>();
  private bursts: { at: Vec3; tick: number }[] = [];

  reset(): void { this.panels.clear(); this.bursts.length = 0; }

  /** Something full of oil has burst here. What it lights lies on the ground, however high up it was. */
  burst(at: Vec3, tick: number): void {
    this.bursts = this.bursts.filter((b) => tick - b.tick < 300 && tick >= b.tick);
    this.bursts.push({ at: [...at], tick });
  }

  /** null: nothing is left there that could burn, and nobody can come near it. `held`: something that is no part of the world stands there, a siege tower. */
  find(world: World | null, at: Vec3, radius: number, held?: (at: Vec3) => boolean): Seat | null {
    if (world !== this.world) { this.world = world; this.panels.clear(); }
    if (!world) return { at, size: radius, embers: false };
    const can = cans.find((c) => Math.hypot(c[0] - at[0], c[2] - at[2]) < 0.15 && Math.abs(c[1] - at[1]) < 1);
    // The renderer sets the foot of a flame a little deeper than it is told, and the coals lie a hand below the rim.
    if (can) { const size = Math.min(radius, TALL); return { at: [can[0], world.thingFloor(can[0], can[1], can[2]) + can[3] - 0.1 + 0.15 * size, can[2]], size, embers: false, mouth: MOUTH }; }
    const i = this.panel(world, at);
    if (i >= 0) {
      if (!world.active(i)) return this.fallen(world, at, true);
      const { center: c, half: h } = world.boxes[i].panel, [thin, thick, long] = [...h].sort((p, q) => p - q);
      // A pole or a rail feeds a flame a little wider than itself, however long it is. A wall feeds one of the size of its face.
      const size = Math.min(radius, 0.35 + 1.25 * Math.sqrt(thick * long), 0.25 + 1.5 * thin + 3 * Math.max(0, thick - 0.05));
      // What lies burns on top, what stands burns from its lower edge up, or from whatever has been heaped up before it. The renderer sets a flame a little into what burns.
      const y = h[1] < 0.5 ? c[1] + h[1] : 0.15 * size + Math.max(c[1] - h[1], Math.min(c[1], world.groundHeight(c[0], c[2], c[1])));
      return { at: [c[0], y, c[2]], size, embers: false };
    }
    if (this.bursts.some((b) => Math.hypot(b.at[0] - at[0], b.at[1] - at[1], b.at[2] - at[2]) < BURST)) {
      const fallen = this.fallen(world, at, false);
      return fallen && { ...fallen, size: radius };
    }
    // A mission lights its own on a siege tower, and those burn on for seven seconds after it has come down.
    if (at[1] - world.groundHeight(at[0], at[2], at[1] + 0.3) > HANGS && !held?.(at) && !DRAWN.some((d) => Math.hypot(d[0] - at[0], d[1] - at[1], d[2] - at[2]) < 0.5)) return this.fallen(world, at, true);
    return { at, size: radius, embers: false };
  }

  private fallen(world: World, at: Vec3, embers: boolean): Seat | null {
    // From a little above: a wreck that has been pushed over it burns on top.
    const y = world.groundHeight(at[0], at[2], at[1] + 0.3);
    return at[1] - y > FAR ? null : { at: [at[0], y, at[2]], size: 0.5, embers };
  }

  private panel(world: World, at: Vec3): number {
    const key = at.map((v) => Math.round(v * 16)).join();
    let found = this.panels.get(key);
    if (found === undefined) {
      found = -1;
      for (const i of world.around(at[0], at[2], 0.5)) {
        const { panel } = world.boxes[i], c = panel.center;
        if (panel.surface === 'wood' && Math.abs(c[0] - at[0]) < SAME && Math.abs(c[1] - at[1]) < SAME && Math.abs(c[2] - at[2]) < SAME) { found = i; break; }
      }
      if (this.panels.size > 500) this.panels.clear();
      this.panels.set(key, found);
    }
    return found;
  }
}
