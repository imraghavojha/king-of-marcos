// Everybody whom only the stage knows goes through the engine too: folk/room.ts, without a picture.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { ClientContext } from '../../src/client/core/context.ts';
import type { Pose } from '../../src/client/stage/folk/mind.ts';
import { Room } from '../../src/client/stage/folk/room.ts';
import type { Frame, Note } from '../../src/client/stage/score.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { World } from '../../src/sim/world.ts';

type Cast = { key: string; at: Vec3 | ((t: number) => Vec3); pose?: Pose; more?: Partial<Note> };
/** A wall along x at z = 0, 0.3 m thick, with a door two metres wide at x = 5. */
const house = { id: 1, panels: [[-10, 4], [6, 20]].map(([a, b]) => ({ kind: 'wall', material: 'brick', center: [(a + b) / 2, 1.5, 0], half: [(b - a) / 2, 1.5, 0.15], yaw: 0, pitch: 0, health: 1e6, supports: [] })) } as unknown as NonNullable<ConstructorParameters<typeof World>[0]>[number];
function play(cast: Cast[], seconds: number, extra: { player?: (t: number) => Vec3; soldier?: Vec3; fps?: number } = {}) {
  const world = new World([house]), room = new Room(), ways: Vec3[][] = [], fps = extra.fps ?? 60,
    ctx = { level: { world }, camera: { position: { x: 0, y: 1.6, z: 5 } } } as unknown as ClientContext;
  let was = extra.player?.(0);
  for (let i = 0; i < seconds * fps; i++) {
    const t = i / fps, notes = cast.map((c) => ({ key: c.key, model: 'actor', role: 'student', pose: c.pose ?? 'wait', yaw: 0, position: [...(typeof c.at === 'function' ? c.at(t) : c.at)], ...c.more })) as Note[];
    const at = extra.player?.(t), runs = at ? [{ at, vx: (at[0] - was![0]) * fps, vz: (at[2] - was![2]) * fps }] : [];
    was = at;
    const m = extra.soldier;
    const s = { players: at ? [{ id: 0, position: at, stance: 'stand', vehicle: null }] : [], people: [], soldiers: m ? { count: 1, id: [7], anim: [0], flags: [0], x: [m[0]], y: [m[1]], z: [m[2]], yaw: [0] } : { count: 0 } };
    room.place({ notes, s } as unknown as Frame, ctx, 1 / fps, runs);
    ways.push(notes.map((n) => n.position));
  }
  return { ways, last: ways.at(-1)!, world, size: room.size };
}
const far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

test('whoever is put into a wall stands beside it from the first picture on', () => {
  const { ways } = play([{ key: 'a', at: [0, 0, 0.1] }], 1);
  for (const [a] of ways) assert.ok(Math.abs(a[2]) > 0.38, `in the wall: ${a}`);
  assert.ok(far(ways[0][0], [0, 0, 0.1]) < 0.7);
});
test('two with the same mark stand side by side, and nobody jumps', () => {
  const { ways, last } = play([{ key: 'a', at: [0, 0, 3] }, { key: 'b', at: [0, 0, 3] }], 3);
  assert.ok(far(last[0], last[1]) > 0.44, `${far(last[0], last[1])}`);
  for (let i = 1; i < ways.length; i++) for (const k of [0, 1]) assert.ok(far(ways[i][k], ways[i - 1][k]) < 0.15);
});
test('a line through a wall ends at the wall, and whoever walks it does not go through', () => {
  const { ways } = play([{ key: 'a', at: (t) => [0, 0, 2 - t] }], 3);
  // In the end he leans on it with one shoulder.
  for (const [a] of ways) assert.ok(a[2] > 0.33, `${a}`);
});
test('through the door he goes as he was sent', () => {
  const { last } = play([{ key: 'a', at: (t) => [5, 0, 2 - 1.4 * t] }], 3);
  assert.ok(last[0][2] < -1.9, `${last[0]}`);
});
test('a player who walks into somebody pushes them aside, and a soldier who stands there stays', () => {
  const { ways } = play([{ key: 'a', at: [0, 0, 3] }], 3, { player: (t) => [-2 + 1.4 * t, 0, 3] });
  ways.forEach(([a], i) => assert.ok(far(a, [-2 + (1.4 * i) / 60, 0, 3]) > 0.4, `${i}: ${a}`));
  const { last } = play([{ key: 'a', at: (t) => [-2 + Math.min(2, t), 0, 3] }], 4, { soldier: [0, 0, 3] });
  assert.ok(far(last[0], [0, 0, 3]) > 0.44, `${last[0]}`);
});
test('they step aside for somebody who runs, and come back', () => {
  const { ways, last } = play([{ key: 'a', at: [0, 0, 3] }], 8, { player: (t) => [-6 + 6 * t, 0, 3.1] });
  assert.ok(ways.some(([a]) => far(a, [0, 0, 3]) > 0.45));
  assert.ok(far(last[0], [0, 0, 3]) < 0.1, `${last[0]}`);
});
test('two who hold each other are not parted, but stand in no wall', () => {
  const { last } = play([{ key: 'a', at: [0, 0, 0.3], pose: 'hug' }, { key: 'b', at: [0.34, 0, 0.3], pose: 'hugged' }], 2);
  assert.ok(Math.abs(far(last[0], last[1]) - 0.34) < 0.12, `${far(last[0], last[1])}`);
  assert.ok(last[0][2] > 0.4 && last[1][2] > 0.4);
});
test('who sits or lies stays where the scene has put them, and who passes goes round those who sit', () => {
  const { ways, last } = play([{ key: 'a', at: [0, 0, 3], pose: 'sit' }, { key: 'b', at: [2, 0, 3], pose: 'lie' }, { key: 'c', at: (t) => [-3 + Math.min(6, 1.4 * t), 0, 3.05], pose: 'walk' }], 9);
  assert.deepEqual(last[0], [0, 0, 3]);
  assert.deepEqual(last[1], [2, 0, 3]);
  for (const w of ways) assert.ok(far(w[2], w[0]) > 0.4, `${w[2]}`);
  assert.ok(far(last[2], [3, 0, 3.05]) < 0.1, `${last[2]}`);
});
test('whoever is not wanted any more is no body any more, however fast the screen is', () => {
  for (const fps of [24, 60, 144]) assert.equal(play([{ key: 'a', at: [0, 0, 3] }], 1, { fps }).size, 1);
});
test('whoever stands in a bus goes along with it and is not pushed out through its side', () => {
  const world = new World([]), room = new Room(), bus = { id: 0, kind: 'bus', position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], health: 100, occupants: [] };
  world.boats = [bus] as never;
  const ctx = { level: { world }, camera: { position: { x: 5, y: 1.6, z: -5 } } } as unknown as ClientContext;
  for (let i = 0; i < 90; i++) {
    bus.position[2] = -i * 0.1;
    const driver = { key: 'driver', model: 'actor', role: 'mechanic', pose: 'wait', yaw: 0, position: [0.05, 0.63, -3.7 - i * 0.1] as Vec3 },
      beside = { key: 'beside', model: 'actor', role: 'student', pose: 'wait', yaw: 0, position: [1.1, 0, 2] as Vec3 };
    const s = { players: [], people: [], vehicles: [bus], soldiers: { count: 0 } };
    room.place({ notes: [driver, beside], s } as unknown as Frame, ctx, 1 / 30, []);
    assert.ok(far(driver.position, [0.05, 0, -3.7 - i * 0.1]) < 0.02, `${i}: ${driver.position}`);
    if (i > 5 && i < 25) assert.ok(beside.position[0] > 1.4, `in the side of the bus: ${beside.position}`);
  }
});
