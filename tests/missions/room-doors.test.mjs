import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { loadMission, CAMPAIGN } from '../../content/missions/index.ts';
import { readCityTile, loadCityTile, tilePath } from '../../src/shared/city-load.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { World } from '../../src/sim/world.ts';
import { appendStructures } from '../../src/sim/structures.ts';
import { passages } from '../../tools/furniture/passages.mjs';

test(
  'every previously passable wall and partition doorway in campaign tiles retains a clear body-width crossing',
  { skip: !existsSync('assets/built/city') },
  async () => {
    const { index, bytes } = await import('../../tools/furniture/catalogue.mjs');
    const tiles = new Set(),
      library = await loadMission('12-quiet-floor'),
      ballroom = await loadMission('13-bus-loop');
    for (const id of CAMPAIGN) for (const tile of missionTiles(index, await loadMission(id))) tiles.add(tile);
    const lost = [];
    let open = 0;
    for (const tile of tiles) {
      const data = bytes(tilePath(tile)),
        raw = readCityTile(data).buildings,
        live = loadCityTile(data).buildings;
      appendStructures(live, library);
      appendStructures(live, ballroom);
      for (const [i, b] of raw.entries()) {
        if (!live[i].panels.some((p) => p.furniture?.length)) continue;
        const doors = passages(b);
        if (!doors.length) continue;
        const w = new World([live[i]]);
        for (const { id, ways } of doors) {
          open++;
          if (!ways.some((way) => way.every((at) => !w.blocked(...at, 0.3, 1.75)))) lost.push([b.id, id]);
        }
      }
    }
    console.log({ open });
    assert.ok(open > 0);
    assert.deepEqual(lost, []);
  },
);
