import assert from 'node:assert/strict';
import test from 'node:test';
import { stage } from './bench.mjs';

function render(id, events) {
  const { scene, ctx, heard } = stage();
  scene.mission = id;
  ctx.level = { mission: { id, areas: {}, objectives: [] } };
  ctx.snapshot.props = [];
  scene.events(events.map(([phase, at]) => ({ type: 'mission', id, phase, at })));
  scene.cues.update();
  return heard.map(s => s.id);
}

test('picking up the stadium horn makes a handling sound, playing it makes the call', () => {
  const heard = render('06-home-court', [['horn'], ['horn/have']]);
  assert.ok(heard.includes('gear'));
  assert.ok(!heard.some(name => name.startsWith('horn.')));
  assert.ok(render('06-home-court', [['horn/call']]).includes('horn.pilgrims'));
});

test('the rider warning survives a simultaneous pickup and still works off screen elsewhere', () => {
  assert.ok(render('06-home-court', [['horn', [2, 1, 1]], ['horn'], ['horn/have']]).includes('horn.orsola'));
  assert.ok(render('01-quiet-hours', [['horn']]).includes('horn.orsola'));
});
