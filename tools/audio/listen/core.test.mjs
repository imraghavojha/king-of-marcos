// node --test --experimental-strip-types --no-warnings tools/audio/listen/core.test.mjs : the mixer of the game, run without a browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { BUS, FLAT_MODE, NEAR_MODE, OP, PAN_MODE, SIZE, dsp, small } from '../../../src/client/audio/dsp.ts';
import { ROOMS } from '../../../src/client/audio/space.ts';

const RATE = 48000, N = 128;
class Mix {
  frame = 0; slots = 0;
  constructor({ lean = false, voices = 8, volume = 1, duck = 0, night = 0, hearing = 1 } = {}) { this.core = dsp(RATE, OP, { voices, lean, meter: false }, () => {}); this.say(OP.set, volume, night, 0, duck, hearing, 1, 0); this.run(0.5); }
  say(...a) { const c = new Float64Array(SIZE); c.set(a); this.core.command(c, 0); }
  put(n, wave, right) { this.core.put(++this.slots, small(Float32Array.from({ length: n }, (_, i) => wave(i))), right ? small(Float32Array.from({ length: n }, (_, i) => right(i))) : null); return this.slots; }
  start(v, slot, { at = 0, rate = 1, from = 0, to = 0, bus = BUS.world, mode = FLAT_MODE, level = 1, cut = 20000, send = 0, fade = 0, x = 0, y = 0, z = 0 } = {}) { this.say(OP.start, v, slot, at, rate, from, to, from, bus, mode, level, cut, send, fade, x, y, z); }
  run(seconds) { const n = Math.ceil((seconds * RATE) / N), l = new Float32Array(n * N), r = new Float32Array(n * N); for (let b = 0; b < n; b++, this.frame += N) this.core.render(l.subarray(b * N, b * N + N), r.subarray(b * N, b * N + N), this.frame); return [l, r]; }
}
const energy = (x, from = 0, to = x.length) => { let s = 0; for (let i = from; i < to; i++) s += x[i] ** 2; return s; };
const db = (x) => 10 * Math.log10(x + 1e-20), level = (x, from, to) => db(energy(x, from * RATE | 0, to * RATE | 0) / ((to - from) * RATE));
let seed = 1; const random = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x3fffffff - 1);

test('a sound begins on the very sample it was given, and a stopped one is gone', () => {
  const m = new Mix(), slot = m.put(4800, () => 0.2), at = m.frame + 1000;
  m.start(0, slot, { at });
  const [l] = m.run(0.2), first = l.findIndex((v) => Math.abs(v) > 0.01);
  assert.equal(first, 1000 + 96, 'the start, plus the 2 ms the limiter looks ahead');
  assert.equal(m.core.live, 0);
  const loop = m.put(4800, () => 0.1); m.start(1, loop, { from: 100, to: 4700, fade: 0.05 });
  assert.ok(level(m.run(2)[0], 1.5, 2) > -21, 'a loop goes on');
  m.say(OP.stop, 1, 0.04); m.run(1);
  assert.equal(m.core.live, 0);
});
test('samples that arrive late are played late, those that never come are given up', () => {
  const m = new Mix(); m.start(0, 1); m.run(0.05); m.put(4800, () => 0.2);
  assert.ok(energy(m.run(0.05)[0]) > 1);
  m.start(1, 99); m.run(0.5); assert.equal(m.core.live, 0);
});
test('left is left, and a near sound reaches the far ear later and duller', () => {
  for (const mode of [PAN_MODE, NEAR_MODE]) {
    const m = new Mix(); m.say(OP.ear, 0, 0, 0, 1, 0, 0);
    m.start(0, m.put(9600, () => random() * 0.1), { mode, x: -5 });
    const [l, r] = m.run(0.15);
    assert.ok(db(energy(l) / energy(r)) > 9, `${mode}: ${db(energy(l) / energy(r))}`);
  }
  const m = new Mix(); m.say(OP.ear, 0, 0, 0, 1, 0, 0);
  m.start(0, m.put(480, (i) => (i === 100 ? 0.5 : 0)), { mode: NEAR_MODE, x: -5 });
  const [l, r] = m.run(0.05), peak = (x) => x.reduce((b, v, i) => (Math.abs(v) > Math.abs(x[b]) ? i : b), 0);
  assert.ok(Math.abs(peak(r) - peak(l) - 31) < 5, `${peak(r) - peak(l)} samples later`);
});
test('every room rings as long as it should, at both rates', () => {
  for (const lean of [false, true]) for (const [name, r] of Object.entries(ROOMS)) {
    const m = new Mix({ lean }); m.say(OP.room, r.low, r.mid, r.high, r.size, r.level, r.flutter); m.run(0.6);
    // Noise in the middle band only, then silence.
    let a = 0, b = 0; const slot = m.put(24000, () => { const x = random(); a += (x - a) * 0.2; b += (a - b) * 0.08; return a - b; });
    m.start(0, slot, { level: 0.0001, send: 1000 }); m.run(0.6);
    const [l] = m.run(r.mid * 0.75), early = level(l, 0.05 * r.mid, 0.15 * r.mid), late = level(l, 0.45 * r.mid, 0.55 * r.mid), seconds = (0.4 * r.mid * 60) / (early - late);
    assert.ok(seconds > r.mid * 0.72 && seconds < r.mid * 1.35 && early > -90, `${name}${lean ? ', lean' : ''}: ${seconds.toFixed(2)} s for ${r.mid}, level ${early.toFixed(0)}`);
  }
});
test('silence costs no room, and a room that is left rings out', () => {
  const m = new Mix(); m.say(OP.room, 2, 2, 1, 20, 0.6, 0); m.run(0.6);
  m.start(0, m.put(4800, () => random() * 0.1), { level: 0.01, send: 60 }); m.run(0.12);
  m.say(OP.room, 0.4, 0.3, 0.2, 5, 0.4, 0);
  const [l] = m.run(8);
  assert.ok(level(l, 0.2, 0.3) > level(l, 1.2, 1.3) + 15 && level(l, 0.5, 0.6) > -80 && level(l, 7.5, 8) < -150);
});

const N0 = 6 * RATE;
/** Runs `seconds` of sound made by wave(bus, sample) and returns the left output. */
function stage(seconds, wave, options) {
  const m = new Mix(options);
  for (let q = 0; q < 5; q++) m.start(q, m.put(Math.min(N0, seconds * RATE) + 2, (i) => wave(q, i)), { bus: q });
  return m.run(seconds)[0];
}
const tone = (q, i) => (q === 1 ? 0.02 * Math.sin(i * 0.05) : 0);
test('a loud peak leaves nothing behind', () => {
  // Many different peaks, because the fault this guards against depended on how one number was rounded.
  for (let k = 0; k < 12; k++) {
    const x = stage(6, (q, i) => tone(q, i) + (q === 4 && i > 48000 && i < 48000 + 900 ? (1.1 + k * 0.137) * Math.sin(i * 0.3) : 0));
    assert.ok(Math.abs(level(x, 5, 5.9) - level(x, 0.5, 0.9)) < 0.05, `peak ${k}: ${level(x, 0.5, 0.9)} before, ${level(x, 5, 5.9)} after`);
  }
});
test('the ceiling holds in the worst noise', () => {
  const x = stage(6, (q, i) => random() * (q === 0 ? 1.8 * Math.exp(-(i % 4800) / 600) : 0.3));
  assert.ok(x.reduce((m, v) => Math.max(m, Math.abs(v)), 0) < 0.85);
});
test('speech pulls the world down and lets it back', () => {
  const quiet = stage(3, tone, { duck: 7 }), plain = stage(3, tone);
  assert.ok(Math.abs(level(plain, 2, 2.9) - level(quiet, 2, 2.9) - 7) < 0.3);
});
/** How loud one pitch is between two moments, in decibels. */
const pitch = (x, hz, from, to) => { let a = 0, b = 0; const i0 = from * RATE | 0, i1 = to * RATE | 0; for (let i = i0; i < i1; i++) { a += x[i] * Math.cos((2 * Math.PI * hz * i) / RATE); b += x[i] * Math.sin((2 * Math.PI * hz * i) / RATE); } return 10 * Math.log10((4 * (a * a + b * b)) / (i1 - i0) ** 2 + 1e-20); };
test('words are understood: only their band gives way, slowly, and comes back', () => {
  // A fight as three pitches, deep, middle and high, and a voice between them that is 8 dB quieter than the middle one.
  const m = new Mix(), loop = (hz, level) => m.put(48000, (i) => level * Math.sin((2 * Math.PI * hz * i) / RATE)), go = (v, slot, o) => m.start(v, slot, { from: 0, to: 48000 - 1, fade: 0.02, ...o });
  go(0, loop(60, 0.12)); go(1, loop(1000, 0.2)); go(2, loop(9000, 0.05)); m.run(4);
  const words = m.put(RATE * 2, (i) => 0.08 * Math.sin((2 * Math.PI * 1700 * i) / RATE)), before = m.run(1)[0]; m.start(3, words, { at: m.frame + 0.22 * RATE, bus: BUS.line }); m.say(OP.set, 1, 0, 0, 0, 1, 1, 1);
  const x = m.run(2.2)[0]; m.say(OP.set, 1, 0, 0, 0, 1, 1, 0); const after = m.run(3)[0], fell = (hz) => pitch(x, hz, 1, 2) - pitch(before, hz, 0, 1);
  assert.ok(pitch(x, 1700, 0.3, 0.5) > pitch(x, 1000, 0.3, 0.5) + 3, 'the first syllable is clear'); assert.ok(pitch(x, 1700, 1, 2) > pitch(x, 1000, 1, 2) + 5, 'and all the others');
  assert.ok(fell(1000) < -4 && fell(1000) > -13, `the middle steps back by ${fell(1000).toFixed(1)} dB`); assert.ok(Math.abs(fell(60)) < 1.5, `the deep stays: ${fell(60).toFixed(1)} dB`); assert.ok(Math.abs(fell(9000)) < 3, `the edge stays: ${fell(9000).toFixed(1)} dB`);
  const all = Float32Array.from([...x, ...after]), curve = Array.from({ length: 100 }, (_, k) => pitch(all, 1000, k * 0.05, k * 0.05 + 0.05)), steps = curve.slice(1).map((v, k) => (v - curve[k]) / 0.05);
  assert.ok(Math.min(...steps) > -56 && Math.max(...steps) < 20, `never faster than ${Math.min(...steps).toFixed(0)} and ${Math.max(...steps).toFixed(0)} dB a second`);
  assert.ok(Math.abs(pitch(after, 1000, 2.4, 2.9) - pitch(before, 1000, 0, 1)) < 0.5, 'and everything is as it was');
});
test('nothing moves for words that are clear anyway, or for a player who turned the voices off', () => {
  const run = (level, voices) => { const m = new Mix(), hum = m.put(48000, (i) => 0.02 * Math.sin((2 * Math.PI * 1000 * i) / RATE)); m.start(0, hum, { to: 47999 }); m.run(1); m.say(OP.set, 1, 0, 0, 0, 1, voices, 1); const a = m.run(0.5)[0]; m.start(1, m.put(48000, (i) => level * Math.sin((2 * Math.PI * 1700 * i) / RATE)), { bus: BUS.line }); return pitch(m.run(0.9)[0], 1000, 0.3, 0.9) - pitch(a, 1000, 0, 0.1); };
  assert.ok(Math.abs(run(0.2, 1)) < 0.3); assert.ok(Math.abs(run(0, 0)) < 0.3);
});
test('a line that waits for its turn is not forgotten when memory is needed', () => {
  const m = new Mix(), slot = m.put(9600, () => 0.2); m.start(0, slot, { at: m.frame + RATE, bus: BUS.line }); m.run(0.1); m.core.free(slot);
  assert.ok(level(m.run(1.1)[0], 0.95, 1.05) > -20);
});
test('a full mix is cheap enough', () => {
  // The sound that arrives in one frame of a 30 fps game. Measured here on one core, the slowest of these is what counts.
  for (const lean of [true, false]) {
    const voices = lean ? 36 : 80, m = new Mix({ lean, voices }), slot = m.put(RATE, () => random() * 0.02);
    m.say(OP.room, 2, 2, 1, 20, 0.6, 0);
    for (let v = 0; v < voices; v++) m.start(v, slot, { from: 10, to: 47000, mode: v % 4 === 0 ? NEAR_MODE : v % 9 === 0 ? FLAT_MODE : PAN_MODE, cut: 8000, send: 0.3, x: v - 20, z: 9, rate: 1.01 });
    m.run(3); let best = Infinity;
    for (let k = 0; k < 5; k++) { const from = performance.now(); m.run(1); best = Math.min(best, (performance.now() - from) / 30); }
    console.log(`${lean ? 'lean' : 'full'}: ${voices} voices ${best.toFixed(2)} ms of processor time a frame`);
    // The machines in the cloud are borrowed and three times slower: there the number is only printed. The limit counts on our own computers.
    if (!process.env.CI) assert.ok(best < 8, `${best.toFixed(2)} ms`);
  }
});
