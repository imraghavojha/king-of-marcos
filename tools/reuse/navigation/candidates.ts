// Experiment D: a navmesh of the real level, by recast-navigation 0.44 (WebAssembly) and by navcat 0.5 (JavaScript).
// The packages lie outside the repository: NAV_PKG=<folder with node_modules>.
import { performance } from 'node:perf_hooks';
import type { World } from '../../../src/sim/world.ts';
import { Mesh, panel, solids } from './level.ts';

type Any = any;
export type P3 = [number, number, number];
const PKG = (process.env.NAV_PKG ?? '/tmp/reuse-d/pkg') + '/node_modules/';
export interface Options { /** Metres a voxel, across and up. */ cs: number; ch: number; radius: number; height: number; climb: number; slope: number; tile: number; error: number; edge: number; region: number; detail: number }
export const MAN: Options = { cs: 0.1, ch: 0.05, radius: 0.41, height: 1.7, climb: 0.41, slope: +(process.env.SLOPE ?? 50), tile: 149, error: 1.1, edge: 12, region: 0.5, detail: 6 };

export interface Candidate {
  name: string; o: Options; size: number;
  /** Builds one tile again from what stands there now. The answer: milliseconds of the library alone. */
  tile(tx: number, tz: number, m: Mesh): number;
  /** Corners of the way, or nothing if it does not get there. */
  way(a: P3, b: P3): P3[] | null;
  polys(): number;
  bytes(): number;
  raw: Any;
}
/** Boxes by squares, so that a tile does not look at the whole town. */
export class Cut {
  private by = new Map<string, number[]>();
  readonly w: World; readonly size: number; readonly edge: number;
  constructor(w: World, size: number, edge: number) {
    this.w = w; this.size = size; this.edge = edge;
    const n = w.bounds.length / Math.max(1, w.boxes.length);
    for (let i = 0; i < w.boxes.length; i++) {
      const r = Math.sqrt(w.bounds[i * n + 2]) + edge, x = w.bounds[i * n], z = w.bounds[i * n + 1];
      for (let a = Math.floor((x - r) / size); a <= Math.floor((x + r) / size); a++) for (let b = Math.floor((z - r) / size); b <= Math.floor((z + r) / size); b++) {
        const k = a + ',' + b, l = this.by.get(k);
        if (l) l.push(i); else this.by.set(k, [i]);
      }
    }
  }
  mesh(tx: number, tz: number, cars = true) {
    const { w, size: s, edge: e } = this, boxes = w.boxes;
    // solids() without the panels, then only those of this tile.
    w.boxes = [];
    let m: Mesh;
    try { m = solids(w, tx * s - e, tz * s - e, tx * s + s + e, tz * s + s + e, cars); } finally { w.boxes = boxes; }
    for (const i of this.by.get(tx + ',' + tz) ?? []) if (w.active(i)) panel(w, m, i);
    return m;
  }
}
const heights = (p: number[]) => { let a = 1e9, b = -1e9; for (let i = 1; i < p.length; i += 3) { if (p[i] < a) a = p[i]; if (p[i] > b) b = p[i]; } return [a - 1, b + 3]; };

export async function recast(tiles: [number, number][], o = MAN): Promise<Candidate> {
  const core: Any = await import(PKG + '@recast-navigation/core/dist/index.mjs'), gen: Any = await import(PKG + '@recast-navigation/generators/dist/index.mjs');
  await core.init();
  const size = o.tile * o.cs, X = Math.min(...tiles.map((t) => t[0])), Z = Math.min(...tiles.map((t) => t[1])), nm = new core.NavMesh(), sizes = new Map<string, number>();
  const LOW = -200;
  nm.initTiled(core.NavMeshParams.create({ orig: { x: X * size, y: LOW, z: Z * size }, tileWidth: size, tileHeight: size, maxTiles: 1 << 11, maxPolys: 1 << 11 }));
  const base = { ...gen.tiledNavMeshGeneratorConfigDefaults, cs: o.cs, ch: o.ch, tileSize: o.tile, walkableRadius: Math.ceil(o.radius / o.cs - 1e-6), walkableHeight: Math.ceil(o.height / o.ch), walkableClimb: Math.floor(o.climb / o.ch + 1e-6),
    walkableSlopeAngle: o.slope, maxSimplificationError: o.error, maxEdgeLen: Math.round(o.edge / o.cs), minRegionArea: Math.round(o.region / o.cs), mergeRegionArea: 20, detailSampleDist: o.detail, detailSampleMaxError: 1 };
  const ctx = new core.RecastBuildContext();
  let query: Any;
  return {
    name: 'recast', o, size, raw: { core, gen, nm, query: () => (query ??= new core.NavMeshQuery(nm, { maxNodes: 8192 })) },
    tile(tx, tz, m) {
      const t0 = performance.now(), V = new core.VerticesArray(), T = new core.TrianglesArray(), chunky = new core.RecastChunkyTriMesh(), [a, b] = heights(m.positions);
      V.copy(m.positions); T.copy(m.indices);
      chunky.init(V, T, m.indices.length / 3, 256);
      const { config } = gen.buildTiledNavMeshRcConfig({ recastConfig: base, navMeshBounds: [[0, a, 0], [size, b, size]] });
      const r = gen.generateTileNavMeshData(V, T, config, chunky, { x: tx - X, y: tz - Z, bmin: [tx * size, a, tz * size], bmax: [tx * size + size, b, tz * size + size] }, {}, false, ctx);
      const old = nm.getTileRefAt(tx - X, tz - Z, 0);
      if (old) nm.removeTile(old);
      sizes.set(tx + ',' + tz, 0);
      if (r.success && r.data) { sizes.set(tx + ',' + tz, r.data.size); nm.addTile(r.data, core.Detour.DT_TILE_FREE_DATA, 0); }
      V.destroy(); T.destroy(); chunky.destroy();
      return performance.now() - t0;
    },
    way(a, b) {
      const q = (query ??= new core.NavMeshQuery(nm, { maxNodes: 8192 })), v = (p: P3) => ({ x: p[0], y: p[1], z: p[2] }), he = { halfExtents: { x: 0.8, y: 0.8, z: 0.8 } }, A = q.findNearestPoly(v(a), he), B = q.findNearestPoly(v(b), he);
      if (!A.nearestRef || !B.nearestRef) return null;
      const r = q.findPath(A.nearestRef, B.nearestRef, A.nearestPoint, B.nearestPoint, { maxPathPolys: 2048 }), n = r.polys?.size ?? 0;
      if (!r.success || !n || r.polys.get(n - 1) !== B.nearestRef) { r.polys?.destroy(); return null; }
      const s = q.findStraightPath(A.nearestPoint, B.nearestPoint, r.polys, { maxStraightPathPoints: 1024 }), out: P3[] = [];
      for (let i = 0; i < s.straightPathCount; i++) out.push([s.straightPath.get(i * 3), s.straightPath.get(i * 3 + 1), s.straightPath.get(i * 3 + 2)]);
      r.polys.destroy(); s.straightPath?.destroy(); s.straightPathFlags?.destroy(); s.straightPathRefs?.destroy();
      return out.length ? out : null;
    },
    polys() { let n = 0; for (let i = 0; i < nm.getMaxTiles(); i++) n += nm.getTile(i).header()?.polyCount() ?? 0; return n; },
    bytes: () => [...sizes.values()].reduce((a, b) => a + b, 0),
  };
}

export async function navcat(tiles: [number, number][], o = MAN): Promise<Candidate> {
  const n: Any = await import(PKG + 'navcat/dist/index.js'), blocks: Any = await import(PKG + 'navcat/dist/blocks.js');
  const size = o.tile * o.cs, X = Math.min(...tiles.map((t) => t[0])), Z = Math.min(...tiles.map((t) => t[1])), nm = n.createNavMesh();
  nm.tileWidth = nm.tileHeight = size;
  nm.origin[0] = X * size; nm.origin[1] = -200; nm.origin[2] = Z * size;
  const ctx = n.BuildContext.create(), climb = Math.floor(o.climb / o.ch + 1e-6), high = Math.ceil(o.height / o.ch), wide = Math.ceil(o.radius / o.cs - 1e-6), border = wide + 3;
  return {
    name: 'navcat', o, size, raw: { n, blocks, nm },
    tile(tx, tz, m) {
      const t0 = performance.now(), [a, b] = heights(m.positions), e = border * o.cs, box = [tx * size - e, a, tz * size - e, tx * size + size + e, b, tz * size + size + e];
      const areas = new Uint8Array(m.indices.length / 3), side = o.tile + border * 2;
      n.markWalkableTriangles(m.positions, m.indices, areas, o.slope);
      const hf = n.createHeightfield(side, side, box, o.cs, o.ch);
      n.rasterizeTriangles(ctx, hf, m.positions, m.indices, areas, climb);
      n.filterLowHangingWalkableObstacles(hf, climb); n.filterLedgeSpans(hf, high, climb); n.filterWalkableLowHeightSpans(hf, high);
      const c = n.buildCompactHeightfield(ctx, high, climb, hf);
      n.erodeWalkableArea(wide, c); n.buildDistanceField(c); n.buildRegions(ctx, c, border, Math.round(o.region / o.cs) ** 2, 400);
      const poly = n.buildPolyMesh(ctx, n.buildContours(ctx, c, o.error, Math.round(o.edge / o.cs), n.ContourBuildFlags.CONTOUR_TESS_WALL_EDGES), 6);
      for (let i = 0; i < poly.nPolys; i++) { if (poly.areas[i] === n.WALKABLE_AREA) poly.areas[i] = 0; if (poly.areas[i] === 0) poly.flags[i] = 1; }
      n.removeTile(nm, tx - X, tz - Z, 0);
      if (poly.nPolys) {
        const d = n.buildPolyMeshDetail(ctx, poly, c, o.detail ? o.cs * o.detail : 0, o.ch), p = n.polyMeshToTilePolys(poly), q = n.polyMeshDetailToTileDetailMesh(p.polys, d);
        n.addTile(nm, n.buildTile({ bounds: poly.bounds, vertices: p.vertices, polys: p.polys, detailMeshes: q.detailMeshes, detailVertices: q.detailVertices, detailTriangles: q.detailTriangles, tileX: tx - X, tileY: tz - Z, tileLayer: 0, cellSize: o.cs, cellHeight: o.ch, walkableHeight: high * o.ch, walkableRadius: wide * o.cs, walkableClimb: climb * o.ch }));
      }
      return performance.now() - t0;
    },
    way(a, b) {
      const r = n.findPath(nm, a, b, [0.8, 0.8, 0.8], n.DEFAULT_QUERY_FILTER);
      return r.success && r.flags & n.FindPathResultFlags.COMPLETE_PATH ? r.path.map((p: Any) => [...p.position] as P3) : null;
    },
    polys() { let k = 0; for (const t of Object.values(nm.tiles) as Any[]) k += t.polys.length; return k; },
    bytes: () => JSON.stringify(nm.tiles).length,
  };
}
/** Two maps, as the libraries' own examples do it for several sizes: the wide one is asked first, the narrow one only where the wide one has no way. */
export async function both(make: typeof recast, tiles: [number, number][], o = MAN): Promise<Candidate> {
  const wide = await make(tiles, { ...o, radius: 0.41 }), narrow = await make(tiles, { ...o, radius: 0.3 });
  return { ...wide, name: wide.name + ' twice', tile: (a, b, m) => wide.tile(a, b, m) + narrow.tile(a, b, m), way: (a, b) => wide.way(a, b) ?? narrow.way(a, b), polys: () => wide.polys() + narrow.polys(), bytes: () => wide.bytes() + narrow.bytes() };
}
