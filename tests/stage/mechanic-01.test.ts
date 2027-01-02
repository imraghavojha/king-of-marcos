// Mission 1, the engine catches: the mechanic stays the mechanic, his battery stays where it stood. Once he was gone in full view and a neighbour stood there.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { quietHours as score } from '../../src/client/stage/missions/01.ts';
import { MECHANIC, on, START, truckAt } from '../../content/missions/01-quiet-hours/places.ts';

test('from the truck to the drive the mechanic does not turn into somebody else', async () => {
  const level = (await levelFor('01-quiet-hours'))(), session = new Session({ mission: '01-quiet-hours', act: 'truck', seed: 1, players: [{ id: 0, character: 'raghav' }], difficulty: 'easy' } as never, level), g = session.game;
  const idle = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0 };
  const cues = new Map<string, number>();
  const look = () => {
    g.s.players[0].health = 100;
    const { snapshot: s, events } = session.step([idle as never]) as { snapshot: import('../../src/shared/types.ts').Snapshot; events: { type: string; phase?: string }[] };
    for (const e of events ?? []) if (e.type === 'mission' && e.phase) cues.set(e.phase, s.tick);
    const f = new Frame(level.mission!, s, cues, g.s.objective!.id, s.tick / 30);
    for (const p of s.people ?? []) f.actor('person:' + p.id, 'neighbour', p.position, 'wait', 0);
    score(f);
    return { him: f.notes.find((n) => n.key === 'person:mechanic')!, battery: f.notes.find((n) => n.key === 'battery') };
  };
  let was = look();
  // Whoever plays to here has him at the bonnet long since. Begun here, he would still be on his way from building 4.
  const him = g.runtime.person('mechanic')!; him.position = [...on(START + MECHANIC.ahead, MECHANIC.side).at]; him.mode = 'wait'; delete g.s.errands.mechanic;
  for (let i = 0; i < 30; i++) was = look();
  assert.equal(was.him.role, 'mechanic');
  g.runtime.act({ goto: 'drive' });
  assert.ok(Math.hypot(was.him.position[0] - truckAt[0], was.him.position[2] - truckAt[2]) < 5, 'he works at the bonnet');
  let ran = false, stood = false, left = [...was.him.position], waits = 0;
  for (let i = 0; i < 180; i++) {
    const now = look(), at = now.him.position, step = Math.hypot(at[0] - was.him.position[0], at[2] - was.him.position[2]);
    assert.equal(now.him.role, 'mechanic', `${i} ticks after the engine`);
    assert.ok(step < 0.5, `${step.toFixed(1)} m in one tick`);
    assert.ok(now.battery && Math.hypot(now.battery.position[0] - truckAt[0], now.battery.position[2] - truckAt[2]) < 4, 'the battery stays');
    assert.ok(Math.hypot(now.battery.position[0] - was.battery!.position[0], now.battery.position[2] - was.battery!.position[2]) < 0.1, 'and does not jump');
    // A car in his way: he never stops for half a second before he is where he goes.
    const gone = Math.hypot(at[0] - left[0], at[2] - left[2]) > 0.3, there = Math.hypot(at[0] - him.hideAt![0], at[2] - him.hideAt![2]) < 1;
    waits = gone || there ? 0 : waits + 1; if (gone) left = [...at];
    assert.ok(waits <= 15, `he hangs at ${at.map((v) => v.toFixed(1))}, ${i} ticks after the engine`);
    ran ||= now.him.pose === 'flee'; stood ||= ran && now.him.pose === 'wait'; was = now;
  }
  assert.ok(ran, 'he runs to the side');
  assert.ok(Math.hypot(was.him.position[0] - him.hideAt![0], was.him.position[2] - him.hideAt![2]) < 1, 'he gets there');
  assert.ok(stood, 'and stands there');
});
