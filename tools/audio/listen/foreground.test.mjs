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

test('the cane guides every 17 ticks, and walking adds only feet', () => {
  const { scene, ctx } = stage(), heard = [];
  scene.mission = '12-quiet-floor';
  scene.mixer.play = (...args) => heard.push(args);
  const at = [3, 4, -8];
  for (let i = 1; i <= 8; i++) {
    ctx.snapshot.tick = i * 17;
    scene.cues.signal('fire/taps', at);
    if (i === 4) scene.cues.signal('fire/cane', at);
  }
  const taps = heard.filter(([id]) => id === 'tell.tap');
  assert.equal(taps.length, 8);
  assert.deepEqual(heard.filter(([id]) => id === 'foot.concrete').map(h => h[7]).map(t => Math.round(t * 100)), [30, 72, 114, 156, 198, 240]);
  assert.ok(new Set(taps.map(h => h[4])).size > 1);
  for (const [, x, y, z, db, flags, rate, delay] of taps) {
    assert.deepEqual([x, y, z], at);
    assert.ok(db >= 0.5 && db <= 2);
    assert.equal(delay, 0);
    assert.equal(rate, 1);
    assert.equal(flags, taps[0][5]);
  }
});

test('motion alone never turns a starter, even on a broken bridge', () => {
  function listen(kind, occupants, speed, details = {}) {
    const { scene, ctx } = stage(), starts = [], loops = [];
    scene.mixer.play = id => starts.push(id);
    scene.mixer.hold = (_, id) => loops.push(id);
    ctx.snapshot.vehicles = [{ id: 4, kind, position: [0, 0, -4], occupants, health: 100, steer: 0,
      velocity: [0, 0, speed], ...details }];
    scene.garage.update(0.1);
    scene.garage.update(0.1);
    return { starters: starts.filter(id => id === 'engine.start').length, loops };
  }
  for (const held of [0, 8]) {
    const carried = listen('pickup', [], 4, { held });
    assert.equal(carried.starters, 0);
    assert.deepEqual(carried.loops, []);
  }
  const horse = listen('horse', [0], 4);
  assert.equal(horse.starters, 0);
  assert.deepEqual(horse.loops, []);
  const rolling = listen('sedan', [], 5);
  assert.equal(rolling.starters, 0);
  assert.ok(rolling.loops.includes('tire.roll'));
  const runaway = listen('pickup', [], 8, { runaway: 999 });
  assert.equal(runaway.starters, 0);
  assert.ok(runaway.loops.some(id => id.startsWith('engine.v8.')));
  assert.equal(listen('pickup', [0], 0).starters, 1);
  const boat = listen('glassBoat', [0], 3);
  assert.equal(boat.starters, 0);
  assert.ok(boat.loops.some(id => id.startsWith('engine.marine.')));
  assert.ok(!boat.loops.includes('tire.roll'));
});

test('floor eight lands on dry ground, with one travelling boom and a late tail', () => {
  for (const distance of [36, 50, 120]) {
    const { scene, heard } = stage();
    scene.mission = '09-top-down';
    scene.cues.signal('eight/falls', [0, 1.6, -9]);
    assert.deepEqual(heard.map(h => h.id), ['collapse.start', 'collapse.fall']);
    heard.length = 0;
    scene.stunts.events(['half', 'stub', 'things'].map(piece => ({
      type: 'heave', what: 'break', piece, position: [0, 1.6 - distance, 0], energy: piece === 'half' ? 1 : 0.2,
    })));
    const times = id => heard.filter(h => h.id === id).map(h => h.at);
    const flight = distance / 343;
    assert.deepEqual(times('heave.boom'), [flight]);
    assert.deepEqual(times('heave.break.stone'), [flight, flight, flight]);
    assert.deepEqual(times('collapse.settle'), [flight + 0.4]);
    assert.deepEqual(times('splash.big'), []);
  }
});

test('directions in the ring and arena reach the player without revealing distant enemy talk', () => {
  function hear(speaker, id, distance) {
    const { scene } = stage(), heard = [];
    Object.defineProperty(scene.host, 'secret', { get: () => true });
    scene.mixer.play = (...args) => heard.push(args);
    scene.bank.seconds = () => 1.5;
    scene.cues.staged({ speaker, id, position: [0, 1.6, -distance] });
    scene.cues.line({ type: 'line', speaker, id });
    scene.cues.update();
    return heard[0].slice(1, 6);
  }
  assert.deepEqual(hear('student', 'Up here! Up! Come on!', 33), [0, 1.6, -33, 0, URGENT | NOW]);
  assert.deepEqual(hear('dhruv', 'Lights. They found the breakers.', 1), [0, 1.6, -1, 0, URGENT | NOW]);
  assert.deepEqual(hear('guard', 'Over there!', 33), [0, 1.6, -33, 0, FAR | NOW]);
});

test('the rising boards leave room for the student at the ring', () => {
  const { scene } = stage(), heard = [];
  scene.mission = '04-new-year';
  scene.mixer.play = (id, x, y, z, db) => heard.push([id, db]);
  scene.cues.signal('mouth/opens', [0, 1.6, -10]);
  assert.deepEqual(heard, [['heave.creak.wood', -6], ['chain', 5], ['crowd.roar', -10]]);
});
