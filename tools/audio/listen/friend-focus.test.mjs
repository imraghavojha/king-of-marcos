import assert from 'node:assert/strict';
import test from 'node:test';
import { stage } from './bench.mjs';
import { BUS, FOCUS, OP, SIZE, dsp, small } from '../../../src/client/audio/dsp.ts';
import { focusOf } from '../../../src/client/audio/mixer.ts';

test('only the casualty hears the rescuer beside them, for both revive variants', () => {
  for (const victim of [0, 2]) for (const suffix of [0, 1]) {
    const { scene, ctx, me, spoken } = stage();
    const other = { ...me, id: 2, position: [0, 0, 0.8] };
    ctx.snapshot.players.push({ ...me, id: 1, character: 'dhruv', position: [1.78, 0, 0], use: 'help' }, other);
    Object.assign(victim === 0 ? me : other, { stance: 'downed', health: 0 });
    scene.voices.pick = () => 'player:dhruv.revive.' + suffix;
    scene.friends.update(1 / 30);
    const call = spoken.find(a => a[0] === OP.start);
    assert.ok(call);
    assert.equal(call[18], victim === 0 ? FOCUS.rescue : 0);
    assert.equal(call[14], 1.78);
  }
});

test('focus distinguishes requests, other speech, crashes and protected events', () => {
  for (const k of ['break.masonry', 'break.glass', 'glass.fall', 'car.crash']) assert.equal(focusOf(k, 0), FOCUS.crash);
  for (const k of ['gun.pistol', 'warn.looter', 'music', 'player:aadin.reload.0', 'player:dhruv.behind.0']) assert.equal(focusOf(k, 0), 0);
  for (const k of ['player:raghav.down.2', 'player:mohit.reload.1']) assert.equal(focusOf(k, 0), FOCUS.request);
});

const rate = 48000;
function render(bus, tag, speaker, volume = 1) {
  const core = dsp(rate, OP, { voices: 3, lean: false, meter: false }, () => {});
  const send = (...args) => { const c = new Float64Array(SIZE); c.set(args); core.command(c, 0); };
  send(OP.set, 1, 0, 0, 0, 1, volume, 0);
  core.put(1, small(Float32Array.from({length: 2 * rate}, (_, i) => 0.01 * Math.sin(i * 0.03))), null);
  core.put(2, new Int16Array(rate), null);
  send(OP.start, 0, 1, 0, 1, 0, 0, 0, bus, 0, 1, 20000, 0, 0, 0, 0, 0, 0, tag);
  send(OP.start, 1, 2, rate / 2, 1, 0, 0, 0, BUS.line, 0, 1, 20000, 0, 0, 0, 0, 0, 0, speaker);
  const l = new Float32Array(rate * 2), r = new Float32Array(128);
  for (let i = 0; i < l.length; i += 128) core.render(l.subarray(i, i + 128), r, i);
  return l;
}
function diff(a,b,t) {
  const energy = x => x.subarray(rate*t,rate*(t+.05)).reduce((sum,v) => sum + v*v,0);
  return 10 * Math.log10(energy(a)/energy(b));
}
test('an already sounding crash yields 3.5 dB at request onset for half a second and recovers', () => {
  const a = render(BUS.loud, FOCUS.crash, FOCUS.request), b = render(BUS.loud, FOCUS.crash, 0);
  for (const t of [.48, .6, .9]) assert.ok(Math.abs(diff(a,b,t)+3.5)<.1, diff(a,b,t));
  for (const t of [.38,1.45]) assert.ok(Math.abs(diff(a,b,t))<.1);
  assert.deepEqual(render(BUS.loud,0,FOCUS.request),render(BUS.loud,0,0));
  assert.deepEqual(render(BUS.loud,FOCUS.crash,FOCUS.request,0),render(BUS.loud,FOCUS.crash,0,0));
});
test('only nearby rescue speech quiets incidental voices', () => {
  const a = render(BUS.voice,0,FOCUS.rescue), b = render(BUS.voice,0,0);
  assert.ok(Math.abs(diff(a,b,.7)+5)<.1);
  assert.ok(Math.abs(diff(a,b,1.9))<.1);
  assert.deepEqual(render(BUS.voice,0,FOCUS.request), b);
});
