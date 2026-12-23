import type * as T from 'three/webgpu';

/** Return the memory of a single-owner upload immediately when supported. */
export function releaseBytes(bytes?: ArrayBufferLike) {
  if (bytes instanceof ArrayBuffer && bytes.byteLength >= 65536) {
    (bytes as ArrayBuffer & { transfer?(size: number): ArrayBuffer }).transfer?.(0);
  }
}

/** Only for immutable, non-raycast geometry with precomputed bounds. The
 * WebGPU renderer keeps the count and element type on the BufferAttribute.
 * A shadow pass may only upload positions, so check each actual allocation. */
export function discardUploaded(mesh: T.Mesh, keepIndex = false) {
  const geom = mesh.geometry;
  const pending = Object.values(geom.attributes);
  if (!keepIndex && geom.index) pending.push(geom.index);
  const previous = mesh.onAfterRender;
  mesh.onAfterRender = function (...args) {
    previous.apply(this,args);
    const backend = (args[0] as unknown as T.WebGPURenderer).backend as unknown as { isWebGPUBackend?: boolean; get(a: T.BufferAttribute): {buffer?: unknown} };
    if (!backend?.isWebGPUBackend) { mesh.onAfterRender = previous; return; }
    for (let i = pending.length - 1; i >= 0; i--) {
      const a = pending[i];
      if (!('isBufferAttribute' in a) || !a.array.length) { pending.splice(i,1); continue; }
      if (!backend.get(a)?.buffer) continue;
      const original = a.array;
      a.array = original.slice(0,0);
      if (original.byteLength === original.buffer.byteLength) releaseBytes(original.buffer);
      pending.splice(i,1);
    }
    if (!pending.length) mesh.onAfterRender = previous;
  };
}
