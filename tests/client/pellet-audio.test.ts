import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SimEvent } from '../../src/shared/types.ts';
import type { Scene } from '../../src/client/audio/engine.ts';
import { Touch } from '../../src/client/audio/touch.ts';

const shot: SimEvent = { type: 'shot', shooter: 0, weapon: 'pumpShotgun', origin: [0, 1, 0], direction: [0, 0, -1], seed: 1 };
const hit = (soldier: number): SimEvent => ({ type: 'soldierHit', soldier, position: [0, 1, -3], impulse: [0, 0, 0], part: 'torso', armor: 'none' });
function listen() {
  const heard: { id: string; speed: number; wait: number; db: number }[] = [];
  const mixer = { now: 7.435, play(id: string, _x: number, _y: number, _z: number, db: number, _flags: number, speed = 1, wait = 0) {
    heard.push({ id, speed, wait, db });
  } };
  const touch = new Touch({ mixer, me: 0, voices: { pain() {} } } as unknown as Scene);
  return { touch, heard };
}

test('one shotgun hit per target with a lower second layer behind the first contact', () => {
  const { touch, heard } = listen();
  touch.events([shot, ...Array.from({ length: 8 }, () => hit(1)), hit(2)]);
  assert.equal(heard.length, 3);
  const [first, weight, other] = heard;
  assert.ok(first.wait === 0 && other.wait === 0);
  assert.ok(weight.wait > 0 && weight.wait < 1 / 30);
  assert.ok(weight.db < first.db && weight.speed < first.speed);
  touch.events([shot, hit(1)]);
  assert.equal(heard.at(-1)?.wait, 0);
});

test('a rifle and the other players keep independent hits', () => {
  for (const weapon of [{ ...shot, weapon: 'huntingRifle' as const }, { ...shot, shooter: 1 }]) {
    const { touch, heard } = listen();
    touch.events([weapon, hit(1), hit(1), hit(1)]);
    assert.deepEqual(heard.map(h => h.wait), [0, 0, 0]);
  }
});
