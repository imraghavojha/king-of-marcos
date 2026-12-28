import assert from 'node:assert/strict';
import test from 'node:test';
import { crouches, runner, RUNNERS } from '../../content/missions/01-quiet-hours/crowd.ts';

test('as the shutter opens the four by the pool lead west instead of crossing the doorway to the east lot', () => {
  const group = RUNNERS.flatMap((r, i) => r.step === 'quiet' ? [i] : []);
  assert.equal(group.length, 4);
  for (const i of group) {
    const start = crouches(i)!.at, from = RUNNERS[i].from;
    for (let frame = 0; frame <= 6 * 30; frame++) {
      const p = runner(i, from + frame / 30)!.at;
      assert.ok(p[0] <= start[0] + 0.1);
    }
    assert.ok(runner(i, from + 6)!.at[0] < 3540);
  }
});

test('the car park already holds the crossing pair and the yard runners before the wing comes down', async () => {
  const { Session } = await import('../../src/lab/session.ts');
  const { Frame } = await import('../../src/client/stage/score.ts');
  const { quietHours } = await import('../../src/client/stage/missions/01.ts');
  const { CROSS } = await import('../../content/missions/01-quiet-hours/places.ts');
  const { default: mission } = await import('../../content/missions/01-quiet-hours/index.ts');
  const s = new Session({ mission: mission.id, players: [{ id: 0, character: 'raghav', name: '' }], seed: 1 }, { mission, capacity: 400 });
  const { snapshot } = s.step([]);
  const cues = new Map([['run/dressed', 1], ['big/front', 30]]);
  const keys = [...CROSS.map((_, n) => 'person:cross' + n), ...RUNNERS.flatMap((r, i) => r.step === 'flow/yard' ? ['flee/' + i] : [])];
  for (const tick of [60, 180, 240, 243]) {
    if (tick === 180) cues.set('big/lot', tick);
    if (tick === 240) cues.set('big/wing', tick);
    const frame = new Frame(mission, { ...snapshot, tick, people: tick <= 240 ? [] :
      CROSS.map(({ from }, i) => ({ id: 'cross' + i, kind: 'neighbour', position: [...from], mode: 'wait' })) }, cues, 'run', tick / 30);
    quietHours(frame);
    for (const key of keys) {
      const matches = frame.notes.filter(n => n.key === key);
      assert.equal(matches.length, 1, key + ' at ' + tick);
      const at = key.startsWith('person:') ? CROSS[Number(key.at(-1))].from : crouches(Number(key.slice(5)))!.at;
      assert.deepEqual(matches[0].position, at);
    }
  }
});
