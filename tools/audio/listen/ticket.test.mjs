import test from 'node:test';
import assert from 'node:assert/strict';
import { stage } from './bench.mjs';

function office() {
  const { scene, ctx, heard, cuts } = stage();
  scene.mission = '14-office-hours';
  ctx.level = { mission: { id: scene.mission, areas: {}, objectives: [] } };
  ctx.snapshot.props = [];
  scene.bank.seconds = () => 1.5;
  const clerk = () => scene.cues.signal('life/wait/call/1', [2, 1, 3]);
  const shout = () => scene.cues.line({ type: 'line', speaker: 'student', id: 'Down!' });
  return { scene, heard, cuts, clerk, shout };
}

test('the clerk is heard at the desk, but a crane warning cuts a scheduled number', () => {
  const { scene, heard, cuts, clerk, shout } = office();
  clerk();
  assert.ok(heard.some(h => h.id.startsWith('line.usher.number-')));
  shout();
  scene.cues.update();
  assert.ok(cuts.some(id => id.startsWith('line.usher.number-')));
});

test('no more numbers while someone is giving a warning', () => {
  const { scene, heard, clerk, shout } = office();
  shout();
  clerk();
  scene.cues.update();
  clerk();
  assert.deepEqual(heard.map(h => h.id), ['line.student.down']);
});
