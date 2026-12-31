import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { quietFloor } from '../../src/client/stage/missions/12.ts';

test('from the top of the steps the light leads around the wall to the north door', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '12-quiet-floor', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, seed: 1, players }, (await levelFor(mission))());
  const { snapshot, events } = s.step([]);
  const f = new Stage(quietFloor).read(s.game, snapshot, events);
  const [a, , b] = s.game.point('north');
  let left = Infinity;
  for (const [i, [x, z]] of [[-387.5, 45.5], [-393, 42], [-401.5, 36.5]].entries()) {
    const [u, y, v] = f.notes.find(n => n.key === 'under' + i)!.position;
    assert.ok(!s.game.world.covered(x, 4.75, z, u, y, v), 'hidden at ' + i);
    const distance = Math.hypot(u - a, v - b);
    assert.ok(distance < left);
    left = distance;
  }
  assert.ok(left < 1);
});

test('the lamps at the north door burn until somebody is inside, and then two candles lead to the stairs', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '12-quiet-floor', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'quiet', seed: 1, players }, (await levelFor(mission))());
  s.step([]);
  const { snapshot } = s.step([]), { world } = s.game, stage = new Stage(quietFloor);
  const read = (at: [number, number, number], later: number) => {
    snapshot.players[0].position = at;
    return stage.read(s.game, { ...snapshot, tick: snapshot.tick + later * 30 }, []).notes;
  };
  // Ten seconds after the first of them has come up the steps he still stands in front of it.
  assert.ok(read([-399, 3.18, 38], 10).find(n => n.key === 'under2')!.cd! > 450);
  const notes = read([-403, 3.18, 29], 20);
  // It used to go down to 330; since db547fe49 it is put out, and then there is no note of it at all.
  assert.ok((notes.find(n => n.key === 'under2')?.cd ?? 0) < 400);
  const [corner, foot] = [0, 1].map(i => notes.find(n => n.key === `foyer${i}wick`)!.position);
  assert.ok(!world.covered(-402.8, 4.75, 29, ...corner));
  assert.ok(!world.covered(-401.2, 4.75, 21.4, ...foot));
  const [x, , z] = s.game.point('rope2');
  assert.ok(Math.hypot(foot[0] - x, foot[2] - z) < 2.5);
});

test('from the threshold a lamp shows through the door, and the next one round the corner', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '12-quiet-floor', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'quiet', seed: 1, players }, (await levelFor(mission))());
  s.step([]);
  const { snapshot } = s.step([]), { world } = s.game, stage = new Stage(quietFloor);
  const read = (at: [number, number, number]) => { snapshot.players[0].position = at; return stage.read(s.game, snapshot, []).notes; };
  const notes = read([-406, 3.18, 36]), at = (key: string) => notes.find(n => n.key === key)!.position;
  assert.ok(!world.covered(-406, 4.75, 36, ...at('within0')));
  assert.ok(!world.covered(-406, 4.75, 32, ...at('within1')));
  assert.ok(!world.covered(-403, 4.75, 29.5, ...at('foyer0fire')));
  // At the stairs they have done their work, and it is as dark in there as it was.
  const later = read([-398, 3.18, 18]);
  assert.ok(!later.some(n => /^within[01]$/.test(n.key)));
  const landing = later.find(n => n.key === 'within2')!.position;
  for (const [x, z] of [[-400.4, 21.4], [-398.4, 19.8], [-396.9, 19.2]]) assert.ok(!world.covered(x, 4.75, z, ...landing), `${x},${z}`);
  assert.ok(!read([-397, 5.9, 13]).some(n => n.key.startsWith('within')));
  assert.ok(later.find(n => n.key === 'foyer0fire')!.cd! < 110);
});

// A second try of this act begins on the steps outside. For one build its lamps were out, because the first try can only begin indoors.
test('a retry on the steps outside finds the same lamps, and nobody who came in by the south door is called back to the north one', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '12-quiet-floor', players = [{ id: 0, character: 'raghav' as const, name: '' }];
  const s = new Session({ mission, act: 'quiet', seed: 1, players }, (await levelFor(mission))());
  s.step([]);
  const { snapshot } = s.step([]), lamps = () => new Stage(quietFloor).read(s.game, snapshot, []).notes.filter(n => /^under\d$/.test(n.key)).length;
  assert.ok(snapshot.players[0].position[0] > -380, 'he does not begin outside any more: ' + snapshot.players[0].position);
  assert.equal(lamps(), 3);
  snapshot.players[0].position = [...s.game.point('lobby')];
  assert.equal(lamps(), 0);
});
