import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { newYear } from '../../src/client/stage/missions/04.ts';
import { Casting, ROLES } from '../../src/client/stage/folk/roles.ts';
import { ROAD } from '../../content/missions/04-new-year/road.ts';

test('on the road home everybody freed is there once: ten people with ten faces, and nobody still waits in the bowl', async () => {
  const level = await levelFor('04-new-year'), s = new Session({ mission: '04-new-year', act: ROAD, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, level()), stage = new Stage(newYear);
  const there = new Map([...new Set(Object.values(ROLES).flat())].map((id) => [id, 1])), casting = new Casting();
  for (let t = 0; t < 100; t++) {
    const { snapshot, events } = s.step([{ seq: t, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }]), notes = stage.read(s.game, snapshot, events as never).notes.filter((n) => n.model === 'actor');
    if (t % 33) continue;
    const walk = notes.filter((n) => n.key.startsWith('person:')), keys = notes.map((n) => n.key), face = new Map<string, string>();
    assert.equal(walk.length, 10);
    assert.deepEqual(keys.filter((k) => /^(penned|queue\/)/.test(k)), []);
    for (const n of notes) { const id = casting.pick(n.key, n.role!, there, keys)!; assert.ok(!face.has(id), `tick ${t}: ${n.key} and ${face.get(id)} are both ${id}`); face.set(id, n.key); }
  }
});
