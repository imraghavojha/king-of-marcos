import test from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { solidRay } from '../../src/client/core/aim.ts';
import { hall } from '../../content/missions/05-still-water/places.ts';
import m from '../../content/missions/05-still-water/index.ts';

test('the dressed stone at the back of the lobby stops people and the lens, and nothing one needs lies in it', async () => {
  const mission = '05-still-water', w = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))()).game.world;
  const a = hall(13, 1.6, 0), b = hall(13, 1.6, 6), d = a.map((v, k) => (b[k] - v) / 6) as [number, number, number];
  assert.ok(Math.abs(solidRay(w, a, d, 7, true) - 2.63) < 0.05); assert.ok(w.blocked(...hall(13, 0.4, 4), 0.3, 1.6));
  const act = m.acts.find((x) => x.id === 'coats')!, spots = [...(act.arrive ?? []).flatMap((x) => (typeof x === 'object' && 'reward' in x && Array.isArray(x.at) ? [x.at] : [])), ...(act.population ?? []).filter((x) => x.id === 'clerk').map((x) => x.at)] as [number, number, number][];
  assert.equal(spots.length, 3); for (const p of spots) assert.ok(!w.blocked(p[0], p[1] + 0.17, p[2], 0.3, 1.6), `${p} is in something`);
});
