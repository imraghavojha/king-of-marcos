import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import gym from '../../content/missions/15-open-gym/index.ts';
import { banner, drawUp, herd } from '../../content/missions/15-open-gym/works.ts';
import { loadCityTile } from '../../src/shared/city-load.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { hurt, shoot } from '../../src/sim/combat.ts';
import { Game } from '../../src/sim/index.ts';

const use = (g: Game, id: string) => g.runtime.activate(g.s.props.findIndex(p => p.id === id));
function hall() {
  const bytes = readFileSync('assets/built/city/buildings/tiles/-11_1.bin');
  const buildings = loadCityTile(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)).buildings.filter(b => b.id === 31);
  const mission = { ...gym, heroSets: undefined, acts: gym.acts!.map(a => ({ ...a, population: undefined })) };
  const g = new Game({ mission: gym.id, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, buildings });
  enterAct(g, 6);
  return g;
}

test('cutting the halyard brings down the actual mast and cloth, once', () => {
  const g = hall(), base = g.world.panelBase(31)!;
  assert.ok(g.world.hp[base + 3499] && g.world.hp[base + 3500]);
  assert.ok(use(g, 'rope'));
  banner(g.runtime);
  banner(g.runtime);
  assert.equal(g.world.hp[base + 3499], 0);
  assert.ok(!g.world.hp[base + 3500] || g.s.falls.some(f => f.building === 31 && f.panels.includes(3500)));
  assert.equal(g.events.filter(e => e.type === 'mission' && e.phase === 'banner/down').length, 1);
});

test('shooting the mast retires the rope and starts the same officers exit', () => {
  const g = hall(), mast = g.world.panelBase(31)! + 3499;
  const [x, , z] = g.world.boxes[mast].panel.center;
  for (let n = 0; n < 30 && g.world.hp[mast]; n++) shoot(g, 'leverAction', [x, 33.8, z + 3], [0, 0, -1], 0);
  assert.equal(g.world.hp[mast], 0);
  banner(g.runtime);
  assert.equal(g.runtime.prop('rope')!.active, false);
  assert.ok(!g.runtime.used('rope'));
  g.s.time += 166;
  assert.ok(gym.acts![6].done(g.runtime));
});
