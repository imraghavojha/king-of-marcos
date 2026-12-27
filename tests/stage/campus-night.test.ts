// Before dawn in mission 16 the yard between Derrick and Evans went completely white for single pictures. The lens had touched the plan of a house,
// so the light baked for its rooms came on, a clear morning's daylight, and its box reaches out over the yard.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import type { CityIndex } from '../../src/shared/city.ts';
import type { Frame } from '../../src/client/stage/score.ts';

const HEROES = new URL('../../tools/city/heroes/', import.meta.url), BAKES = new URL('../../assets/built/probes/', import.meta.url);
// What Vite makes of a glob: the files that are there, each with a function that reads it.
(globalThis as unknown as Record<string, unknown>).filesLike = (patterns: string[]) => {
  const out: Record<string, () => Promise<unknown>> = {};
  for (const pattern of patterns) {
    const [, start, , file] = /heroes\/([^*/]+)(\*?)\/([^/]+)$/.exec(pattern)!;
    for (const slug of readdirSync(HEROES)) if ((pattern.includes('*') ? slug.startsWith(start) : slug === start) && existsSync(new URL(`${slug}/${file}`, HEROES)))
      out[`../../../tools/city/heroes/${slug}/${file}`] = async () => JSON.parse(readFileSync(new URL(`${slug}/${file}`, HEROES), 'utf8'));
  }
  return out;
};
registerHooks({
  load(url, context, next) {
    const file = next(url, context);
    return url.endsWith('/stage/campus.ts') ? { ...file, source: String(file.source).replaceAll('import.meta.glob', '(globalThis as any).filesLike') } : file;
  },
});

/** Where the lens was in the film of 26 December, 16:20, steps 1723 to 1734: along Derrick's north wall. In four of them the picture was white. */
const LENS = [[-319.403, -5.917, 37.737], [-319.377, -5.935, 37.71], [-319.355, -5.952, 37.678], [-319.308, -5.969, 37.655], [-319.212, -5.986, 37.648], [-319.121, -6.003, 37.639], [-318.965, -6.025, 37.62], [-318.841, -6.039, 37.603], [-318.753, -6.045, 37.591], [-318.67, -6.056, 37.577], [-318.585, -6.059, 37.562], [-318.504, -6.056, 37.547], [-318.42, -6.052, 37.529]];
/** Lux outside at 5:51 and at 7:57, clear, from the lean renderer's own table of the sky. */
const NIGHT = 0.388, MORNING = 36_000;
/** What the eye was set to in those pictures. */
const EXPOSURE = 0.37;

test('before dawn no house lights the yard with the daylight that was baked for its rooms', { skip: existsSync(BAKES) ? false : 'nothing is baked here' }, async () => {
  const { render } = await import('../../src/client/render/api.ts'), { campus } = await import('../../src/client/stage/campus.ts');
  const camera = new T.PerspectiveCamera();
  const city = JSON.parse(readFileSync(new URL('../../assets/built/city/buildings/index.json', import.meta.url), 'utf8')) as CityIndex;
  const ctx = { camera, assets: { buffer: async (path: string) => Uint8Array.from(readFileSync(new URL(path.replace('probes/', ''), BAKES))).buffer } } as unknown as ClientContext;
  const f = { s: { lightsOut: 0 }, is: () => false, has: () => false, age: () => -1, shown: () => false } as unknown as Frame;
  const houses = await campus(ctx, city, true), { probes } = render, inner = probes as unknown as { shown: ({ name: string; data: Uint16Array } | null)[] };
  /** The most that any house now shown gives a white wall in its box, as a share of the picture's white. */
  const walk = (lux: number): { brightest: number; seen: number } => {
    let brightest = 0, seen = 0;
    render.lights.sky = lux;
    for (const p of LENS) {
      camera.position.fromArray(p); houses.update(f); probes.update(camera.position);
      for (const v of inner.shown) if (v) {
        seen++; let most = 0;
        for (let i = 3; i < v.data.length; i += 4) most = Math.max(most, T.DataUtils.fromHalfFloat(v.data[i]));
        brightest = Math.max(brightest, most * (probes.power.value as number) * EXPOSURE / Math.PI);
      }
    }
    return { brightest, seen };
  };
  const night = walk(NIGHT);
  assert.ok(night.seen > 0, 'the lens no longer touches the house on this way, so nothing is tested');
  assert.ok(night.brightest < 0.1, `the yard gets ${night.brightest.toFixed(2)} of white from a house in the dark`);
  walk(MORNING); assert.equal(probes.power.value, 1, 'in the morning the rooms have all the light that was baked for them');
  houses.reset(); assert.equal(probes.power.value, 1, 'other missions get their own bakes as they are');
});
