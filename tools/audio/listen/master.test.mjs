// node --test tools/audio/listen/master.test.mjs : the last stage of the mix, run without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../../../src/client/audio/master.ts', import.meta.url), 'utf8'), code = source.slice(source.indexOf('const PROCESSOR = `') + 19, source.indexOf('`;\n\nexport interface'));
// A stray backtick in a comment ends the string early and silences the game.
assert.ok(source.split('`')[1].includes("registerProcessor('kom-master'"), 'the processor must be one unbroken string');
let Master;
globalThis.sampleRate = 48000; globalThis.AudioWorkletProcessor = class {}; globalThis.registerProcessor = (_, c) => { Master = c; };
(0, eval)(`(() => {${code}})()`);
const N = 128;
/** Runs `seconds` of sound made by wave(bus, sample) and returns the left output. */
function run(seconds, wave, param = {}) {
  const m = new Master(), blocks = Math.floor((seconds * 48000) / N), inputs = [0, 1, 2, 3, 4].map(() => [new Float32Array(N), new Float32Array(N)]), out = [[new Float32Array(N), new Float32Array(N)]], all = new Float32Array(blocks * N);
  for (let b = 0; b < blocks; b++) {
    for (let q = 0; q < 5; q++) for (let i = 0; i < N; i++) inputs[q][0][i] = inputs[q][1][i] = wave(q, b * N + i);
    m.process(inputs, out, { night: [param.night ?? 0], mono: [0], duck: [param.duck ?? 0] });
    all.set(out[0][0], b * N);
  }
  return all;
}
const level = (x, from, to) => { let s = 0; for (let i = from * 48000; i < to * 48000; i++) s += x[i] ** 2; return 10 * Math.log10(s / ((to - from) * 48000)); };
const tone = (q, i) => (q === 1 ? 0.02 * Math.sin(i * 0.05) : 0);

test('a loud peak leaves nothing behind', () => {
  // Many different peaks, because the fault this guards against depended on how one number was rounded.
  for (let k = 0; k < 12; k++) {
    const x = run(6, (q, i) => tone(q, i) + (q === 4 && i > 48000 && i < 48000 + 900 ? (1.1 + k * 0.137) * Math.sin(i * 0.3) : 0));
    assert.ok(Math.abs(level(x, 5, 6) - level(x, 0.5, 0.9)) < 0.05, `peak ${k}: ${level(x, 0.5, 0.9)} before, ${level(x, 5, 6)} after`);
  }
});
test('the ceiling holds in the worst noise', () => {
  let seed = 1; const random = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x3fffffff - 1);
  const x = run(6, (q, i) => random() * (q === 0 ? 1.8 * Math.exp(-(i % 4800) / 600) : 0.3));
  assert.ok(x.reduce((m, v) => Math.max(m, Math.abs(v)), 0) < 0.85);
});
test('speech pulls the world down and lets it back', () => {
  const quiet = run(3, tone, { duck: 7 }), plain = run(3, tone);
  assert.ok(Math.abs(level(plain, 2, 3) - level(quiet, 2, 3) - 7) < 0.3);
});
