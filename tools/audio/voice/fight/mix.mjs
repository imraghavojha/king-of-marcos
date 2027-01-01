// Silent, scripted listening bench. Use the game DSP, packed waveforms and gain rules.
// Run from the checkout with tools/heavy.sh node --experimental-strip-types tools/audio/voice/fight/mix.mjs OUT.wav [list.json]
// A list contains {key, distance, file?}. Optional file is a replacement at game level.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dsp, small, SIZE, BUS, OP, FLAT_MODE, NEAR_MODE } from '../../../../src/client/audio/dsp.ts';
import { specOf, falloff, airCutoff } from '../../../../src/client/audio/sounds.ts';
import { BESIDE, focusOf } from '../../../../src/client/audio/mixer.ts';

const dir = 'assets/built/audio/';
const index = JSON.parse(readFileSync(dir + 'sounds.json'));
const sfx = readFileSync(dir + 'sfx.bin'), voice = readFileSync(dir + 'voice.bin');
const rate = 48000, length = 4.2 * rate;
const cache = new Map();
function ffmpeg(args, input) {
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', ...args], { input, maxBuffer: 64 << 20 });
  if (r.status) throw Error(String(r.stderr));
  return r.stdout;
}
function decode(id, variant, file) {
  const key = file || id + '/' + variant;
  if (!cache.has(key)) {
    const v = index.voice[id]?.v || index.sfx[id]?.v[variant];
    const bytes = file ? readFileSync(file) : (index.voice[id] ? voice : sfx).subarray(v[0], v[0] + v[1]);
    const pcm = ffmpeg(['-i', '-', '-f', 'f32le', '-ar', String(rate), '-ac', '1', '-'], bytes);
    cache.set(key, small(new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4)));
  }
  return cache.get(key);
}

function sample({key, distance, file, order = false, boost = 0}) {
  const engine = dsp(rate, OP, {voices: 32, lean: false, meter: false}, () => {});
  function send(...args) {
    const c = new Float64Array(SIZE);
    c.set(args);
    engine.command(c, 0);
  }
  let n = 0;
  function play(id, at, d, extra = 0, variant = 0, replacement = null, offset = 0) {
    const x = decode(id, variant, replacement);
    const spec = specOf(id);
    const gain = 10 ** ((spec.gain + extra) / 20) * falloff(spec, d);
    const focus = focusOf(id, id.includes('.revive.') && d <= 2.6 ? BESIDE : 0);
    engine.put(n + 1, x, null);
    send(OP.start, n, n + 1, Math.round(at * rate), 1, 0, 0, Math.round(offset * rate),
      order && id === key ? BUS.ui : BUS[spec.bus], d ? NEAR_MODE : FLAT_MODE, gain, d ? airCutoff(d) : 20000,
      d ? spec.send * (0.6 + d / 25) : 0, 0, 0, 0, -d, 0, focus);
    n++;
    return x.length / rate;
  }
  // Three groups of 25 men at full heat. No chant over the friend.
  for (let i = 0; i < 3; i++) play('mass.rage', 0, 16, 0, 0, null, i * .73);
  play('mass.feet.hard', 0, 16, 2);
  play('mass.gear', 0, 16);
  for (const t of [.42, 1.7]) {
    for (let j = 0; j < 5; j++) {
      const db = j ? -1.5 - Math.min(3, .8 * j) - 1 : 0;
      play('gun.carbine.' + (j ? 'burst' : 'close'), t + j * .1, 0, db, j % 3);
      play('gun.body.rifle', t + j * .1, 0, db * 1.4, j % 2);
    }
  }
  // In calls.ts a tactical order at full heat goes to the protected bus, 350 ms after the signal.
  const duration = play(key, .60, distance, boost + (order ? 8 : 0), 0, file);
  const talk = specOf(key).bus === 'line';
  send(OP.ear, 0, 0, 0, 1, 0, 0);
  const out = new Float32Array(length * 2), l = new Float32Array(128), r = new Float32Array(128);
  let previous;
  for (let i = 0; i < length; i += 128) {
    const speaks = talk && i >= .52 * rate && i < (.7 + duration) * rate ? 1 : 0;
    if (previous !== speaks) send(OP.set, 1, 0, 0, 0, 1, 1, speaks);
    previous = speaks;
    engine.render(l, r, i);
    for (let j = 0; j < 128 && i + j < length; j++) {
      out[2 * (i+j)] = l[j];
      out[2 * (i+j)+1] = r[j];
    }
  }
  return Buffer.from(out.buffer);
}
const list = process.argv[3] ? JSON.parse(readFileSync(process.argv[3])) : [
  ['player:raghav.behind.0', 7], ['player:aadin.arrows.0', 12], ['player:dhruv.empty.0', 20],
  ['player:mohit.down.0', 14], ['player:dhruv.revive.0', 1], ['player:raghav.reload.1', 30],
  ['line.phone.i-counted-to-a-hundred-say-something', 0], ['v:boar.order.10', 9],
  ['v:orsola.charge.10', 14], ['v:any.pain.399626g0', 5],
].map(([key, distance]) => ({key, distance}));
ffmpeg(['-f', 'f32le', '-ar', String(rate), '-ac', '2', '-i', '-', '-ar', '24000', '-y', process.argv[2]],
       Buffer.concat(list.map(sample)));
