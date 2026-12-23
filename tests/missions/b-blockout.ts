// Plain stand-ins for interiors that are still being modelled, built on the same frames the missions use.
// Ordinary buildings come from the real generator. Used by the bots and by b-look.mjs, never by the game.
import type { CompiledBuilding, Panel } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { makePanel } from '../../tools/city/buildings/builds.ts';
import { inferSupports } from '../../tools/city/buildings/support.ts';
import { loadCity } from '../../tools/city/buildings/compile.ts';
import { generate } from '../../tools/city/buildings/grammar.ts';
import { HALL, hall } from '../../content/missions/06-home-court/places.ts';
import { ROUND, round } from '../../content/missions/08-command-performance/places.ts';
import { TOWER, tower } from '../../content/missions/09-top-down/places.ts';

type Frame = { yaw: number; at(u: number, v: number, y: number): Vec3 };
type Given = Parameters<typeof makePanel>[0];
class Block {
  panels: Panel[] = [];
  frame: Frame;
  constructor(frame: Frame) { this.frame = frame; }
  add(p: Given) { this.panels.push(makePanel(p)); }
  /** A wall from a to b in frame coordinates. `gaps` are centres of 2 m doorways, in metres along it. */
  wall(a: [number, number], b: [number, number], y: number, h: number, o: { gaps?: number[]; build?: Panel['build']; storey?: number; kind?: Panel['kind']; window?: boolean; thick?: number } = {}) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / length, dv = (b[1] - a[1]) / length;
    const cuts = [0, ...(o.gaps ?? []).flatMap((g) => [g - 1.4, g + 1.4]), length];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const door = k % 2 === 1, from = cuts[k], to = cuts[k + 1], n = door ? 1 : Math.max(1, Math.round((to - from) / 4));
      for (let i = 0; i < n; i++) {
        const w = (to - from) / n, m = from + (i + 0.5) * w;
        this.add({
          kind: o.kind ?? 'wall', build: o.build ?? 'block', center: this.frame.at(a[0] + du * m, a[1] + dv * m, y + h / 2),
          half: [w / 2, h / 2, o.thick ?? 0.12], yaw: this.frame.yaw + Math.atan2(-dv, du), storey: o.storey ?? 0,
          opening: door ? [-1, -h / 2, 1, Math.min(h / 2 - 0.2, -h / 2 + 2.5)] : o.window && w > 2.4 ? [-1, -h / 2 + 1, 1, h / 2 - 0.5] : null,
        });
      }
    }
  }
  floor(u0: number, u1: number, v0: number, v1: number, y: number, storey = 0, hole?: (u: number, v: number) => boolean, size = 4, kind: Panel['kind'] = 'floor') {
    const nu = Math.max(1, Math.round((u1 - u0) / size)), nv = Math.max(1, Math.round((v1 - v0) / size)), w = (u1 - u0) / nu, d = (v1 - v0) / nv;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u = u0 + (i + 0.5) * w, v = v0 + (j + 0.5) * d;
      if (hole?.(u, v)) continue;
      this.add({ kind, build: 'slab', center: this.frame.at(u, v, y - 0.12), half: [w / 2, 0.12, d / 2], yaw: this.frame.yaw, storey });
    }
  }
  /** Straight flight whose foot is at (u, v) and which rises toward +u or -u. */
  stair(u: number, v: number, dir: 1 | -1, run: number, rise: number, y: number, width = 2.6, storey = 0) {
    const length = Math.hypot(run, rise);
    // Local z runs down the flight, so the top end is at local -z.
    this.add({ kind: 'stair', build: 'slab', center: this.frame.at(u + (dir * run) / 2, v, y + rise / 2 - 0.12), half: [width / 2, 0.12, length / 2 + 0.12], yaw: this.frame.yaw + (dir > 0 ? -Math.PI / 2 : Math.PI / 2), pitch: Math.atan2(rise, run), storey });
  }
  done(id: number, name: string, ground: number): CompiledBuilding {
    inferSupports(this.panels, ground);
    const min: Vec3 = [1e9, 1e9, 1e9], max: Vec3 = [-1e9, -1e9, -1e9];
    for (const p of this.panels) { const r = Math.hypot(...p.half); for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.center[k] - r); max[k] = Math.max(max[k], p.center[k] + r); } }
    return { id, name, hero: true, enterable: true, min, max, panels: this.panels };
  }
}

/** Concourse at the front, sunken-feeling bowl made of two banks of steps, gallery all round, loading door to the pit yard. */
export function arena(): CompiledBuilding {
  const b = new Block({ yaw: HALL.yaw, at: (u, v, y) => hall(u, v, y - HALL.floor) }), y = HALL.floor;
  b.floor(-31, 31, -52, 42, y, 0, undefined, 6);
  b.wall([-31, -52], [31, -52], y, 9, { gaps: [14, 31, 48] });
  b.wall([31, -52], [31, 42], y, 9, { gaps: [72] });
  b.wall([31, 42], [-31, 42], y, 9, { gaps: [31] });
  b.wall([-31, 42], [-31, -52], y, 9, { gaps: [30] });
  b.wall([-31, -36], [31, -36], y, 4.2, { gaps: [12, 31, 50] });
  // Banks: five long steps a side, low enough to climb.
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    const v = 0, u = side * (14 + i * 1.6);
    for (let k = -4; k <= 4; k++) b.add({ kind: 'floor', build: 'woodFloor', center: b.frame.at(u, v + k * 4.4, y + (i + 1) * 0.35), half: [0.82, 0.1, 2.2], yaw: b.frame.yaw });
  }
  for (const side of [-1, 1]) {
    b.stair(side * 24, side > 0 ? 34 : -28, side > 0 ? -1 : 1, 8.4, 4.4, y, 2.4);
    b.floor(side > 0 ? 24 : -31, side > 0 ? 31 : -24, -30, 38, y + 4.4, 1, undefined, 3.5);
  }
  b.floor(-24, 24, 32, 38, y + 4.4, 1, (u, v) => u > 14 && v < 36, 3);
  b.floor(-31, 31, -52, 42, y + 9.2, 2, undefined, 7, 'roof');
  for (const u of [-24, 24]) for (let v = -28; v <= 36; v += 8) b.add({ kind: 'column', build: 'steelColumn', center: b.frame.at(u, v, y + 2.1), half: [0.16, 2.1, 0.16], yaw: b.frame.yaw });
  return b.done(5, 'Strahan', y - 6);
}

/** Round shell, foyer ring, raked house, a deck you can walk under, and a catwalk. */
export function theatre(): CompiledBuilding {
  const y = ROUND.floor, b = new Block({ yaw: ROUND.yaw, at: (u, v, h) => round(u, v, h - y) });
  const ring = (r: number, h: number, doors: number[], n: number, build: Panel['build']) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, c = (Math.PI * 2) / n, open = doors.some((d) => Math.abs(Math.atan2(Math.sin(a - d), Math.cos(a - d))) < c * 0.51);
      const w = r * Math.tan(c / 2);
      b.add({ kind: 'wall', build, center: b.frame.at(Math.sin(a) * r, -Math.cos(a) * r, y + h / 2), half: [w + 0.05, h / 2, 0.15], yaw: b.frame.yaw - a, opening: open ? [-1.2, -h / 2, 1.2, -h / 2 + 2.6] : null });
    }
  };
  const P = Math.PI;
  b.floor(-26, 26, -26, 26, y, 0, (u, v) => Math.hypot(u, v) > 27.5, 4);
  ring(26, 8, [0, P / 2, P, -P / 2], 28, 'brick');
  ring(20, 8, [P * 0.86, -P * 0.86, P / 2, -P / 2, 0], 28, 'block');
  // Deck: 2.6 m up, open below, with two stairs from the house and two from the wings.
  b.floor(-10, 10, -15, -3, y + 2.6, 0, (u, v) => (Math.abs(u) < 1.8 && Math.abs(v + 9) < 1.8), 3.4);
  for (const u of [-10, -3.4, 3.4, 10]) for (const v of [-15, -9, -3]) b.add({ kind: 'column', build: 'woodPost', center: b.frame.at(u, v, y + 1.15), half: [0.12, 1.15, 0.12], yaw: b.frame.yaw });
  b.stair(-15.4, -5, 1, 5.4, 2.6, y, 2.4);
  b.stair(15.4, -5, -1, 5.4, 2.6, y, 2.4);
  b.stair(6.6, -9, -1, 5, 2.6, y, 1.6);
  // House: low steps rising away from the stage.
  for (let i = 0; i < 6; i++) b.add({ kind: 'floor', build: 'slab', center: b.frame.at(0, 6 + i * 1.8, y + 0.3 * (i + 1) - 0.1), half: [11 - i * 0.4, 0.1, 0.92], yaw: b.frame.yaw });
  // Catwalk over the front of the stage.
  b.floor(-16, 16, -1, 1.4, y + 6.4, 1, undefined, 4);
  b.stair(-16.4, 9.6, 1, 0.1, 0.1, y, 0.2);
  for (const u of [-16, -8, 8, 16]) b.add({ kind: 'column', build: 'steelColumn', center: b.frame.at(u, 0.2, y + 3.08), half: [0.12, 3.08, 0.12], yaw: b.frame.yaw });
  return b.done(106, 'Theatre', y - 3);
}

/** Eleven plates round a core with two stairs that swap ends, so each floor has to be crossed. */
export function kellam(): CompiledBuilding {
  const b = new Block({ yaw: TOWER.yaw, at: (u, v, y) => { const p = tower(u, v, 0); return [p[0], y, p[2]]; } });
  const { halfU: U, halfV: V, storey: H, base: y0, floors: N } = TOWER;
  for (let s = 0; s <= N; s++) {
    const y = y0 + s * H, east = s % 2 === 0;
    // The flight from s-1 to s lands here. Its well is the hole.
    const from = (s - 1) % 2 === 0 ? 1 : -1;
    const hole = (u: number, v: number) => s > 0 && Math.abs(v) < 2 && u * from > 5.9 && u * from < 14.2;
    b.floor(-U, U, -V, V, y, s, hole, 4, 'floor');
    if (s === N) { for (const [p, q] of [[[-U, -V], [U, -V]], [[U, -V], [U, V]], [[U, V], [-U, V]], [[-U, V], [-U, -V]]] as [number, number][][]) b.wall(p as [number, number], q as [number, number], y, 1.05, { kind: 'parapet', build: 'concrete', storey: s }); break; }
    const doors = s === 0 ? { gaps: [U] } : {};
    b.wall([-U, -V], [U, -V], y, H - 0.24, { window: true, build: 'tiltUp', storey: s, ...doors });
    b.wall([U, V], [-U, V], y, H - 0.24, { window: true, build: 'tiltUp', storey: s, ...doors });
    b.wall([U, -V], [U, V], y, H - 0.24, { window: true, build: 'tiltUp', storey: s });
    b.wall([-U, V], [-U, -V], y, H - 0.24, { window: true, build: 'tiltUp', storey: s });
    // Core walls between the wells, and one partition a side with a door that moves from floor to floor.
    b.wall([-5, -2.4], [5, -2.4], y, H - 0.24, { build: 'concrete', storey: s });
    b.wall([5, 2.4], [-5, 2.4], y, H - 0.24, { build: 'concrete', storey: s });
    const shift = (s % 3) * 3;
    b.wall([-2 + shift, -V], [-2 + shift, -2.4], y, H - 0.24, { gaps: [4], build: 'drywall', kind: 'partition', storey: s });
    b.wall([2 - shift, 2.4], [2 - shift, V], y, H - 0.24, { gaps: [5], build: 'drywall', kind: 'partition', storey: s });
    for (const u of [-12, 12]) for (const v of [-8, 8]) b.add({ kind: 'column', build: 'concrete', center: b.frame.at(u, v, y + (H - 0.24) / 2), half: [0.3, (H - 0.24) / 2, 0.3], yaw: b.frame.yaw, storey: s });
    const dir = east ? 1 : -1;
    b.stair(dir * 14, 0, -dir as 1 | -1, 8, H, y, 3, s);
  }
  return b.done(75, 'Kellam', y0 - 4);
}

let city: Promise<Awaited<ReturnType<typeof loadCity>>> | undefined;
/** Everything within `radius` of the given points, with stand-ins in place of buildings that will be modelled. */
export async function surroundings(points: Vec3[], radius: number): Promise<CompiledBuilding[]> {
  const { buildings, middles, site } = await (city ??= loadCity());
  const blocks = new Map([['c38384', arena], ['c25905', theatre], ['c32979', kellam]]), out: CompiledBuilding[] = [];
  buildings.forEach((b, i) => {
    if (b.underground || !points.some((p) => Math.hypot(p[0] - middles[i][0], p[2] - middles[i][1]) < radius)) return;
    out.push(blocks.get(b.id)?.() ?? generate(b, i, site(i)).building);
  });
  return out;
}
