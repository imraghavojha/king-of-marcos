import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { DataUtils } from 'three/webgpu';
import { LID_REACH, onSkin, paintedBrows, settleFlesh } from './flesh.ts';
import type { ArmyData } from './data.ts';
import { onVoice, voiced, SPOKEN } from '../../core/voices.ts';
import { Dialogue } from './speech.ts';
import type { ClientContext } from '../../core/context.ts';

const dir = new URL('../../../../assets/built/characters/army/', import.meta.url),
  there = existsSync(new URL('army.bin.gz', dir));

test('the hand is in the right column of the skin picture, and nails are on its fingertips', () => {
  const [u, v] = onSkin(765 / 1024, 131 / 1408);
  assert.ok(u > 0.75 && u < 1 && v > 0 && v < 478 / 1408);
});

test('lids lie on the ball at rest and at every step of a blink, and no eye stands out of them', { skip: !there }, () => {
  const info = JSON.parse(readFileSync(new URL('army.json', dir), 'utf8')),
    raw = gunzipSync(readFileSync(new URL('army.bin.gz', dir))),
    blob = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const data = { range: info.range, parts: info.parts, vertices: new Uint32Array(blob, 0, info.vertexWords), morphs: new Uint32Array(blob, info.vertexWords * 4, info.morphWords) } as unknown as ArmyData;
  settleFlesh(data);
  const once = data.vertices.slice(0, 60000);
  settleFlesh(data);
  assert.deepEqual(data.vertices.slice(0, 60000), once, 'a second time changes nothing');
  const at = (o: number) => [data.vertices[o] & 0xffff, data.vertices[o] >>> 16, data.vertices[o + 1] & 0xffff].map((q) => ((q / 65535) * 2 - 1) * data.range);
  for (const part of data.parts) {
    if (!part.name.startsWith('head_')) {
      if (part.name === 'hands_bare')
        for (let i = 0; i < part.vertexCount; i++) assert.ok(DataUtils.fromHalfFloat(data.vertices[(part.vertexBase + i) * 6 + 2] & 0xffff) >= 0.749, 'no hand wears a face');
      continue;
    }
    const [x, y, z, over] = data.eyes![Number(part.name.slice(5))];
    let lids = 0;
    for (let i = 0; i < part.vertexCount; i++) {
      const o = (part.vertexBase + i) * 6,
        kind = (data.vertices[o + 5] >>> 16) & 31,
        p = at(o),
        d = Math.hypot(p[0] - Math.sign(p[0]) * x, p[1] - y, p[2] - z);
      if (kind === 16) assert.ok(d < over - 0.0002, `${part.name}: the ball reaches its lids, ${d} of ${over}`);
      if (kind === 0 && Math.abs(d - over) < 0.0003 && d < LID_REACH) lids++;
    }
    assert.ok(lids > 20, `${part.name} has only ${lids} points of its lids on the ball`);
  }
  paintedBrows(data);
});

test('a voice finds its mouth, and it is shut again when the voice is over', () => {
  const ctx = { assets: { json: async () => ({}), buffer: async () => new ArrayBuffer(0) }, level: undefined } as unknown as ClientContext,
    d = new Dialogue(ctx);
  assert.ok(SPOKEN.test('v:boar.beg.00') && SPOKEN.test('calm:guild.calm.03') && !SPOKEN.test('drop.weapon'));
  voiced({ id: 'v:boar.beg.00', at: [1, 1, 1], wait: 0.1, seconds: 1, bytes: () => null });
  assert.equal(d.heard.length, 1);
  d.says(7, d.heard[0], 10);
  assert.equal(d.spoken(7, 10.05), 0, 'not before it is heard');
  assert.ok(d.spoken(7, 10.6)! > 0.1);
  assert.equal(d.spoken(8, 10.6), undefined);
  assert.equal(d.spoken(7, 11.2), undefined);
  d.says(7, { ...d.heard[0], id: 'v:boar.charge.01' }, 20);
  assert.ok(d.spoken(7, 20.6)! < 0, 'who shouts opens his mouth wide');
  d.reset();
  assert.equal(d.heard.length + (d.spoken(7, 20.6) === undefined ? 0 : 1), 0);
  onVoice(() => {})();
});
