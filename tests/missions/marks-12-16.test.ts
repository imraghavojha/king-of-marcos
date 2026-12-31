import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { areas as quiet } from '../../content/missions/12-quiet-floor/places.ts';
import { areas as first } from '../../content/missions/16-first-day/places.ts';
import { FRIENDS } from '../../content/missions/16-first-day/friends.ts';

// A place where somebody is led to, starts, waits or finds medicine is one where he can stand: a tree trunk, a stair and a partition had some of them.
const skip = !existsSync('assets/built/' + INDEX_PATH);
const free = async (mission: string, act: string, marks: [string, ArrayLike<number>][]) => {
  const s = new Session({ mission, seed: 3, act, players: [{ id: 0, character: 'raghav', name: '' }] } as ConstructorParameters<typeof Session>[0], (await levelFor(mission))()), w = s.game.world;
  s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }]);
  for (const [name, at] of marks) {
    const [x, y, z] = at as unknown as Vec3, h = w.groundHeight(x, z, y + 0.6);
    assert.ok(Math.abs(h - y) < 0.6, `${name}: the floor is at ${h}, not at ${y}`);
    assert.ok(!w.blocked(x, h + 0.02, z, 0.31, 1.66), `${name}: something solid stands at ${[x, y, z]}`);
  }
};
test('12: the foot of the stair, the desk and the way to the ropes are free', { skip }, () =>
  free('12-quiet-floor', 'quiet', [['rope2', quiet.rope2.center], ['desk', quiet.desk.center], ['north', quiet.north.center], ['inner way', [-406.6, 3.18, 28]]]));
test('16: whoever begins behind the stockade, and the friend at the steps, stand in the open', { skip }, () =>
  free('16-first-day', 'hill', [['behind', first.behind.center], ...FRIENDS.map((f): [string, Vec3] => [f.id, f.at])]));
