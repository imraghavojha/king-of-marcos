import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { TileRoot } from '../../src/client/world/tile-root.ts';

test('stationary tile roots skip traversal and show arrivals immediately, including a moved parent', () => {
  const scene = new T.Scene(), root = new TileRoot(), far = new TileRoot(), door = new T.Mesh();
  root.add(far); scene.add(root, door);
  class Tile extends T.Mesh {
    visits = 0;
    override updateMatrixWorld(force?: boolean) { this.visits++; super.updateMatrixWorld(force); }
  }
  const wall = new Tile(); wall.position.x = 20; wall.updateMatrix(); wall.matrixAutoUpdate = false;
  far.add(wall);
  for (let i = 0; i < 6; i++) { door.position.y = i; scene.updateMatrixWorld(true); }
  assert.equal(wall.visits, 1);
  assert.equal(wall.matrixWorld.elements[12], 20);
  assert.equal(door.matrixWorld.elements[13], 5);
  scene.position.x = 12; scene.updateMatrixWorld();
  assert.equal(wall.visits, 2);
  assert.equal(wall.matrixWorld.elements[12], 32);
  const tile = new Tile(); tile.position.x = -4;
  root.add(tile);
  assert.equal(tile.matrixWorld.elements[12], 8);
  scene.updateMatrixWorld();
  assert.equal(tile.visits, 1);
  far.remove(wall); scene.position.x = 13; scene.updateMatrixWorld();
  assert.equal(wall.visits, 2);
  assert.equal(tile.matrixWorld.elements[12], 9);
});
