import test from 'node:test';
import assert from 'node:assert/strict';
import { BUS, OP, SIZE, dsp, small } from '../../../src/client/audio/dsp.ts';
import { FLAT, focusOf } from '../../../src/client/audio/mixer.ts';

// The silent line occupies its real channel, leaving the horn alone to meter.
function play(rate, id, duration, offset = 0.5) {
  const core = dsp(rate, OP, { voices: 3, lean: false, meter: false }, () => {});
  function send(...args) { const command = new Float64Array(SIZE); command.set(args); core.command(command, 0); }
  send(OP.set, 1, 0, 0, 0, 1, 1, 0);
  core.put(1, small(Float32Array.from({length: rate * 4}, (_,i) => .06*Math.sin(2*Math.PI*460*i/rate))), null);
  core.put(2, new Int16Array(Math.round(rate*duration)), null);
  send(OP.start,0,1,Math.round(offset*rate),1,0,0,0,BUS.ui,0,1,20000,0,0,0,0,0,0,focusOf(id, FLAT));
  send(OP.start,1,2,Math.round(.3*rate),1,0,0,0,BUS.line,0,1,20000);
  const l = new Float32Array(Math.ceil(4*rate/128)*128), r = new Float32Array(128);
  for (let i=0;i<l.length;i+=128) core.render(l.subarray(i,i+128),r,i);
  return t => Math.sqrt(l.subarray(rate*t,rate*(t+.05)).reduce((s,x)=>s+x*x,0)/(.05*rate));
}
for (const rate of [44100,48000]) {
  test('a horn waits out a short order and still plays at '+rate, () => {
    const rms=play(rate,'horn.guild',.7);
    assert.equal(rms(.75),0);
    assert.ok(rms(1.06)>.005);
  });
  test('the wait is bounded, a long order keeps priority and the horn recovers at '+rate, () => {
    const rms=play(rate,'horn.guild',2.5);
    assert.equal(rms(1.88),0);
    assert.ok(rms(2.03)>.002 && rms(2.03)<rms(3.6)*.45);
  });
  test('a picture horn keeps its place quietly at '+rate, () => {
    const rms=play(rate,'film.title.horn',1.5);
    assert.ok(rms(.52)>.002 && rms(.52)<rms(2.5)*.45);
  });
}
