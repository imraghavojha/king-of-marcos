import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { missionFor } from '../../content/missions/campaign.ts';
import { floorBounds } from '../../src/client/stage/floor-bounds.ts';
import { drawPiece } from '../../src/client/stage/heave-look.ts';
import { breaksUp, partOf, split } from '../../src/client/stage/landing.ts';

test('a broken floor bounds every corner of each piece without dragging the rest of its floor along', async () => {
  const v = new T.Vector3();
  for (const id of ['01-quiet-hours', '09-top-down']) {
    let tighter = 0;
    for (const def of (await missionFor(id)).course!.pieces!) {
      const at = breaksUp(def);
      if (!at) continue;
      const cut = split(drawPiece(def), at.cuts.length + 1, p => partOf(at, p));
      const position = new T.BufferAttribute(cut.data.position, 3);
      for (const index of cut.parts) {
        if (index.length < 6) continue;
        const g = new T.BufferGeometry();
        g.setAttribute('position', position);
        g.setIndex(new T.BufferAttribute(index, 1));
        g.computeBoundingSphere();
        const radius = g.boundingSphere!.radius;
        floorBounds(g);
        if (g.boundingSphere!.radius < radius * 0.8) tighter++;
        for (const i of index) assert.ok(g.boundingSphere!.containsPoint(v.fromBufferAttribute(position, i)));
      }
    }
    assert.ok(tighter > 0, id);
  }
});

test('an empty handover still uses the bounds of the original mesh', () => {
  const g = new T.BoxGeometry();
  g.computeBoundingSphere();
  const before = g.boundingSphere!.clone();
  g.setIndex([0, 0, 0]);
  floorBounds(g);
  assert.deepEqual(g.boundingSphere, before);
});
