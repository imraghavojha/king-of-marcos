import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { solidRay } from '../../src/client/core/aim.ts';
import { inside } from '../../src/client/core/solid.ts';
import backs from '../../src/client/core/seat-backs.json' with { type: 'json' };
import { HULLS } from '../../src/client/core/trim-boxes.ts';
import { atTrim, trimRay, Trims, trimsOf } from '../../src/client/core/trims.ts';
import { Session } from '../../src/lab/session.ts';
import type { CompiledBuilding } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { World } from '../../src/sim/world.ts';
import { levelFor } from '../../tools/lab/level.ts';

const BACKS = backs as unknown as Record<number, { panels: number; list: number[][] }>;
const up = { active: () => true } as unknown as World;
/** A pilaster of 40 by 20 cm, and a beam that leans by 45 degrees. */
const pilaster = () => { const t = new Trims(); t.add([1, 2, 0.25], [0.2, 2, 0.1], 0, 0, 0); return t; };

test('a pilaster stops the lens where it is drawn, and whoever stands in it sees out of it', () => {
  const t = pilaster();
  assert.ok(Math.abs(t.ray(up, [1, 1.6, 3], [0, 0, -1], 5) - 2.65) < 1e-6); assert.equal(t.ray(up, [0, 1.6, 3], [0, 0, -1], 5), 5); assert.equal(t.ray(up, [1, 1.6, 0.3], [0, 0, 1], 5), 5);
  assert.ok(t.touch(up, 1, 1.5, 0.36, 0.02, 0.04)); assert.ok(!t.touch(up, 1.4, 1.5, 0.36, 0.02, 0.04)); assert.equal(t.ray(up, [1, 9, 0.25], [0, -1, 0], 20), 5);
});
test('a leaning beam is met where it is and not in the box round it', () => {
  const t = new Trims(); t.add([0, 2, 2], [0.1, 0.1, 1.5], 0, Math.PI / 4, 0);
  assert.ok(Math.abs(t.ray(up, [2, 2, 2], [-1, 0, 0], 4) - 1.9) < 1e-6); assert.equal(t.ray(up, [2, 2, 2.8], [-1, 0, 0], 4), 4); assert.ok(t.ray(up, [2, 1.2, 2.8], [-1, 0, 0], 4) < 4);
});
test('it goes with its panel', () => {
  let stands = true; const w = { active: () => stands } as unknown as World, t = pilaster(); assert.ok(t.touch(w, 1, 1.6, 0.3, 0.02, 0)); stands = false; assert.ok(!t.touch(w, 1, 1.6, 0.3, 0.02, 0)); assert.equal(t.ray(w, [1, 1.6, 3], [0, 0, -1], 5), 5);
});
test('another build of a house gets nothing', () => {
  const [id] = Object.keys(HULLS).map(Number), b: CompiledBuilding = { id, name: null, hero: true, enterable: true, min: [-4, 0, -4], max: [4, 4, 4], panels: [{ kind: 'wall', surface: 'brick', build: 'brick', center: [0, 2, 0], half: [3, 2, 0.2], yaw: 0, pitch: 0, storey: 0, health: 100, mass: 100, supports: [], need: 0, outline: null, opening: null }] };
  assert.equal(trimsOf(new World([b])), null);
});
// Until 1 January 2027 this was asked at the pillar by the ticket booth, 569.23/106.1. That one is solid for everybody now (src/shared/hung.json, tests/missions/hung.test.ts),
// so a round ends at it. What only the lens knows are the plinths and frames thinner than the rule for bodies, and the backs of the seats.
test('mission 6: a back of a seat stops the lens and a hand, and the simulation does not know it', { skip: !existsSync('assets/built/city/buildings/index.json') }, async () => {
  const mission = '06-home-court', w = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))()).game.world;
  const [panel, x, y, z] = BACKS[5].list[300], m = w.boxes[w.boxes.findIndex((b) => b.b === 5) + panel].panel.center, at: Vec3 = [m[0] + x, m[1] + y, m[2] + z];
  const boxes = w.boxes.length; assert.ok(atTrim(w, ...at, 0.02, 0.04) && inside(w, at)); assert.equal(w.boxes.length, boxes);
  // From somewhere in the concourse the lens is stopped by it, and a round and its aim go on as before.
  let met = 0; for (let k = 0; k < 24; k++) { const d: Vec3 = [Math.sin((k * Math.PI) / 12), 0, Math.cos((k * Math.PI) / 12)], o = at.map((v, i) => v - d[i] * 0.8) as Vec3, far = solidRay(w, o, d, 1.2); if (trimRay(w, o, d, far) < far) met++; assert.equal(solidRay(w, o, d, 1.2), far); } assert.ok(met > 6, `${met}`);
});
