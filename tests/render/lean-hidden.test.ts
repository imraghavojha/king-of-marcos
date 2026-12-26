import assert from 'node:assert/strict'; import { test } from 'node:test';
import { Hidden, type Sight } from '../../src/client/lean/hidden.ts';

/** A chip that answers what it is told, some pictures late. */
function chip(late: number) {
  const seen = { answer: 0, asked: 0 }, state = new Map<object, { at: number; answer: number }>(); let now = 0;
  const gl = new Proxy({ QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2, LINK_STATUS: 3, getProgramParameter: () => true, getExtension: () => null, createQuery: () => ({}), createProgram: () => ({}), createShader: () => ({}), createVertexArray: () => ({}),
    beginQuery: (_: number, q: object) => { seen.asked++; state.set(q, { at: now, answer: seen.answer }); }, getQueryParameter: (q: object, what: number) => (what === 1 ? now - state.get(q)!.at >= late : state.get(q)!.answer),
  } as Record<string, unknown>, { get: (o, k: string) => (k in o ? o[k] : /^[A-Z_]+$/.test(k) ? 0 : () => ({})) });
  return { gl: gl as unknown as WebGL2RenderingContext, seen, next: () => { now++; } };
}
const vp = new Float32Array(16), eye = [0, 0, 0], play = (h: Hidden, s: Sight, c: ReturnType<typeof chip>, n: number, at = 50): boolean[] => Array.from({ length: n }, () => { const out = h.ask(s, 100_000, at, 0, 0, 5, eye); h.test(vp); c.next(); return out; });

test('what stands behind a wall is left out, and is back as soon as one pixel of it shows', () => {
  const c = chip(2), h = new Hidden(c.gl); h.finish(); h.on = true; const s = Hidden.sight(), first = play(h, s, c, 12);
  assert.equal(first[0], false, 'nobody knows yet, so it is drawn'); assert.equal(first.at(-1), true); assert.ok(first.indexOf(true) >= 4, 'two empty answers, not one');
  c.seen.answer = 1; const back = play(h, s, c, 6); assert.ok(back.indexOf(false) <= 4 && back.at(-1) === false);
});
test('something that comes into view anew is drawn first and asked about afterwards', () => {
  const c = chip(1), h = new Hidden(c.gl); h.finish(); h.on = true; const s = Hidden.sight(); assert.equal(play(h, s, c, 10).at(-1), true);
  const other = Hidden.sight(); for (let i = 0; i < 8; i++) { h.ask(other, 100_000, 30, 0, 0, 2, eye); h.test(vp); c.next(); } assert.equal(h.ask(s, 100_000, 50, 0, 0, 5, eye), false);
});
test('neither what the camera stands in nor what is small is asked about', () => {
  const c = chip(1), h = new Hidden(c.gl); h.finish(); h.on = true; assert.ok(play(h, Hidden.sight(), c, 8, 4).every((x) => !x)); for (let i = 0; i < 8; i++) { assert.equal(h.ask(Hidden.sight(), 200, 50, 0, 0, 5, eye), false); h.test(vp); } assert.equal(c.seen.asked, 0);
});
test('with very many things the hidden ones are asked about in every picture', () => {
  const c = chip(1), h = new Hidden(c.gl); h.finish(); h.on = true; const all = Array.from({ length: 300 }, () => Hidden.sight()); let left: boolean[] = [];
  for (let i = 0; i < 40; i++) { left = all.map((s, k) => h.ask(s, 100_000, 50 + k, 0, 0, 5, eye)); h.test(vp); c.next(); }
  assert.ok(left.filter(Boolean).length > 120); c.seen.answer = 1; for (let i = 0; i < 5; i++) { left = all.map((s, k) => h.ask(s, 100_000, 50 + k, 0, 0, 5, eye)); h.test(vp); c.next(); } assert.equal(left.filter(Boolean).length, 0, 'none of them may be stuck');
});
