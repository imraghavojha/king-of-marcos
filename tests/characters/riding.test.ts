// Who rides wears a cape that ends over the saddle, and everybody else the long one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { point } from '../../src/client/characters/army/flesh.ts';
import { dressUp } from '../../src/client/characters/army/outfit.ts';
import { HEM, riding, shortCloaks } from '../../src/client/characters/army/riding.ts';
import { lookOf, type Look } from '../../src/shared/look.ts';
import { tails } from '../../tools/characters/contact/tails.ts';
import { load } from '../../tools/characters/contact/troop.ts';

const skip = existsSync(fileURLToPath(new URL('../../assets/built/characters/army/army.bin.gz', import.meta.url))) ? false : 'the built army is not on this machine';
test('the riding cape ends at the hips, hangs on no thigh and leaves the long one as it was', { skip }, () => {
  const d = load(), v = d.vertices, before = d.parts.length; shortCloaks(d); assert.equal(d.parts.length, before, 'a second time adds nothing');
  for (const name of ['cloak', 'cloak_herald', 'cloak_king']) {
    const long = d.part.get(name)!, short = d.part.get(riding(name))!; assert.ok(short, name); assert.equal(d.parts[short.id], short); assert.deepEqual(short.lods, long.lods); let low = 9, thigh = 0, deep = 9;
    for (let i = 0; i < short.vertexCount; i++) { const o = (short.vertexBase + i) * 6; low = Math.min(low, point(v, o, d.range)[1]); deep = Math.min(deep, point(v, (long.vertexBase + i) * 6, d.range)[1]); let much = 0; for (let j = 0; j < 4; j++) if ([20, 21, 24, 25].includes((v[o + 3] >>> (j * 8)) & 255)) much += (v[o + 4] >>> (j * 8)) & 255; thigh = Math.max(thigh, much / 255); }
    assert.ok(low > HEM - 0.001 && low < HEM + 0.001, `${name} ends at ${low.toFixed(3)}`); assert.ok(deep < 0.4, `the long one ends at ${deep.toFixed(2)}`); assert.ok(thigh < 0.35, `${name}: ${thigh.toFixed(2)} of a point hangs on a thigh`);
  }
});
test('who rides wears the short one, who walks the long one', { skip }, () => {
  const d = load(), names = (l: Look) => dressUp(d, l).parts.map((p) => p.name).filter((n) => /cloak/.test(n)), look = { ...lookOf('cavalry', 7), cloak: true } as Look; assert.ok(look.mount);
  assert.deepEqual(names(look), ['riding_cloak']); assert.deepEqual(names({ ...look, mount: null }), ['cloak']);
});
test('the tail of a horse in a cloth hangs behind the cloth, at a gallop too', { skip }, () => {
  // As it was built, 57 % of it lay in the cloth, up to 54 cm deep. What is left is the root, where it comes out through the cloth.
  const all = tails(), mean = all.reduce((n, t) => n + t.inside, 0) / all.length, worst = Math.max(...all.map((t) => t.worst)); assert.ok(all.length > 20);
  assert.ok(mean < 0.15, `${(mean * 100).toFixed(0)} % of it lies in the cloth`); assert.ok(worst < 0.18, `${(worst * 100).toFixed(0)} cm deep`);
  // It still hangs on him and does not stand off: never more than a forearm behind the cloth's own back.
  for (const t of all) { const back = Math.max(...t.cloth.map((c) => c[2])), far = t.tail.reduce((n, q) => n + q[2], 0) / t.tail.length; assert.ok(far - back < 0.25, `${t.horse.step}: ${(far - back).toFixed(2)} m behind`); }
  const d = load(), p = d.part.get('horse_tail')!; for (let i = 0; i < p.vertexCount; i++) { const w = d.vertices[(p.vertexBase + i) * 6 + 4]; assert.equal((w & 255) + ((w >>> 8) & 255) + ((w >>> 16) & 255) + (w >>> 24), 255); }
});
