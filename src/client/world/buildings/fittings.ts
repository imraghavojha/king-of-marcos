import { MeshSink, type MeshData } from './mesh.ts';

/** Replace fittings in the decoded interior once, in the worker. Each new
 * fitting still belongs to its floor, including when that floor falls.
 * Keep the packed vertex ids and all unrelated panels exactly as loaded. */
export function refit(mesh: MeshData, panels: number[], draw: (sink: MeshSink, panel: number, remove: (matches: (vertex: number) => boolean) => number) => void) {
  const original = mesh.index, ranges = mesh.ranges, count = ranges.length / 2;
  const sink = new MeshSink(), keep = new Map<number, number[]>();
  for (const id of panels) {
    const from = ranges[2 * id], n = ranges[2 * id + 1];
    if (!n) continue;
    sink.panel(id);
    draw(sink, id, matches => {
      const rest: number[] = [];
      for (let j = from; j < from + n; j += 3) {
        if (matches(original[j]) && matches(original[j + 1]) && matches(original[j + 2])) continue;
        rest.push(original[j], original[j + 1], original[j + 2]);
      }
      if (rest.length < n) keep.set(id, rest);
      return (n - rest.length) / 3;
    });
  }
  if (!keep.size) return;
  const extra = sink.finish(count), base = mesh.position.length / 3;
  const index = new Uint32Array(original.length + extra.index.length);
  let at = 0;
  for (let i = 0; i < count; i++) {
    const from = ranges[2 * i], n = ranges[2 * i + 1], start = at;
    const old = keep.get(i) ?? original.subarray(from, from + n);
    index.set(old, at);
    at += old.length;
    for (let j = extra.ranges[2 * i], end = j + extra.ranges[2 * i + 1]; j < end; j++) index[at++] = base + extra.index[j];
    ranges[2 * i] = start;
    ranges[2 * i + 1] = at - start;
  }
  mesh.index = index.subarray(0, at);
  function append<T extends Float32Array | Int8Array | Uint16Array | Uint8Array>(a: T, b: T): T {
    const out = new (a.constructor as new (n: number) => T)(a.length + b.length);
    out.set(a); out.set(b, a.length);
    return out;
  }
  mesh.position = append(mesh.position, extra.position);
  mesh.normal = append(mesh.normal, extra.normal);
  mesh.tint = append(mesh.tint, extra.tint);
  mesh.info = append(mesh.info, extra.info);
  mesh.uv = append(mesh.uv, extra.uv);
}
