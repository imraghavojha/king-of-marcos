import { moveBaked } from '../world/buildings/room-moves.ts';
import { lowerBack } from '../world/buildings/supper-chair.ts';
import { chairPanel } from '../../shared/supper-chair.ts';
import { layBakedGallery } from '../world/buildings/alkek.ts';
import { clearLanding } from '../world/buildings/kellam.ts';
import { decode } from './columns.ts';
import { LAYERS } from '../world/buildings/mesh.ts';
import type { Sent } from '../world/buildings/worker.ts';

/** Unpacks a tile of the town away from the page, so that no picture waits for it. Gets the file, gives back its parts. */
export interface Unpacked { head: string; vertices: Uint8Array; indices: Uint32Array; /** Sorted: building * 65536 + panel, first index, how many. */ runs: Uint32Array; clusters: Float32Array }
/** Turns what the city's worker built into the format of a baked tile, see tools/lean/town.mjs. One cluster for each house. */
export function pack({ position, normal, uv, tint, info, index, slots, parts }: Sent): Unpacked {
  const n = position.length / 3, vertices = new Uint8Array(n * 20), to = new DataView(vertices.buffer), houses = new Map<number, { i: number; j: number; box: number[]; first: number; end: number }>(), byte = (v: number): number => Math.max(0, Math.min(255, Math.round(v)));
  for (let v = 0; v < n; v++) { const id = slots[v * 2]; let h = houses.get(id); if (!h) houses.set(id, h = { i: 0, j: 0, box: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], first: Infinity, end: 0 }); for (let c = 0; c < 3; c++) { const p = position[v * 3 + c]; if (p < h.box[c]) h.box[c] = p; if (p > h.box[c + 3]) h.box[c + 3] = p; } }
  for (const h of houses.values()) { h.i = Math.floor((h.box[0] + h.box[3]) / 128); h.j = Math.floor((h.box[2] + h.box[5]) / 128); }
  for (let v = 0; v < n; v++) {
    const h = houses.get(slots[v * 2])!, o = v * 20, layer = tint[v * 4 + 3], known = LAYERS[layer], metres = known?.metres ?? 1, dull = 1 - info[v * 4 + 1] / 255 * 0.22, at = (c: number, corner: number): number => Math.max(-32768, Math.min(32767, Math.round((position[v * 3 + c] - corner) * 128)));
    to.setInt16(o, at(0, h.i * 64), true); to.setInt16(o + 2, at(1, 0), true); to.setInt16(o + 4, at(2, h.j * 64), true); vertices[o + 6] = info[v * 4]; vertices[o + 7] = known ? layer : 255; for (let c = 0; c < 3; c++) { to.setInt8(o + 8 + c, normal[v * 4 + c]); vertices[o + 16 + c] = byte(tint[v * 4 + c] * Math.sqrt(dull)); }
    vertices[o + 11] = known?.metal ? 128 : 10; to.setUint16(o + 12, Math.round(uv[v * 2] / 256 / metres * 1024) & 65535, true); to.setUint16(o + 14, Math.round(uv[v * 2 + 1] / 256 / metres * 1024) & 65535, true); vertices[o + 19] = info[v * 4 + 2];
  }
  const runs: number[] = [], ids = [...(parts?.keys() ?? [])].sort((a, b) => a - b); for (const id of ids) { const r = parts!.get(id)!, h = houses.get(id); if (!h) continue; for (let p = 0; p < r.length / 2; p++) if (r[p * 2 + 1]) { runs.push(id * 65536 + p, r[p * 2], r[p * 2 + 1]); h.first = Math.min(h.first, r[p * 2]); h.end = Math.max(h.end, r[p * 2] + r[p * 2 + 1]); } }
  const squares: { i: number; j: number; y: [number, number]; sections: [number, number][] }[] = [], clusters: number[] = [];
  for (const h of [...houses.values()].sort((a, b) => a.i - b.i || a.j - b.j)) { let q = squares[squares.length - 1]; if (!q || q.i !== h.i || q.j !== h.j) squares.push(q = { i: h.i, j: h.j, y: [Infinity, -Infinity], sections: [[clusters.length / 8, 0], [0, 0], [0, 0], [0, 0]] }); q.y = [Math.min(q.y[0], h.box[1]), Math.max(q.y[1], h.box[4])]; q.sections[0][1]++; clusters.push(h.first, h.end - h.first, h.box[0] - h.i * 64, h.box[1], h.box[2] - h.j * 64, h.box[3] - h.i * 64, h.box[4], h.box[5] - h.j * 64); }
  return { head: JSON.stringify({ vertices: n, indices: index.length, runs: runs.length / 3, clusters: clusters.length / 8, buildings: ids, squares }), vertices, indices: index, runs: Uint32Array.from(runs), clusters: Float32Array.from(clusters) };
}
const work = (typeof self === 'undefined' ? {} : self) as unknown as { onmessage: ((e: MessageEvent<{ id: number; data: ArrayBuffer | Sent }>) => void) | null; postMessage(m: unknown, transfer: Transferable[]): void };
work.onmessage = async ({ data: { id, data } }) => {
  try {
    if (!(data instanceof ArrayBuffer)) { const out = pack(data); work.postMessage({ id, out }, [out.vertices.buffer, out.indices.buffer, out.runs.buffer, out.clusters.buffer]); return; }
    const h = new Uint8Array(data, 0, 2), raw = h[0] === 0x1f && h[1] === 0x8b ? await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : data, n = new DataView(raw).getUint32(0, true), head = new TextDecoder().decode(new Uint8Array(raw, 4, n)), { vertices: V, indices: I, runs: R, clusters: C, buildings, columns } = JSON.parse(head) as { columns?: number; vertices: number; indices: number; runs: number; clusters: number; buildings: number[] }; if (columns !== 1) throw new Error('made by an older tools/lean/town.mjs');
    const { vertices, indices, runs: list, clusters } = decode(new Uint8Array(raw, 4 + n), { vertices: V, indices: I, runs: R, clusters: C }), key = (i: number): number => buildings[list[i * 3] >>> 16] * 65536 + (list[i * 3] & 65535), order = Uint32Array.from({ length: R }, (_, i) => i).sort((a, b) => key(a) - key(b)), runs = new Uint32Array(R * 3); order.forEach((from, to) => { runs[to * 3] = key(from); runs[to * 3 + 1] = list[from * 3 + 1]; runs[to * 3 + 2] = list[from * 3 + 2]; });
    const layout = JSON.parse(head);
    if (!layout.arranged) moveBaked(layout.squares, vertices, indices, runs, clusters);
    if (buildings.includes(1965)) {
      const p = new Int16Array(vertices.buffer);
      for (let i = 0; i < runs.length; i += 3)
        if (runs[i] === 1965 * 65536 + chairPanel) lowerBack(p, indices, runs[i + 1], runs[i + 2]);
    }
    if (buildings.includes(26)) for (let i = 0; i < runs.length; i += 3) if (runs[i] >>> 16 === 26) layBakedGallery(vertices, indices, runs[i + 1], runs[i + 2]);
    if (buildings.includes(75)) {
      const p = new Int16Array(vertices.buffer);
      for (let i = 0; i < runs.length; i += 3) {
        const first = runs[i + 1];
        const offset = clearLanding(p, indices, first, runs[i + 2], runs[i] - 75 * 65536);
        if (!offset) continue;
        // Keep the relocated furniture inside its cluster's culling box.
        for (let j = 0; j < clusters.length; j += 8) if (first >= clusters[j] && first < clusters[j] + clusters[j + 1]) {
          clusters[j + 2] += offset.dx; clusters[j + 7] += offset.dz;
        }
      }
    }
    const out: Unpacked = { head, vertices, indices, runs, clusters }; work.postMessage({ id, out }, [vertices.buffer, indices.buffer, runs.buffer, clusters.buffer]);
  } catch (error) { work.postMessage({ id, error: String(error) }, []); }
};
