// Cars, buses and boats as they are drawn, at rest: nothing on springs, no open door. So that a bag can lie on a seat and a lens cannot go through a roof.
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { MeshoptDecoder } from 'meshoptimizer';
import type { Snapshot } from '../../src/shared/types.ts';

const ROOT = new URL('../../assets/built/vehicles/', import.meta.url);
interface Entry { vertices: number; indices: number; split: number; lods: [number, number][][]; parts: { kind: string | null }[] }
const index = JSON.parse(readFileSync(new URL('models.json', ROOT), 'utf8')) as { scale: number; models: Record<string, Entry> }, shapes = new Map<string, T.BufferGeometry | null>();
await MeshoptDecoder.ready;
function shape(kind: string) {
  if (shapes.has(kind)) return shapes.get(kind)!;
  const e = index.models[kind]; if (!e) { shapes.set(kind, null); return null; }
  const file = new Uint8Array(readFileSync(new URL(`${kind}.bin`, ROOT))), v = new Uint8Array(e.vertices * 20), all = new Uint32Array(e.indices);
  MeshoptDecoder.decodeVertexBuffer(v, e.vertices, 20, file.subarray(0, e.split)); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(all.buffer), e.indices, 4, file.subarray(e.split));
  const view = new DataView(v.buffer), at = new Float32Array(e.vertices * 3), list: number[] = [], [start, count] = e.lods[Math.min(1, e.lods.length - 1)][0];
  for (let i = 0; i < e.vertices; i++) for (let k = 0; k < 3; k++) at[i * 3 + k] = (view.getInt16(i * 20 + k * 2, true) / 32767) * index.scale;
  // Glass does not hide anything and nobody sits on it.
  for (let i = start; i < start + count; i += 3) if (e.parts[view.getInt16(all[i] * 20 + 6, true)]?.kind !== 'glass') list.push(all[i], all[i + 1], all[i + 2]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setIndex(list); shapes.set(kind, g); return g;
}
export class Cars {
  readonly root = new T.Group(); private meshes = new Map<number, T.Mesh>();
  update(s: Snapshot, eye: T.Vector3) {
    for (const m of this.meshes.values()) m.visible = false;
    for (const v of s.vehicles) {
      if (v.kind === 'horse' || Math.hypot(v.position[0] - eye.x, v.position[1] - eye.y, v.position[2] - eye.z) > 45) continue;
      let m = this.meshes.get(v.id); if (!m) { const g = shape(v.kind); if (!g) continue; m = new T.Mesh(g, new T.MeshBasicMaterial()); m.name = v.kind; this.root.add(m); this.meshes.set(v.id, m); }
      m.visible = true; m.position.fromArray(v.position); m.quaternion.fromArray(v.rotation as unknown as number[]); 
    }
    this.root.updateMatrixWorld(true); return this.root;
  }
}
