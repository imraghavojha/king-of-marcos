import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dsp, OP, SIZE } from '../../src/client/audio/dsp.ts';
import type { Scene } from '../../src/client/audio/engine.ts';
import { Film } from '../../src/client/audio/film.ts';
import { Mixer } from '../../src/client/audio/mixer.ts';

test('the title horn fades on the audio clock even if there is no further picture', () => {
  const rate = 48000, seconds = 2;
  const mix = dsp(rate, OP, { voices: 36, lean: true, meter: false }, () => {});
  const core = { rate, say(...args: number[]) {
    const command = new Float64Array(SIZE);
    command.set(args); mix.command(command, 0);
  } };
  // A steady test signal cut square at the end. Any fade must come from the game.
  mix.put(1, new Int16Array(seconds * rate).fill(1000), null);
  core.say(OP.set, 0.7, 0, 0, 0, 1, 1, 0);
  const bank = { manifest: { sfx: {} }, has: () => true, pick: () => ({ slot: 1, seconds }) };
  const mixer = new Mixer({ currentTime: 0 } as BaseAudioContext, bank as unknown as Scene['bank'], core as unknown as Scene['core'], 'low');
  const film = new Film({ mission: '01-quiet-hours', mixer, bank } as unknown as Scene);
  film.hear({ id: 'title/horn', position: [0, 0, 0] });
  const left = new Float32Array(seconds * rate), right = new Float32Array(128);
  for (let i = 0; i < left.length; i += 128) mix.render(left.subarray(i, i + 128), right, i);
  const full = left[rate], nearEnd = left[left.length - rate / 10];
  assert.ok(full > 0.01 && nearEnd > 0 && nearEnd < full * 0.1);
  assert.ok(left.at(-1)! < nearEnd);
});
