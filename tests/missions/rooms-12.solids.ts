import { writeFileSync } from 'node:fs';
import type { Vec3 } from '../../src/shared/types.ts';
import { layout, shapeOf, FLOORS, HOUSE, type KindName } from '../../src/client/stage/missions/12-rooms.ts';
import { floorOf, outside } from './rooms-12.ways.ts';

// The furniture of mission 12 is only drawn. This is the list of what a body would bump into, for the author, who alone can make it solid:
// a box for each thing, centre and half sizes in metres of the city, its angle about the upright axis in radians, floor by floor.
//   node --experimental-strip-types tests/missions/rooms-12.solids.ts      writes rooms-12.solids.json again
export const SOLIDS = new URL('./rooms-12.solids.json', import.meta.url).pathname;
/** No box for what one steps over, pushes aside or would only touch with a sleeve. */
const SOFT = new Set<KindName>(['guide', 'broom', 'ladder', 'coats', 'pans', 'rolls', 'stool', 'flourSack', 'sacks', 'pile', 'pileB', 'shelfDown', 'bench', 'copy']);
export interface Solid { kind: KindName; center: Vec3; half: Vec3; yaw: number }
export function solids(): Solid[][] {
  const out: Solid[][] = FLOORS.map(() => []), n = (v: number) => Math.round(v * 1000) / 1000;
  for (const o of layout()) {
    const g = shapeOf(o.kind); g.computeBoundingBox(); const { min, max } = g.boundingBox!, k = floorOf(o.at[1]);
    if (SOFT.has(o.kind) || o.pitch || k < 0 || Math.abs(o.at[1] - FLOORS[k]) > 0.1 || max.y * o.size < 0.42) continue;
    const c = [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2].map((v) => v * o.size), s = Math.sin(o.yaw), q = Math.cos(o.yaw);
    out[k].push({ kind: o.kind, center: outside([o.at[0] + c[0] * q + c[2] * s, o.at[1] + c[1], o.at[2] - c[0] * s + c[2] * q]).map(n) as Vec3, half: [max.x - min.x, max.y - min.y, max.z - min.z].map((v) => n((v / 2) * o.size)) as Vec3, yaw: n(o.yaw + HOUSE.yaw) });
  }
  return out;
}
export const written = (): string => `[\n${solids().map((f) => ` [\n${f.map((o) => '  ' + JSON.stringify(o)).join(',\n')}\n ]`).join(',\n')}\n]\n`;
if (process.argv[1]?.endsWith('rooms-12.solids.ts')) { writeFileSync(SOLIDS, written()); console.log(solids().map((f, i) => `${i + 1}: ${f.length}`).join(', ')); }
