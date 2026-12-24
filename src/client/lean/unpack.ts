/** Unpacks a tile of the town away from the page, so that no picture waits for it. Gets the file, gives back its parts. */
export interface Unpacked { head: string; vertices: Uint8Array; indices: Uint32Array; /** Sorted: building * 65536 + panel, first index, how many. */ runs: Uint32Array; clusters: Float32Array }
const work = self as unknown as { onmessage: ((e: MessageEvent<{ id: number; data: ArrayBuffer }>) => void) | null; postMessage(m: unknown, transfer: Transferable[]): void };
work.onmessage = async ({ data: { id, data } }) => {
  try {
    const h = new Uint8Array(data, 0, 2), raw = h[0] === 0x1f && h[1] === 0x8b ? await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : data, n = new DataView(raw).getUint32(0, true), head = new TextDecoder().decode(new Uint8Array(raw, 4, n)), { vertices: V, indices: I, runs: R, clusters: C, buildings } = JSON.parse(head) as { vertices: number; indices: number; runs: number; clusters: number; buildings: number[] }; let at = 4 + n;
    const vertices = new Uint8Array(raw.slice(at, at += V * 20)), indices = new Uint32Array(raw.slice(at, at += I * 4)), list = new Uint32Array(raw.slice(at, at += R * 12)), clusters = new Float32Array(raw.slice(at, at + C * 32)), key = (i: number): number => buildings[list[i * 3] >>> 16] * 65536 + (list[i * 3] & 65535), order = Uint32Array.from({ length: R }, (_, i) => i).sort((a, b) => key(a) - key(b)), runs = new Uint32Array(R * 3); order.forEach((from, to) => { runs[to * 3] = key(from); runs[to * 3 + 1] = list[from * 3 + 1]; runs[to * 3 + 2] = list[from * 3 + 2]; });
    const out: Unpacked = { head, vertices, indices, runs, clusters }; work.postMessage({ id, out }, [vertices.buffer, indices.buffer, runs.buffer, clusters.buffer]);
  } catch (error) { work.postMessage({ id, error: String(error) }, []); }
};
