import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { polygon } from '../../src/sim/region.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

// The marker shows the way and not the place behind the wall: src/sim/way.ts.

/** A house of eight by eight metres round the origin. Its only door is in the north wall, and he comes from the south. `front`: what the south wall is made of. */
const house = (front: 'concrete' | 'glass' = 'concrete') => [
  wall([0, 1.5, 4], [4, 1.5, 0.1], { health: 1e9, surface: front }), wall([-4, 1.5, 0], [0.1, 1.5, 4], { health: 1e9 }), wall([4, 1.5, 0], [0.1, 1.5, 4], { health: 1e9 }),
  wall([-2.4, 1.5, -4], [1.6, 1.5, 0.1], { health: 1e9 }), wall([2.4, 1.5, -4], [1.6, 1.5, 0.1], { health: 1e9 }),
];
const world = (target: Vec3, panels = house(), start: Vec3 = [0, 0, 14], players = 1) => new Game(config(3, players), { buildings: [building(...panels)], mission: arena({
  start, areas: { yard: polygon([[-30, -30], [30, -30], [30, 30], [-30, 30]], 1.5, 3) }, acts: [{ id: 'yard', region: ['yard'], beacon: target, population: [], quiet: true, done: () => false }],
}) });
/** He knows nothing and runs straight at the marker. */
function runs(g: Game, target: Vec3, seconds: number, marker: 'the way' | 'the place') {
  const p = g.s.players[0], stood: string[] = [];
  let t = 0;
  for (; t < seconds * 30 && Math.hypot(p.position[0] - target[0], p.position[2] - target[2]) > 1; t++) {
    const to = (marker === 'the way' ? p.way : undefined) ?? target;
    if (stood.at(-1) !== to.join()) stood.push(to.join());
    g.input(0, { seq: t + 1, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch: 0, buttons: B.sprint, weaponSlot: 0 });
    g.tick();
  }
  return { there: t < seconds * 30, stood };
}

test('whoever runs straight at the marker gets into a house whose door is at the back, and at the place itself he does not', () => {
  for (const front of ['concrete', 'glass'] as const) {
    const at: Vec3 = [0, 0, 1];
    assert.equal(runs(world(at, house(front)), at, 20, 'the place').there, false, 'the wall is no obstacle, so nothing was tried');
    const { there, stood } = runs(world(at, house(front)), at, 20, 'the way');
    assert.ok(there, `${front}: ${stood.join(' | ')}`);
    // Round two corners and through a door. More places than that, and the marker hops about before his feet.
    assert.ok(stood.length <= 8, `${stood.length} places: ${stood.join(' | ')}`);
  }
});
test('the metres are those he has to walk, and they grow less all the way', () => {
  const at: Vec3 = [0, 0, 1], g = world(at), p = g.s.players[0], far: number[] = [];
  for (let t = 0; t < 12; t++) g.tick();
  for (let t = 0; t < 400 && p.way; t++) {
    far.push(p.far!);
    const to = p.way;
    g.input(0, { seq: t + 1, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch: 0, buttons: 0, weaponSlot: 0 });
    g.tick();
  }
  // 10.6 to the first corner, 8.8 along the wall, 4 to the door and 5.5 inside.
  assert.ok(far[0] >= 28 && far[0] <= 32, `${far[0]} m round a house, the place is 13 m off`);
  assert.ok(far.at(-1)! < 9, `${far.at(-1)}`);
  for (let k = 1; k < far.length; k++) assert.ok(far[k] <= far[k - 1] + 1, `${far[k - 1]} and then ${far[k]}`);
});
test('where nothing is in the way the marker stands at the place, near or far, and also at a sign that hangs high', () => {
  for (const [at, start] of [[[0, 0, -20], [0, 0, 20]], [[3, 0, 9], [0, 0, 14]], [[0, 4, -10], [6, 0, 8]]] as [Vec3, Vec3][]) {
    const g = world(at, [wall([28, 1.5, 28], [0.1, 1.5, 0.5], { health: 1e9 })], start);
    for (let t = 0; t < 12; t++) g.tick();
    assert.equal(g.s.players[0].way, undefined, `${at}`);
  }
});
test('each of two players has a way of his own, whoever is on the ground keeps his, and all of it goes over the wire', () => {
  const at: Vec3 = [0, 0, 1], g = world(at, house(), [0, 0, 14], 2), [p, q] = g.s.players;
  q.position = [0, 0, -9];
  for (let t = 0; t < 12; t++) g.tick();
  assert.ok(p.way && p.far); assert.equal(q.way, undefined, 'he stands before the open door');
  const wire = new WorldFrame(); wire.update(g.tick().snapshot);
  const back = new SnapshotDecoder(1).decode(new SnapshotEncoder(1).encode(wire, { budget: 8192, stamp: 0, events: [], ref: [0, 0, 0], echo: { held: 0, stamp: 0 }, tolerance: new Float32Array(0) }));
  const got = back!.players[0];
  assert.equal(got.far, p.far); assert.ok(got.way!.every((n, i) => Math.abs(n - p.way![i]) < 0.2));
  p.health = 0; p.stance = 'downed';
  for (let t = 0; t < 12; t++) g.tick();
  assert.ok(p.way, 'he asks where to while he waits for help');
});
test('a trunk that passes between him and what he is shown takes nothing away', () => {
  // He runs by, twelve metres off, and a post half a metre thick stands between him and the place for a moment.
  const at: Vec3 = [0, 0, -6], g = world(at, [wall([0, 1.5, 0], [0.3, 1.5, 0.3], { health: 1e9 })], [-7, 0, 6]), p = g.s.players[0], seen = new Set<string>();
  let hid = 0;
  for (let t = 0; t < 12; t++) g.tick();
  for (let t = 0; t < 120; t++) {
    g.input(0, { seq: t + 1, moveX: 0, moveY: 1, yaw: -Math.PI / 2, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick();
    seen.add(p.way?.join() ?? 'the place'); if (g.world.covered(p.position[0], p.position[1] + 1.5, p.position[2], at[0], at[1] + 1.2, at[2])) hid++;
  }
  assert.ok(hid > 8 && p.position[0] > 3, `the post was in the way for ${hid} ticks, and he got to ${p.position[0].toFixed(1)}`);
  assert.deepEqual([...seen], ['the place']);
});
test('a low wall is climbed where the way round it is long, a high one and a short one he is led round', () => {
  // Twenty metres to each side and one high: 45 metres round it, and one climb.
  const at: Vec3 = [0, 0, -8], start: Vec3 = [0, 0, 8];
  for (const [half, long, goes] of [[0.5, 20, 'at it'], [1.5, 20, 'round'], [0.5, 3, 'round']] as const) {
    const g = world(at, [wall([0, half, 0], [long, half, 0.15], { health: 1e9 })], start);
    for (let t = 0; t < 40; t++) g.tick();
    const p = g.s.players[0]; assert.ok(p.far, 'the way is known');
    assert.equal(p.way ? 'round' : 'at it', goes, `${half * 2} m high, ${long * 2} m long: ${p.way} ${p.far}`);
  }
});
