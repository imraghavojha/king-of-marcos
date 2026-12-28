import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as T from 'three/webgpu';
import { create } from '../../src/client/world/buildings/index.ts';
import { answer } from '../../src/client/world/buildings/worker.ts';
import type { ClientContext } from '../../src/client/core/context.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('a whole landmark follows the room grid without replacing its geometry', () => {
  const building = { tile: 'a', hero: true, min: [0, 0, 0], max: [20, 5, 20] };
  const tile = { ...building, ids: [0], asked: false, piece: {}, fade: 1, stale: 0 };
  const spot = { piece: { rooms: true }, fade: 1, stale: false, asked: false, holes: [] as Vec3[], around: [0, 0, 0] };
  const camera = new T.PerspectiveCamera();
  const ctx = { camera, tier: 'high', environment: { hour: 12 } } as ClientContext;
  const requests: (Vec3 | null)[] = [];
  const city = Object.assign(create(), {
    ctx, index: { buildings: [building] }, tiles: new Map([['a', tile]]), spots: new Map([[0, spot]]), skylineLeft: 0,
    materials: { night: { value: 0 } }, arena: { update() {} }, debris: { update() {} }, swapMaterials() {},
    async loadNear(_id: number, _spot: unknown, point: Vec3 | null) { requests.push(point); },
  });
  function step(x: number) {
    requests.length = 0;
    camera.position.set(x, 3, 12);
    city.update!(1 / 60, ctx);
    return requests.slice();
  }
  assert.deepEqual(step(12), []);
  assert.equal(city.settled, true);
  assert.deepEqual(step(24), []);
  assert.deepEqual(step(31), []); // keep interior through the exit margin
  assert.deepEqual(step(35), [null]); // still unload outside the margin
  spot.holes.push([2, 1, 2]);
  assert.deepEqual(step(35), []); // forced interior visible through a breach
  spot.holes.length = 0;
  spot.piece.rooms = false;
  assert.deepEqual(step(12), [[12, 3, 12]]);
  spot.piece.rooms = true;
  spot.stale = true;
  assert.deepEqual(step(6), [[6, 3, 12]]);
  spot.stale = false;
  building.hero = false;
  assert.deepEqual(step(18), [[18, 3, 12]]);
});

const root = 'assets/built/city/buildings/';
test('Arba Four worker returns the same walls, windows and inside in adjacent rooms', { skip: !existsSync(root + 'heroes/arba-four.mesh') }, () => {
  const index = JSON.parse(readFileSync(root + 'index.json', 'utf8'));
  const id = index.buildings.findIndex((b: { source: string }) => index.heroes[b.source] === 'arba-four');
  const tile = index.buildings[id].tile;
  const data = (name: string) => Uint8Array.from(readFileSync(root + name)).buffer;
  const first = answer({ kind: 'near', id, tile, data: data('tiles/' + tile + '.bin'), heroes: [['arba-four', data('heroes/arba-four.mesh')]],
    around: [{ at: [3588, -30, -360], radius: 20 }], broken: [] });
  assert.ok(first?.inside?.index.length);
  const next = answer({ kind: 'near', id, tile, data: null, heroes: [], around: [{ at: [3588, -30, -354], radius: 20 }], broken: [] });
  assert.deepEqual(next, first);
});
