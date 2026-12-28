import test from 'node:test';
import assert from 'node:assert/strict';
import { create } from '../../src/client/world/buildings/index.ts';

function fixture(hero: boolean, rooms: boolean) {
  const building = { tile: 'a', hero, min: [-1, 0, -2], max: [2, 3, 4] };
  const calls: unknown[][] = [];
  const ranges = new Uint32Array([0, 3, 3, 9]);
  const spot = { piece: { solid: 'wall', glass: 'window', inside: rooms ? 'room' : null, ranges: [ranges, ranges, ranges], rooms },
    holes: [], broken: new Set<number>(), pending: new Set([1]), stale: false };
  const parts = new Map([[0, new Uint32Array([102, 3, 105, 9])]]);
  const tile = { piece: { solid: 'block', glass: 'panes', parts: [parts, parts] }, stale: 0 };
  const city = Object.assign(create(), {
    index: { buildings: [building] }, tiles: new Map([['a', tile]]), spots: new Map([[0, spot]]),
    arena: { blank: (...args: unknown[]) => calls.push(args) },
    ctx: { level: { world: { panelBase: () => 0, boxes: [{}, { panel: { center: [2, 3, 4] } }] } } },
    lane: () => 0, ask: async () => null,
  }) as unknown as { lend(id: number, panels: number[], away: boolean): void; shatter(...args: unknown[]): Promise<void> };
  return { city, tile, spot, calls };
}

test('lending a landmark panel blanks all three surfaces and its two tile ranges without a tile upload', () => {
  const { city, tile, spot, calls } = fixture(true, true);
  city.lend(0, [1], true);
  assert.deepEqual(calls, [['wall', 3, 9], ['window', 3, 9], ['room', 3, 9], ['block', 105, 9], ['panes', 105, 9]]);
  assert.equal(tile.stale, 0);
  assert.equal(spot.stale, false);
  city.lend(0, [1], false);
  assert.ok(tile.stale > 0 && spot.stale);
  city.lend(0, [1], true);
  assert.ok(tile.stale > 0 && spot.stale);
});

test('a first hole loads rooms, and ordinary houses still rebuild the damaged tile', async () => {
  for (const hero of [true, false]) {
    const { city, tile, spot, calls } = fixture(hero, false);
    await city.shatter(0, spot, [1], { type: 'panelBreak' });
    assert.deepEqual(calls.slice(-2), [['block', 105, 9], ['panes', 105, 9]]);
    assert.ok(spot.stale && spot.broken.has(1));
    assert.equal(tile.stale > 0, !hero);
  }
});
