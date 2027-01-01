import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CityIndex, HeroSets } from '../../src/shared/city.ts';
import { Game } from '../../src/sim/index.ts';
import { SnapshotEncoder, SnapshotDecoder, WorldFrame } from '../../src/shared/codec.ts';
import { shoot, launch } from '../../src/sim/combat.ts';
import { arena, config, building, wall } from './arenas.ts';
import { Flow } from '../../src/sim/navigation.ts';
import { applyHeroSets } from '../../src/sim/hero-sets.ts';
import { SET_ID } from '../../src/shared/stage-set.ts';
import type { World } from '../../src/sim/world.ts';
import { packTile } from '../../tools/city/buildings/pack.ts';

const hall = building(
  wall([0, 0.1, 0], [4, 0.1, 4], {
    kind: 'floor',
    furniture: [{ center: [0, 0.8, 0], half: [1, 0.6, 0.48], yaw: Math.PI / 6, surface: 'wood' }],
  }),
  wall([6, 1, 0], [1, 1, 0.2], { furnishing: true }),
  wall([9, 1, 0], [1, 1, 0.2]),
);
hall.id = 0;
const cityIndex: CityIndex = {
  version: 1,
  tileSize: 128,
  heroes: { venue: 'hall' },
  sets: { hall: { desks: [[0, 1]], stands: [[1, 1]] } },
  buildings: [{ ...hall, panels: 3, tile: '0_0', source: 'venue' }],
};
function game(heroSets?: HeroSets) {
  return new Game(config(), {
    mission: arena({ start: [0, 0.2, 3], heroSets, objectives: [{ kind: 'script', id: 'wait' }] }),
    cityIndex,
    tiles: [packTile([hall])],
  });
}
test('stage, swap and undo without reviving broken panels or transmitting hidden panels as damage', () => {
  const g = game({ hall: { desks: false } }),
    w = g.world;
  assert.equal(w.blocked(0, 0.2, 0, 0.31, 1.75), false);
  assert.equal(w.broken(0), false);
  assert.equal(w.blocked(6, 0, 0, 0.31, 1.75), true);
  w.damage(g, 1, 24, [0, 0, 0], [6, 1, 0]);
  const before = w.hp[1];
  g.runtime.act({ heroSets: { hall: { desks: true, stands: false } } });
  assert.equal(w.blocked(0, 0.2, 0, 0.31, 1.75), true);
  assert.equal(w.blocked(6, 0, 0, 0.31, 1.75), false);
  assert.equal(w.broken(1), false);
  g.runtime.act({ heroSets: { hall: { stands: true } } });
  assert.equal(w.hp[1], before);
  w.damage(g, 1, 999, [0, 0, 0], [6, 1, 0]);
  g.runtime.act({ heroSets: { hall: { stands: false } } });
  assert.ok(w.broken(1));
  g.runtime.act({ heroSets: { hall: { stands: true } } });
  assert.equal(w.hp[1], 0);
  assert.equal(w.panelBase(0), 0);
  assert.equal(w.boxes[2].id, 2);
});
test('snapshot and checkpoint restore set visibility for a new member and for a fresh decoder', () => {
  const g = game();
  g.runtime.act({ heroSets: { hall: { stands: false } } });
  const save = g.save();
  g.runtime.act({ heroSets: { hall: { stands: true } } });
  g.join({ ...config(1, 2).players[1] });
  g.restore(save);
  const { snapshot } = g.tick();
  assert.equal(snapshot.players.length, 2);
  assert.equal(snapshot.heroSets?.hall.stands, false);
  assert.ok(!g.world.broken(1));
  assert.equal(g.world.hp[1], 0);
  const frame = new WorldFrame(),
    encoder = new SnapshotEncoder(5),
    decoder = new SnapshotDecoder(5);
  frame.update(snapshot);
  const bytes = encoder.encode(frame, {
    tolerance: new Float32Array(0),
    budget: 8192,
    events: [],
    ref: [0, 0, 0],
    stamp: 0,
    echo: { stamp: 0, held: 0 },
  });
  assert.deepEqual(decoder.decode(bytes)!.world.heroSets, snapshot.heroSets);
  g.runtime.act({ heroSets: { hall: { stands: true } } });
  assert.ok(g.world.hp[1] > 0);
});
test('without the list of the city a building is a mistake, and what the stage puts on an empty plain is not', () => {
  const state: HeroSets = {};
  applyHeroSets({ boxes: [{ b: SET_ID }] } as unknown as World, undefined, state, { hall: { desks: false } });
  assert.deepEqual(state, { hall: { desks: false } });
  assert.throws(() => applyHeroSets(game().world, undefined, {}, { hall: { desks: false } }), /cityIndex/);
});
test('unknown set fails before any half of a swap is applied', () => {
  const g = game();
  assert.throws(() => g.runtime.act({ heroSets: { hall: { stands: false, missing: true } } }), /missing/);
  assert.ok(g.world.hp[1]);
  assert.equal(g.s.heroSets.hall.stands, true);
});
test('large furniture stops gunfire and crossbow bolts without damaging the attached floor', () => {
  const g = game();
  g.runtime.act({ spawn: { at: [0, 0.2, -2], unit: 'levy', pose: 'guard' } });
  const hp = g.world.hp[0],
    health = g.s.army.hp[0];
  shoot(g, 'fiftyCal', [0, 1, 3], [0, 0, -1]);
  assert.equal(g.s.army.hp[0], health);
  assert.equal(g.world.hp[0], hp);
  assert.ok(g.events.some((e) => e.type === 'impact' && e.surface === 'wood'));
  launch(g, 'bolt', [0, 1, -3], [0, 0, 60], true, 35, 0);
  for (let i = 0; i < 4; i++) g.tick();
  assert.equal(g.s.players[0].health, 100);
  assert.ok(g.world.covered(0, 1, -3, 0, 1, 3));
  assert.ok(!g.world.covered(0, 1.55, -3, 0, 1.55, 3));
  g.world.collapse(g, 0, [0]);
  assert.ok(!g.world.covered(0, 1, -3, 0, 1, 3));
  assert.ok(!g.world.blocked(0, 0.2, 0, 0.3, 1.75));
});
test('set edits invalidate both walking and routing through a piece', () => {
  const g = game(),
    w = g.world,
    f = new Flow();
  f.update(w, 0, 0.2, 3);
  f.layers?.expand();
  assert.ok(f.distance(0, 0.2, 0) < 0);
  g.runtime.act({ heroSets: { hall: { desks: false } } });
  f.update(w, 0, 0, 3);
  f.layers?.expand();
  assert.ok(f.distance(0, 0, 0) >= 0);
});
