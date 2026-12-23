// Terrain inside and around each footprint: node --experimental-strip-types tools/city/heroes/square-kit/ground.ts > ground.json
import { readFile, writeFile } from 'node:fs/promises';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
const root = new URL('../../../../', import.meta.url);
const f = await readFile(new URL(`assets/built/${GROUND_PATH}`, root));
export const ground = loadHeight(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);
// A 1 m grid of the whole square, terrain and walkable tops, for the Blender scripts.
const x0 = -330, z0 = 590, nx = 291, nz = 281;
const top: number[] = [], bare: number[] = [], kind: number[] = [];
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  top.push(+ground.heightAt(x0 + i, z0 + j, 'ground').toFixed(3)); bare.push(+ground.terrainHeight(x0 + i, z0 + j).toFixed(3));
  kind.push(ground.materialAt(x0 + i, z0 + j));
}
await writeFile(new URL('tools/city/heroes/square-kit/ground.json', root), JSON.stringify({ x0, z0, nx, nz, top, bare, kind }));
