import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync } from 'node:fs';
import { missionFor } from '../../content/missions/campaign.ts';
import { SPARES } from '../../content/missions/11-last-mile/places.ts';
import { loadCityIndex, tilesNear } from '../../src/shared/city-load.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { Game } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';

// Seen on 1 January in a film of mission 11: the spare pickup on the hill drove off along its street, into the red house beside it and out on the other side. The rules did not know the house. It was only drawn.
const level = await levelFor('11-last-mile');
test('the houses beside every vehicle that a mission leaves somewhere have bodies', async () => {
  const city = loadCityIndex(level().cityIndex!), bad: string[] = [];
  for (const id of readdirSync(new URL('../../content/missions/', import.meta.url)).filter((n) => /^\d\d-/.test(n))) {
    const m = await missionFor(id), known = new Set(missionTiles(city, m));
    for (const a of (m.setup ?? []) as { vehicle?: string; at?: Vec3 }[]) if (a.vehicle && a.vehicle !== 'glassBoat' && Array.isArray(a.at)) { const ghosts = tilesNear(city, a.at[0], a.at[2], 150).filter((t) => !known.has(t)); if (ghosts.length) bad.push(`${id}: ${a.vehicle} at ${a.at.map(Math.round)}`); }
  }
  assert.deepEqual(bad, []);
});
test('the pickup on the hill meets the red house and does not go through it', () => {
  const g = new Game({ seed: 1, mission: '11-last-mile', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), home = SPARES.map((a) => a as { vehicle: string; at: Vec3 }).find((a) => a.at[0] === -883)!;
  g.runtime.act({ director: false });
  const v = g.s.vehicles.find((o) => Math.hypot(o.position[0] - home.at[0], o.position[2] - home.at[2]) < 3)!, me = g.s.players[0]; assert.ok(v, 'it stands there');
  me.vehicle = v.id; me.stance = 'driving'; v.occupants = [0]; me.position = [...v.position];
  // The film: a touch of the wheel to the right, and on.
  for (let k = 0; k < 30 * 8; k++) { v.health = 500; me.health = 100; g.input(0, { seq: g.s.time + 1, moveX: k >= 48 && k < 52 ? 1 : 0, moveY: 1, yaw: v.yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  // In the film it was at (-922.6, 201.6) after five and a half seconds, inside.
  const [x, , z] = v.position, houses = g.world.boxes.filter((b) => Math.hypot(b.panel.center[0] + 915, b.panel.center[2] - 211) < 20).length;
  assert.ok(houses > 5, `${houses} panels of it are known`);
  assert.ok(x > -914 || z > 214, `it is at ${x.toFixed(1)}, ${z.toFixed(1)}`);
});
