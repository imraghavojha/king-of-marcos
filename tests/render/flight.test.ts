import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fitFlights } from '../../src/client/world/buildings/flight.ts';
import { readLooks } from '../../src/client/world/buildings/look.ts';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { heroId, INDEX_PATH, loadCityTile, tilePath } from '../../src/shared/city-load.ts';
import type { CityIndex } from '../../src/shared/city.ts';

test('Arba stair soffits line up with their tilted panels on both flights, including the floor 2 turn', () => {
  const read = (path: string) => readFileSync('assets/built/' + path);
  const bytes = (path: string) => { const b = read(path); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const city: CityIndex = JSON.parse(read(INDEX_PATH).toString()), id = heroId(city, 'arba');
  const tile = loadCityTile(bytes(tilePath(city.buildings[id].tile))), i = tile.buildings.findIndex(b => b.id === id);
  const origin = readLooks(tile.extra).looks[i].origin!, panels = tile.buildings[i].panels;
  const mesh = readMeshes(bytes('city/buildings/heroes/arba.mesh'), false).near;
  const { position, index, ranges } = mesh, old = position.slice();
  fitFlights(mesh, panels, origin);
  let flights = 0;
  for (const [n, p] of panels.entries()) {
    if (p.kind !== 'stair') continue;
    let lowest = Infinity;
    for (let j = ranges[2 * n]; j < ranges[2 * n] + ranges[2 * n + 1]; j++) {
      const v = 3 * index[j];
      const h = (a: Float32Array) => {
        const x = a[v] + origin[0] - p.center[0], y = a[v + 1] + origin[1] - p.center[1], z = a[v + 2] + origin[2] - p.center[2];
        return y * Math.cos(p.pitch) + (x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) * Math.sin(p.pitch);
      };
      lowest = Math.min(lowest, h(position));
      if (h(old) > -0.1) assert.equal(h(position), h(old), 'treads and rails stay in place');
    }
    assert.ok(Math.abs(lowest + p.half[1]) < 0.002, 'underside of flight ' + n + ' at ' + lowest);
    flights++;
  }
  assert.ok(flights >= 2);
  const once = position.slice();
  fitFlights(mesh, panels, origin);
  assert.ok(position.every((x, i) => x === once[i]));
});
