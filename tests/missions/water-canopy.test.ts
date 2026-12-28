import assert from 'node:assert/strict';
import test from 'node:test';
import { lake } from '../../content/missions/07-high-water/lake.ts';
import { sail } from '../../content/missions/07-high-water/lakeside.ts';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '07-high-water', level = await levelFor(mission);
test('the glass boat slides against the covered stage with all four aboard', () => {
  const players = CHARACTERS.map((character, id) => ({ character, id, name: '' }));
  const g = new Session({ mission, act: 'drift', seed: 1, players }, level()).game;
  g.tick();
  const b = g.s.vehicles.find(v => v.tag === 'glass')!;
  for (const side of [-1, 1]) {
    b.yaw = side < 0 ? 2.94 : -0.2;
    const reach = Math.abs(4.7 * Math.cos(b.yaw)) + Math.abs(1.45 * Math.sin(b.yaw));
    const z = 169 + side * (3.05 + reach - 0.32);
    b.position = [455.54, -39.6, z];
    b.speed = 9;
    for (const p of g.s.players) {
      p.vehicle = p.id === 0 ? b.id : null;
      p.deck = p.id === 0 ? undefined : b.id;
      p.position = [455.54, -39.15, z + p.id];
    }
    lake(g.runtime);
    assert.ok(Math.abs(b.position[2] - z - side * 0.32) < 0.001);
    assert.ok(Math.abs(b.position[0] - 455.54) < 0.001);
    assert.ok(b.speed < 9 && b.speed > 0);
    for (const p of g.s.players) assert.ok(Math.abs(p.position[2] - b.position[2] - p.id) < 0.001);
    lake(g.runtime);
    assert.ok(Math.abs(b.position[2] - z - side * 0.32) < 0.001);
  }
});

test('on the chase down the lawn the way leads past the stage lights', () => {
  const to = [454, 189] as const;
  let at: readonly [number, number] = [461, 155];
  for (let n = 0; n < 6 && at !== to; n++) {
    const next = sail(at, to);
    for (let i = 0; i <= 100; i++) {
      const x = at[0] + (next[0] - at[0]) * i / 100, z = at[1] + (next[1] - at[1]) * i / 100;
      assert.ok(Math.abs(x - 455.54) > 6.17 || Math.abs(z - 169) > 4.5);
    }
    at = next;
  }
  assert.equal(at, to);
});
