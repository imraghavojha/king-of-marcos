// Every awning of the city as a simple sloped roof, for the camera: src/client/core/awnings.json.
//
//   node --experimental-strip-types tools/city/awnings.ts          after the city or a shop on the Square was built again
//
// One row each: x, y, z in the middle of its edge at the wall, yaw (the street is at -z), half its width, how far it reaches
// out, how far it slopes down until there, and how far cloth hangs below that. A market stall has one number more: how far
// from that edge the middle of its counter is. Its roof is there as long as the counter is. Metres of the world.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Vec3 } from '../../src/shared/types.ts';
import { heroId, INDEX_PATH, loadCityIndex, loadCityTile, setPanels, tilePath } from '../../src/shared/city-load.ts';
import { PARTS, readLooks } from '../../src/client/world/buildings/look.ts';
import { Frame } from '../../src/client/world/buildings/mesh.ts';

export type Row = [x: number, y: number, z: number, yaw: number, half: number, deep: number, drop: number, hang: number, counter?: number];
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), HEROES = join(ROOT, 'tools/city/heroes');
const TILES = join(ROOT, 'assets/built', dirname(tilePath('x')));
const tidy = (r: number[]) => r.map((v, i) => +v.toFixed(i === 3 ? 3 : 2)) as Row;

/** From the ordinary buildings, whose fittings are entries in their tile. */
export function ordinary(names = readdirSync(TILES).filter((f) => f.endsWith('.bin')).map((f) => f.slice(0, -4)).sort()): Row[] {
  const rows: Row[] = [], kind = PARTS.indexOf('awning');
  for (const name of names) {
    const bytes = readFileSync(join(ROOT, 'assets/built', tilePath(name))), tile = loadCityTile(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer), { looks } = readLooks(tile.extra);
    tile.buildings.forEach((b, i) => {
      if (looks[i].hero) return;
      for (const [k, panel, x, y, z, a, h, d] of looks[i].parts) {
        if (k !== kind) continue;
        const p = b.panels[panel], at = Frame.of(p).point(x, y + h, z);
        rows.push(tidy([...at, p.yaw, a / 2, d, h, 0.24]));
      }
    });
  }
  return rows;
}

/** The stalls of the market on the courthouse lawn: heroes/square-kit/furnish.py, `stall`. The counter is in the plan, its roof is only drawn. */
export function stalls(): Row[] {
  const index = loadCityIndex(JSON.parse(readFileSync(join(ROOT, 'assets/built', INDEX_PATH), 'utf8'))), id = heroId(index, 'courthouse'), set = new Set(setPanels(index, 'courthouse', 'market')), rows: Row[] = [];
  const bytes = readFileSync(join(ROOT, 'assets/built', tilePath(index.buildings[id].tile))), tile = loadCityTile(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  for (const b of tile.buildings) if (b.id === id) b.panels.forEach((p, i) => {
    // The barrels and crates beside them belong to the same set.
    if (!set.has(i) || Math.abs(p.half[0] - 1.3) > 0.02) return;
    const top = p.center[1] + p.half[1]; rows.push(tidy([p.center[0] + Math.sin(p.yaw), top + 1.7, p.center[2] + Math.cos(p.yaw), p.yaw, 1.45, 2.15, 0.41, 0.22, 1]));
  });
  return rows;
}

const SIZE: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
/** From the shops on the Square, which are finished models with named pieces. */
export function shops(): Row[] {
  const rows: Row[] = [];
  for (const slug of readdirSync(HEROES).filter((s) => s.startsWith('square-') && existsSync(join(HEROES, s, 'model.glb')) && existsSync(join(HEROES, s, 'hero.json'))).sort()) {
    const data = readFileSync(join(HEROES, slug, 'model.glb')), view = new DataView(data.buffer, data.byteOffset, data.length), length = view.getUint32(12, true), body = 28 + length;
    const doc = JSON.parse(data.toString('utf8', 20, 20 + length)), info = JSON.parse(readFileSync(join(HEROES, slug, 'hero.json'), 'utf8')) as { origin: Vec3; yaw: number };
    const parent = new Map<number, number>();
    doc.nodes.forEach((n: { children?: number[] }, k: number) => n.children?.forEach((c) => parent.set(c, k)));
    const c = Math.cos(info.yaw), s = Math.sin(info.yaw);
    doc.nodes.forEach((node: { name?: string; mesh?: number }, k: number) => {
      if (!/^awning\.\d+$/.test(node.name ?? '') || node.mesh === undefined) return;
      const points: Vec3[] = [];
      for (const { attributes } of doc.meshes[node.mesh].primitives) {
        const a = doc.accessors[attributes.POSITION], v = doc.bufferViews[a.bufferView], at = body + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), one = SIZE[a.componentType], step = v.byteStride ?? one * 3;
        const get = (o: number) => { const q = a.componentType === 5126 ? view.getFloat32(o, true) : one === 2 ? (a.componentType === 5122 ? view.getInt16(o, true) : view.getUint16(o, true)) : a.componentType === 5120 ? view.getInt8(o) : view.getUint8(o); return a.normalized ? Math.max(-1, q / (2 ** (one * 8 - (a.componentType % 2 ? 0 : 1)) - 1)) : q; };
        for (let i = 0; i < a.count; i++) {
          let p: Vec3 = [get(at + i * step), get(at + i * step + one), get(at + i * step + 2 * one)];
          for (let n: number | undefined = k; n !== undefined; n = parent.get(n)) p = placed(doc.nodes[n], p);
          points.push([p[0] * c + p[2] * s + info.origin[0], p[1] + info.origin[1], p[2] * c - p[0] * s + info.origin[2]]);
        }
      }
      rows.push(roof(points));
    });
  }
  return rows;
}
function placed(n: { matrix?: number[]; translation?: Vec3; rotation?: number[]; scale?: Vec3 }, [x, y, z]: Vec3): Vec3 {
  if (n.matrix) { const m = n.matrix; return [0, 1, 2].map((r) => m[r] * x + m[r + 4] * y + m[r + 8] * z + m[r + 12]) as Vec3; }
  const [sx, sy, sz] = n.scale ?? [1, 1, 1], [a, b, c, w] = n.rotation ?? [0, 0, 0, 1], t = n.translation ?? [0, 0, 0], p = [x * sx, y * sy, z * sz];
  const u = [2 * (b * p[2] - c * p[1]), 2 * (c * p[0] - a * p[2]), 2 * (a * p[1] - b * p[0])];
  return [p[0] + w * u[0] + b * u[2] - c * u[1] + t[0], p[1] + w * u[1] + c * u[0] - a * u[2] + t[1], p[2] + w * u[2] + a * u[1] - b * u[0] + t[2]];
}
/** It is highest at the wall and hangs lowest over the street. */
function roof(points: Vec3[]): Row {
  const top = Math.max(...points.map((p) => p[1])), low = Math.min(...points.map((p) => p[1])), mean = (of: Vec3[]) => [0, 2].map((k) => of.reduce((n, p) => n + p[k], 0) / of.length);
  const [wx, wz] = mean(points.filter((p) => p[1] > top - 0.05)), [sx, sz] = mean(points.filter((p) => p[1] < low + 0.12)), far = Math.hypot(sx - wx, sz - wz), ox = (sx - wx) / far, oz = (sz - wz) / far;
  const out = points.map((p) => (p[0] - wx) * ox + (p[2] - wz) * oz), side = points.map((p) => (p[0] - wx) * -oz + (p[2] - wz) * ox), a = Math.min(...side), b = Math.max(...side), deep = Math.max(...out);
  // Where the slope ends and the cloth hangs straight down.
  const edge = Math.max(...points.filter((_, i) => out[i] > deep - 0.03).map((p) => p[1]));
  return tidy([wx - (oz * (a + b)) / 2, top, wz + (ox * (a + b)) / 2, Math.atan2(-ox, -oz), (b - a) / 2, deep, top - edge, edge - low]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = ordinary(), b = shops(), c = stalls();
  // The models of the Square are not in the repository. Written without them on 24 December, the list lost the awnings of 29 shops, and the lens stood in them.
  if (!b.length) throw new Error('The models of the shops on the Square are not in this checkout (tools/city/heroes/square-*/model.glb). Nothing written.');
  writeFileSync(join(ROOT, 'src/client/core/awnings.json'), JSON.stringify([...a, ...b, ...c]).replaceAll('],[', '],\n[') + '\n');
  console.log(`${a.length} on ordinary buildings, ${b.length} on the Square, ${c.length} stalls`);
  for (const r of [...a.slice(0, 3), ...b.slice(0, 6), ...c]) console.log(r.join(' '));
}
