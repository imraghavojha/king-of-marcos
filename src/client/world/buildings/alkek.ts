import { layerOf, type MeshData } from './mesh.ts';

const ROOF = layerOf('clayTile'), FLOOR = layerOf('tileFloor');
/** The gallery on seven was packed with the clay tile of the roofs, the only one of clay there was: one walked on a roof. Flat tiles in
 * the same colour lie there, until the next city bake (tools/city/heroes/alkek/model.py). Nothing else in this house is of that tile. */
export function layGallery({ tint, normal }: Pick<MeshData, 'tint' | 'normal'>) {
  for (let i = 0; i < tint.length; i += 4) if (tint[i + 3] === ROOF && normal[i + 1] === 127) tint[i + 3] = FLOOR;
}

/** The same floor in a ready-made tile of the lean renderer: twenty bytes a corner, the layer in the eighth, the normal from the ninth. */
export function layBakedGallery(vertices: Uint8Array, indices: Uint32Array, first: number, count: number) {
  for (let i = first; i < first + count; i++) { const o = indices[i] * 20; if (vertices[o + 7] === ROOF && vertices[o + 9] === 127) vertices[o + 7] = FLOOR; }
}
