import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { led } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import type { Snapshot } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/index.ts';
import type { Turn } from '../../tools/lab/curve.ts';
import { line, measure, shares } from '../../tools/lab/hits.ts';
import { ORDINARY, person } from '../../tools/lab/person.ts';

// The ordinary player: the good shot is not touched by him, and he shoots as badly as he is meant to.

/** A staged fight: eight men 12 to 26 m in front of him, twenty seconds, every step of it. */
const mission = (): Mission => ({ id: 'lab-ordinary', course: {}, start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 200 } }, acts: [{ id: 'one', region: ['here'], beacon: null, quiet: true, done: () => false }] }) as Mission;
function steps(who?: 'ordinary'): string {
  const s = new Session({ mission: 'lab-ordinary', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission() }), g = s.game.s, mind = person(s.game, 1, 0, who), h = createHash('sha256');
  let now = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups } as Snapshot;
  for (let t = 0; t < 600; t++) {
    if (!t) for (let k = 0; k < 8; k++) s.game.runtime.act({ spawn: { unit: 'levy', at: [(k - 4) * 2, 0, -12 - 2 * k], fixed: true, count: 1 } });
    g.players[0].health = 100;
    now = s.step([mind.play(led(s.game, now))], mind.look).snapshot;
    h.update(new Float64Array([...g.players[0].position, g.players[0].yaw, g.players[0].pitch, g.players[0].ammo]));
    h.update(new Float64Array(g.army.hp));
  }
  return h.digest('hex');
}

test('nothing in the settings of the ordinary player reaches the good shot', () => {
  const good = steps(), poor = steps('ordinary'), kept = { ...ORDINARY };
  assert.notEqual(poor, good);
  Object.assign(ORDINARY, { notice: [90, 120], edge: 40, first: [1, 1], settle: 90, wander: 0.2, near: 3, lag: 30, early: 8, late: 1, step: 0 });
  try { assert.equal(steps(), good); assert.notEqual(steps('ordinary'), poor); } finally { Object.assign(ORDINARY, kept); }
});

/** Shares of hits: up to 10 m, 10 to 30 m, beyond, and in all. Around what eight seeds of mission 1 gave on 25 December (68.7, 24.8, 15.5, 46.3 %). */
const WINDOW: [number, number][] = [[0.55, 0.78], [0.17, 0.45], [0.08, 0.24], [0.38, 0.52]];
test('over eight seeds of mission 1 the ordinary player hits inside his window', async () => {
  const turns: Turn[] = Array.from({ length: 8 }, (_, i) => ({ mission: '01-quiet-hours', seed: i + 1, crew: 1, minutes: 6, who: 'ordinary' as const })), games = await measure(turns, 4);
  assert.equal(games.length, 8);
  shares(games).forEach((s, k) => assert.ok(s >= WINDOW[k][0] && s <= WINDOW[k][1], `${['up to 10 m', '10 to 30 m', 'beyond 30 m', 'in all'][k]}: ${(s * 100).toFixed(1)} %. ${line(games)}`));
});
