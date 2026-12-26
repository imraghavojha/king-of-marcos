import test from 'node:test';
import assert from 'node:assert/strict';
import { stage } from './bench.mjs';
import { OP } from '../../../src/client/audio/core.ts';
import { TEAM, URGENT } from '../../../src/client/audio/mixer.ts';

test('the two ammunition calls across the hall keep their words and position, but still yield to a warning', () => {
  for (const [call, metres, wall] of [['empty', 14.91, .89], ['reload', 18.95, .56]]) {
    const { scene, ctx, me, clock, spoken, cuts } = stage();
    ctx.snapshot.players.push({ ...me, id: 1, character: 'aadin', position: [metres, 0, 0], reloading: call === 'reload' });
    scene.voices.pick = group => 'player:' + group.slice(7);
    scene.mixer.muffle = () => wall;
    const say = (t, what) => {
      clock.currentTime = t;
      scene.mixer.frame(0, 1.6, 0, 0, 0, -1);
      scene.friends.say(what, 1);
      scene.friends.update(1 / 30);
      return spoken.findLast(c => c[0] === OP.start);
    };
    const first = say(1, call);
    assert.equal(first[3], Math.round(1.08 * 48000));
    assert.equal(first[14], metres);
    assert.ok(first[11] >= 5400);
    assert.ok(first[10] > 0.65 && first[10] < 1, first[10]);
    assert.equal(cuts.length, 0);
    say(1.2, 'collapse');
    assert.equal(cuts.length, 1);
  }
});

test('routine calls keep the voice slider and distance, without claiming a danger channel', () => {
  const { scene } = stage(), seen = [];
  scene.mixer.heard = (kind, id, take, time, gain, bus, flags) => {
    if (kind === 'play') seen.push({ gain, bus, flags });
  };
  for (const [range, trim] of [[2, 1], [36, 1], [18, 0]]) {
    scene.mixer.now++;
    scene.mixer.trim.line = trim;
    scene.mixer.play('player:aadin.reload.0', range, 1.6, 0, 0, TEAM);
  }
  assert.equal(seen[0].gain, 1);
  assert.ok(seen[1].gain > 0.4 && seen[1].gain < 0.6);
  assert.equal(seen[2].gain, 0);
  for (const call of seen) {
    assert.equal(call.bus, 'line'); assert.ok(!(call.flags & URGENT));
  }
});

test('each friend can report their own ammunition once per 25 seconds, with a shared gap', () => {
  const { scene, ctx, me, clock, heard } = stage();
  ctx.snapshot.players.push({ ...me, id: 1, character: 'aadin' }, { ...me, id: 2, character: 'mohit' });
  scene.voices.pick = group => 'player:' + group.slice(7);
  const empty = (t, who) => {
    clock.currentTime = t;
    scene.mixer.frame(0, 1.6, 0, 0, 0, -1);
    scene.friends.say('empty', who);
    scene.friends.update(1 / 30);
  };
  empty(1, 2);
  empty(2, 1);
  assert.deepEqual(heard.map(h => h.id), ['player:mohit.empty']);
  empty(10, 2);
  empty(19, 1);
  empty(27, 2);
  assert.deepEqual(heard.map(h => h.id), ['player:mohit.empty', 'player:aadin.empty', 'player:mohit.empty']);
});
