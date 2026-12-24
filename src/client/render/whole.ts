import type * as THREE from 'three/webgpu';
import type { Node } from './tsl.ts';

interface Drawn { object: THREE.Object3D; geometry: THREE.BufferGeometry; material: THREE.Material; getIndex(): THREE.BufferAttribute | null }
interface Backend {
  isWebGPUBackend?: boolean; get(o: object): { buffer?: { size: number } }; getBufferAttribute(a: Node): Node;
  attributeUtils: { createAttribute(a: Node, usage: number): void }; _draw(o: Drawn, ...rest: unknown[]): void;
}

/** Where a mesh hangs in the scene, for a message somebody has to find it by. */
function path(o: THREE.Object3D): string {
  const names: string[] = [];
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.name) names.unshift(p.name);
  return names.join(' > ') || `${o.type} without a name`;
}

/**
 * One draw that asks for more numbers than its buffer has makes the chip throw away the whole pass, and the picture flickers or goes black.
 * So such a mesh is left out and named once, and everything else is drawn.
 *
 * A buffer without anything in it can only come from being made out of an empty list, so that is noticed when it is made and costs nothing
 * as long as there is none. `thorough`, for the lab and for films, measures every buffer of every draw.
 */
export function guardBuffers(renderer: THREE.WebGPURenderer, thorough: boolean): void {
  const backend = renderer.backend as unknown as Backend;
  if (!backend.isWebGPUBackend) return;
  const utils = backend.attributeUtils, create = utils.createAttribute, draw = backend._draw, empty = new WeakSet<object>(), named = new Set<string>();
  let any = false;
  utils.createAttribute = function (attribute, usage) {
    const b = backend.getBufferAttribute(attribute);
    if (b.array.byteLength) empty.delete(b); else { empty.add(b); any = true; }
    create.call(this, attribute, usage);
  };
  const instanced = (b: Node): boolean => !!(b.isInstancedBufferAttribute || b.isInstancedInterleavedBuffer);
  /** What is wrong with this draw, or nothing. */
  const wrong = (o: Drawn, buffers: Node[], p: Node): string => {
    const index = o.getIndex();
    if (index && empty.has(index)) return `its index is empty and ${p.vertexCount} are asked for`;
    for (const b of buffers) {
      if (empty.has(b)) return `a buffer with ${b.stride ?? b.itemSize} numbers a piece is empty and ${p.instanceCount} pieces are asked for`;
      if (!thorough || !instanced(b) || (o.object as Node).isBatchedMesh) continue;
      const size = backend.get(b).buffer?.size ?? 0, need = p.instanceCount * (b.stride ?? b.itemSize) * b.array.BYTES_PER_ELEMENT;
      if (size < need) return `${p.instanceCount} pieces need ${need} bytes and the buffer has ${size}`;
    }
    if (thorough && index && !(o.object as Node).isBatchedMesh) { const size = backend.get(index).buffer?.size ?? 0, need = (p.firstVertex + p.vertexCount) * index.array.BYTES_PER_ELEMENT; if (size < need) return `its index needs ${need} bytes and has ${size}`; }
    return '';
  };
  backend._draw = function (o, ...rest) {
    if (any || thorough) {
      const why = wrong(o, rest[4] as Node[], rest[5] as Node);
      if (why) {
        const name = path(o.object);
        if (!named.has(name)) { named.add(name); console.error(`Left out of the picture: ${name} (${o.geometry.name || o.geometry.type}, ${o.material.name || o.material.type}): ${why}.`); }
        return;
      }
    }
    draw.call(this, o, ...rest);
  };
}
