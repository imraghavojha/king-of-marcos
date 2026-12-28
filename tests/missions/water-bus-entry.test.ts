import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enter } from '../../src/sim/vehicles.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

test('a swimmer beside the flooded bus cannot board it and snap onto the roof', async () => {
  const mission = '07-high-water', level = await levelFor(mission);
  const g = new Game({ seed: 5, mission, players: [{ id: 0, name: '', character: CHARACTERS[0] }] }, level());
  for (let i = 0; i < 120; i++) g.tick();
  startAt(g, 'drift');
  g.tick();
  const p = g.s.players[0], bus = g.s.vehicles.find((v) => v.tag === 'gate')!;
  assert.ok(g.s.counters['lake/bus'] !== undefined);
  const [x, y, z] = bus.position;
  p.position = [x + 1.8 * Math.cos(bus.yaw), y + 0.8, z - 1.8 * Math.sin(bus.yaw)];
  p.vehicle = null;
  p.deck = undefined;
  p.swimming = true;
  assert.equal(enter(g, p, false), false, 'the door must not offer a seat');
  assert.equal(enter(g, p), false);
  assert.equal(p.vehicle, null);
});
