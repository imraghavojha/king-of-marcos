import assert from 'node:assert/strict';
import test from 'node:test';
import { Forge } from '../../src/client/render/warm.ts';

/** A chip that needs a while for a program, unless one waits for it. */
function chip() {
  const programs = new Map<object, { pipeline?: string }>(), drawn: string[] = [], waited: string[] = [], ready: (() => void)[] = [];
  const get = (o: object) => { if (!programs.has(o)) programs.set(o, {}); return programs.get(o)!; };
  const backend = {
    isWebGPUBackend: true, get, draw(o: any) { drawn.push(o.object.name); },
    createRenderPipeline(o: any, promises: Promise<void>[] | null) {
      if (promises === null) { waited.push(o.object.name); get(o.pipeline).pipeline = 'made'; return; }
      promises.push(new Promise((done) => ready.push(() => { get(o.pipeline).pipeline = 'made'; done(); })));
    },
  };
  return { backend, drawn, waited, ready, renderer: { backend } as any };
}
const thing = (name: string, pictures: number): any => ({ object: { name, type: 'Mesh', parent: { name: '', type: 'Scene' } }, material: { type: 'Standard' }, pipeline: {}, context: { textures: Array.from({ length: pictures }) } });

test('while one plays, a large program is built beside the game: nobody waits for it, and its thing appears when it is there', async () => {
  const c = chip(), forge = new Forge(), draw = c.backend.draw, order = c.backend.createRenderPipeline;
  forge.meanwhile(c.renderer);
  const weed = thing('weed', 4), wall = thing('wall', 4), shade = thing('shade', 0);
  c.backend.get(wall.pipeline).pipeline = 'made';
  c.backend.createRenderPipeline(weed, null);
  c.backend.draw(weed); c.backend.draw(wall);
  assert.deepEqual([c.waited, c.drawn], [[], ['wall']], 'the rest goes on without it');
  c.backend.createRenderPipeline(shade, null);
  assert.deepEqual(c.waited, ['shade'], 'a shadow may be kept, so its program is waited for');
  c.ready.forEach((done) => done()); await new Promise((r) => setTimeout(r));
  c.backend.draw(weed);
  assert.deepEqual(c.drawn, ['wall', 'weed']);
  assert.equal(c.backend.draw, draw, 'and with nothing to wait for, drawing costs what it did');
  assert.deepEqual(forge.late, ['weed < Scene (Standard)']);
  forge.end();
  assert.equal(c.backend.createRenderPipeline, order);
});
