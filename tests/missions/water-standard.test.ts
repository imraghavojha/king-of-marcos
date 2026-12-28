import assert from 'node:assert/strict';
import test from 'node:test';
import { highWater } from '../../src/client/stage/missions/07.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Session } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '07-high-water', level = await levelFor(mission);
test('the three lengths of cloth go with their mast', () => {
  for (const act of ['rain', 'drift']) {
    const scene = level(), g = new Session({ mission, act, seed: 1, players: [{ id: 0, character: CHARACTERS[0], name: '' }] }, scene).game;
    for (let i = 0; i < 30; i++) g.tick();
    const { snapshot, events } = g.tick(), f = new Timeline().read(scene.mission, snapshot, events);
    highWater(f);
    const mast = g.world.course!.piece('mast');
    assert.equal(snapshot.course!.gone.includes(mast), act === 'drift');
    assert.equal(f.notes.filter(n => /^standard[0-2]$/.test(n.key)).length, act === 'rain' ? 3 : 0, act);
  }
});
