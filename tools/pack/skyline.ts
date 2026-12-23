// Bake only the immutable skyline. Detailed city files remain available for
// streaming and wall damage. This avoids parsing every panel on every launch.
import { readFile } from 'node:fs/promises';
import { MeshoptEncoder } from 'meshoptimizer';
import { join } from 'node:path';
import type { CityIndex } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { INDEX_PATH, tilePath } from '../../src/shared/city-load.ts';
import { readSky, skyBlock, skyPath } from '../../src/client/world/buildings/skyline.ts';
import { answer, clearCache, type Sent } from '../../src/client/world/buildings/worker.ts';

async function encode(origin: Vec3, meshes: Sent[]) {
  const arrays = (m: Sent) => [m.position, m.normal, m.uv, m.tint, m.info, m.slots, m.index].map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  const chunks: Uint8Array[] = [];
  const parts = meshes.map(m => {
    const vertices = m.position.length / 3, indices = m.index.length;
    const lengths = arrays(m).map((a,i) => {
      if (!a.length) return 0;
      // Encode the index sequence unchanged: reordering triangles changes glass.
      const chunk = i === 6 ? MeshoptEncoder.encodeIndexSequence(a, indices, 4)
        : MeshoptEncoder.encodeVertexBuffer(a, vertices, i === 0 ? 12 : 4);
      chunks.push(chunk);
      return chunk.length;
    });
    return { vertices, indices, lengths, signs: m.signs };
  });
  const text = Buffer.from(JSON.stringify({ origin, parts })), head = Buffer.alloc((text.length + 7) & ~3);
  head.writeUInt32LE(text.length); text.copy(head, 4);
  const bytes = Buffer.concat([head, ...chunks]);
  const check = await readSky(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  for (const [i, m] of [check.solid, check.glass].entries()) {
    const expected = arrays(meshes[i]);
    if (arrays(m).some((a, j) => !a.equals(expected[j]))) throw Error('Changed skyline geometry');
  }
  return bytes;
}

export async function bakeSkyline(root: string, out: Map<string, Buffer>) {
  await MeshoptEncoder.ready;
  const index: CityIndex = JSON.parse(await readFile(join(root, INDEX_PATH),'utf8'));
  const groups = new Map<string, Map<string, { min: Vec3; slugs: Set<string> }>>();
  for (const b of index.buildings) {
    if (!b.panels) continue;
    const key = skyBlock(b.tile);
    let tiles = groups.get(key);
    if (!tiles) groups.set(key, tiles = new Map());
    let tile = tiles.get(b.tile);
    if (!tile) tiles.set(b.tile, tile = { min: [...b.min], slugs: new Set() });
    for (let i=0; i<3; i++) tile.min[i] = Math.min(tile.min[i], b.min[i]);
    const slug = index.heroes?.[b.source];
    if (b.hero && slug) tile.slugs.add(slug);
  }
  const pair = async (name: string, path: string): Promise<[string, ArrayBuffer]> => {
    const file = await readFile(join(root, path));
    return [name, file.buffer.slice(file.byteOffset,file.byteOffset+file.length) as ArrayBuffer];
  };
  for (const [key, group] of groups) {
    const [x,,z] = [...group.values()][0].min;
    const origin: Vec3 = [Math.round(x),0,Math.round(z)];
    const tiles = await Promise.all([...group.keys()].map(name => pair(name, tilePath(name))));
    const heroes = await Promise.all([...new Set([...group.values()].flatMap(t => [...t.slugs]))].map(name => pair(name, 'city/buildings/heroes/' + name + '.mesh')));
    const result = answer({ kind:'far', origin, tiles, heroes })!;
    out.set(skyPath(key), await encode(origin, [result.solid, result.glass]));
    clearCache();
  }
}
