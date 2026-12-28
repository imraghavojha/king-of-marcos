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

test('both sides of the lot wait in view and start from separate places', () => {
  const waiting = RUNNERS.flatMap(({ way }, n) =>
    way === 'left' || way === 'across' || way === 'yard' ? [n] : []);
  for (const n of waiting) {
    const low = crouches(n);
    assert.equal(low?.since, '', 'missing before the lot opens: ' + n);
    const [x, , z] = low!.at;
    for (const k of waiting) {
      if (k >= n) break;
      const [a, , b] = crouches(k)!.at;
      assert.ok(Math.hypot(x - a, z - b) > 0.7, n + ' on ' + k);
    }
  }
});

test('the truck does not clear the two behind the cars or the neighbours still waiting to run', async () => {
  const { Session } = await import('../../src/lab/session.ts');
  const { Frame } = await import('../../src/client/stage/score.ts');
  const { quietHours } = await import('../../src/client/stage/missions/01.ts');
  const { OUT } = await import('../../content/missions/01-quiet-hours/crowd.ts');
  const { default: mission } = await import('../../content/missions/01-quiet-hours/index.ts');
  const players = (['raghav', 'aadin', 'mohit', 'dhruv'] as const).map((character, id) => ({ id, name: '', character }));
  const s = new Session({ mission: mission.id, players, seed: 2 }, { mission, capacity: 400 });
  const { snapshot } = s.step([]);
  const cues = new Map([['run/dressed', 1], ['big/lot', 300], ['big/wing', 500], ['big/quiet', 640]]);
  for (const p of snapshot.players) p.position = [3580 + p.id, -32, -354];
  const expected = new Map<string, number[]>();
  for (const [act, tick] of [['armed', 8853], ['truck', 8856], ['drive', 9400]] as const) {
    const f = new Frame(mission, { ...snapshot, tick, people: ['cross0', 'cross1'].map(id =>
      ({ id, kind: 'neighbour', position: OUT[id], mode: 'hide' })) }, cues, act, 1);
    quietHours(f);
    for (const key of ['person:cross0', 'person:cross1', 'flee/37']) {
      const notes = f.notes.filter(n => n.key === key);
      assert.equal(notes.length, 1, key + ' in ' + act);
      if (act === 'armed') expected.set(key, notes[0].position);
      assert.deepEqual(notes[0].position, expected.get(key));
    }
  }
});

test('the five neighbours at the pool are already on the ground when the first friend arrives', () => {
  const group = RUNNERS.flatMap((r,n) => r.step === 'flow/pool' ? [n] : []);
  assert.equal(group.length, 5);
  for (const n of group) {
    const low = crouches(n);
    assert.equal(low?.since, '', 'absent until the signal ' + n);
    const [x, , z] = low!.at;
    for (const k of group) if (k < n) {
      const [a, , b] = crouches(k)!.at;
      assert.ok(Math.hypot(x - a, z - b) > 0.8, n + ' on ' + k);
    }
    const start = runner(n, Math.max(0, RUNNERS[n].from))!;
    assert.ok(Math.hypot(x - start.at[0] - low!.off[0], z - start.at[2] - low!.off[1]) < 0.1);
  }
});
