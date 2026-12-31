import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { readCityTile, tilePath } from '../../src/shared/city-load.ts';
import { World } from '../../src/sim/world.ts';

type Row = [name: string, x: number, y: number, z: number, turn: number, rx: number, ry: number, size: number, tone: unknown, panel: number, cell: string, depth: number];
const path = 'assets/built/' + tilePath('27_-3'), read = (p: string) => JSON.parse(readFileSync('tools/city/heroes/' + p, 'utf8'));
const NAMES: Record<string, string> = { arba: 'Arba Building 2', 'arba-three': 'Arba Building 3', 'arba-four': 'Arba Building 4' };

test('what makes the flats lived in fits the city, stands on something, and leaves the doorways free', { skip: !existsSync(path) }, () => {
  // Check the room before adding these props. Otherwise a tree hits its own new box.
  const tile = readCityTile(Uint8Array.from(readFileSync(path)).buffer), models = read('arba-props/library.json').models;
  const into = read('arba-lived/props.live.json').into as Record<string, { panels: number; props: Row[] }>;
  for (const [slug, { panels, props }] of Object.entries(into)) {
    const building = tile.buildings.find((b) => b.name === NAMES[slug])!, site = read(slug + '/props.live.json'), world = new World([building]);
    assert.equal(panels, building.panels.length); assert.equal(panels, site.panels);
    for (const [name, x, y, z, turn, , , size, , panel, cell] of props) {
      const m = models[name], room = site.rooms[cell], p = building.panels[panel];
      assert.ok(m, name); assert.ok(room, cell); assert.ok(p, `${name} hangs on nothing`);
      // Whoever goes in at the door, or through to the bedroom, steps over nothing higher than a shoe.
      const k = Math.cos(turn), q = Math.sin(turn), low = y - room.floor + m.low[2] * size, high = y - room.floor + m.high[2] * size;
      if (low > 2 || high < 0.12) continue;
      for (const o of building.panels) {
        if (o.kind !== 'partition' || !o.opening || Math.abs(o.center[1] - room.floor - 1.42) > 0.3) continue;
        for (const u of [m.low[0], 0, m.high[0]]) for (const v of [m.low[1], m.high[1]]) {
          const wx = x + (u * k - v * q) * size, wz = z - (u * q + v * k) * size, dx = wx - o.center[0], dz = wz - o.center[2], a = Math.cos(o.yaw), b = Math.sin(o.yaw);
          const along = dx * a - dz * b, across = dx * b + dz * a;
          assert.ok(Math.abs(along) > 0.6 || Math.abs(across) > 0.75, `${slug} ${name} stands in a doorway: ${along.toFixed(2)} ${across.toFixed(2)}`);
        }
      }
      if (low < 0.02 && high > 0.3) assert.equal(world.blocked(x - 0.15 * q, room.floor + 0.05, z - 0.15 * k, 0.01, 0.2), false, `${slug} ${name} stands inside something`);
    }
  }
});
