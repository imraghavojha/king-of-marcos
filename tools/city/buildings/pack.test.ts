import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Vec3 } from '../../../src/shared/types.ts';
import { Structure, loadCityTile, panelCovers, rayPanel, toWorld } from '../../../src/shared/city-load.ts';
import { checkBuilding, packTile } from './pack.ts';
import { sampleHouse } from './sample.ts';

const near = (a: ArrayLike<number>, b: ArrayLike<number>, e = 6e-4) => {
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) assert.ok(Math.abs(a[i] - b[i]) < e, `${Array.from(a)} is not ${Array.from(b)}`);
};

test('a tile survives packing', () => {
  const source = [sampleHouse(7), { ...sampleHouse(9, 40, 2, -10), name: 'Tapo Bell é' }];
  const extra = new Uint8Array([1, 2, 3]);
  const tile = loadCityTile(packTile(source, extra));
  assert.deepEqual([...tile.extra], [1, 2, 3]);
  tile.buildings.forEach((b, i) => {
    const s = source[i];
    assert.deepEqual([b.id, b.name, b.hero, b.enterable, b.panels.length], [s.id, s.name, s.hero, s.enterable, s.panels.length]);
    near([...b.min, ...b.max], [...s.min, ...s.max]);
    b.panels.forEach((p, j) => {
      const q = s.panels[j];
      assert.deepEqual([p.kind, p.surface, p.build, p.storey, p.health, p.mass, p.supports], [q.kind, q.surface, q.build, q.storey, q.health, q.mass, q.supports]);
      near([...p.center, ...p.half, p.yaw, p.pitch, ...(p.outline ?? []), ...(p.opening ?? [])], [...q.center, ...q.half, q.yaw, q.pitch, ...(q.outline ?? []), ...(q.opening ?? [])]);
      near([p.need], [q.need], 0.003);
    });
  });
});

test('bad data is refused', () => {
  assert.throws(() => loadCityTile(new ArrayBuffer(8)));
  assert.throws(() => loadCityTile(packTile([sampleHouse()]).slice(0, -4)));
  const loop = sampleHouse();
  loop.panels[0].supports = [loop.panels.length - 1];
  assert.throws(() => checkBuilding(loop), /loop/);
});

test('rays meet walls from outside and pass through openings', () => {
  const { panels } = sampleHouse();
  const hit = (o: Vec3, d: Vec3, kind?: string) => panels
    .map((p, i) => ({ i, p, normal: [0, 0, 0] as Vec3, t: 0 }))
    .map((h) => ({ ...h, t: rayPanel(h.p, o, d, 50, h.normal) }))
    .filter((h) => h.t >= 0 && (!kind || h.p.kind === kind)).sort((a, b) => a.t - b.t)[0];
  const wall = hit([-4.2, 1, -10], [0, 0, 1]);
  assert.equal(wall.p.kind, 'wall');
  near([wall.t, ...wall.normal], [6.92, 0, 0, -1]);
  assert.equal(hit([-3, 1.5, -10], [0, 0, 1]).p.kind, 'window');
  assert.equal(hit([0, 1, -10], [0, 0, 1]).p.kind, 'door');
  near(hit([-10, 1, 0.2], [1, 0, 0]).normal, [-1, 0, 0]);
  near(hit([10, 1, 0.2], [-1, 0, 0]).normal, [1, 0, 0]);
  // Each roof slope faces up and away from the ridge.
  const front = hit([0, 20, -1.5], [0, -1, 0]), rear = hit([0, 20, 1.5], [0, -1, 0]);
  assert.ok(front.p.kind === 'roof' && front.normal[1] > 0.7 && front.normal[2] < -0.4);
  assert.ok(rear.p.kind === 'roof' && rear.normal[1] > 0.7 && rear.normal[2] > 0.4);
  near([toWorld(front.p, 0, 0, front.p.half[2])[1]], [toWorld(rear.p, 0, 0, rear.p.half[2])[1]]);
  const gable = panels.find((p) => p.outline)!;
  assert.ok(panelCovers(gable, 0, 0) && !panelCovers(gable, 2.5, 0.7));
});

test('a house stands with one wall gone and falls without its ground floor', () => {
  const house = sampleHouse();
  const ground = house.panels.flatMap((p, i) => (p.kind === 'wall' && p.storey === 0 ? [i] : []));
  const one = new Structure(house);
  const fell = one.remove([ground[0]]);
  assert.ok(fell.every((i) => house.panels[i].kind === 'window'), `fell: ${fell.map((i) => house.panels[i].kind)}`);
  const all = new Structure(house);
  all.remove(ground);
  assert.equal(all.standing.reduce((a, b) => a + b, 0), 0);
});

test('furniture belongs to the correct panel across buildings without changing client bytes',()=>{
 const a=sampleHouse(41),b=sampleHouse(88,40,2,-10);
 b.panels[1].furniture=[{center:[42,1,7],half:[1,.75,.5],yaw:.23,surface:'wood'}];
 b.panels[3].furnishing=true;
 const bytes=packTile([a,b],new Uint8Array([9,8,7]));
 const tile=loadCityTile(bytes);
 assert.equal(tile.buildings[0].panels[1].furniture,undefined);
 assert.deepEqual(tile.buildings[1].panels[1].furniture?.[0].center,[42,1,7]);
 assert.ok(tile.buildings[1].panels[3].furnishing);
 assert.deepEqual([...tile.extra],[9,8,7]);
 const words=new Uint32Array(bytes);
 words[words[9]/4]=0xffffffff;
 assert.throws(()=>loadCityTile(bytes),/furniture owner/);
 words[10]=0xffffffff;
 assert.throws(()=>loadCityTile(bytes),/furniture table/);
});
