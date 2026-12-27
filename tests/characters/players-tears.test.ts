import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import type { Person, Shared } from '../../src/client/characters/players/data.ts';
import { personMaterials } from '../../src/client/characters/players/material.ts';

// A hole cut into the trousers let one look past the leg into empty cloth: in a third of all looks near by and in nine of ten further off, where the body under
// the clothes was not even drawn. A player with a hurt knee seemed to have lost his leg. So the clothes show skin where they are torn, and keep every pixel.
const geometry = (): THREE.BufferGeometry => { const g = new THREE.BufferGeometry(), put = (name: string, wide: number, v: number[]) => g.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(v), wide)); put('position', 3, [0, 0.5, 0, 0.3, 1.3, 0, 0.6, 1.3, 0]); put('normal', 3, [0, 1, 0, 0, 1, 0, 0, 1, 0]); put('uv', 2, [0, 0, 0.8, 0.4, 1, 1]); put('tint', 4, [1, 0, 0, 1, 0.6, 0.5, 0.45, 1, 0, 0, 1, 1]); put('extra', 4, new Array(12).fill(0)); return g; };
const picture = () => new THREE.DataTexture(new Uint8Array(4), 1, 1);
const shared = { skin: picture(), pores: picture(), folds: picture(), print: picture(), detail: new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1) } as unknown as Shared;
const person = { groups: ['body'], kinds: [{ name: 'limb', geometry: geometry(), levels: [] }], hair: picture() } as unknown as Person;

type Made = { node?: Made; components?: string; nodes?: Made[]; shaderNode?: { jsFunc?: (...args: unknown[]) => Made } };
/** What a Fn gives back, and the lines it writes before that. They are only made when the shader is built, so they are made here. */
function open(x: Made): [Made?, unknown?] {
  const make = x.shaderNode?.jsFunc; if (!make) return [];
  const lines = THREE.TSL.stack(), before = THREE.TSL.getCurrentStack(); THREE.TSL.setCurrentStack(lines);
  try { return [make([] as never, {} as never), lines]; } catch (error) { if (/^builder\./.test((error as Error).message)) return []; /* one of three's own, which asks the renderer: no wound of ours is in there */ throw error; } finally { THREE.TSL.setCurrentStack(before); }
}
/** Four numbers go to the pixels in one: `.z` of vec4(a, b, c, wound) has nothing to do with the wound. */
function part(x: Made): Made | null {
  const k = x.components?.length === 1 ? 'xyzw'.indexOf(x.components) : -1; let n: Made | undefined = x.node;
  for (let i = 0; k >= 0 && n && i < 6; i++) { if (n.nodes?.length === 4) return n.nodes[k]; n = n.shaderNode ? open(n)[0] : n.node; }
  return null;
}
/** Everything a node is made of, also what stands inside a Fn. */
function reaches(from: unknown, what: unknown): boolean {
  const seen = new Set<unknown>(), rest: unknown[] = [from];
  while (rest.length) {
    const x = rest.pop(); if (x === what) return true; if (!x || typeof x !== 'object' || seen.has(x)) continue; seen.add(x); if (x instanceof THREE.Texture || x instanceof THREE.BufferGeometry) continue;
    const one = part(x as Made); if (one) { rest.push(one); continue; }
    if ((x as Made).shaderNode) rest.push(...open(x as Made));
    if (x instanceof Map) rest.push(...x.values()); else for (const key of Object.keys(x)) rest.push((x as Record<string, unknown>)[key]);
  }
  return false;
}

for (const tier of ['high', 'medium', 'low'] as const) test(`however badly a player is hurt, no pixel of his clothes or his skin is left out (${tier})`, () => {
  const m = personMaterials(shared, person, tier) as unknown as Record<string, { maskNode: unknown; alphaTestNode: unknown; opacityNode: unknown; colorNode: unknown }> & { state: { wounds: THREE.Vector4[] } }, wounds = m.state.wounds;
  // The search finds the wounds where they belong, or it would prove nothing below.
  assert.ok(reaches(m.cloth.colorNode, wounds), 'the clothes do not know of the wounds any more, or this test does not find them');
  for (const kind of ['cloth', 'skin', 'limb']) for (const node of ['maskNode', 'alphaTestNode', 'opacityNode'] as const) assert.ok(!reaches(m[kind][node], wounds), `a wound cuts a hole into the ${kind} (${node})`);
});

test('a hit from behind tears the coat, but never the pack on it', async () => {
  const { struck } = await import('../../src/client/characters/players/index.ts');
  const back = (s: number[]) => s[1] > 1 && s[2] > 0.1;
  assert.ok(struck(0, 1, false).some(back), 'without a pack his back can be hit');
  for (let a = 0; a < 6.28; a += 0.1) { const spots = struck(Math.sin(a), Math.cos(a), true); assert.ok(spots.length > 0, 'every side has a place for a hit'); assert.ok(!spots.some(back), 'a wound lies under the pack and would show skin in the bag'); }
});
