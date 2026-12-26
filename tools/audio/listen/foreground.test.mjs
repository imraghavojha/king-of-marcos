import test from 'node:test';
import assert from 'node:assert/strict';
import { stage } from './bench.mjs';
import { BUS } from '../../../src/client/audio/dsp.ts';
import { OP } from '../../../src/client/audio/core.ts';
import { FAR, NOW, URGENT } from '../../../src/client/audio/mixer.ts';

test('the last word through the hall door keeps its consonants, without bypassing water or the voice slider', () => {
  const { scene, spoken, clock } = stage(), { mixer } = scene;
  mixer.frame(0, 1.6, 0, 0, 0, -1);
  scene.bank.pick = () => ({ slot: 1, seconds: 3, bytes: 1 });
  mixer.play('line.neighbour.inside', 0, 1.6, 13, 0, URGENT | NOW);
  const start = spoken.find(c => c[0] === OP.start);
  const step = () => {
    const at = spoken.length;
    for (let n = 0; n < 16; n++) {
      clock.currentTime += 1 / 30;
      mixer.frame(0, 1.6, 0, 0, 0, -1);
    }
    return spoken.slice(at).find(c => c[0] === OP.aim && c[1] === start[1]);
  };
  mixer.muffle = () => 1;
  const hall = step();
  assert.ok(hall[3] >= 5400 && hall[3] < start[11]);
  assert.ok(hall[2] > start[10] * 0.8 && hall[2] < start[10]);
  mixer.water.top = 0; mixer.water.deep = 1;
  assert.ok(step()[3] <= 421);
  mixer.water.deep = 0; mixer.trim.line = 0;
  assert.equal(step()[2], 0);
  mixer.trim.line = 1;
  mixer.play('line.guard.over-there', 0, 1.6, 13, 0, FAR | NOW);
  assert.ok(spoken.findLast(c => c[0] === OP.start)[11] < 520);
});

test('under the board warning only secondary cracks and creaks yield, and the landing is just as loud', () => {
  const { scene } = stage(), heard = [];
  scene.mixer.play = (id, x, y, z, db) => { if (id.startsWith('heave.')) heard.push(db); return 1; };
  scene.mixer.now = 2;
  const sound = () => scene.stunts.events(['crack','creak','hit'].map(what => ({
    type: 'heave', piece: 'board', what, position: [0, 1, -4], energy: 0.5
  })));
  sound();
  scene.bank.seconds = () => 1.4;
  scene.cues.line({ type: 'line', speaker: 'mate', id: 'Get on!' });
  scene.cues.update();
  scene.mixer.now = 2.5; sound();
  scene.mixer.now = 5; sound();
  assert.deepEqual(heard.slice(3, 6), [heard[0] - 5, heard[1] - 5, heard[2]]);
  assert.deepEqual(heard.slice(6), heard.slice(0, 3));
});

test('a rout yields to dialogue, while the horn remains an unmasked warning', () => {
  const { scene, spoken } = stage(), { mixer } = scene;
  mixer.frame(0, 1.6, 0, 0, 0, -1);
  scene.bank.pick = () => ({ slot: 1, seconds: 4.6, bytes: 1 });
  mixer.play('mass.break', 8, 1.6, -10, 0, NOW);
  mixer.play('horn.first', 8, 1.6, -10, 0, NOW);
  const starts = spoken.filter(c => c[0] === OP.start);
  assert.deepEqual(starts.map(c => c[8]), [BUS.world, BUS.ui]);
  assert.equal(starts[0][14], 8);
  assert.equal(starts[0][16], -10);
});
