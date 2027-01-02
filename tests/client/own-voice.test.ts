import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLAT_MODE, OP } from '../../src/client/audio/dsp.ts';
import { FLAT, Mixer, NOW, URGENT } from '../../src/client/audio/mixer.ts';

function route(id: string, flags: number, volume = 1) {
  const commands: number[][] = [];
  const bank = { manifest: { sfx: {} }, pick: () => ({ slot: 1, seconds: 1 }) };
  const core = { rate: 48000, say(...args: number[]) { commands.push(args); } };
  type Inputs = ConstructorParameters<typeof Mixer>;
  const mixer = new Mixer({ currentTime: 0 } as BaseAudioContext, bank as unknown as Inputs[1], core as unknown as Inputs[2], 'low');
  mixer.trim.line = volume;
  mixer.play(id, 0, 0, -3, 0, flags);
  const start = commands.find(c => c[0] === OP.start)!;
  return { mode: start[9], gain: start[10], send: start[12] };
}

test('the player hears their own words in the room while the phone stays at the ear', () => {
  const voice = route('line.player.inside', FLAT);
  const friend = route('line.friend.inside', URGENT | NOW);
  const phone = route('line.phone.inside', FLAT);
  assert.equal(voice.mode, FLAT_MODE);
  assert.ok(voice.send > 0 && voice.send < friend.send);
  assert.equal(phone.send, 0);
  assert.equal(voice.gain, phone.gain);
  assert.equal(route('line.player.inside', FLAT, 0).gain, 0);
  assert.equal(route('tone.room', FLAT).send, 0);
});
