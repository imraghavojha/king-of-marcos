// A mission structure may supply the collision for a model in the city pack.
// Check its triangles too before treating a missing stage note as an invisible wall.
// Write a separate layer: a doorway painted over a wall is not necessarily passable.
import { readFileSync, writeFileSync } from 'node:fs';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { readLooks } from '../../src/shared/building-look.ts';
import { tilePath, readCityTile } from '../../src/shared/city-load.ts';
import { bytes, index } from '../furniture/catalogue.mjs';
import { body, pose, intersects } from './compare.mjs';
import { Box3, Vector3 } from 'three';
const dir = 'reports/sets',
  seen = {},
  nearest = new Map(),
  p = new Vector3();
for (const mission of CAMPAIGN) {
  const m = await loadMission(mission),
    id = mission.slice(0, 2);
  for (const r of JSON.parse(readFileSync(dir + '/' + id + '.json')).list) {
    if (r.kind !== 'bare' || r.source !== 'structure') continue;
    const [, name, slot, k] = /^(.*)\/(\d+)\/(\d+)$/.exec(r.key);
    for (const b of m.structures ?? []) {
      if (name !== b.name) continue;
      const owner = b.panels[slot],
        part = +k ? owner?.furniture?.[k - 1] : owner;
      if (!part || part.center.some((v, j) => Math.abs(v - r.at[j]) > 0.002)) continue;
      const solid = body(id + '/' + r.key, part.half, pose(part.center, part.yaw, part.pitch));
      for (const e of index.buildings) {
        if (!e.hero || !e.panels || !solid.bounds.intersectsBox(new Box3(new Vector3(...e.min), new Vector3(...e.max)))) continue;
        if (!nearest.has(e)) nearest.set(e, []);
        nearest.get(e).push(solid);
      }
    }
  }
}
for (const [e, solids] of nearest) {
  const tile = readCityTile(bytes(tilePath(e.tile))),
    i = tile.buildings.findIndex((b) => index.buildings[b.id] === e);
  const look = readLooks(tile.extra).looks[i],
    origin = look.origin;
  if (!look.hero || !origin) continue;
  const { near, inside } = readMeshes(bytes('city/buildings/heroes/' + look.hero + '.mesh'));
  const matrix = pose(origin);
  for (const g of [inside, near]) {
    if (!g) continue;
    const { index: ix, position: v } = g;
    // Bounds per run instead of measuring all visible triangles against each of 192 rails.
    for (let start = 0; start < ix.length; start += 384) {
      const end = Math.min(start + 384, ix.length),
        box = new Box3();
      for (let j = start; j < end; j++) box.expandByPoint(p.fromArray(v, ix[j] * 3));
      box.applyMatrix4(matrix).expandByScalar(0.075);
      for (const b of solids) {
        if (seen[b.key] || !b.bounds.intersectsBox(box)) continue;
        const mesh = { bounds: box, vertices: v, indices: ix.subarray(start, end), matrix };
        if (intersects(mesh, b)) seen[b.key] = look.hero;
      }
    }
  }
}
writeFileSync(dir + '/city.json', JSON.stringify(seen, null, 1));
console.log(Object.keys(seen).length, 'structure boxes touch a packed hero mesh');
